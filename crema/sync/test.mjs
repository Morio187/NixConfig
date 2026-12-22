// node crema/sync/test.mjs — merge rules, sealing, and the Durable Object against a stand-in storage.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { randomBytes } from "node:crypto";
import { keys, seal, open } from "./seal.mjs";
import { Vault } from "./worker.js";

const { merge, setField, bump, setTotal, total } = createRequire(import.meta.url)("./merge.js");
const doc = () => ({ fields: {}, counters: {} });

// merge: newer field wins, ties go to the larger device id, counters keep each device's max
const lap = setField(bump(bump(doc(), "beans", "laptop", 5), "beans", "laptop", 2), "look", "greathall", "laptop", 100);
const phone = setField(bump(doc(), "beans", "phone", 3), "look", "reef", "phone", 200);
const m = merge(lap, phone);
assert.equal(m.fields.look.v, "reef");
assert.equal(total(m, "beans"), 10);
assert.deepEqual(merge(lap, phone), merge(phone, lap), "commutative");
assert.deepEqual(merge(m, m), m, "idempotent");
assert.deepEqual(merge(merge(lap, phone), lap), m, "re-merging an old copy changes nothing");
const tieA = setField(doc(), "k", "a", "aaa", 5), tieB = setField(doc(), "k", "b", "bbb", 5);
assert.equal(merge(tieA, tieB).fields.k.v, "b");
assert.equal(merge(tieB, tieA).fields.k.v, "b");
assert.deepEqual(merge(null, lap), merge(lap, undefined));
// counters may go down (beans spent) and still merge: the newer share of each device wins
const spend = setTotal(merge(lap, phone), "beans", "phone", 4); // phone spends 6 of the 10
assert.equal(total(spend, "beans"), 4);
assert.equal(total(merge(spend, lap), "beans"), 4, "an old laptop copy doesn't undo the spend");
assert.equal(total(merge(bump(lap, "beans", "laptop", 1), spend), "beans"), 5, "laptop earns 1 offline: both kept");

// seal: round trip, fresh nonce each time, tamper is caught, other secrets can't open it
const k = keys(randomBytes(32));
assert.match(k.vault, /^[0-9a-f]{64}$/);
const s1 = seal(k.key, m), s2 = seal(k.key, m);
assert.notEqual(s1, s2);
assert.deepEqual(open(k.key, s1), m);
const bad = Buffer.from(s1, "base64"); bad[20] ^= 1;
assert.throws(() => open(k.key, bad.toString("base64")));
assert.throws(() => open(keys(randomBytes(32)).key, s1));
assert.deepEqual(keys(Buffer.alloc(32, 7)), keys(Buffer.alloc(32, 7)), "same secret, same keys");

// Durable Object: a tiny stand-in for ctx.storage.sql (just the three statements Vault uses)
function fakeCtx() {
  const kv = new Map(), sockets = [];
  return {
    sent: [],
    storage: { sql: { exec(q, a, b) {
      if (q.startsWith("SELECT")) return { toArray: () => (kv.has(a) ? [{ v: kv.get(a) }] : []) };
      if (q.startsWith("INSERT")) kv.set(a, b);
      return { toArray: () => [] };
    } } },
    getWebSockets() { return sockets; },
    _sockets: sockets,
  };
}
const ctx = fakeCtx();
const sent = [];
ctx._sockets.push({ send: msg => sent.push(JSON.parse(msg)) });
const v = new Vault(ctx);
const url = `https://x/v1/${k.vault}/state`;
const req = (method, { token = k.token, ifMatch, body } = {}) =>
  v.fetch(new Request(url, { method, body, headers: { authorization: `Bearer ${token}`, ...(ifMatch !== undefined && { "if-match": String(ifMatch) }) } }));

assert.equal((await req("GET", { token: "short" })).status, 401);
assert.deepEqual(await (await req("GET")).json(), { version: 0, blob: null });
assert.equal((await req("PUT", { ifMatch: 0, body: s1 })).status, 200);
assert.deepEqual(sent, [{ version: 1 }], "connected devices hear about the new version");
const stale = await req("PUT", { ifMatch: 0, body: s2 });
assert.equal(stale.status, 409);
assert.deepEqual(await stale.json(), { version: 1, blob: s1 }, "a stale write gets the current blob back");
assert.equal((await req("PUT", { token: "f".repeat(64), ifMatch: 1, body: s2 })).status, 403, "another token can't write");
assert.equal((await req("GET", { token: "f".repeat(64) })).status, 403, "or read");
assert.equal((await req("PUT", { ifMatch: 1, body: "x".repeat((1 << 20) + 1) })).status, 413);
assert.equal((await req("PUT", { ifMatch: 1, body: s2 })).status, 200);
assert.deepEqual(open(k.key, (await (await req("GET")).json()).blob), m);
console.log("crema sync: all checks pass");
