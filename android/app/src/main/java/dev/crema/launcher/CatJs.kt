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
        // one per process: the sandbox service binds once, and every cat on screen shares it
        private val opening = Mutex()
        @Volatile private var shared: CatJs? = null
        @Volatile private var failed = false

        // null where the WebView has no sandbox or it would not start: the cat then stays a still drawing
        suspend fun open(ctx: Context): CatJs? = opening.withLock {
            shared ?: if (failed || !JavaScriptSandbox.isSupported()) null else try {
                val sandbox = JavaScriptSandbox.createConnectedInstanceAsync(ctx.applicationContext).await()
                val iso = sandbox.createIsolate()
                iso.evaluateJavaScriptAsync(ctx.assets.open("cat.js").bufferedReader().use { it.readText() } + "\n'ready'").await()
                CatJs(sandbox, iso).also { shared = it }
            } catch (e: Exception) {
                android.util.Log.e("crema-cat", "sandbox", e)
                failed = true
                null
            }
        }
    }
}
