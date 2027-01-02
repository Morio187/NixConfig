package dev.crema.launcher

import android.content.Context
import androidx.javascriptengine.JavaScriptIsolate
import androidx.javascriptengine.JavaScriptSandbox
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject

// The laptop's cat code (assets/cat.js: CatMoves.js and Skins.js as they are, plus tools/cat-bridge.js) in the
// system's JavaScript sandbox, an isolated V8 the WebView provides. Every call returns the bridge's JSON string.
class CatJs private constructor(private val sandbox: JavaScriptSandbox, private val iso: JavaScriptIsolate) {
    private val lock = Mutex() // one evaluation at a time in the isolate
    // the sandbox is another process: a call into it blocks its thread while that process is frozen or stuck, so it is
    // never made from the main thread (a frozen sandbox froze home: "crema isn't responding", on the emulator)
    private val worker = java.util.concurrent.Executors.newSingleThreadExecutor { Thread(it, "crema-cat-js").apply { isDaemon = true } }

    private suspend fun eval(code: String): String {
        val d = kotlinx.coroutines.CompletableDeferred<String>()
        worker.execute {
            if (hang) Thread.sleep(30_000) // tests: the worker blocked, as a call into a frozen sandbox blocks it
            try {
                val f = iso.evaluateJavaScriptAsync(code)
                f.addListener({ try { d.complete(f.get()) } catch (e: java.util.concurrent.ExecutionException) { d.completeExceptionally(e.cause ?: e) } catch (e: Exception) { d.completeExceptionally(e) } }, Runnable::run)
            } catch (e: Exception) { d.completeExceptionally(e) }
        }
        return d.await()
    }

    suspend fun call(fn: String, vararg args: Any): String = lock.withLock {
        // quoted off the caller's thread: a doc of 5,000 skins is ~300 KB, and the callers are mostly on the main thread
        // the call's whole text too: "$fn($a)" on the main thread copied the doc again, 73 ms of a club opening (debug)
        val code = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.Default) { args.joinToString(", ", "$fn(", ")") { if (it is String) JSONObject.quote(it) else it.toString() } }
        val t0 = android.os.SystemClock.uptimeMillis()
        val why: Exception = try {
            val out = kotlinx.coroutines.withTimeoutOrNull(LIMIT) { eval(code) }
            val ms = android.os.SystemClock.uptimeMillis() - t0
            if (out != null && ms > 1_000) android.util.Log.w("crema-cat", "$fn took $ms ms") // the slow ones leave a trace
            if (out != null) backoff = 1_000L // it answers: a later failure starts from a short pause again
            return@withLock out ?: throw java.util.concurrent.TimeoutException("no answer")
        } catch (e: kotlinx.coroutines.CancellationException) { throw e } // the caller's own cancel
        catch (e: androidx.javascriptengine.EvaluationFailedException) { throw e } // crema's own JS threw: a bug, not hidden
        catch (e: Exception) { e } // the sandbox is gone, closed or stuck
        // the system reclaims the sandbox's process at will ("sandbox dead"), or a call never answers: home must not go
        // with it. The caller stops quietly, the cats keep their last pose, and the cats on screen open a new sandbox
        // a call that never answered counts as a failure (the next open waits out the backoff); a sandbox that died
        // opens again at once, as after coming back from the background
        drop(this, pauseFirst = why is java.util.concurrent.TimeoutException)
        android.util.Log.e("crema-cat", "$fn failed after ${android.os.SystemClock.uptimeMillis() - t0} ms: ${why.javaClass.simpleName}", why) // the function, never its arguments
        throw kotlinx.coroutines.CancellationException("the cat's sandbox is gone").apply { initCause(why) }
    }

    fun close() { // off the main thread, for the same reason; a stuck process can't hold it
        Thread({ try { iso.close(); sandbox.close() } catch (_: Exception) {} }, "crema-cat-close").apply { isDaemon = true }.start()
        worker.shutdown()
    }

    companion object {
        private const val LIMIT = 8_000L
        private const val OPEN_LIMIT = 20_000L // a cold start measured up to 3.9 s on the emulator
        // one per process: the sandbox service binds once, and every cat on screen shares it
        private val opening = Mutex()
        @Volatile private var shared: CatJs? = null
        // a sandbox that won't start is tried again after 1 s, then 2, 4 … at most every minute, and only by a cat on screen
        @Volatile private var retryAt = 0L
        @Volatile private var backoff = 1_000L
        // the one bind in flight: a try that runs out of time leaves it running, and the next try waits on it (a frozen
        // process must not collect a thread per try)
        @Volatile private var pending: kotlinx.coroutines.CompletableDeferred<CatJs>? = null
        // bumped each time the sandbox goes: the cats on screen open a new one
        val lost = androidx.compose.runtime.mutableIntStateOf(0)
        @Volatile internal var off = false // tests: as if the WebView had no sandbox
        @Volatile internal var hang = false // tests: every call stuck (the likely cause of the Pixel's still cat at 12:53, not proven)

        // tests: the sandbox gone under live callers, as when the system reclaims its process
        internal fun kill() { shared?.iso?.close() }

        // home hidden a while, or the system short of memory: the sandbox's process goes. The cats keep their last pose
        // and open a new one when they show again
        fun release() { shared?.let { drop(it, pauseFirst = false) } }

        private fun drop(js: CatJs, pauseFirst: Boolean) {
            if (shared !== js) return
            shared = null
            if (pauseFirst) { retryAt = android.os.SystemClock.elapsedRealtime() + backoff; backoff = (backoff * 2).coerceAtMost(60_000L) }
            js.close() // one sandbox per process: the next binds once this one is gone
            lost.intValue++
        }

        // null where the WebView has no sandbox, or it would not start (then not again before retryAt)
        suspend fun open(ctx: Context): CatJs? = opening.withLock {
            shared ?: if (off || !JavaScriptSandbox.isSupported() || android.os.SystemClock.elapsedRealtime() < retryAt) null else try {
                val t0 = android.os.SystemClock.uptimeMillis()
                // 712 KB: read off the main thread, where every caller starts
                val code = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { ctx.assets.open("cat.js").bufferedReader().use { it.readText() } } + "\n'ready'"
                val d = pending ?: kotlinx.coroutines.CompletableDeferred<CatJs>().also { nd ->
                    pending = nd
                    Thread({
                        try {
                            val sandbox = JavaScriptSandbox.createConnectedInstanceAsync(ctx.applicationContext).get()
                            val iso = sandbox.createIsolate()
                            iso.evaluateJavaScriptAsync(code).get()
                            nd.complete(CatJs(sandbox, iso))
                        } catch (e: Exception) { nd.completeExceptionally(e) }
                    }, "crema-cat-open").apply { isDaemon = true }.start()
                }
                val js = try { kotlinx.coroutines.withTimeoutOrNull(OPEN_LIMIT) { d.await() } } finally { if (d.isCompleted) pending = null }
                    ?: throw java.util.concurrent.TimeoutException("no sandbox in $OPEN_LIMIT ms")
                android.util.Log.i("crema-cat", "sandbox up in ${android.os.SystemClock.uptimeMillis() - t0} ms")
                js.also { shared = it }
            } catch (e: kotlinx.coroutines.CancellationException) { throw e } catch (e: Exception) {
                android.util.Log.e("crema-cat", "sandbox", e)
                retryAt = android.os.SystemClock.elapsedRealtime() + backoff
                backoff = (backoff * 2).coerceAtMost(60_000L)
                null
            }
        }

        // for a cat on screen: the sandbox, waiting out the backoff while it won't start; null only where there is none
        suspend fun awaitOpen(ctx: Context): CatJs? {
            while (true) {
                open(ctx)?.let { return it }
                if (off || !JavaScriptSandbox.isSupported()) return null
                kotlinx.coroutines.delay((retryAt - android.os.SystemClock.elapsedRealtime()).coerceAtLeast(500L))
            }
        }
    }
}

// the house cat as tools/export.js baked it (assets/cat-default.json): drawn where nothing is kept yet and no sandbox
// answers, as on a first start without one; it lies still
object CatDefault {
    @Volatile private var o: JSONObject? = null
    private fun of(ctx: Context) = o ?: JSONObject(ctx.assets.open("cat-default.json").bufferedReader().use { it.readText() }).also { o = it }
    fun look(ctx: Context): JSONObject = of(ctx).getJSONObject("look")
    fun rest(ctx: Context): String = of(ctx).getJSONObject("rest").toString()
    fun asleep(ctx: Context): String = of(ctx).getJSONObject("asleep").toString()
    fun wake(ctx: Context): JSONObject = of(ctx).getJSONObject("wake")
    fun live(ctx: Context): org.json.JSONArray = of(ctx).getJSONArray("live") // LiveCat's moves
}
