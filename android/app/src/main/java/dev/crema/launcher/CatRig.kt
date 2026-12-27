package dev.crema.launcher

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.Easing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.PI
import kotlin.math.cos

// The cat's rig and the step player, as CafeCat.qml runs them: each step sets rig parts that ease to their targets
// over d ms (ears and tail trail the body), then holds h ms. Numbers animate; eyes, props and flags snap.
class CatRig(private val scope: CoroutineScope) {
    private val anims = HashMap<String, Animatable<Float, *>>()
    var eyes by mutableStateOf("shut")
    var p1 by mutableStateOf("")
    var p2 by mutableStateOf("")
    var gallop by mutableStateOf(false)
    var free by mutableStateOf(false)
    var busy by mutableStateOf(false)
        private set
    var stay = false // the cat's place: where a move ends is home now (CafeCat.stay), no walk back
    // the live cat asleep (M.asleepFor its look's marks): settle curls it so; null keeps it at rest (still pictures, the cat's place)
    var asleep: JSONObject? = null
    var wake: JSONObject? = null // M.wake: the step that uncurls it before a move it doesn't do lying (`lies`)
    // which way stride last moved and how far it swung while it stood (CafeCat.onStrideChanged), for the legs' lift
    var strideDir = 0
        private set
    var strideAmp = 1f
        private set
    private var rest = JSONObject()
    private var job: Job? = null

    // Animatable.value is snapshot state: the drawing that reads it redraws as it moves
    operator fun get(k: String): Float = anims[k]?.value ?: 0f

    private fun anim(k: String): Animatable<Float, *> = anims.getOrPut(k) { Animatable(0f) }

    // again with a newer rest: only its new parts are added, the pose it is in stays
    fun init(restJson: String) {
        rest = JSONObject(restJson)
        stills.clear()
        val again = anims.isNotEmpty()
        for (k in rest.keys()) {
            if (again && (k in anims || k == "eyes")) continue
            when (val v = rest.get(k)) {
                is Number -> anims[k] = Animatable(v.toFloat())
                is String -> set(k, v, 0)
                is Boolean -> set(k, v, 0)
            }
        }
    }

    // a still picture's rig for a look: rest with the look's own still pose over it (Skins.js still: a lucky cat sits
    // beckoning; CafeCat restPose), else this one. Before a rest is known, this one (its parts would all read 0)
    private val stills = HashMap<String, CatRig>()
    fun still(lk: JSONObject): CatRig {
        val s = lk.optJSONObject("still") ?: return this
        if (rest.length() == 0) return this
        return stills.getOrPut(s.toString()) { CatRig(scope).also { r -> r.init(JSONObject(rest.toString()).also { p -> for (k in s.keys()) p.put(k, s.get(k)) }.toString()) } }
    }

    private val pawPose = listOf("paw", "pawX", "pawY", "reach", "pads", "pawUp")
    private val lags = mapOf("hx" to 1.12f, "hy" to 1.12f, "hr" to 1.12f, "earL" to 1.35f, "earR" to 1.35f, "tailUp" to 1.3f, "tail" to 1.45f, "flick" to 1.45f)
    val pose = CubicBezierEasing(0.42f, 0f, 0.2f, 1f) // a body eases in and out of a pose
    private val exit = CubicBezierEasing(0.5f, 0f, 0.75f, 0f)
    private val over = CubicBezierEasing(0.34f, 1.56f, 0.64f, 1f)

    // one part to a value over ms (0 snaps); face turns half way through, as the laptop's does; gaitLen snaps (no Behavior)
    fun set(k: String, v: Any, ms: Int, easing: Easing = pose) {
        if (k == "stride" && v is Number) { // shortcut: worked out from the target, not each frame as QML does; close for the poses' tweens
            val now = this["stride"]; val goal = v.toFloat()
            if (goal != now) strideDir = if (goal > now) 1 else -1
            strideAmp = max(if (this["stand"] > 0.5f) strideAmp else 1f, max(abs(now), abs(goal)))
        }
        when {
            k == "eyes" -> eyes = v as String
            k == "p1" -> p1 = v as String
            k == "p2" -> p2 = v as String
            k == "gallop" -> gallop = v as Boolean
            k == "free" -> free = v as Boolean
            k == "poke" || k == "rotAbs" -> {}
            v is Number && k == "face" -> scope.launch { delay(ms / 2L); anim(k).snapTo(v.toFloat()) }
            v is Number && k == "gaitLen" -> scope.launch { anim(k).snapTo(v.toFloat()) }
            v is Number -> {
                val a = anim(k)
                val d = (ms * (lags[k] ?: 1f)).toInt()
                scope.launch { if (d <= 0) a.snapTo(v.toFloat()) else a.animateTo(v.toFloat(), tween(d, easing = easing)) }
            }
        }
    }

    // lies: a move it does lying where it is; any other uncurls first (CafeCat.play)
    fun play(steps: JSONArray, lies: Boolean = false, settleWith: suspend () -> JSONArray?) {
        job?.cancel()
        busy = true
        val w = wake
        val all = if (this["ring"] > 0.5f && !lies && w != null) JSONArray().put(w).also { a -> for (i in 0 until steps.length()) a.put(steps.get(i)) } else steps
        job = scope.launch {
            run(all)
            settle(settleWith)
        }
    }

    // curled up asleep, as the look lets it (on its first look, and when the look changes while it sleeps)
    fun curl() {
        val a = asleep ?: return
        for (k in a.keys()) set(k, a.get(k), 280)
    }

    private suspend fun run(steps: JSONArray) {
        var i = 0
        var pre = -1
        while (i < steps.length()) {
            val s = steps.getJSONObject(i)
            // standing up goes front first and lying down chest first: a step before the one asked for, the spine bent
            if (pre != i && !s.has("bow") && !s.has("rot") && s.has("stand") && abs(s.getDouble("stand") - this["stand"]) > 0.5) {
                pre = i
                val up = s.getDouble("stand") > this["stand"]
                val d = max(110.0, min(220.0, s.optDouble("d", 200.0) * 0.6)).toInt()
                if (up) set("stand", 0.5f, d)
                set("bow", if (up) -0.45f else 0.6f, d)
                set("hy", this["hy"] + if (up) -0.5f else 0.4f, d)
                delay(d.toLong())
                continue
            }
            val tilt = if (!s.has("rot")) null else if (s.optBoolean("rotAbs")) s.getDouble("rot") else s.getDouble("rot") * s.optDouble("face", this["face"].toDouble())
            val heavy = !s.has("e") && ((s.has("sx") && abs(s.getDouble("sx") - this["sx"]) > 0.1) || (s.has("sy") && abs(s.getDouble("sy") - this["sy"]) > 0.1) || (tilt != null && abs(tilt - this["rot"]) > 12))
            val base = s.optDouble("d", 200.0)
            val dur = min(base * if (heavy && base >= 120) 1.5 else 1.0, 910.0).toInt() // a step may take up to 910 ms (DESIGN.md)
            val easing = when (s.optString("e")) { "lin" -> LinearEasing; "in" -> exit; "over" -> over; else -> pose }
            if (pre == i) set("bow", 0, dur, easing) // the step's own keys may bend it again
            for (k in s.keys()) {
                if (k == "d" || k == "h" || k == "e" || k == "rotAbs") continue
                set(k, if (k == "rot") tilt!! else s.get(k), dur, easing)
            }
            delay(dur + (s.optDouble("h", 0.0) * (0.85 + Math.random() * 0.3)).toLong()) // no two holds alike
            i++
        }
    }

    private suspend fun settle(walkHome: suspend () -> JSONArray?) {
        if (!stay && abs(this["bx"]) > 3) walkHome()?.let { run(it) }
        if (this["stand"] > 0.5 && !stay) // as CafeCat: lies down front first (the chest drops, the rump still up), then the rump; a stay move ends where it is
            run(JSONArray((if (this["face"] < 0) """[{"d":220,"face":1,"stride":0,"gait":0},""" else "[") +
                """{"d":280,"bow":0.7,"arch":0,"crouch":0,"hy":0.4,"stride":0,"gait":0,"tail":0},{"d":340,"stand":0,"bow":0,"rot":0,"by":0,"hy":0,"tailUp":0,"sy":0.97},{"d":260,"sy":1,"h":120}]"""))
        // rest, then curled asleep over it; the raised paw goes back once it has faded
        val target = HashMap<String, Any>()
        for (k in rest.keys()) if (k != "p1" && k != "p2" && k !in pawPose && !(stay && (k == "bx" || k == "face"))) target[k] = rest.get(k)
        asleep?.let { a -> for (k in a.keys()) target[k] = a.get(k) }
        for ((k, v) in target) set(k, v, 280)
        delay(300)
        p1 = ""
        p2 = ""
        for (k in pawPose) if (rest.has(k)) set(k, rest.get(k), 280)
        busy = false
    }

    fun stop() {
        job?.cancel()
        busy = false
    }

    // the whole pose as one string (every part it is drawn from), read in the drawing so a change still redraws it
    fun key(): String {
        val b = StringBuilder(eyes).append('|').append(p1).append('|').append(p2).append('|').append(gallop).append(free).append(strideDir).append(strideAmp)
        for ((k, a) in anims) b.append('|').append(k).append(a.value)
        return b.toString()
    }
}

// a skin's sparkle (CafeCat.qml's fx.spark Repeater): three twinkles, twinkle i every every(i) ms; t is ms into one.
// It pops in (opacity over normal, scale 0.2 → 0.55 overshooting over slow), holds, then fades out over slow as it
// drifts 2 up, or 2 down for what falls (snow, leaves, petals). Theme.anim at its usual pace
internal object Twinkle {
    private const val NORMAL = 200f
    private const val SLOW = 280f
    private const val HOLD = SLOW + 500 // twHold: the fade starts this long after it pops in
    const val SPAN = HOLD + SLOW
    private val curve = CubicBezierEasing(0.23f, 1f, 0.32f, 1f) // Anim's own, easeOutQuint
    private val over = CubicBezierEasing(0.34f, 1.56f, 0.64f, 1f)
    private val exit = CubicBezierEasing(0.5f, 0f, 0.75f, 0f)
    fun every(i: Int) = 700L + i * 1100 + 2 * SLOW.toLong() + 500 + 1800
    fun falls(kind: String) = kind == "snow" || kind == "leaf" || kind == "petal"
    fun opacity(t: Float) = if (t < HOLD) curve.transform(min(1f, t / NORMAL)) else 1 - exit.transform(min(1f, (t - HOLD) / SLOW))
    fun scale(t: Float) = 0.2f + 0.35f * over.transform(min(1f, t / SLOW))
    fun dy(t: Float, falls: Boolean) = if (t < HOLD) 0f else (if (falls) 2f else -2f) * curve.transform(min(1f, (t - HOLD) / SLOW))
}

// asleep it breathes (CafeCat.qml's breath timer), stepped every 66 ms: in 1500, out 1900, rest 700. Two clocks: `at`,
// the sway clock a fan's tails follow (idle = 2π·at/4100), never set back, so the tails never jump when a move starts
// or ends; and the breath's own, which starts again from an empty breath. A move eases the breath out over 200 ms.
internal class Breath {
    var breath = 0f; private set
    var at = 0f; private set
    private var t = 0L
    fun step(asleep: Boolean) {
        if (!asleep) { t = 0; breath = max(0f, breath - STEP / 200f); return }
        t = (t + STEP) % 4100
        at = ((at.toLong() + STEP) % 4100).toFloat()
        val b = (if (t < 1500) (1 - cos(PI * t / 1500)) / 2 else if (t < 3400) (1 + cos(PI * (t - 1500) / 1900)) / 2 else 0.0).toFloat()
        breath = if (breath > b) max(b, breath - STEP / 200f) else b // back asleep mid-ease: the old breath eases into the new one
    }
    companion object { const val STEP = 66L }
}
