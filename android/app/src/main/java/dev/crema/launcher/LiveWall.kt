package dev.crema.launcher

import android.content.Context
import android.content.SharedPreferences
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.SurfaceTexture
import android.media.MediaPlayer
import android.opengl.EGL14
import android.opengl.EGLConfig
import android.opengl.EGLContext
import android.opengl.EGLDisplay
import android.opengl.EGLSurface
import android.opengl.GLES11Ext
import android.opengl.GLES20
import android.opengl.GLUtils
import android.os.BatteryManager
import android.os.Handler
import android.os.HandlerThread
import android.os.PowerManager
import android.service.wallpaper.WallpaperService
import android.view.Surface
import android.view.SurfaceHolder
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Job
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.max
import kotlin.math.sin

// crema's moving wallpaper: the current look's loop (<files>/walls/<look>-<latte|espresso>.mp4, the laptop's wallpaper
// graded as the laptop grades it), else its still drifting slowly up and down (never sideways: some stills are a band
// across a colour fill), else the look's own surface colour. Everything is drawn with GL on one surface, so a look
// change swaps a still for a video in place (a surface once drawn on with a Canvas never takes a video). It plays only
// while seen and holds a still on battery saver and under 20 % battery. The launcher's look change reaches it through
// the shared prefs; the user picks it once as the system's live wallpaper. The worn cat can lie on it (LiveCat).
class LiveWall : WallpaperService() {
    override fun onCreateEngine(): Engine = Wall()
    companion object { @Volatile internal var frames = 0 } // tests: put on the screen so far

    inner class Wall : Engine(), SharedPreferences.OnSharedPreferenceChangeListener {
        private val prefs = getSharedPreferences("crema", Context.MODE_PRIVATE)
        private val thread = HandlerThread("crema-wall").apply { start() }
        private val gl = Handler(thread.looper) // every GL call and the player live on this thread
        private var r: Gl? = null
        private var seen = false
        private val main = MainScope()
        private var cat: Job? = null // LiveCat, while the wallpaper shows

        private fun night() = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        private fun name() = "${prefs.getString("look", "")!!.ifEmpty { "house" }}-${if (night()) "espresso" else "latte"}"
        private fun spare(): Boolean {
            val level = getSystemService(BatteryManager::class.java).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
            return getSystemService(PowerManager::class.java).isPowerSaveMode || level in 0..19
        }

        override fun onCreate(surfaceHolder: SurfaceHolder) {
            super.onCreate(surfaceHolder)
            prefs.registerOnSharedPreferenceChangeListener(this)
        }
        override fun onDestroy() {
            main.cancel()
            prefs.unregisterOnSharedPreferenceChangeListener(this)
            gl.post { r?.release(); r = null; thread.quitSafely() }
            super.onDestroy()
        }
        override fun onSurfaceCreated(holder: SurfaceHolder) {
            super.onSurfaceCreated(holder)
            val surface = holder.surface
            gl.post { r?.release(); r = Gl(surface) }
        }
        override fun onSurfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
            super.onSurfaceChanged(holder, format, width, height)
            gl.post { r?.size(width, height); show() }
            cats()
        }
        override fun onSurfaceDestroyed(holder: SurfaceHolder) {
            cat?.cancel()
            gl.post { r?.release(); r = null }
            super.onSurfaceDestroyed(holder)
        }
        override fun onVisibilityChanged(visible: Boolean) {
            seen = visible
            if (!visible) cat?.cancel() // before the pause: a picture it had sent is up by then, and none follows
            gl.post { if (visible) show() else r?.pause() }
            if (visible) cats()
        }
        override fun onSharedPreferenceChanged(p: SharedPreferences?, key: String?) {
            if (key == "look") gl.post { show() }
        }

        private fun cats() {
            cat?.cancel()
            if (!seen) return
            cat = main.launch {
                var first = true
                LiveCat.home.collectLatest { homes ->
                    if (homes > 0 || !LiveCat.on(this@LiveWall)) send(null) else {
                        if (!first) delay(300) // home re-created: gone and back within a moment
                        first = false
                        LiveCat.live(this@LiveWall, night(), { spare() || Calm.still(this@LiveWall) }) { send(it) }
                    }
                    first = false
                }
            }
        }
        private suspend fun send(b: Bitmap?) { // until it is up: the next picture is drawn into the same bitmap
            val up = CompletableDeferred<Unit>()
            gl.post { r?.cat(b, resources.displayMetrics.density); up.complete(Unit) }
            up.await()
        }

        private fun show() { // on the GL thread
            val g = r ?: return
            if (LiveCat.home.value > 0) g.noCat() // it was on the lock screen: not for one frame behind home
            val dir = getExternalFilesDir("walls")
            val n = name()
            val video = File(dir, "$n.mp4")
            val still = File(dir, "$n.webp")
            android.util.Log.i("crema-wall", "show $n video=${video.exists()} still=${still.exists()} seen=$seen")
            val surface = Looks.byId(this@LiveWall, prefs.getString("look", "")!!).palette(night()).surface
            g.show(if (video.exists() && !spare()) video else null, if (still.exists()) still else null, surface, seen && !spare())
        }
    }

    // GL on the wallpaper's surface: a still as a texture with its drift, or a video through a SurfaceTexture
    private class Gl(surface: Surface) {
        private val display: EGLDisplay = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY)
        private val context: EGLContext
        private val window: EGLSurface
        private var w = 1
        private var h = 1
        private val handler = Handler(android.os.Looper.myLooper()!!)

        init {
            val v = IntArray(2)
            EGL14.eglInitialize(display, v, 0, v, 1)
            val configs = arrayOfNulls<EGLConfig>(1)
            val n = IntArray(1)
            EGL14.eglChooseConfig(display, intArrayOf(EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT, EGL14.EGL_RED_SIZE, 8,
                EGL14.EGL_GREEN_SIZE, 8, EGL14.EGL_BLUE_SIZE, 8, EGL14.EGL_NONE), 0, configs, 0, 1, n, 0)
            context = EGL14.eglCreateContext(display, configs[0], EGL14.EGL_NO_CONTEXT, intArrayOf(EGL14.EGL_CONTEXT_CLIENT_VERSION, 2, EGL14.EGL_NONE), 0)
            window = EGL14.eglCreateWindowSurface(display, configs[0], surface, intArrayOf(EGL14.EGL_NONE), 0)
            EGL14.eglMakeCurrent(display, window, window, context)
        }

        private val quad = ByteBuffer.allocateDirect(8 * 4).order(ByteOrder.nativeOrder()).asFloatBuffer().apply { put(floatArrayOf(-1f, -1f, 1f, -1f, -1f, 1f, 1f, 1f)); position(0) }
        private fun program(frag: String): Int {
            fun shader(type: Int, src: String) = GLES20.glCreateShader(type).also { GLES20.glShaderSource(it, src); GLES20.glCompileShader(it) }
            return GLES20.glCreateProgram().also {
                GLES20.glAttachShader(it, shader(GLES20.GL_VERTEX_SHADER,
                    "attribute vec2 p; uniform vec4 uv; varying vec2 t; void main() { gl_Position = vec4(p, 0.0, 1.0); t = uv.xy + (vec2(p.x, -p.y) * 0.5 + 0.5) * uv.zw; }"))
                GLES20.glAttachShader(it, shader(GLES20.GL_FRAGMENT_SHADER, frag))
                GLES20.glLinkProgram(it)
            }
        }
        private val flat = program("precision mediump float; varying vec2 t; uniform sampler2D s; void main() { gl_FragColor = texture2D(s, t); }")
        private val oes = program("#extension GL_OES_EGL_image_external : require\nprecision mediump float; varying vec2 t; uniform samplerExternalOES s; void main() { gl_FragColor = texture2D(s, t); }")

        private var tex = 0
        private var bw = 1
        private var bh = 1
        private var stillOf = ""
        private var player: MediaPlayer? = null
        private var st: SurfaceTexture? = null
        private var videoOf = ""
        private var phase = 0f
        private var clear = floatArrayOf(0f, 0f, 0f)
        private var running = false // the drift or the video draws by itself
        private var catTex = 0
        private var catW = 0
        private var catH = 0
        private var catX = 0
        private var catY = 0
        private val drift = object : Runnable {
            override fun run() { phase += 0.003f; drawStill(); handler.postDelayed(this, 66) } // 15 steps a second
        }

        fun size(width: Int, height: Int) { w = width; h = height; GLES20.glViewport(0, 0, w, h) }

        fun show(video: File?, still: File?, surface: androidx.compose.ui.graphics.Color, moving: Boolean) {
            clear = floatArrayOf(surface.red, surface.green, surface.blue)
            pause()
            if (video != null && moving) { playVideo(video); return }
            if (still != null && still.path != stillOf) loadStill(still)
            if (still == null) stillOf = ""
            if (moving && still != null) { running = true; handler.post(drift) } else drawStill()
        }

        fun pause() {
            running = false
            handler.removeCallbacks(drift)
            player?.pause()
        }

        // LiveCat's picture, null: none. Where nothing moves by itself it is shown at once, else with the next frame
        fun cat(b: Bitmap?, density: Float) {
            if (b == null) { if (catTex == 0) return; noCat() }
            else {
                if (catTex == 0) catTex = texture() else GLES20.glBindTexture(GLES20.GL_TEXTURE_2D, catTex)
                GLUtils.texImage2D(GLES20.GL_TEXTURE_2D, 0, b, 0)
                catW = b.width; catH = b.height; catX = w - catW - (LiveCat.EDGE * density).toInt(); catY = (LiveCat.FOOT * density).toInt() - LiveCat.under(density)
            }
            if (!running) drawStill()
        }
        fun noCat() { if (catTex != 0) GLES20.glDeleteTextures(1, intArrayOf(catTex), 0); catTex = 0 }

        private fun texture(): Int {
            val t = IntArray(1).also { GLES20.glGenTextures(1, it, 0) }[0]
            GLES20.glBindTexture(GLES20.GL_TEXTURE_2D, t)
            GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D, GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR)
            GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D, GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_LINEAR)
            GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D, GLES20.GL_TEXTURE_WRAP_S, GLES20.GL_CLAMP_TO_EDGE)
            GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D, GLES20.GL_TEXTURE_WRAP_T, GLES20.GL_CLAMP_TO_EDGE)
            return t
        }

        private fun loadStill(f: File) {
            val b = BitmapFactory.decodeFile(f.path) ?: return
            if (tex != 0) GLES20.glDeleteTextures(1, intArrayOf(tex), 0)
            tex = texture()
            GLUtils.texImage2D(GLES20.GL_TEXTURE_2D, 0, b, 0)
            bw = b.width; bh = b.height; stillOf = f.path
            b.recycle()
        }

        // the part of a picture that covers the screen (cropping, never stretching), with `spare` of its height left to drift
        private fun cover(pw: Int, ph: Int, spare: Float, at: Float): FloatArray {
            val scale = max(w / pw.toFloat(), h * (1 + spare) / ph)
            val uw = w / (pw * scale)
            val vh = h / (ph * scale)
            return floatArrayOf((1 - uw) / 2, (1 - vh) * at, uw, vh)
        }

        private fun quadWith(prog: Int, target: Int, texture: Int, uv: FloatArray) {
            GLES20.glUseProgram(prog)
            GLES20.glActiveTexture(GLES20.GL_TEXTURE0)
            GLES20.glBindTexture(target, texture)
            GLES20.glUniform4fv(GLES20.glGetUniformLocation(prog, "uv"), 1, uv, 0)
            val p = GLES20.glGetAttribLocation(prog, "p")
            GLES20.glEnableVertexAttribArray(p)
            GLES20.glVertexAttribPointer(p, 2, GLES20.GL_FLOAT, false, 0, quad)
            GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4)
        }

        private fun drawCat(up: Float) { // up: px the picture under it has drifted, so it stays where it lies on it
            if (catTex == 0) return
            GLES20.glViewport(catX, catY + up.toInt(), catW, catH)
            GLES20.glEnable(GLES20.GL_BLEND)
            GLES20.glBlendFunc(GLES20.GL_ONE, GLES20.GL_ONE_MINUS_SRC_ALPHA) // a Bitmap's colours carry their alpha already
            quadWith(flat, GLES20.GL_TEXTURE_2D, catTex, floatArrayOf(0f, 0f, 1f, 1f))
            GLES20.glDisable(GLES20.GL_BLEND)
            GLES20.glViewport(0, 0, w, h)
        }
        private fun swap() { EGL14.eglSwapBuffers(display, window); frames++ }

        private fun drawStill() {
            GLES20.glClearColor(clear[0], clear[1], clear[2], 1f)
            GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT)
            // 4 % of its height to drift through, up and down, never sideways
            val at = 0.5f + 0.5f * sin(phase * 2 * Math.PI.toFloat())
            var up = 0f
            if (stillOf.isNotEmpty()) {
                val uv = cover(bw, bh, 0.04f, at)
                quadWith(flat, GLES20.GL_TEXTURE_2D, tex, uv)
                up = (at - 0.5f) * (1 - uv[3]) / uv[3] * h
            }
            drawCat(up)
            swap()
        }

        private fun playVideo(f: File) {
            running = true
            if (videoOf == f.path && player != null) { player!!.start(); return }
            player?.release(); st?.release()
            val oesTex = IntArray(1).also { GLES20.glGenTextures(1, it, 0) }[0]
            GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, oesTex)
            GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR)
            val texture = SurfaceTexture(oesTex)
            st = texture
            texture.setOnFrameAvailableListener({ t ->
                // a frame queued just before release() lands on a dead texture: skip it, never take home down with it
                if (t !== st) return@setOnFrameAvailableListener
                try { t.updateTexImage() } catch (_: RuntimeException) { return@setOnFrameAvailableListener }
                GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT)
                val p = player ?: return@setOnFrameAvailableListener
                quadWith(oes, GLES11Ext.GL_TEXTURE_EXTERNAL_OES, oesTex, cover(max(1, p.videoWidth), max(1, p.videoHeight), 0f, 0.5f))
                drawCat(0f)
                swap()
            }, handler)
            videoOf = f.path
            player = MediaPlayer().apply {
                setSurface(Surface(texture))
                setDataSource(f.path)
                isLooping = true
                setVolume(0f, 0f)
                setOnPreparedListener { it.start() }
                setOnErrorListener { _, _, _ -> release(); player = null; videoOf = ""; running = false; drawStill(); true }
                prepareAsync()
            }
        }

        fun release() {
            pause()
            player?.release(); player = null; videoOf = ""
            st?.release(); st = null
            EGL14.eglMakeCurrent(display, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT)
            EGL14.eglDestroySurface(display, window)
            EGL14.eglDestroyContext(display, context)
        }
    }
}
