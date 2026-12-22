// crema sync on the laptop: keeps the café club, the cat's wardrobe and the prefs in step with the phone
// through the crema-sync Worker. Everything is sealed here before it leaves (seal.mjs); merge.js settles
// what both sides changed. Each top-level key of a file is one field (newest write wins); beans and xp are
// counters, so what both devices earn adds up.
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

const { merge, setField, setTotal, total } = createRequire(import.meta.url)("./merge.js");
const BASE = process.env.CREMA_SYNC_URL ?? "https://crema-sync.crema7k3q.workers.dev";
const KEY = process.env.CREMA_SYNC_KEY ?? path.join(os.homedir(), ".config/crema/sync.key");
// the shell's state folder: Quickshell names it after the md5 of the shell's path
const SHELL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../shell.qml");
const DIR = process.env.CREMA_SYNC_DIR ?? path.join(os.homedir(), ".local/state/quickshell/by-shell", createHash("md5").update(SHELL).digest("hex"));
const STATE = path.join(DIR, "sync-state.json");
const FILES = ["club.json", "wardrobe.json", "prefs.json"];
const COUNTERS = { "club.json": ["xp", "catXp"], "wardrobe.json": ["beans"] };
const DEVICE = os.hostname();
const GAP = 120_000; // at most one upload per 2 minutes: the wardrobe writes every minute

if (process.argv[2] === "pair") {
  fs.mkdirSync(path.dirname(KEY), { recursive: true });
  if (!fs.existsSync(KEY)) fs.writeFileSync(KEY, randomBytes(32).toString("base64") + "\n", { mode: 0o600, flag: "wx" });
  const s = fs.readFileSync(KEY, "utf8").trim();
  execFileSync("qrencode", ["-t", "ansiutf8", JSON.stringify({ u: BASE, s })], { stdio: ["ignore", "inherit", "inherit"] });
  console.log("Scan this with crema on the phone. Anyone with this code can read and change your crema state.");
  process.exit(0);
}

const k = keys(Buffer.from(fs.readFileSync(KEY, "utf8").trim(), "base64"));
const VAULT = `${BASE}/v1/${k.vault}`;
const auth = { authorization: `Bearer ${k.token}` };
let st = { version: 0, dirty: false, doc: { fields: {}, counters: {} } };
try { st = JSON.parse(fs.readFileSync(STATE, "utf8")); } catch {}
let lastPush = 0;

// each file as text and JSON; null while it is missing or half-written (the next round picks it up)
function readFiles() {
  const out = {};
  for (const f of FILES) {
    try { const text = fs.readFileSync(path.join(DIR, f), "utf8"); out[f] = { text, json: JSON.parse(text) }; } catch { out[f] = null; }
  }
  return out;
}

// what changed in the files since they were last put in step: after apply() a file matches the doc,
// so any difference here is the shell's own doing
function record(files) {
  const now = Date.now();
  for (const f of FILES) {
    for (const [key, v] of Object.entries(files[f]?.json ?? {})) {
      const id = `${f}:${key}`;
      if (COUNTERS[f]?.includes(key)) { if (typeof v === "number") setTotal(st.doc, id, DEVICE, v); }
      else if (!isDeepStrictEqual(st.doc.fields[id]?.v, v)) setField(st.doc, id, v, DEVICE, now);
    }
  }
}

// write the doc's values back into the files; a file the shell rewrote since `files` was read is left
// for the next round, so nothing it just wrote is lost
function apply(files) {
  let again = false;
  for (const f of FILES) {
    if (!files[f]) continue;
    const j = structuredClone(files[f].json);
    let changed = false;
    for (const id of [...Object.keys(st.doc.fields), ...Object.keys(st.doc.counters)]) {
      if (!id.startsWith(f + ":")) continue;
      const key = id.slice(f.length + 1), v = id in st.doc.counters ? total(st.doc, id) : st.doc.fields[id].v;
      if (!isDeepStrictEqual(j[key], v)) { j[key] = v; changed = true; }
    }
    if (!changed) continue;
    const p = path.join(DIR, f);
    if (fs.readFileSync(p, "utf8") !== files[f].text) { again = true; continue; }
    fs.writeFileSync(p + ".sync", JSON.stringify(j, null, 2));
    fs.renameSync(p + ".sync", p); // the shell watches the file and reloads it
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
  const files = readFiles();
  const before = JSON.stringify(st.doc);
  record(files);
  let dirty = st.dirty || JSON.stringify(st.doc) !== before;
  if (pull) dirty = absorb(await call("GET")) || dirty;
  if (apply(files)) soon(false, 5_000);
  for (let i = 0; dirty && i < 5; i++) {
    const r = await call("PUT", seal(k.key, st.doc), st.version);
    if (r.status === 200) { st.version = r.version; dirty = false; lastPush = Date.now(); }
    else { dirty = absorb(r); apply(files); } // someone wrote first: merge with theirs, try again
  }
  st.dirty = dirty;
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

fs.watch(DIR, (_, name) => { if (FILES.includes(name)) soon(false, Math.max(10_000, lastPush + GAP - Date.now())); });
setInterval(() => soon(true, 0), 15 * 60_000); // in case a ping was missed
soon(true, 0);
listen();
console.log(`crema-sync: ${DIR} <-> ${BASE} as ${DEVICE}`);
