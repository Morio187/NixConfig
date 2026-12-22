// node crema/sync/test.mjs — merge rules, sealing, and the Durable Object against a stand-in storage.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { keys, seal, open } from "./seal.mjs";
import { Vault } from "./worker.js";
import { record, apply, migrate, readFiles } from "./laptop.mjs";

const { merge, setField, bump, setTotal, total, sums } = createRequire(import.meta.url)("./merge.js");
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

// ---- v2: sub-key counters, earliest-wins, migration. Devices are a state + a folder of files, a server is a doc.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "crema-sync-test-"));
let clock = 1000, server = doc();
const put = (d, f, o) => fs.writeFileSync(path.join(d.dir, f), JSON.stringify(o));
const get = (d, f) => JSON.parse(fs.readFileSync(path.join(d.dir, f), "utf8"));
const device = (name, v2 = true) => {
  const d = { name, st: { version: 0, dirty: false, doc: doc(), seen: {}, met: {}, v2 }, dir: fs.mkdtempSync(path.join(tmp, name)) };
  for (const f of ["club.json", "wardrobe.json", "prefs.json"]) put(d, f, {}); // the shell has written its files
  return d;
};
// one round as laptop.mjs cycle() does it: record, meet the server (sealed on the way), apply
function step(d) {
  const files = readFiles(d.dir);
  record(d.st, files, d.name, clock++);
  d.st.doc = merge(d.st.doc, open(k.key, seal(k.key, server)));
  server = d.st.doc;
  return apply(d.st, d.dir, files);
}
const wardrobe = (o = {}) => ({ beans: 10, tins: 3, opened: 0, earned: 10, owned: { house: 1 }, shinies: {}, kinds: {}, gotOn: {}, months: {}, equipped: "house", ...o });
const pair = () => {
  server = doc();
  const a = device("laptop"), b = device("tablet");
  put(a, "wardrobe.json", wardrobe());
  step(a); step(b); // b has no files yet: it takes the laptop's
  return [a, b];
};

// 1. both devices earn at once: nothing is lost, in either direction
{
  const [a, b] = pair();
  assert.deepEqual(get(b, "wardrobe.json").owned, { house: 1 });
  put(a, "wardrobe.json", wardrobe({ beans: 15, tins: 4, earned: 15, owned: { house: 1, cat: 1 }, gotOn: { cat: "2026-12-05" } }));
  put(b, "wardrobe.json", wardrobe({ beans: 13, tins: 5, earned: 13, owned: { house: 1, cat: 1, pug: 1 }, kinds: { streak: 1 } }));
  step(a); step(b); step(a);
  for (const d of [a, b]) {
    const w = get(d, "wardrobe.json");
    assert.deepEqual([w.beans, w.tins, w.earned], [18, 6, 18]);
    assert.deepEqual(w.owned, { house: 1, cat: 2, pug: 1 });
    assert.deepEqual(w.kinds, { streak: 1 });
  }
  // club: xp and a stat each device raised
  put(a, "club.json", { xp: 5, catXp: 1, stats: { pets: 2 } }); step(a); step(b);
  put(a, "club.json", { xp: 9, catXp: 1, stats: { pets: 3 } });
  put(b, "club.json", { xp: 7, catXp: 4, stats: { pets: 3, sips: 1 } });
  step(a); step(b); step(a);
  assert.deepEqual(get(a, "club.json"), { xp: 11, catXp: 4, stats: { pets: 4, sips: 1 } });
  assert.deepEqual(get(b, "club.json"), get(a, "club.json"));
}

// 2. spending and selling: one device's drop is a negative share, the other's earnings stay; a count at 0 leaves the file
{
  const [a, b] = pair();
  put(a, "wardrobe.json", wardrobe({ beans: 2, owned: {} })); // spent 8, sold the house skin
  put(b, "wardrobe.json", wardrobe({ beans: 14, owned: { house: 1, cat: 1 } })); // earned 4, drew a cat
  step(a); step(b); step(a);
  for (const d of [a, b]) {
    const w = get(d, "wardrobe.json");
    assert.equal(w.beans, 6);
    assert.deepEqual(w.owned, { cat: 1 }, "house sold (zero: gone), cat kept");
  }
}

// 3. the guard: a file the shell rewrote after it was read is left alone, and what the other device sent isn't lost to it
{
  const [a, b] = pair();
  put(b, "wardrobe.json", wardrobe({ beans: 20 })); step(b); // +10 on the other device
  const files = readFiles(a.dir);
  record(a.st, files, a.name, clock++);
  a.st.doc = merge(a.st.doc, server);
  const shell = wardrobe({ beans: 12 }); // the shell earns 2 between the read and the write-back
  put(a, "wardrobe.json", shell);
  assert.equal(apply(a.st, a.dir, files), true, "tells the caller to come back");
  assert.deepEqual(get(a, "wardrobe.json"), shell, "the shell's own write is untouched");
  step(a); // next round reads the new file: 2 earned here, 10 there
  assert.equal(get(a, "wardrobe.json").beans, 22, "the other device's 10 survived the skipped write");
  step(b); assert.equal(get(b, "wardrobe.json").beans, 22);
}

// 4. migration: a v1 vault (whole maps as fields, three counters) turns into v2 counters, once
const v1doc = () => ({
  fields: {
    "wardrobe.json:owned": { v: { house: 1, cat: 3 }, t: 5, d: "laptop" }, "wardrobe.json:tins": { v: 4, t: 5, d: "laptop" },
    "wardrobe.json:gotOn": { v: { cat: "2026-12-05" }, t: 5, d: "laptop" }, "club.json:stats": { v: { pets: 7, odd: "x" }, t: 5, d: "laptop" },
  },
  counters: { "wardrobe.json:beans": { laptop: { n: 30, s: 2 } } },
});
{
  const d = device("laptop", false);
  d.st.doc = v1doc();
  migrate(d.st); const once = structuredClone(d.st.doc);
  assert.deepEqual(sumsOf(once, "wardrobe.json:owned"), { house: 1, cat: 3 });
  assert.equal(total(once, "wardrobe.json:tins"), 4);
  assert.deepEqual(sumsOf(once, "club.json:stats"), { pets: 7 }, "a stat that is not a number is not forced");
  migrate(d.st); migrate(d.st);
  assert.deepEqual(d.st.doc, once, "running it again changes nothing");
  // the laptop's files hold what the vault holds: recording them adds nothing on top of the migration
  put(d, "wardrobe.json", wardrobe({ beans: 30, tins: 4, owned: { house: 1, cat: 3 }, gotOn: { cat: "2026-12-05" } }));
  record(d.st, readFiles(d.dir), d.name, clock++);
  assert.deepEqual(sumsOf(d.st.doc, "wardrobe.json:owned"), { house: 1, cat: 3 });
  assert.equal(total(d.st.doc, "wardrobe.json:tins"), 4);
  assert.equal(total(d.st.doc, "wardrobe.json:beans"), 30);
}
// ...and on two devices that both migrate the same vault: counted once, in either merge order
{
  const a = device("laptop", false), b = device("tablet", false);
  a.st.doc = v1doc(); b.st.doc = v1doc();
  migrate(a.st); migrate(b.st);
  const ab = merge(a.st.doc, b.st.doc);
  assert.deepEqual(ab, merge(b.st.doc, a.st.doc));
  assert.deepEqual(sumsOf(ab, "wardrobe.json:owned"), { house: 1, cat: 3 }, "not doubled");
  assert.equal(total(ab, "wardrobe.json:tins"), 4);
  for (const d of [a, b]) put(d, "wardrobe.json", wardrobe({ beans: 30, tins: 4, owned: { house: 1, cat: 3 } }));
  a.st.doc = b.st.doc = ab; server = ab;
  step(a); step(b);
  assert.deepEqual(get(a, "wardrobe.json").owned, { house: 1, cat: 3 }, "their files agree with the vault: still not doubled");
  assert.equal(get(b, "wardrobe.json").tins, 4);
}

// 5. a v1 phone (the old merge, which knows nothing of map counters or earliest-wins) with a v2 laptop
{
  const v1merge = (a, b) => { // merge.js as it was before v2, verbatim in effect
    const out = { fields: { ...a.fields }, counters: {} };
    for (const k in b.fields) if (!out.fields[k] || b.fields[k].t > out.fields[k].t || (b.fields[k].t === out.fields[k].t && b.fields[k].d > out.fields[k].d)) out.fields[k] = b.fields[k];
    for (const k of new Set([...Object.keys(a.counters), ...Object.keys(b.counters)])) {
      const m = { ...(a.counters[k] || {}) };
      for (const dev in b.counters[k] || {}) if (!(dev in m) || b.counters[k][dev].s > m[dev].s) m[dev] = b.counters[k][dev];
      out.counters[k] = m;
    }
    return out;
  };
  const [a] = pair();
  put(a, "wardrobe.json", wardrobe({ owned: { house: 1, cat: 2 }, gotOn: { cat: "2026-12-05" } })); step(a);
  const phoneOld = { fields: { "prefs.json:cafeTheme": { v: "reef", t: 9e12, d: "phone-1" } }, counters: {} };
  const viaPhone = v1merge(phoneOld, server); // the phone pulls, sets nothing else, pushes back
  assert.deepEqual(sumsOf(viaPhone, "wardrobe.json:owned"), { house: 1, cat: 2 }, "map counters pass through the old merge untouched");
  assert.deepEqual(viaPhone.fields["wardrobe.json:gotOn"], server.fields["wardrobe.json:gotOn"]);
  server = merge(server, viaPhone); // laptop pulls what the phone pushed
  assert.equal(server.fields["prefs.json:cafeTheme"].v, "reef");
  step(a);
  assert.deepEqual(get(a, "wardrobe.json").owned, { house: 1, cat: 2 });
  // the one thing it can break: two concurrent gotOn versions meet in the old merge, whole-field newest wins
  const x = { ...server, fields: { ...server.fields, "wardrobe.json:gotOn": { v: { cat: "2026-12-05", pug: "2026-12-06" }, t: 5e12, d: "tablet" } } };
  const lost = v1merge(server, x).fields["wardrobe.json:gotOn"].v;
  assert.deepEqual(lost, { cat: "2026-12-05", pug: "2026-12-06" }, "newest copy wins whole: an entry only the other copy had would be dropped...");
  put(a, "wardrobe.json", wardrobe({ owned: { house: 1, cat: 2 }, gotOn: { cat: "2026-12-05", fox: "2026-12-07" } }));
  step(a);
  assert.equal(server.fields["wardrobe.json:gotOn"].v.fox, "2026-12-07", "...and a v2 device that still has it in its file puts it back");
}

// 6. earliest wins, per key, whoever wrote last
{
  const a = setField(doc(), "wardrobe.json:gotOn", { x: "2026-12-05", y: "2026-12-09" }, "a", 900);
  const b = setField(doc(), "wardrobe.json:gotOn", { x: "2026-12-03", z: "2026-12-01" }, "b", 100);
  const want = { x: "2026-12-03", y: "2026-12-09", z: "2026-12-01" };
  assert.deepEqual(merge(a, b).fields["wardrobe.json:gotOn"].v, want);
  assert.deepEqual(merge(b, a), merge(a, b), "commutative");
  assert.deepEqual(merge(merge(a, b), a), merge(a, b), "idempotent");
  // through the files: a later, larger date never replaces an earlier one
  const [d1, d2] = pair();
  put(d1, "wardrobe.json", wardrobe({ gotOn: { x: "2026-12-05" } })); step(d1); step(d2);
  put(d2, "wardrobe.json", wardrobe({ gotOn: { x: "2026-12-04" } })); step(d2); step(d1);
  assert.equal(get(d1, "wardrobe.json").gotOn.x, "2026-12-04");
  put(d1, "wardrobe.json", wardrobe({ gotOn: { x: "2026-12-20" } })); step(d1); step(d2);
  assert.equal(get(d2, "wardrobe.json").gotOn.x, "2026-12-04");
}

// 6b. months is a count: openings on both devices add up; lists that only grow keep both sides' entries;
// Counter.qml's marks keep the highest instead of adding up
{
  const [a, b] = pair();
  put(a, "club.json", { stats: { cLevel: 3, pets: 1 }, furniture: ["sofa"] }); step(a); step(b);
  put(a, "wardrobe.json", wardrobe({ months: { "2026-12": 2 }, worn: ["house", "cat"], accs: ["hat"] }));
  put(b, "wardrobe.json", wardrobe({ months: { "2026-12": 3 }, worn: ["house", "pug"], accs: ["bow"] }));
  put(a, "club.json", { stats: { cLevel: 4, pets: 2 }, furniture: ["sofa", "lamp"] });
  put(b, "club.json", { stats: { cLevel: 5, pets: 2 }, furniture: ["sofa", "rug"] });
  step(a); step(b); step(a); step(b); step(a);
  for (const d of [a, b]) {
    const w = get(d, "wardrobe.json"), c = get(d, "club.json");
    assert.deepEqual(w.months, { "2026-12": 5 });
    assert.deepEqual(w.worn, ["cat", "house", "pug"]);
    assert.deepEqual(w.accs, ["bow", "hat"]);
    assert.deepEqual(c.furniture, ["lamp", "rug", "sofa"]);
    assert.deepEqual(c.stats, { cLevel: 5, pets: 3 });
  }
}

// 6c. a fresh install joining a vault takes the vault's copy: its starter beans and tins are not added on top,
// and what it had is kept beside it
{
  const [a] = pair();
  put(a, "wardrobe.json", wardrobe({ beans: 50, tins: 7 })); step(a);
  const n = device("new"), starter = wardrobe({ beans: 0, tins: 3, earned: 0 });
  put(n, "wardrobe.json", starter);
  n.st.doc = structuredClone(server); // cycle() pulls before a new device records anything
  step(n); step(a);
  for (const d of [a, n]) assert.deepEqual([get(d, "wardrobe.json").beans, get(d, "wardrobe.json").tins], [50, 7]);
  assert.deepEqual(get(n, "wardrobe.json.before-sync"), starter);
  put(n, "wardrobe.json", wardrobe({ beans: 55, tins: 7 })); step(n); step(a);
  assert.equal(get(a, "wardrobe.json").beans, 55, "from then on it counts");
}

// 7. zero and negative: dropped from maps, clamped in scalars
{
  const d = device("laptop");
  d.st.doc = { fields: {}, counters: {
    "wardrobe.json:owned": { laptop: { n: { a: 1, b: 2, c: 0 }, s: 1 }, tablet: { n: { a: -1, b: -3 }, s: 1 } }, // both sold "a" and "b"
    "wardrobe.json:beans": { laptop: { n: -5, s: 1 } }, "wardrobe.json:tins": { laptop: { n: 0, s: 1 } },
  } };
  put(d, "wardrobe.json", { owned: { stale: 1 }, beans: 9, equipped: "house" });
  apply(d.st, d.dir, readFiles(d.dir));
  const w = get(d, "wardrobe.json");
  assert.deepEqual(w.owned, {}, "a is 0, b is -1, c is 0: none kept");
  assert.equal(w.beans, 0);
  assert.equal(w.tins, 0);
}

// 8. a full save stays under 200 KB sealed: every skin owned, a quarter shiny, a day recorded for each
{
  const ids = Object.keys(new Function(fs.readFileSync(new URL("../modules/bar/Skins.js", import.meta.url), "utf8").replace(/^\.pragma.*$/m, "") + ";return byId")()); // the real 9,217 ids
  const f = { beans: 123456, tins: 9, opened: 5000, earned: 999999, owned: {}, shinies: {}, kinds: { streak: 3, halloween: 2 }, gotOn: {}, months: { "2026-12": 40 }, worn: ids };
  ids.forEach((id, i) => { f.owned[id] = 1 + (i % 4); f.gotOn[id] = `2026-12-0${1 + (i % 9)}`; if (i % 4 === 0) f.shinies[id] = 1; });
  const a = device("laptop"), b = device("tablet");
  put(a, "wardrobe.json", f); step(a);
  b.st.doc = structuredClone(server); // the second device holds a share too
  put(b, "wardrobe.json", { ...f, owned: Object.fromEntries(ids.map(id => [id, f.owned[id] + 1])) }); step(b);
  const size = seal(k.key, server).length;
  console.log(`full save sealed: ${size} bytes`);
  assert.ok(size < 200_000);
}

// 9. the phone's bridge (android/tools/cat-bridge.js) reads a v2 doc as the laptop writes it to its files
{
  const src = f => fs.readFileSync(new URL(f, import.meta.url), "utf8").replace(/^\.pragma.*$/m, "");
  const wrap = (f, names) => `(function () {${src(f)}\nreturn { ${names} };})()`;
  const names = f => [...src(f).matchAll(/^(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]).join(", ");
  const [S, C, G] = ["../modules/bar/Skins.js", "../services/Club.js", "./merge.js"].map(f => wrap(f, names(f)));
  const phone = new Function(`const M = {}, S = ${S}, C = ${C}, Merge = ${G};${src("../../android/tools/cat-bridge.js")}\nreturn { fileOf, clubView, S };`)();
  const [one, two] = phone.S.list.map(s => s.id);
  const a = device("laptop"), b = device("tablet");
  put(a, "club.json", { xp: 500, catXp: 40, stats: { pets: 3, cRenown: 7 }, told: [], themes: [], letters: [], furniture: [], shelf: [], stars: 0, regulars: {}, gifts: {}, found: {} });
  put(a, "wardrobe.json", { beans: 10, tins: 1, opened: 2, earned: 9, owned: { [one]: 1 }, shinies: {}, kinds: {}, months: {}, gotOn: {}, worn: [], accs: [], equipped: one });
  step(a); step(b);
  put(b, "wardrobe.json", { ...get(b, "wardrobe.json"), owned: { [one]: 2, [two]: 1 } }); step(b); step(a);
  for (const f of ["club.json", "wardrobe.json"]) assert.deepEqual(phone.fileOf(server, f), get(a, f), `the phone's ${f} is the laptop's`);
  const v = JSON.parse(phone.clubView(JSON.stringify(server)));
  assert.equal(v.count, 2);
  assert.deepEqual(Object.fromEntries(v.skins.map(s => [s.id, s.n])), { [one]: 2, [two]: 1 });
}

function sumsOf(d, id) { return Object.fromEntries(Object.entries(sums(d, id)).filter(([, n]) => n)); }
fs.rmSync(tmp, { recursive: true });
console.log("crema sync: all checks pass");
