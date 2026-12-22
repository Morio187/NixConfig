package dev.crema.launcher

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import kotlinx.coroutines.Dispatchers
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
// field. The phone writes only what it changes itself: the look (prefs.json:cafeTheme) and the cat's skin
// (wardrobe.json:equipped); it wears what the laptop sets for them, plus the cat's name.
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
    fun doc(ctx: Context): String? = docFile(ctx).takeIf { it.exists() }?.readText() // the merged state, as last pulled

    // the laptop's pairing code: {"u": base URL, "s": base64 of the 32-byte secret}. The phone's own doc starts empty, so
    // the first pull takes everything from the laptop before the phone writes anything
    fun pair(ctx: Context, code: String): Boolean {
        val o = try { JSONObject(code.trim()) } catch (_: Exception) { return false }
        val s = try { java.util.Base64.getDecoder().decode(o.optString("s")) } catch (_: IllegalArgumentException) { return false }
        if (s.size != 32) return false
        if (o.optString("u", BASE).let { it.isNotEmpty() && !it.startsWith("https://") }) return false // a scanned code names the server: never plain HTTP
        val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, keystoreKey()) }
        val wrapped = c.iv + c.doFinal(s)
        prefs(ctx).edit().putString("secret", java.util.Base64.getEncoder().encodeToString(wrapped)).putString("base", o.optString("u", BASE).ifEmpty { BASE })
            .putLong("version", 0).putString("device", "phone-" + java.util.UUID.randomUUID().toString().take(8)).apply()
        docFile(ctx).delete()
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

    // the laptop's state, merged into the phone's; returns what the phone should wear (WEARS ids → values), or null
    suspend fun pull(ctx: Context, js: CatJs): JSONObject? = withContext(Dispatchers.IO) {
        val k = secret(ctx)?.let { keys(it) } ?: return@withContext null
        val o = call(Request.Builder().url(url(ctx, k, "state")), k).use { if (!it.isSuccessful) return@withContext null; JSONObject(it.body!!.string()) }
        val local = docFile(ctx).takeIf { it.exists() }?.readText() ?: EMPTY
        val merged = if (o.isNull("blob")) local else js.call("syncMerge", local, open(k.key, o.getString("blob")))
        docFile(ctx).writeText(merged)
        prefs(ctx).edit().putLong("version", o.optLong("version")).apply()
        JSONObject(js.call("syncValues", merged, org.json.JSONArray(WEARS).toString()))
    }

    // the phone changed one of its own: set it, seal, and write; a 409 means the laptop wrote first, so merge and retry
    suspend fun push(ctx: Context, js: CatJs, id: String, valueJson: String) = withContext(Dispatchers.IO) {
        val k = secret(ctx)?.let { keys(it) } ?: return@withContext
        val device = prefs(ctx).getString("device", "phone")!!
        val local = docFile(ctx).takeIf { it.exists() }?.readText() ?: EMPTY
        // nothing to write when the doc already says so: no version bump, no ping round to every device
        val now = JSONObject(js.call("syncValues", local, org.json.JSONArray(listOf(id)).toString())).opt(id)
        if (now != null && now.toString() == JSONObject("{\"v\":$valueJson}").get("v").toString()) return@withContext
        var doc = js.call("syncSet", local, id, valueJson, device, System.currentTimeMillis())
        repeat(4) {
            val body = seal(k.key, doc).toRequestBody("text/plain".toMediaType()) // the body is the sealed blob itself (worker.js)
            call(Request.Builder().url(url(ctx, k, "state")).put(body).header("If-Match", prefs(ctx).getLong("version", 0).toString()), k).use { r ->
                val o = JSONObject(r.body!!.string())
                when (r.code) {
                    200 -> { docFile(ctx).writeText(doc); prefs(ctx).edit().putLong("version", o.getLong("version")).apply(); return@withContext }
                    409 -> {
                        if (!o.isNull("blob")) doc = js.call("syncMerge", doc, open(k.key, o.getString("blob")))
                        prefs(ctx).edit().putLong("version", o.getLong("version")).apply()
                    }
                    else -> return@withContext
                }
            }
        }
    }

    // while home is visible: the server says when the version changes, and the phone pulls then
    fun listen(ctx: Context, changed: () -> Unit): WebSocket? {
        val k = secret(ctx)?.let { keys(it) } ?: return null
        val req = Request.Builder().url(url(ctx, k, "ws").replace("https://", "wss://")).header("Authorization", "Bearer ${k.token}").build()
        return http.newWebSocket(req, object : WebSocketListener() {
            override fun onMessage(webSocket: WebSocket, text: String) {
                if (JSONObject(text).optLong("version") != prefs(ctx).getLong("version", 0)) changed()
            }
        })
    }
}
