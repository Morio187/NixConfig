// Fixtures for SyncTest.kt from the laptop's own seal.mjs: a fixed test secret (never a real one), its keys, and a
// doc sealed with them, so the phone's Kotlin is checked against the JS byte for byte. node android/tools/sync-fixture.mjs
import fs from "node:fs";
import path from "node:path";
import { keys, seal } from "../../crema/sync/seal.mjs";
const secret = Buffer.alloc(32, 7);
const k = keys(secret);
const doc = { fields: { "prefs.json:cafeTheme": { v: "greathall", t: 5, d: "laptop" } }, counters: {} };
const out = path.join(import.meta.dirname, "../app/src/test/resources/sync.json");
fs.writeFileSync(out, JSON.stringify({ secret: secret.toString("base64"), key: k.key.toString("hex"), vault: k.vault, token: k.token, doc, blob: seal(k.key, doc) }, null, 1));
console.log("wrote", out);
