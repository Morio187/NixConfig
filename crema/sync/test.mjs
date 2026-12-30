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

// paid once: a regular's heart both sides paid while apart (club.json:heartsPaid, "kind:heart:beans") is paid back once
{
  const { bumpMap } = createRequire(import.meta.url)("./merge.js");
  const base = bump(doc(), "wardrobe.json:beans", "laptop", 100);
  const pay = d => bump(bumpMap(JSON.parse(JSON.stringify(base)), "club.json:heartsPaid", d, { "fox:1:50": 1 }), "wardrobe.json:beans", d, 50);
  const a = pay("laptop"), b = bumpMap(pay("phone-1"), "club.json:heartsPaid", "phone-1", { "owl:1:50": 1 });
  const both = merge(a, b);
  assert.equal(total(both, "wardrobe.json:beans"), 150 + 0, "the fox's heart paid on both sides is paid once"); // the owl's paid once, beans not bumped here
  assert.deepEqual(merge(b, a), both, "commutative");
  assert.deepEqual(merge(both, both), both, "idempotent");
  assert.deepEqual(merge(merge(both, a), b), both, "old copies change nothing");
  assert.equal(total(merge(a, base), "wardrobe.json:beans"), 150, "one side alone keeps its heart");
  const third = bump(bumpMap(JSON.parse(JSON.stringify(base)), "club.json:heartsPaid", "phone-2", { "fox:1:50": 1 }), "wardrobe.json:beans", "phone-2", 50);
  assert.equal(total(merge(both, third), "wardrobe.json:beans"), 150, "three sides: still once");
}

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
// a file's plain fields in the doc, as the phone reads them (cat-bridge.js fileOf)
const fieldsOf = (d, f) => Object.fromEntries(Object.entries(d.fields).filter(([id]) => id.startsWith(f + ":")).map(([id, e]) => [id.slice(f.length + 1), e.v]));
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
  put(a, "badges.json", { poured: 101, streak: 2, best: 4, lastDay: "2026-12-26", rollback: false, told: ["poured", "regular"] });
  fs.writeFileSync(path.join(a.dir, "loyalty"), "23");
  step(a); step(b);
  put(b, "wardrobe.json", { ...get(b, "wardrobe.json"), owned: { [one]: 2, [two]: 1 } }); step(b); step(a);
  for (const f of ["club.json", "wardrobe.json"]) assert.deepEqual(phone.fileOf(server, f), get(a, f), `the phone's ${f} is the laptop's`);
  const v = JSON.parse(phone.clubView(JSON.stringify(server)));
  assert.equal(v.count, 2);
  assert.deepEqual(Object.fromEntries(v.skins.map(s => [s.id, s.n])), { [one]: 2, [two]: 1 });
  assert.deepEqual({ ...v.card, badges: v.card.badges.map(x => x.got) }, { stamps: 23, on: 3, full: 2, badges: [true, true, false] },
    "the phone's loyalty card: 3 on the card in hand, 2 full ones; regular stays earned though best is 4 (told)");
}

// the badges and the loyalty card (Live.qml): the laptop's own, to the doc for the phone; a new laptop takes them from
// the vault; an older version, which knows neither file, keeps them through its merges
{
  server = doc();
  const a = device("laptop");
  put(a, "badges.json", { poured: 120, streak: 3, best: 9, lastDay: "2026-12-26", rollback: false, told: ["poured", "regular"] });
  fs.writeFileSync(path.join(a.dir, "loyalty"), "17");
  step(a);
  const { poured, ...rest } = get(a, "badges.json");
  assert.deepEqual(fieldsOf(server, "badges.json"), rest);
  assert.equal(total(server, "badges.json:poured"), 120, "cups poured add up like beans");
  assert.equal(total(server, "loyalty:stamps"), 17);
  fs.writeFileSync(path.join(a.dir, "loyalty"), "18"); step(a);
  assert.equal(total(server, "loyalty:stamps"), 18, "a new stamp goes up");
  const b = device("laptop2");
  put(b, "badges.json", { poured: 0, streak: 1, best: 1, lastDay: "2026-12-27", rollback: false, told: [] }); fs.writeFileSync(path.join(b.dir, "loyalty"), "0");
  step(b);
  assert.equal(fs.readFileSync(path.join(b.dir, "loyalty"), "utf8"), "18", "a new laptop's card is the vault's, as plain text");
  fs.writeFileSync(path.join(b.dir, "loyalty"), "19"); step(b); step(a);
  assert.equal(fs.readFileSync(path.join(a.dir, "loyalty"), "utf8"), "19", "a stamp on either laptop reaches the other");
  assert.equal(get(b, "badges.json").poured, 120);
  const old = merge(doc(), server); for (const id of Object.keys(old.fields)) if (/^(badges\.json|loyalty):/.test(id)) delete old.fields[id];
  for (const id of Object.keys(old.counters)) if (/^(badges\.json|loyalty):/.test(id)) delete old.counters[id];
  setField(old, "prefs.json:look", "reef", "old-phone", clock++);
  const both = merge(server, old);
  assert.equal(total(both, "loyalty:stamps"), 19, "an older version's doc leaves them be");
  assert.deepEqual(fieldsOf(both, "badges.json").told, ["poured", "regular"], "badges told only grow: the newer laptop's best 1 can't take them back");
}

// 10. the counter (Counter.qml, counter.json) is one café on every device. Its totals add up, its purchases are
// joined, and the clock the laptop's staff pay from (paidAt, the line, the bank...) is each device's own: the phone
// only serves by hand, so the idle pay can't run twice or be moved by it
{
  const cafe = (o = {}) => ({ lv: { sign: 1 }, gens: { apprentice: 1 }, line: [{ id: 7, kind: "fox" }], arriveAt: 1000, apprAt: 900, paidAt: 5000, next: 8,
    served: 10, byHand: 10, perfect: 2, earned: 100, bank: 0.5, renown: 1, starWeek: -1, stars: 0, photos: [], stock: {}, decor: {}, decorOwned: [],
    perks: ["p1"], tree: 2, manager: true, taught: 0, headAt: 0, bakedDay: "", ...o });
  const counter = d => get(d, "counter.json");
  const beans = d => get(d, "wardrobe.json").beans;
  // the phone serves a drink by hand: its own shares of the totals and of the beans, on its copy of the doc
  const phoneServes = (d, n, pay) => {
    for (const [k, v] of [["served", n], ["byHand", n], ["earned", n * pay]]) bump(d, `counter.json:${k}`, "phone", v);
    bump(d, "wardrobe.json:beans", "phone", n * pay); bump(d, "wardrobe.json:earned", "phone", n * pay);
    return d;
  };
  const laptopServes = (d, n, pay) => {
    const c = counter(d), w = get(d, "wardrobe.json");
    put(d, "counter.json", { ...c, served: c.served + n, byHand: c.byHand + n, earned: c.earned + n * pay });
    put(d, "wardrobe.json", { ...w, beans: w.beans + n * pay, earned: w.earned + n * pay });
  };

  // a. both offline and both serving: every drink counts once, every bean once; the laptop's clock stays its own
  {
    server = doc();
    const a = device("laptop");
    put(a, "wardrobe.json", wardrobe()); put(a, "counter.json", cafe()); step(a);
    let phone = phoneServes(merge(doc(), server), 2, 10); // the phone pulled, then went offline
    laptopServes(a, 3, 10); step(a);
    server = merge(server, phone); step(a);
    assert.deepEqual([counter(a).served, counter(a).byHand, counter(a).earned], [15, 15, 150], "3 by the laptop and 2 by the phone");
    assert.equal(beans(a), 10 + 30 + 20, "each drink paid once");
    assert.deepEqual([counter(a).paidAt, counter(a).arriveAt, counter(a).bank, counter(a).line], [5000, 1000, 0.5, [{ id: 7, kind: "fox" }]], "the laptop's clock and line are its own");
    step(a); step(a);
    assert.deepEqual([counter(a).served, beans(a)], [15, 60], "and stay so, round after round");
  }

  // b. two laptops offline buy the same perk and a kitchen hire each: the perk is had once (the renown points are
  // worked out from the perks had, K.perkPoints, so it is paid once); two hires are two hires, each paid
  {
    server = doc();
    const a = device("laptop"), b = device("laptop2");
    put(a, "wardrobe.json", wardrobe({ beans: 200 })); put(a, "counter.json", cafe()); step(a);
    put(b, "counter.json", {}); step(b); // a fresh laptop: the vault's café goes over its empty file
    assert.deepEqual([counter(b).served, counter(b).perks, counter(b).gens], [10, ["p1"], { apprentice: 1 }]);
    for (const d of [a, b]) {
      put(d, "counter.json", { ...counter(d), perks: [...counter(d).perks, "p2"], gens: { apprentice: 2 } });
      put(d, "wardrobe.json", { ...get(d, "wardrobe.json"), beans: beans(d) - 50 });
      step(d); // offline in turn: each meets the vault only after the other bought
    }
    step(a); step(b);
    for (const d of [a, b]) {
      assert.deepEqual(counter(d).perks, ["p1", "p2"], "the perk both bought is had once");
      assert.deepEqual(counter(d).gens, { apprentice: 3 }, "both hires stay");
      assert.equal(counter(d).renown, 1, "renown isn't spent on perks: their points are worked out from it");
      assert.equal(beans(d), 100, "each hire paid once, by its laptop");
    }
  }

  // c. the laptop asleep for 8 hours while the phone plays: the phone's drinks add up, and when the laptop wakes it
  // pays its staff's 8 hours from its own paidAt, which nothing the phone sent has moved
  {
    server = doc();
    const a = device("laptop");
    put(a, "wardrobe.json", wardrobe()); put(a, "counter.json", cafe()); step(a);
    phoneServes(server, 40, 12);
    setField(server, "counter.json:paidAt", 9e12, "phone", clock++); // even a phone that wrote it moves nothing
    setField(server, "counter.json:line", [], "phone", clock++);
    step(a);
    assert.deepEqual([counter(a).paidAt, counter(a).line.length, counter(a).served, beans(a)], [5000, 1, 50, 10 + 480]);
    const woke = 5000 + 8 * 3600_000, idle = 960; // what Counter.qml run() would add for 8 hours of staff
    put(a, "counter.json", { ...counter(a), paidAt: woke, served: counter(a).served + 30, earned: counter(a).earned + idle });
    put(a, "wardrobe.json", { ...get(a, "wardrobe.json"), beans: beans(a) + idle });
    step(a); step(a);
    assert.deepEqual([counter(a).paidAt, counter(a).served, counter(a).earned, beans(a)], [woke, 80, 100 + 480 + idle, 10 + 480 + idle]);
    assert.ok(!Object.keys(server.fields).concat(Object.keys(server.counters)).some(id => /^counter\.json:(paidAt|arriveAt|apprAt|headAt|line|next|bank|stock|bakedDay)$/.test(id) && server.fields[id]?.d !== "phone"),
      "the laptop's clock never goes into the doc");
  }

  // d. an old laptop or phone, which knows no counter.json, merges the doc: the café comes through whole
  {
    server = doc();
    const a = device("laptop");
    put(a, "wardrobe.json", wardrobe()); put(a, "counter.json", cafe({ photos: [{ kind: "fox", at: 3 }] })); step(a);
    const old = merge(doc(), server);
    for (const k of ["fields", "counters"]) for (const id of Object.keys(old[k])) if (id.startsWith("counter.json:")) delete old[k][id];
    setField(old, "prefs.json:look", "reef", "old", clock++);
    for (const both of [merge(server, old), merge(old, server)]) {
      assert.equal(total(both, "counter.json:served"), 10);
      assert.deepEqual(both.fields["counter.json:perks"].v, ["p1"]);
    }
    server = merge(server, old); step(a);
    assert.deepEqual([counter(a).served, counter(a).photos, beans(a)], [10, [{ kind: "fox", at: 3 }], 10]);
  }

  // f. the shell takes in what sync wrote as the change from what it last wrote (Counter.qml take, Counter.js synced):
  // what it served but has not written yet stays, and its clock is never read back
  {
    const src = fs.readFileSync(new URL("../services/Counter.js", import.meta.url), "utf8").replace(/^\.pragma.*$/m, "");
    const K = new Function(`${src}\nreturn { synced, diskOf };`)();
    const mem = cafe({ served: 12, earned: 120, paidAt: 7000 }), disk = K.diskOf(cafe()); // 2 served since the last write
    const j = { ...cafe(), served: 15, earned: 150, perks: ["p1", "p2"], paidAt: 1 }; // sync: the phone's 5, a perk
    const c = K.synced(disk, j);
    for (const k in c.add) mem[k] += c.add[k];
    Object.assign(mem, c.set);
    assert.deepEqual([mem.served, mem.earned, mem.perks, mem.paidAt], [17, 170, ["p1", "p2"], 7000]);
    assert.deepEqual(K.synced(K.diskOf(mem), mem), { add: {}, set: {} }, "its own write changes nothing");
  }

  // g. an existing laptop café's first sync: its totals and perks go up once, nothing is reset or doubled, and the
  // phone reads the same totals
  {
    server = doc();
    const a = device("laptop");
    put(a, "wardrobe.json", wardrobe()); put(a, "counter.json", cafe({ served: 4000, byHand: 900, earned: 123456.5, perks: ["p1", "p3"] }));
    const before = counter(a);
    step(a); step(a); step(a);
    assert.deepEqual(counter(a), before, "the laptop's file is as it was");
    assert.deepEqual([total(server, "counter.json:served"), total(server, "counter.json:earned"), server.fields["counter.json:perks"].v], [4000, 123456.5, ["p1", "p3"]]);
  }

  // h. the shell stopped (or crashed) after sync wrote counter.json and before it wrote its own: on the next start it
  // reads the file as sync left it, its clock in it untouched, and nothing comes twice or goes missing
  {
    server = doc();
    const a = device("laptop");
    put(a, "wardrobe.json", wardrobe()); put(a, "counter.json", cafe()); step(a);
    phoneServes(server, 5, 10); step(a); // sync wrote the phone's 5 while the shell was down
    const c = counter(a);
    assert.deepEqual([c.served, c.paidAt, c.bank, c.line.length, beans(a)], [15, 5000, 0.5, 1, 60]);
    put(a, "counter.json", { ...c, paidAt: 5000 + 600_000, served: c.served + 6, earned: c.earned + 60 }); // started: 10 min of staff caught up
    put(a, "wardrobe.json", { ...get(a, "wardrobe.json"), beans: beans(a) + 60 });
    step(a); step(a);
    assert.deepEqual([counter(a).served, counter(a).earned, beans(a), total(server, "counter.json:served")], [21, 210, 120, 21]);
  }

  // i. a new café on the laptop while the phone served offline: the staff and upgrades go, renown grows, and the
  // phone's drinks still count; the old café's staff don't come back
  {
    server = doc();
    const a = device("laptop");
    put(a, "wardrobe.json", wardrobe()); put(a, "counter.json", cafe({ lv: { sign: 3, queue: 1 }, gens: { apprentice: 2, grinder: 4 }, taught: 30 })); step(a);
    const phone = phoneServes(merge(doc(), server), 5, 10);
    put(a, "counter.json", { ...counter(a), lv: {}, gens: { apprentice: 1 }, taught: 0, renown: 3 }); step(a); // Counter.qml newCafe, old friends
    server = merge(server, phone); step(a); step(a);
    const c = counter(a);
    assert.deepEqual([c.lv, c.gens, c.taught, c.renown, c.served, c.earned, beans(a)], [{}, { apprentice: 1 }, 0, 3, 15, 150, 60]);
  }

  // e. the famous guests' photos are joined, not one side's list over the other's
  {
    server = doc();
    const a = device("laptop"), b = device("laptop2");
    put(a, "counter.json", cafe()); step(a); put(b, "counter.json", {}); step(b);
    put(a, "counter.json", { ...counter(a), photos: [{ kind: "fox", at: 3 }] }); step(a);
    put(b, "counter.json", { ...counter(b), photos: [{ kind: "owl", at: 4 }] }); step(b); step(a);
    assert.deepEqual(counter(a).photos, [{ kind: "fox", at: 3 }, { kind: "owl", at: 4 }]);
  }
}

// 11. text to and from the phone (services/Send.js, send.json): each side writes its own two fields only, so texts sent at
// the same moment both arrive, a stale file the shell saves can't undo the phone's, and a taken text leaves the state
{
  server = doc();
  const a = device("laptop"), F = id => server.fields[`send.json:${id}`]?.v;
  const phone = (id, v) => { server = setField(structuredClone(server), `send.json:${id}`, v, "phone", clock++); };
  phone("fromPhone", [{ t: 5, text: "before the laptop had the file" }]);
  step(a);
  assert.equal(fs.existsSync(path.join(a.dir, "send.json")), false, "switched off: no file, nothing taken");
  put(a, "send.json", { fromLaptop: [], fromPhone: [], gotLaptop: 0, gotPhone: 0 }); step(a);
  assert.equal(get(a, "send.json").fromPhone[0].t, 5);
  const stale = get(a, "send.json");
  phone("fromPhone", [{ t: 5, text: "x" }, { t: 6, text: "y" }]); // the phone sends while the laptop does
  put(a, "send.json", { ...stale, fromLaptop: [{ t: 9, text: "from here" }], gotLaptop: 5 }); step(a);
  assert.deepEqual([F("fromPhone").length, F("fromLaptop").length, F("gotLaptop")], [2, 1, 5]);
  assert.equal(get(a, "send.json").fromPhone.length, 2);
  phone("fromPhone", [{ t: 6, text: "y" }]); phone("gotPhone", 9); step(a); // both took: both drop
  assert.deepEqual([get(a, "send.json").fromPhone.length, get(a, "send.json").gotPhone], [1, 9]);
  put(a, "send.json", { ...get(a, "send.json"), fromLaptop: [], gotLaptop: 6 }); step(a);
  phone("fromPhone", []); step(a);
  assert.equal(JSON.stringify(server).includes("from here"), false, "a taken text is gone from the state");
}

function sumsOf(d, id) { return Object.fromEntries(Object.entries(sums(d, id)).filter(([, n]) => n)); }
fs.rmSync(tmp, { recursive: true });
console.log("crema sync: all checks pass");
