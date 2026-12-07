// the encrypted save: SHA-256, HMAC and ChaCha20 against their published vectors, and seal/open round trips
const fs = require("fs"), assert = require("assert"), crypto = require("crypto");
const V = new Function(fs.readFileSync(__dirname + "/../../services/Vault.js", "utf8").replace(".pragma library", "") + ";return {sha256,hmac,chacha20,toB64,fromB64,utf8,unutf8,seal,open}")();
const hex = b => Buffer.from(b).toString("hex"), bytes = h => new Uint8Array(Buffer.from(h, "hex"));
assert.strictEqual(hex(V.sha256(V.utf8("abc"))), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
for (const n of [0, 55, 56, 63, 64, 1000]) { // padding edges, against node's own
    const m = crypto.randomBytes(n);
    assert.strictEqual(hex(V.sha256(new Uint8Array(m))), crypto.createHash("sha256").update(m).digest("hex"), "sha " + n);
    const k = crypto.randomBytes(n % 100 + 1);
    assert.strictEqual(hex(V.hmac(new Uint8Array(k), new Uint8Array(m))), crypto.createHmac("sha256", k).update(m).digest("hex"), "hmac " + n);
}
// RFC 4231 case 2
assert.strictEqual(hex(V.hmac(V.utf8("Jefe"), V.utf8("what do ya want for nothing?"))), "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843");
// RFC 8439 2.4.2
const key = bytes("000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f"), nonce = bytes("000000000000004a00000000");
const pt = "Ladies and Gentlemen of the class of '99: If I could offer you only one tip for the future, sunscreen would be it.";
assert.strictEqual(hex(V.chacha20(key, nonce, 1, V.utf8(pt))).slice(0, 64), "6e2e359a2568f98041ba0728dd0d6981e97e7aec1d4360c20a27afccfd9fae0b");
// against node's chacha20 (its 16-byte iv is the counter then the nonce)
const long = crypto.randomBytes(3000), iv = Buffer.concat([Buffer.from([1, 0, 0, 0]), Buffer.from(nonce)]);
const c = crypto.createCipheriv("chacha20", Buffer.from(key), iv);
assert.strictEqual(hex(V.chacha20(key, nonce, 1, new Uint8Array(long))), hex(Buffer.concat([c.update(long), c.final()])));
for (const n of [0, 1, 2, 3, 100]) { const b = new Uint8Array(crypto.randomBytes(n)); assert.strictEqual(V.toB64(b), Buffer.from(b).toString("base64")); assert.deepStrictEqual(V.fromB64(V.toB64(b)), b); }
const s = "Café ☕ — 猫 🐈 {\"beans\": 42}";
assert.strictEqual(V.unutf8(V.utf8(s)), s);
assert.deepStrictEqual(Buffer.from(V.utf8(s)), Buffer.from(s, "utf8"));
// seal and open: the right key opens it, a wrong key or a flipped letter does not
const k = new Uint8Array(crypto.randomBytes(32)), file = V.seal(s, k, new Uint8Array(crypto.randomBytes(12)));
assert(!file.includes("beans"), "plain text leaks");
assert.strictEqual(V.open(file, k), s);
assert.strictEqual(V.open(file, new Uint8Array(crypto.randomBytes(32))), null);
const l = file.split("\n"); l[2] = (l[2][0] === "A" ? "B" : "A") + l[2].slice(1);
assert.strictEqual(V.open(l.join("\n"), k), null);
assert.strictEqual(V.open("{}", k), null);
console.log("vault ok");
