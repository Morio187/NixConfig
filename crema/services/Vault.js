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
    const w = new Int32Array(64);
    let h0 = h[0], h1 = h[1], h2 = h[2], h3 = h[3], h4 = h[4], h5 = h[5], h6 = h[6], h7 = h[7];
    for (let o = 0; o < len; o += 64) {
        for (let i = 0; i < 16; i++)
            w[i] = (m[o + 4 * i] << 24) | (m[o + 4 * i + 1] << 16) | (m[o + 4 * i + 2] << 8) | m[o + 4 * i + 3];
        for (let i = 16; i < 64; i++) {
            const x = w[i - 15], y = w[i - 2];
            const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3), s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
            w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
        }
        let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, k = h7;
        for (let i = 0; i < 64; i++) {
            const t1 = (k + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
            const t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
            k = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
        }
        h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0; h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + k) | 0;
    }
    h[0] = h0; h[1] = h1; h[2] = h2; h[3] = h3; h[4] = h4; h[5] = h5; h[6] = h6; h[7] = h7;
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
    const out = new Uint8Array(data.length), ks = new Int32Array(16);
    for (let o = 0; o < data.length; o += 64) {
        let x0 = s[0], x1 = s[1], x2 = s[2], x3 = s[3], x4 = s[4], x5 = s[5], x6 = s[6], x7 = s[7], x8 = s[8], x9 = s[9], x10 = s[10], x11 = s[11], x12 = s[12], x13 = s[13], x14 = s[14], x15 = s[15], t;
        for (let r = 0; r < 10; r++) {
            x0 = (x0 + x4) | 0; t = x12 ^ x0; x12 = (t << 16) | (t >>> 16);
            x8 = (x8 + x12) | 0; t = x4 ^ x8; x4 = (t << 12) | (t >>> 20);
            x0 = (x0 + x4) | 0; t = x12 ^ x0; x12 = (t << 8) | (t >>> 24);
            x8 = (x8 + x12) | 0; t = x4 ^ x8; x4 = (t << 7) | (t >>> 25);
            x1 = (x1 + x5) | 0; t = x13 ^ x1; x13 = (t << 16) | (t >>> 16);
            x9 = (x9 + x13) | 0; t = x5 ^ x9; x5 = (t << 12) | (t >>> 20);
            x1 = (x1 + x5) | 0; t = x13 ^ x1; x13 = (t << 8) | (t >>> 24);
            x9 = (x9 + x13) | 0; t = x5 ^ x9; x5 = (t << 7) | (t >>> 25);
            x2 = (x2 + x6) | 0; t = x14 ^ x2; x14 = (t << 16) | (t >>> 16);
            x10 = (x10 + x14) | 0; t = x6 ^ x10; x6 = (t << 12) | (t >>> 20);
            x2 = (x2 + x6) | 0; t = x14 ^ x2; x14 = (t << 8) | (t >>> 24);
            x10 = (x10 + x14) | 0; t = x6 ^ x10; x6 = (t << 7) | (t >>> 25);
            x3 = (x3 + x7) | 0; t = x15 ^ x3; x15 = (t << 16) | (t >>> 16);
            x11 = (x11 + x15) | 0; t = x7 ^ x11; x7 = (t << 12) | (t >>> 20);
            x3 = (x3 + x7) | 0; t = x15 ^ x3; x15 = (t << 8) | (t >>> 24);
            x11 = (x11 + x15) | 0; t = x7 ^ x11; x7 = (t << 7) | (t >>> 25);
            x0 = (x0 + x5) | 0; t = x15 ^ x0; x15 = (t << 16) | (t >>> 16);
            x10 = (x10 + x15) | 0; t = x5 ^ x10; x5 = (t << 12) | (t >>> 20);
            x0 = (x0 + x5) | 0; t = x15 ^ x0; x15 = (t << 8) | (t >>> 24);
            x10 = (x10 + x15) | 0; t = x5 ^ x10; x5 = (t << 7) | (t >>> 25);
            x1 = (x1 + x6) | 0; t = x12 ^ x1; x12 = (t << 16) | (t >>> 16);
            x11 = (x11 + x12) | 0; t = x6 ^ x11; x6 = (t << 12) | (t >>> 20);
            x1 = (x1 + x6) | 0; t = x12 ^ x1; x12 = (t << 8) | (t >>> 24);
            x11 = (x11 + x12) | 0; t = x6 ^ x11; x6 = (t << 7) | (t >>> 25);
            x2 = (x2 + x7) | 0; t = x13 ^ x2; x13 = (t << 16) | (t >>> 16);
            x8 = (x8 + x13) | 0; t = x7 ^ x8; x7 = (t << 12) | (t >>> 20);
            x2 = (x2 + x7) | 0; t = x13 ^ x2; x13 = (t << 8) | (t >>> 24);
            x8 = (x8 + x13) | 0; t = x7 ^ x8; x7 = (t << 7) | (t >>> 25);
            x3 = (x3 + x4) | 0; t = x14 ^ x3; x14 = (t << 16) | (t >>> 16);
            x9 = (x9 + x14) | 0; t = x4 ^ x9; x4 = (t << 12) | (t >>> 20);
            x3 = (x3 + x4) | 0; t = x14 ^ x3; x14 = (t << 8) | (t >>> 24);
            x9 = (x9 + x14) | 0; t = x4 ^ x9; x4 = (t << 7) | (t >>> 25);
        }
        ks[0] = x0 + s[0]; ks[1] = x1 + s[1]; ks[2] = x2 + s[2]; ks[3] = x3 + s[3]; ks[4] = x4 + s[4]; ks[5] = x5 + s[5]; ks[6] = x6 + s[6]; ks[7] = x7 + s[7]; ks[8] = x8 + s[8]; ks[9] = x9 + s[9]; ks[10] = x10 + s[10]; ks[11] = x11 + s[11]; ks[12] = x12 + s[12]; ks[13] = x13 + s[13]; ks[14] = x14 + s[14]; ks[15] = x15 + s[15];
        for (let i = 0; i < 64 && o + i < data.length; i++)
            out[o + i] = data[o + i] ^ ((ks[i >> 2] >>> (8 * (i & 3))) & 0xff);
        s[12] = (s[12] + 1) | 0;
    }
    return out;
}

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const B64P = Array.from({ length: 4096 }, (_, i) => B64[i >> 6] + B64[i & 63]); // 12 bits to two letters
function toB64(b) { // pieces joined once: building the string a letter at a time is slow in the shell's JS
    const n = b.length, m = n - n % 3, out = [];
    for (let i = 0; i < m; i += 3) {
        const x = (b[i] << 16) | (b[i + 1] << 8) | b[i + 2];
        out.push(B64P[x >> 12] + B64P[x & 4095]);
    }
    let s = out.join("");
    if (n > m) {
        const x = (b[m] << 16) | (m + 1 < n ? b[m + 1] << 8 : 0);
        s += B64[x >> 18] + B64[(x >> 12) & 63] + (m + 1 < n ? B64[(x >> 6) & 63] : "=") + "=";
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
    const out = new Uint8Array(s.length * 3);
    let j = 0;
    for (let i = 0; i < s.length; i++) {
        let c = s.charCodeAt(i);
        if (c < 0x80)
            out[j++] = c;
        else if (c < 0x800) {
            out[j++] = 0xc0 | (c >> 6);
            out[j++] = 0x80 | (c & 63);
        } else if (c >= 0xd800 && c < 0xe000) {
            const d = s.charCodeAt(i + 1);
            if (c >= 0xdc00 || !(d >= 0xdc00 && d < 0xe000))
                throw new URIError("lone surrogate");
            c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00);
            i++;
            out[j++] = 0xf0 | (c >> 18);
            out[j++] = 0x80 | ((c >> 12) & 63);
            out[j++] = 0x80 | ((c >> 6) & 63);
            out[j++] = 0x80 | (c & 63);
        } else {
            out[j++] = 0xe0 | (c >> 12);
            out[j++] = 0x80 | ((c >> 6) & 63);
            out[j++] = 0x80 | (c & 63);
        }
    }
    return out.slice(0, j);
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
