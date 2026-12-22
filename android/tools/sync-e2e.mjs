// The phone sync's live check, the laptop's side played by this script with a fresh random test vault (never the
// user's key): node android/tools/sync-e2e.mjs <step> [arg]
//   new            make a test secret (in /tmp) and print the phone's pairing code
//   set <look>     the "laptop" sets prefs.json:cafeTheme, merging with what is there (If-Match, retry on 409)
//   get            print the vault's version and cafeTheme
import fs from "node:fs";
import { keys, seal, open } from "../../crema/sync/seal.mjs";
import merge from "../../crema/sync/merge.js";
const BASE = "https://crema-sync.crema7k3q.workers.dev";
const F = "/tmp/crema-sync-e2e.secret";
const [step, arg] = process.argv.slice(2);
if (step === "new") {
    const s = crypto.getRandomValues(Buffer.alloc(32));
    fs.writeFileSync(F, s.toString("base64"), { mode: 0o600 });
    console.log(JSON.stringify({ u: BASE, s: s.toString("base64") }));
    process.exit(0);
}
const k = keys(Buffer.from(fs.readFileSync(F, "utf8"), "base64"));
const url = `${BASE}/v1/${k.vault}/state`, auth = { authorization: `Bearer ${k.token}` };
const get = async () => (await fetch(url, { headers: auth })).json();
let st = await get();
if (step === "get") {
    const doc = st.blob ? open(k.key, st.blob) : null;
    console.log(JSON.stringify({ version: st.version, cafeTheme: doc?.fields["prefs.json:cafeTheme"] ?? null }));
} else if (step === "set") {
    for (let i = 0; i < 4; i++) {
        const doc = merge.setField(st.blob ? open(k.key, st.blob) : { fields: {}, counters: {} }, "prefs.json:cafeTheme", arg, "laptop-test", Date.now());
        const r = await fetch(url, { method: "PUT", headers: { ...auth, "if-match": String(st.version) }, body: seal(k.key, doc) });
        const o = await r.json();
        if (r.status === 200) { console.log(JSON.stringify({ set: arg, version: o.version, at: Date.now() })); break; }
        st = o;
    }
}
