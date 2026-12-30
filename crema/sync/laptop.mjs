// crema sync on the laptop: keeps the café club, the cat's wardrobe, the prefs, the badges and the loyalty card in step with the phone
// through the crema-sync Worker. Everything is sealed here before it leaves (seal.mjs); merge.js settles
// what both sides changed. Each top-level key of a file is one field (newest write wins), except:
//   COUNTERS  numbers that only the devices' own changes move (beans, xp...): what both earn adds up
//   MAPS      maps of numbers (owned skins, stats): one counter per map, a count per key, so each key adds up
//             (MARKS, stats the shell sets rather than counts, keep the highest instead)
//   LOCAL     keys each device keeps to itself (the counter's clock)
//   and the joined fields of merge.js (gotOn, worn, accs...), which keep what both sides have
// A count at 0 or below is gone from the file; a negative number is written as 0.
//   node laptop.mjs pair   make the pairing key (once) and show it as a QR code for the phone
//   node laptop.mjs        run (the crema-sync user service does this)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash, randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { keys, seal, open } from "./seal.mjs";

const { merge, setField, bump, total, joined, join, bumpMap, sums, totals } = createRequire(import.meta.url)("./merge.js");
const BASE = process.env.CREMA_SYNC_URL ?? "https://crema-sync.crema7k3q.workers.dev";
const KEY = process.env.CREMA_SYNC_KEY ?? path.join(os.homedir(), ".config/crema/sync.key");
// the shell's state folder: Quickshell names it after the md5 of the shell's path
const SHELL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../shell.qml");
const DIR = process.env.CREMA_SYNC_DIR ?? path.join(os.homedir(), ".local/state/quickshell/by-shell", createHash("md5").update(SHELL).digest("hex"));
const STATE = path.join(DIR, "sync-state.json");
const FILES = ["club.json", "wardrobe.json", "prefs.json", "badges.json", "loyalty", "counter.json", "send.json"];
// files that are not JSON: the loyalty card is its stamps as a plain number (Live.qml card); only the laptop stamps,
// so it travels as one field for the phone to show
const TEXT = { loyalty: { read: t => ({ stamps: parseInt(t, 10) || 0 }), write: j => String(j.stamps ?? 0) } };
const COUNTERS = { "club.json": ["xp", "catXp"], "wardrobe.json": ["beans", "tins", "opened", "earned"], "badges.json": ["poured"], loyalty: ["stamps"],
  "counter.json": ["served", "byHand", "perfect", "earned", "stars", "taught", "renown"] };
const MAPS = { "club.json": ["stats", "heartsPaid"], "wardrobe.json": ["owned", "shinies", "kinds", "months"], "counter.json": ["lv", "gens"] };
// each device's own, never in the doc: the counter's clock, line and bank. The staff's idle pay runs from paidAt on the
// laptop alone (the phone serves by hand), so nothing another device sends can move it or pay those hours twice
const LOCAL = { "counter.json": ["line", "arriveAt", "apprAt", "paidAt", "headAt", "next", "bank", "stock", "bakedDay", "starWeek", "tree", "manager"] };
// the phone's side of send.json (services/Send.js): written into the file, never taken from it, so a stale copy the shell
// saves can't undo what the phone sent
const THEIRS = { "send.json": ["fromPhone", "gotPhone"] };
const local = (f, key) => LOCAL[f]?.includes(key);
// shortcut: with two laptops each runs the staff's idle pay for the shared café, so it pays twice; upgrade (one laptop pays) if a second laptop syncs
// shortcut: decor both laptops buy while offline is paid on both (decorOwned joins); upgrade (refund one) if a second laptop syncs
const MARKS = /^c[A-Z]/; // Counter.qml tell(): cServed, cLevel...
const MAIN = process.argv[1] === fileURLToPath(import.meta.url); // not when test.mjs imports the functions below
const DEVICE = os.hostname();
const GAP = 120_000; // at most one upload per 2 minutes: the wardrobe writes every minute

if (MAIN && process.argv[2] === "pair") {
  fs.mkdirSync(path.dirname(KEY), { recursive: true });
  if (!fs.existsSync(KEY)) fs.writeFileSync(KEY, randomBytes(32).toString("base64") + "\n", { mode: 0o600, flag: "wx" });
  const s = fs.readFileSync(KEY, "utf8").trim();
  execFileSync("qrencode", ["-t", "ansiutf8", JSON.stringify({ u: BASE, s })], { stdio: ["ignore", "inherit", "inherit"] });
  console.log("Scan this with crema on the phone. Anyone with this code can read and change your crema state.");
  process.exit(0);
}

const k = MAIN ? keys(Buffer.from(fs.readFileSync(KEY, "utf8").trim(), "base64")) : null;
const VAULT = MAIN ? `${BASE}/v1/${k.vault}` : "";
const auth = MAIN ? { authorization: `Bearer ${k.token}` } : {};
// seen: what each counter's file value was when last put in step (a number, or a map); v2: migrated from v1;
// met: the files that were in step once. Until then a file is a fresh install's: the vault's copy goes over it
let st = { version: 0, dirty: false, doc: { fields: {}, counters: {} }, seen: {}, met: {}, v2: false };
if (MAIN) try { st = { ...st, ...JSON.parse(fs.readFileSync(STATE, "utf8")) }; } catch {}
let lastPush = 0;
const num = v => typeof v === "number" && Number.isFinite(v);
const plain = v => v !== null && typeof v === "object" && !Array.isArray(v);

// each file as text and JSON; null while it is missing or half-written (the next round picks it up)
export function readFiles(dir) {
  const out = {};
  for (const f of FILES) {
    try { const text = fs.readFileSync(path.join(dir, f), "utf8"); out[f] = { text, json: TEXT[f] ? TEXT[f].read(text) : JSON.parse(text) }; } catch { out[f] = null; }
  }
  return out;
}

// a map's counts; its high marks go into the field <id>.max
function split(st, id, v, t, d) {
  const n = {}, max = {};
  for (const [key, x] of Object.entries(v)) if (num(x) && x > 0) (id === "club.json:stats" && MARKS.test(key) ? max : n)[key] = x;
  if (Object.keys(max).length) keep(st, `${id}.max`, max, t, d);
  return n;
}

function keep(st, id, v, t, d) {
  const old = st.doc.fields[id], m = join(id, old ?? { v: Array.isArray(v) ? [] : {}, t: 0, d: "" }, { v, t, d });
  if (!isDeepStrictEqual(old?.v, m.v)) st.doc.fields[id] = m;
}

// v1 kept whole maps as fields and tins/opened/earned as plain fields: each becomes a counter whose starting
// share belongs to the pseudo-device "v1", the same on every device, so migrating on two devices counts once
export function migrate(st) {
  for (const f of FILES) {
    if (st.version) st.met[f] = true; // a v1 device: its files were in step
    for (const key of [...(COUNTERS[f] ?? []), ...(MAPS[f] ?? [])]) {
      const id = `${f}:${key}`, v = st.doc.fields[id]?.v;
      if (st.doc.counters[id]) continue;
      const n = MAPS[f]?.includes(key) ? plain(v) && split(st, id, v, st.doc.fields[id].t, st.doc.fields[id].d) : num(v) && v;
      if (n !== false && n !== undefined) st.doc.counters[id] = { v1: { n, s: 1 } };
    }
  }
}

// what changed in the files since they were last put in step: after apply() a file matches the doc,
// so any difference here is the shell's own doing. A counter moves by what the file changed since `seen`
// (not by how far it is from the doc, which also holds the other devices' share)
export function record(st, files, device, now) {
  for (const f of FILES) {
    if (!st.met[f] && [...Object.keys(st.doc.fields), ...Object.keys(st.doc.counters)].some(id => id.startsWith(f + ":"))) continue;
    for (const [key, v] of Object.entries(files[f]?.json ?? {})) {
      const id = `${f}:${key}`;
      if (local(f, key) || THEIRS[f]?.includes(key)) continue;
      if (COUNTERS[f]?.includes(key)) {
        if (!num(v)) continue;
        const d = v - (st.seen[id] ?? total(st.doc, id));
        if (d) bump(st.doc, id, device, d);
        st.seen[id] = v;
      } else if (MAPS[f]?.includes(key)) {
        if (!plain(v)) continue;
        const cur = split(st, id, v, now, device), seen = st.seen[id] ?? {}, sum = sums(st.doc, id), by = {};
        for (const [c, x] of Object.entries(cur)) { const d = x - (c in seen ? seen[c] : sum[c] ?? 0); if (d) by[c] = d; }
        for (const c in seen) if (!(c in cur) && seen[c]) by[c] = -seen[c]; // left the file: taken off this device's share
        bumpMap(st.doc, id, device, by);
        st.seen[id] = cur;
      } else if (joined(id)) {
        if (plain(v) || Array.isArray(v)) keep(st, id, v, now, device);
      } else if (!isDeepStrictEqual(st.doc.fields[id]?.v, v)) setField(st.doc, id, v, device, now);
    }
  }
}

// write the doc's values back into the files; a file the shell rewrote since `files` was read is left
// for the next round, so nothing it just wrote is lost (and `seen` stays, so that round counts only the shell's change)
export function apply(st, dir, files) {
  let again = false;
  for (const f of FILES) {
    if (!files[f]) continue;
    const j = structuredClone(files[f].json), seen = {};
    let changed = false;
    const put = (key, v) => { if (!isDeepStrictEqual(j[key], v)) { j[key] = v; changed = true; } };
    for (const key of COUNTERS[f] ?? []) if (`${f}:${key}` in st.doc.counters) put(key, seen[`${f}:${key}`] = Math.max(0, total(st.doc, `${f}:${key}`)));
    for (const key of MAPS[f] ?? []) {
      const id = `${f}:${key}`;
      if (id in st.doc.counters) { put(key, totals(st.doc, id)); seen[id] = split(st, id, j[key], 0, ""); }
    }
    for (const [id, x] of Object.entries(st.doc.fields)) {
      const key = id.slice(f.length + 1);
      if (id.startsWith(f + ":") && !id.endsWith(".max") && !local(f, key) && ![...(COUNTERS[f] ?? []), ...(MAPS[f] ?? [])].includes(key)) put(key, x.v);
    }
    if (changed) {
      const p = path.join(dir, f);
      if (fs.readFileSync(p, "utf8") !== files[f].text) { again = true; continue; }
      if (!st.met[f]) fs.copyFileSync(p, p + ".before-sync");
      fs.writeFileSync(p + ".sync", TEXT[f] ? TEXT[f].write(j) : JSON.stringify(j, null, 2));
      fs.renameSync(p + ".sync", p); // the shell watches the file and reloads it
    }
    Object.assign(st.seen, seen);
    st.met[f] = true;
  }
  return again;
}

// take the server's copy in; true when ours still holds something the server lacks
function absorb(r) {
  const remote = r.blob ? open(k.key, r.blob) : { fields: {}, counters: {} };
  st.doc = merge(st.doc, remote);
  st.version = r.version;
  return !isDeepStrictEqual(st.doc, merge(remote, null));
}

async function call(method, body, ifMatch) {
  const headers = ifMatch === undefined ? auth : { ...auth, "if-match": String(ifMatch) };
  const r = await fetch(`${VAULT}/state`, { method, body, headers, signal: AbortSignal.timeout(30_000) });
  if (r.status !== 200 && r.status !== 409) throw new Error(`${method} ${r.status} ${await r.text()}`);
  return { status: r.status, ...(await r.json()) };
}

async function cycle(pull) {
  if (!st.v2) { // once: a v1 device's own state is the vault's; a new device takes the vault's before it says anything
    if (!st.version) absorb(await call("GET"));
    migrate(st);
    st.v2 = st.dirty = pull = true;
  }
  const files = readFiles(DIR);
  const before = JSON.stringify(st.doc);
  record(st, files, DEVICE, Date.now());
  let dirty = st.dirty || JSON.stringify(st.doc) !== before;
  if (pull) dirty = absorb(await call("GET")) || dirty;
  if (apply(st, DIR, files)) soon(false, 5_000);
  st.dirty = dirty;
  save(); // before the push can fail: a restart must know what it already wrote, or it counts that again
  for (let i = 0; dirty && i < 5; i++) {
    const r = await call("PUT", seal(k.key, st.doc), st.version);
    if (r.status === 200) { st.version = r.version; dirty = false; lastPush = Date.now(); }
    else { dirty = absorb(r); apply(st, DIR, files); } // someone wrote first: merge with theirs, try again
  }
  st.dirty = dirty;
  save();
}

function save() {
  fs.writeFileSync(STATE + ".tmp", JSON.stringify(st));
  fs.renameSync(STATE + ".tmp", STATE);
}

let timer = null, due = 0, wantPull = false, queue = Promise.resolve();
function soon(pull, delay) {
  wantPull ||= pull;
  if (timer && due <= Date.now() + delay) return;
  clearTimeout(timer);
  due = Date.now() + delay;
  timer = setTimeout(() => {
    timer = null;
    const p = wantPull;
    wantPull = false;
    queue = queue.then(() => cycle(p)).catch(e => { console.error(`crema-sync: ${e.message}`); soon(true, 60_000); });
  }, delay);
}

// the server pings every device on each new version; on (re)connect, catch up on what was missed
function listen(wait = 1_000) {
  const ws = new WebSocket(`${VAULT.replace(/^http/, "ws")}/ws`, { headers: auth });
  ws.onopen = () => { wait = 1_000; soon(true, 0); };
  ws.onmessage = e => { if (JSON.parse(e.data).version > st.version) soon(true, 0); };
  ws.onclose = () => setTimeout(() => listen(Math.min(wait * 2, 300_000)), wait);
}

if (MAIN) {
  fs.watch(DIR, (_, name) => { if (FILES.includes(name)) soon(false, name === "send.json" ? 1_000 : Math.max(10_000, lastPush + GAP - Date.now())); }); // a text goes at once
  setInterval(() => soon(true, 0), 15 * 60_000); // in case a ping was missed
  soon(true, 0);
  listen();
  console.log(`crema-sync: ${DIR} <-> ${BASE} as ${DEVICE}`);
}
