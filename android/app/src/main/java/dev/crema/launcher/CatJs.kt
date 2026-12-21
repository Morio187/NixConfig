package dev.crema.launcher

import android.content.Context
import androidx.javascriptengine.JavaScriptIsolate
import androidx.javascriptengine.JavaScriptSandbox
import kotlinx.coroutines.guava.await
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject

// The laptop's cat code (assets/cat.js: CatMoves.js and Skins.js as they are, plus tools/cat-bridge.js) in the
// system's JavaScript sandbox, an isolated V8 the WebView provides. Every call returns the bridge's JSON string.
class CatJs private constructor(private val sandbox: JavaScriptSandbox, private val iso: JavaScriptIsolate) {
    private val lock = Mutex() // one evaluation at a time in the isolate

    suspend fun call(fn: String, vararg args: Any): String = lock.withLock {
        val a = args.joinToString(", ") { if (it is String) JSONObject.quote(it) else it.toString() }
        iso.evaluateJavaScriptAsync("$fn($a)").await()
    }

    fun close() {
        iso.close()
        sandbox.close()
    }

    companion object {
        // null where the WebView has no sandbox: the cat then stays a still drawing of its rest pose
        suspend fun open(ctx: Context): CatJs? {
            if (!JavaScriptSandbox.isSupported()) return null
            val sandbox = JavaScriptSandbox.createConnectedInstanceAsync(ctx.applicationContext).await()
            val iso = sandbox.createIsolate()
            iso.evaluateJavaScriptAsync(ctx.assets.open("cat.js").bufferedReader().use { it.readText() } + "\n'ready'").await()
            return CatJs(sandbox, iso)
        }
    }
}
