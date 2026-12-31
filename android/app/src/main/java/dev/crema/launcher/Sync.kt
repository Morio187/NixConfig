package dev.crema.launcher

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.security.KeyStore
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.zip.GZIPInputStream
import java.util.zip.GZIPOutputStream
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.Mac
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

// The phone's end of crema's sync (crema/sync: the laptop's laptop.mjs, the server's worker.js). One 32-byte pairing
// secret, from the laptop's QR code, gives the AES key, the vault id and the write token; the server only ever sees
// sealed blobs. The doc is merged with the laptop's own merge.js (run in the cat's JS sandbox), last writer wins per
// field. The phone writes only what it changes itself: the look (prefs.json:cafeTheme), the cat's skin
// (wardrobe.json:equipped) and what the club's orders change (Tins.kt); it wears what the laptop sets for them, plus the cat's name.
object Sync {
    const val BASE = "https://crema-sync.crema7k3q.workers.dev" // the one place the server is named (the pairing code may give another)
    val WEARS = listOf("prefs.json:cafeTheme", "wardrobe.json:equipped", "club.json:catName")

    private val http = OkHttpClient()
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE)
    private fun docFile(ctx: Context) = File(ctx.filesDir, "sync-doc.json")
    private const val EMPTY = """{"fields":{},"counters":{}}"""

    // ---- the secret: kept wrapped by a key that never leaves the phone's keystore ----
    private fun keystoreKey(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getKey("crema-sync", null) as? SecretKey)?.let { return it }
        return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").apply {
            init(KeyGenParameterSpec.Builder("crema-sync", KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build())
        }.generateKey()
    }
    private fun secret(ctx: Context): ByteArray? {
        val w = prefs(ctx).getString("secret", null) ?: return null
        val b = java.util.Base64.getDecoder().decode(w)
        return Cipher.getInstance("AES/GCM/NoPadding").run {
            init(Cipher.DECRYPT_MODE, keystoreKey(), GCMParameterSpec(128, b, 0, 12))
            doFinal(b, 12, b.size - 12)
        }
    }
    fun paired(ctx: Context) = prefs(ctx).contains("secret")
    // forget the laptop on this phone only: the secret and its bookkeeping go, the doc (the café, the look, the cat) stays.
    // Nothing is sent: the laptop and the server never hear of it
    fun unpair(ctx: Context) { synchronized(file) { prefs(ctx).edit().clear().commit() }; state.intValue++ }

    // ---- what the sync page shows (Settings.kt), all from this phone's own record ----
    val state = androidx.compose.runtime.mutableIntStateOf(0) // goes up when a sync is tried or the pairing changes
    fun synced(ctx: Context) = prefs(ctx).getLong("synced", 0) // the last exchange the server answered; 0 for none yet
    fun failed(ctx: Context) = prefs(ctx).getBoolean("failed", false) // the last try didn't reach the server
    fun waiting(ctx: Context) = prefs(ctx).getBoolean("dirty", false)
    private fun mark(ctx: Context, ok: Boolean) {
        prefs(ctx).edit().apply { if (ok) putLong("synced", System.currentTimeMillis()).putBoolean("failed", false) else putBoolean("failed", true) }.commit()
        state.intValue++
    }
    // the laptop's name: laptop.mjs signs each field it sets with its hostname. The newest field not set by this phone,
    // another phone ("phone-…") or the pseudo-device of the first migration ("v1"); null while the doc has none
    fun laptop(doc: String?, me: String?): String? {
        val f = runCatching { JSONObject(doc ?: return null).getJSONObject("fields") }.getOrNull() ?: return null
        return f.keys().asSequence().mapNotNull { f.optJSONObject(it) }
            .filter { val d = it.optString("d"); d.isNotEmpty() && d != me && d != "v1" && !d.startsWith("phone-") }
            .maxByOrNull { it.optLong("t") }?.getString("d")
    }
    // w: the phone's words for crema's English (Words.of); the English itself where none is given (SyncStatusTest)
    fun ago(ms: Long, now: Long, w: (String) -> String = { it }): String {
        val m = ((now - ms) / 60_000).coerceAtLeast(0)
        return when { m < 1 -> w("just now"); m < 60 -> w("%1\$d min ago").format(m); m < 24 * 60 -> w("%1\$d h ago").format(m / 60)
            m < 48 * 60 -> w("yesterday"); else -> w("%1\$d days ago").format(m / (24 * 60)) }
    }
    fun headline(paired: Boolean, laptop: String?, w: (String) -> String = { it }) =
        if (!paired) w("Not paired") else if (laptop == null) w("Paired with the laptop") else w("Paired with %1\$s").format(laptop)
    fun lastLine(synced: Long, failed: Boolean, now: Long, w: (String) -> String = { it }) = when {
        failed && synced > 0 -> w("The last sync didn't work · worked %1\$s").format(ago(synced, now, w))
        failed -> w("The last sync didn't work · never synced yet")
        synced > 0 -> w("Synced %1\$s").format(ago(synced, now, w))
        else -> w("Not synced yet")
    }
    fun pending(dirty: Boolean, synced: Long, w: (String) -> String = { it }) =
        w(if (dirty) "Changes waiting to sync" else if (synced > 0) "All synced" else "Nothing waiting to sync")
    val saved = androidx.compose.runtime.mutableIntStateOf(0) // goes up with every save of the doc: what the cat wears may have changed
    // the merged state, as last pulled. A doc cut short (the phone died mid-write) is no doc: kept aside, and nothing left to
    // send, so it never goes over the server's good one; the next pull (from version 0) brings everything back (SyncDocTest)
    fun doc(ctx: Context): String? { synchronized(file) {
        val f = docFile(ctx).takeIf { it.exists() } ?: return null
        // the doc as last read and found whole: read and checked again only once the file changed (a club with 5,000
        // skins cost a parse on the main thread at every screen that asked)
        val stamp = f.lastModified() to f.length()
        kept?.let { (at, t) -> if (at == stamp) return t }
        // gone since the look above (deleted from outside): no doc. Any other read error is still an error: it must not pass for an empty doc
        val t = try { f.readText() } catch (_: java.io.FileNotFoundException) { return null }
        if (runCatching { JSONObject(t) }.isSuccess) { kept = stamp to t; return t }
        android.util.Log.w("crema-sync", "the sync doc was damaged (${t.length} chars): set aside, the next pull brings it back")
        // nothing to send first: cut short between the two, a restart then finds no doc with nothing to send, never the reverse
        prefs(ctx).edit().putBoolean("dirty", false).putLong("version", 0).commit()
        f.renameTo(File(ctx.filesDir, "sync-doc.damaged"))
        return null
    } }
    // the looks unlocked on the laptop; null while no club has synced, and then every look is open
    fun looks(ctx: Context): Set<String>? {
        val a = JSONObject(doc(ctx) ?: return null).optJSONObject("fields")?.optJSONObject("club.json:themes")?.optJSONArray("v") ?: return null
        return List(a.length()) { a.getString(it) }.toSet()
    }
    // one reader or writer of the doc file at a time: the screens read it outside `copy`, and a read may set it aside
    private val file = Any()
    private var kept: Pair<Pair<Long, Long>, String>? = null // under `file`

    // the laptop's pairing code: {"u": base URL, "s": base64 of the 32-byte secret}. The phone's own doc starts empty, so
    // the first pull takes everything from the laptop before the phone writes anything
    fun pair(ctx: Context, code: String): Boolean {
        val o = try { JSONObject(code.trim()) } catch (_: Exception) { return false }
        val s = try { java.util.Base64.getDecoder().decode(o.optString("s")) } catch (_: IllegalArgumentException) { return false }
        if (s.size != 32) return false
        if (o.optString("u", BASE).let { it.isNotEmpty() && !it.startsWith("https://") }) return false // a scanned code names the server: never plain HTTP
        val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, keystoreKey()) }
        val wrapped = c.iv + c.doFinal(s)
        synchronized(file) { // the secret and the doc in one step: a sync still under way for the last laptop finds itself outdated (Kept), and no screen is reading the doc
            prefs(ctx).edit().putString("secret", java.util.Base64.getEncoder().encodeToString(wrapped)).putString("base", o.optString("u", BASE).ifEmpty { BASE })
                .putLong("version", 0).putBoolean("dirty", false).putString("device", "phone-" + java.util.UUID.randomUUID().toString().take(8))
                .remove("synced").remove("failed").apply()
            docFile(ctx).delete(); kept = null
        }
        state.intValue++
        return true
    }

    // ---- keys, as crema/sync/seal.mjs makes them: HKDF-SHA256 with an empty salt ----
    private fun hkdf(secret: ByteArray, info: String): ByteArray {
        val prk = Mac.getInstance("HmacSHA256").run { init(SecretKeySpec(ByteArray(32), "HmacSHA256")); doFinal(secret) }
        return Mac.getInstance("HmacSHA256").run { init(SecretKeySpec(prk, "HmacSHA256")); update(info.toByteArray()); update(1); doFinal() }
    }
    private fun hex(b: ByteArray) = b.joinToString("") { "%02x".format(it) }
    class Keys(val key: ByteArray, val vault: String, val token: String)
    fun keys(secret: ByteArray) = Keys(hkdf(secret, "crema-sync v1"),
        hex(MessageDigest.getInstance("SHA-256").digest(hkdf(secret, "crema-vault"))), hex(hkdf(secret, "crema-token")))

    // base64("c1" | 12-byte nonce | AES-256-GCM of gzip(JSON) | tag)
    fun seal(key: ByteArray, json: String): String {
        val gz = ByteArrayOutputStream().also { GZIPOutputStream(it).use { z -> z.write(json.toByteArray()) } }.toByteArray()
        val nonce = ByteArray(12).also { SecureRandom().nextBytes(it) }
        val ct = Cipher.getInstance("AES/GCM/NoPadding").run { init(Cipher.ENCRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(128, nonce)); doFinal(gz) }
        return java.util.Base64.getEncoder().encodeToString("c1".toByteArray() + nonce + ct)
    }
    fun open(key: ByteArray, blob: String): String {
        val b = java.util.Base64.getMimeDecoder().decode(blob)
        require(String(b, 0, 2) == "c1") { "unknown sealed format" }
        val gz = Cipher.getInstance("AES/GCM/NoPadding").run { init(Cipher.DECRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(128, b, 2, 12)); doFinal(b, 14, b.size - 14) }
        return GZIPInputStream(ByteArrayInputStream(gz)).use { it.readBytes() }.toString(Charsets.UTF_8)
    }

    // ---- the server ----
    private fun url(ctx: Context, k: Keys, end: String) = "${prefs(ctx).getString("base", BASE)}/v1/${k.vault}/$end"
    private fun call(r: Request.Builder, k: Keys): Response = http.newCall(r.header("Authorization", "Bearer ${k.token}").build()).execute()

    // ---- the phone's copy: the doc, the server version it was last in step with, and whether it holds a change the server
    // doesn't. A change is saved here before it is sent, so a lost connection or a closed app only delays it ----
    interface Copy { var doc: String; var version: Long; var dirty: Boolean }
    internal class PairedAnew : java.io.IOException("paired anew meanwhile")
    // the copy of the pairing it was made under: paired anew or unpaired since, it reads and writes nothing more (PairedAnew), so what the
    // last laptop's server still answers never gets into the new pairing. Make it before the keys are read
    internal class Kept(val ctx: Context) : Copy { // internal: SyncDocTest saves through it
        private val of = prefs(ctx).getString("secret", null)
        private fun <T> now(f: () -> T): T = synchronized(file) { if (prefs(ctx).getString("secret", null) != of) throw PairedAnew(); f() }
        override var doc: String
            get() = now { doc(ctx) ?: EMPTY }
            set(v) { // on the disk before the rename: else a sudden power-off can leave the renamed file empty
                now {
                    val t = File(ctx.filesDir, "sync-doc.tmp"); java.io.FileOutputStream(t).use { it.write(v.toByteArray()); it.fd.sync() }
                    check(t.renameTo(docFile(ctx))) { "sync doc not saved" }
                    kept = docFile(ctx).let { f -> (f.lastModified() to f.length()) to v } // what was written, as written
                }
                saved.intValue++ }
        override var version: Long
            get() = now { prefs(ctx).getLong("version", 0) }
            set(v) { now { prefs(ctx).edit().putLong("version", v).commit() } }
        override var dirty: Boolean
            get() = now { prefs(ctx).getBoolean("dirty", false) }
            set(v) { now { prefs(ctx).edit().putBoolean("dirty", v).commit() } }
    }
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO) // outlives a home screen: a look switch re-creates it
    private val net = Mutex() // one exchange with the server at a time
    private val copy = Mutex() // held only while the doc is read and written, so a pick never waits for the network

    // the doc with one field set, or null when it already says so (no version bump, no ping round to every device)
    fun set(doc: String, id: String, valueJson: String, device: String, now: Long): String? {
        val o = JSONObject(doc); val v = JSONObject("{\"v\":$valueJson}").get("v")
        if (o.getJSONObject("fields").optJSONObject(id)?.opt("v")?.toString() == v.toString()) return null
        o.getJSONObject("fields").put(id, JSONObject().put("v", v).put("t", now).put("d", device))
        return o.toString()
    }

    // send what the server doesn't have. A 409 means the laptop wrote first: merge and try again. Anything else leaves
    // the copy dirty, and the next pull sends it
    suspend fun send(c: Copy, put: suspend (doc: String, version: Long) -> Pair<Int, String>, merge: suspend (mine: String, blob: String) -> String?) {
        repeat(4) {
            val (doc, version) = copy.withLock { if (!c.dirty) return; c.doc to c.version }
            val (code, body) = put(doc, version)
            if (code != 200 && code != 409) return
            val o = JSONObject(body)
            copy.withLock {
                if (code == 200) { if (c.doc == doc) c.dirty = false } // changed meanwhile: once more
                else if (!o.isNull("blob")) c.doc = merge(c.doc, o.getString("blob")) ?: return
                c.version = o.getLong("version")
            }
        }
    }
    private suspend fun send(ctx: Context, c: Copy, k: Keys, js: CatJs?) = send(c, { doc, version ->
        val body = seal(k.key, doc).toRequestBody("text/plain".toMediaType()) // the body is the sealed blob itself (worker.js)
        (try { call(Request.Builder().url(url(ctx, k, "state")).put(body).header("If-Match", version.toString()), k) } catch (e: java.io.IOException) { mark(ctx, false); throw e })
            .use { mark(ctx, it.code == 200 || it.code == 409); it.code to it.body!!.string() }
    }, { mine, blob -> (js ?: CatJs.open(ctx))?.call("syncMerge", mine, open(k.key, blob)) })

    // the server's answer to a pull, merged into the copy
    internal suspend fun take(c: Copy, o: JSONObject, merge: suspend (mine: String, blob: String) -> String) = copy.withLock {
        if (!o.isNull("blob")) c.doc = merge(c.doc, o.getString("blob"))
        c.version = o.optLong("version")
    }

    // the laptop's state, merged into the phone's; returns what the phone should wear (WEARS ids → values), or null
    suspend fun pull(ctx: Context, js: CatJs): JSONObject? = withContext(Dispatchers.IO) {
        val c = Kept(ctx); val k = secret(ctx)?.let { keys(it) } ?: return@withContext null
        net.withLock {
            val o = (try { call(Request.Builder().url(url(ctx, k, "state")), k) } catch (e: java.io.IOException) { mark(ctx, false); throw e })
                .use { mark(ctx, it.isSuccessful); if (!it.isSuccessful) return@withContext null; JSONObject(it.body!!.string()) }
            take(c, o) { mine, blob -> js.call("syncMerge", mine, open(k.key, blob)) }
            try { send(ctx, c, k, js) } catch (e: PairedAnew) { throw e } catch (e: java.io.IOException) { android.util.Log.w("crema-sync", "push", e) } // what came in still counts
        }
        // read last: a look picked while the server answered stays on
        val f = copy.withLock { JSONObject(c.doc) }.getJSONObject("fields")
        JSONObject().also { w -> WEARS.forEach { id -> f.optJSONObject(id)?.let { w.put(id, it.get("v")) } } }
    }

    // the phone changed one of its own
    fun push(ctx: Context, id: String, valueJson: String) {
        val app = ctx.applicationContext
        scope.launch {
            try {
                val c = Kept(app); val k = secret(app)?.let { keys(it) } ?: return@launch
                copy.withLock {
                    val doc = set(c.doc, id, valueJson, prefs(app).getString("device", "phone")!!, System.currentTimeMillis()) ?: return@launch
                    c.dirty = true // first: a save cut short then sends an unchanged doc, never keeps a change to itself
                    c.doc = doc
                }
                net.withLock { send(app, c, k, null) }
            } catch (e: Exception) { android.util.Log.w("crema-sync", "push", e) }
        }
    }

    // a change made from the whole doc (tins bought or opened): saved before the caller hears of it, then sent
    suspend fun change(ctx: Context, make: suspend (doc: String, device: String) -> JSONObject?): JSONObject? = withContext(Dispatchers.IO) {
        val app = ctx.applicationContext; val c = Kept(app)
        val got = try { copy.withLock {
            val o = make(c.doc, prefs(app).getString("device", "phone")!!) ?: return@withContext null
            c.dirty = true; c.doc = o.getString("doc"); o
        } } catch (_: PairedAnew) { return@withContext null } // made from the last pairing's doc
        scope.launch {
            try { val k = secret(app)?.let { keys(it) } ?: return@launch; net.withLock { send(app, c, k, null) } }
            catch (e: Exception) { android.util.Log.w("crema-sync", "push", e) }
        }
        got
    }

    // a change made by cat-bridge.js (a doc, or "null" for none) that must also land when the screen it came from closes
    fun edit(ctx: Context, make: suspend (js: CatJs, doc: String, device: String) -> String) {
        val app = ctx.applicationContext
        if (doc(app) == null) return
        scope.launch {
            try {
                val j = CatJs.awaitOpen(app) ?: return@launch
                change(app) { doc, device -> make(j, doc, device).let { if (it == "null") null else JSONObject(it) } }
            } catch (e: kotlinx.coroutines.CancellationException) { throw e } catch (e: Exception) { android.util.Log.w("crema-sync", "not saved", e) }
        }
    }

    // while home is visible: the server says when the version changes, and the phone pulls then
    // open: it listens now, or can't (offline, no vault yet)
    fun listen(ctx: Context, open: () -> Unit = {}, changed: () -> Unit): WebSocket? {
        val k = secret(ctx)?.let { keys(it) } ?: return null
        val req = Request.Builder().url(url(ctx, k, "ws").replace("https://", "wss://")).header("Authorization", "Bearer ${k.token}").build()
        return http.newWebSocket(req, object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) = open()
            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) = open()
            override fun onMessage(webSocket: WebSocket, text: String) {
                if (JSONObject(text).optLong("version") != prefs(ctx).getLong("version", 0)) changed()
            }
        })
    }
}
