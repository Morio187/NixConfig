// crema sync: one Durable Object per vault holds an end-to-end encrypted state blob.
// The server never sees keys or plaintext: it checks a write token, orders versions and tells
// connected devices when a new version lands. Clients merge (merge.js) and seal (seal.mjs).
//
//   GET  /v1/<vault>/state            -> {version, blob}
//   PUT  /v1/<vault>/state  If-Match: <version>, body = sealed blob
//        -> 200 {version} | 409 {version, blob} (merge with it, then retry)
//   GET  /v1/<vault>/ws     (WebSocket) -> server sends {"version": n} on every change
// Every request carries "Authorization: Bearer <token>"; the first write claims the vault.

const MAX = 1 << 20; // a sealed state blob; wallpapers and other big files don't go through here

export default {
  async fetch(req, env) {
    const m = new URL(req.url).pathname.match(/^\/v1\/([0-9a-f]{64})\/(state|ws)$/);
    if (!m) return new Response("not found", { status: 404 });
    return env.VAULT.get(env.VAULT.idFromName(m[1])).fetch(req);
  },
};

export class Vault {
  constructor(ctx) {
    this.ctx = ctx;
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v)");
  }

  get(k) {
    return this.sql.exec("SELECT v FROM kv WHERE k = ?", k).toArray()[0]?.v ?? null;
  }

  set(k, v) {
    this.sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)", k, v);
  }

  async fetch(req) {
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
    if (token.length < 32) return new Response("token required", { status: 401 });
    const auth = await sha256(token);
    const owner = this.get("owner");
    if (owner !== null && owner !== auth) return new Response("forbidden", { status: 403 });

    if (new URL(req.url).pathname.endsWith("/ws")) {
      if (owner === null) return new Response("empty vault", { status: 404 });
      if (req.headers.get("upgrade") !== "websocket") return new Response("upgrade required", { status: 426 });
      const [client, server] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(server); // hibernates between messages: no cost while idle
      return new Response(null, { status: 101, webSocket: client });
    }

    const version = this.get("version") ?? 0;
    if (req.method === "GET") return json({ version, blob: this.get("blob") });
    if (req.method !== "PUT") return new Response("method not allowed", { status: 405 });

    const body = await req.text();
    if (body.length === 0 || body.length > MAX) return new Response("bad size", { status: 413 });
    if (Number(req.headers.get("if-match")) !== version) return json({ version, blob: this.get("blob") }, 409);
    // SQLite-backed Durable Objects run one request at a time, so read-check-write here cannot race
    if (owner === null) this.set("owner", auth);
    this.set("blob", body);
    this.set("version", version + 1);
    for (const ws of this.ctx.getWebSockets()) ws.send(JSON.stringify({ version: version + 1 }));
    return json({ version: version + 1 });
  }

  webSocketMessage() {} // devices only listen
}

async function sha256(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join("");
}

function json(o, status = 200) {
  return new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
}
