// crema sync: laptop-side keys and sealing (node's own crypto, no packages).
// Everything comes from one 32-byte pairing secret that lives only on the user's devices:
//   key   = HKDF-SHA256(secret, salt "", info "crema-sync v1", 32 bytes)   AES-256-GCM key
//   vault = hex sha256(HKDF(secret, info "crema-vault", 32))               names the vault on the server
//   token = hex HKDF(secret, info "crema-token", 32)                       write token (server keeps its sha256)
// Sealed blob = base64( "c1" | 12-byte random nonce | ciphertext | 16-byte tag ), plaintext = gzip(JSON doc)
// (gzip: the wardrobe alone is ~300 KB of JSON, ~40 KB packed).
import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";

const hkdf = (secret, info) => Buffer.from(hkdfSync("sha256", secret, Buffer.alloc(0), info, 32));

export function keys(secret) {
  return {
    key: hkdf(secret, "crema-sync v1"),
    vault: createHash("sha256").update(hkdf(secret, "crema-vault")).digest("hex"),
    token: hkdf(secret, "crema-token").toString("hex"),
  };
}

export function seal(key, doc) {
  const nonce = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, nonce);
  const body = Buffer.concat([c.update(gzipSync(JSON.stringify(doc))), c.final()]);
  return Buffer.concat([Buffer.from("c1"), nonce, body, c.getAuthTag()]).toString("base64");
}

export function open(key, blob) {
  const b = Buffer.from(blob, "base64");
  if (b.subarray(0, 2).toString() !== "c1") throw new Error("unknown sealed format");
  const d = createDecipheriv("aes-256-gcm", key, b.subarray(2, 14));
  d.setAuthTag(b.subarray(b.length - 16));
  return JSON.parse(gunzipSync(Buffer.concat([d.update(b.subarray(14, b.length - 16)), d.final()])).toString("utf8"));
}
