.pragma library

// The encrypted save (Vault.qml): ChaCha20 (RFC 8439) to hide it, HMAC-SHA256 over nonce and ciphertext to
// notice a wrong key or a damaged file. Plain JS: the shell has no crypto of its own and no openssl around.
// The file: "crema-save 1", the nonce, the ciphertext (base64) and the tag (hex), a line each.

function sha256(bytes) {
    const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
        0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
        0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
        0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const n = bytes.length, len = ((n + 9 + 63) >> 6) << 6, m = new Uint8Array(len);
    m.set(bytes);
    m[n] = 0x80;
    const bits = n * 8;
    for (let i = 0; i < 4; i++)
        m[len - 1 - i] = (bits / Math.pow(2, 8 * i)) & 0xff;
    const w = new Array(64), rot = (x, r) => (x >>> r) | (x << (32 - r));
    for (let o = 0; o < len; o += 64) {
        for (let i = 0; i < 16; i++)
            w[i] = (m[o + 4 * i] << 24) | (m[o + 4 * i + 1] << 16) | (m[o + 4 * i + 2] << 8) | m[o + 4 * i + 3];
        for (let i = 16; i < 64; i++) {
            const s0 = rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10);
            w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
        }
        let [a, b, c, d, e, f, g, k] = h;
        for (let i = 0; i < 64; i++) {
            const t1 = (k + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
            const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
            k = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
        }
        [a, b, c, d, e, f, g, k].forEach((x, i) => h[i] = (h[i] + x) | 0);
    }
    const out = new Uint8Array(32);
    h.forEach((x, i) => { out[4 * i] = x >>> 24; out[4 * i + 1] = x >>> 16; out[4 * i + 2] = x >>> 8; out[4 * i + 3] = x; });
    return out;
}
function hmac(key, msg) {
    const k = new Uint8Array(64);
    k.set(key.length > 64 ? sha256(key) : key);
    const pad = x => { const p = new Uint8Array(64 + (x === 0x36 ? msg.length : 32)); for (let i = 0; i < 64; i++) p[i] = k[i] ^ x; return p; };
    const inner = pad(0x36);
    inner.set(msg, 64);
    const outer = pad(0x5c);
    outer.set(sha256(inner), 64);
    return sha256(outer);
}
// ChaCha20 with a 32-byte key, a 12-byte nonce and a starting block counter; encrypting and decrypting are one
function chacha20(key, nonce, counter, data) {
    const u32 = (b, o) => b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24);
    const s = [0x61707865, 0x3320646e, 0x79622d32, 0x6b206574];
    for (let i = 0; i < 8; i++)
        s.push(u32(key, 4 * i));
    s.push(counter, u32(nonce, 0), u32(nonce, 4), u32(nonce, 8));
    const out = new Uint8Array(data.length), x = new Array(16);
    const rot = (v, r) => (v << r) | (v >>> (32 - r));
    const q = (a, b, c, d) => {
        x[a] = (x[a] + x[b]) | 0; x[d] = rot(x[d] ^ x[a], 16);
        x[c] = (x[c] + x[d]) | 0; x[b] = rot(x[b] ^ x[c], 12);
        x[a] = (x[a] + x[b]) | 0; x[d] = rot(x[d] ^ x[a], 8);
        x[c] = (x[c] + x[d]) | 0; x[b] = rot(x[b] ^ x[c], 7);
    };
    for (let o = 0; o < data.length; o += 64) {
        for (let i = 0; i < 16; i++)
            x[i] = s[i];
        for (let r = 0; r < 10; r++) {
            q(0, 4, 8, 12); q(1, 5, 9, 13); q(2, 6, 10, 14); q(3, 7, 11, 15);
            q(0, 5, 10, 15); q(1, 6, 11, 12); q(2, 7, 8, 13); q(3, 4, 9, 14);
        }
        for (let i = 0; i < 64 && o + i < data.length; i++)
            out[o + i] = data[o + i] ^ (((x[i >> 2] + s[i >> 2]) | 0) >>> (8 * (i & 3)) & 0xff);
        s[12] = (s[12] + 1) | 0;
    }
    return out;
}

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function toB64(b) {
    let s = "";
    for (let i = 0; i < b.length; i += 3) {
        const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
        s += B64[n >> 18] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : "=") + (i + 2 < b.length ? B64[n & 63] : "=");
    }
    return s;
}
function fromB64(s) {
    s = s.replace(/[^A-Za-z0-9+/]/g, "");
    const out = new Uint8Array(Math.floor(s.length * 3 / 4));
    let bits = 0, n = 0, j = 0;
    for (const ch of s) {
        n = (n << 6) | B64.indexOf(ch);
        bits += 6;
        if (bits >= 8) {
            bits -= 8;
            out[j++] = (n >> bits) & 0xff;
        }
    }
    return out.subarray(0, j);
}
const hex = b => Array.from(b, x => (x < 16 ? "0" : "") + x.toString(16)).join("");
function utf8(s) {
    const e = encodeURIComponent(s), out = [];
    for (let i = 0; i < e.length; i++)
        if (e[i] === "%") {
            out.push(parseInt(e.substr(i + 1, 2), 16));
            i += 2;
        } else
            out.push(e.charCodeAt(i));
    return new Uint8Array(out);
}
const unutf8 = b => decodeURIComponent(Array.from(b, x => "%" + (x < 16 ? "0" : "") + x.toString(16)).join(""));
// the two keys, one to hide and one to sign, from the one in save.key
const keys = key => ({ enc: hmac(key, utf8("crema enc")), mac: hmac(key, utf8("crema mac")) });

// seal a string with a 32-byte key and a 12-byte nonce (never reused: the caller makes it from the time and chance)
function seal(text, key, nonce) {
    const k = keys(key), ct = chacha20(k.enc, nonce, 1, utf8(text)), both = new Uint8Array(12 + ct.length);
    both.set(nonce);
    both.set(ct, 12);
    return `crema-save 1\n${toB64(nonce)}\n${toB64(ct)}\n${hex(hmac(k.mac, both))}\n`;
}
// the string back, or null for a wrong key, a damaged file or not a save at all
function open(file, key) {
    const l = String(file).split("\n");
    if (l[0] !== "crema-save 1" || l.length < 4)
        return null;
    const k = keys(key), nonce = fromB64(l[1]), ct = fromB64(l[2]), both = new Uint8Array(12 + ct.length);
    both.set(nonce);
    both.set(ct, 12);
    if (nonce.length !== 12 || hex(hmac(k.mac, both)) !== l[3].trim())
        return null;
    try {
        return unutf8(chacha20(k.enc, nonce, 1, ct));
    } catch (e) {
        return null;
    }
}
