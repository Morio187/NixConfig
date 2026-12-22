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
    private var rest = JSONObject()
    private var job: Job? = null

    // Animatable.value is snapshot state: the drawing that reads it redraws as it moves
    operator fun get(k: String): Float = anims[k]?.value ?: 0f

    private fun anim(k: String): Animatable<Float, *> = anims.getOrPut(k) { Animatable(0f) }

    fun init(restJson: String) {
        rest = JSONObject(restJson)
        for (k in rest.keys()) {
            when (val v = rest.get(k)) {
                is Number -> anims[k] = Animatable(v.toFloat())
                is String -> set(k, v, 0)
                is Boolean -> set(k, v, 0)
            }
        }
    }

    private val lags = mapOf("hx" to 1.12f, "hy" to 1.12f, "hr" to 1.12f, "earL" to 1.35f, "earR" to 1.35f, "tailUp" to 1.3f, "tail" to 1.45f, "flick" to 1.45f)
    val pose = CubicBezierEasing(0.42f, 0f, 0.2f, 1f) // a body eases in and out of a pose
    private val exit = CubicBezierEasing(0.5f, 0f, 0.75f, 0f)
    private val over = CubicBezierEasing(0.34f, 1.56f, 0.64f, 1f)

    // one part to a value over ms (0 snaps); face turns half way through, as the laptop's does
    fun set(k: String, v: Any, ms: Int, easing: Easing = pose) {
        when {
            k == "eyes" -> eyes = v as String
            k == "p1" -> p1 = v as String
            k == "p2" -> p2 = v as String
            k == "gallop" -> gallop = v as Boolean
            k == "free" -> free = v as Boolean
            k == "poke" || k == "rotAbs" -> {}
            v is Number && k == "face" -> scope.launch { delay(ms / 2L); anim(k).snapTo(v.toFloat()) }
            v is Number -> {
                val a = anim(k)
                val d = (ms * (lags[k] ?: 1f)).toInt()
                scope.launch { if (d <= 0) a.snapTo(v.toFloat()) else a.animateTo(v.toFloat(), tween(d, easing = easing)) }
            }
        }
    }

    fun play(steps: JSONArray, settleWith: suspend () -> JSONArray?) {
        job?.cancel()
        busy = true
        job = scope.launch {
            run(steps)
            settle(settleWith)
        }
    }

    private suspend fun run(steps: JSONArray) {
        var i = 0
        var pre = -1
        while (i < steps.length()) {
            val s = steps.getJSONObject(i)
            // standing up goes front first and lying down chest first: a step before the one asked for
            if (pre != i && !s.has("rot") && s.has("stand") && abs(s.getDouble("stand") - this["stand"]) > 0.5) {
                pre = i
                val up = s.getDouble("stand") > this["stand"]
                val d = max(110.0, min(220.0, s.optDouble("d", 200.0) * 0.6)).toInt()
                if (up) set("stand", 0.55f, d)
                set("rot", (if (up) 5 else -5) * s.optDouble("face", this["face"].toDouble()).toFloat(), d)
                set("hy", this["hy"] + if (up) -0.5f else 0.4f, d)
                delay(d.toLong())
                continue
            }
            val tilt = if (!s.has("rot")) null else if (s.optBoolean("rotAbs")) s.getDouble("rot") else s.getDouble("rot") * s.optDouble("face", this["face"].toDouble())
            val heavy = !s.has("e") && ((s.has("sx") && abs(s.getDouble("sx") - this["sx"]) > 0.1) || (s.has("sy") && abs(s.getDouble("sy") - this["sy"]) > 0.1) || (tilt != null && abs(tilt - this["rot"]) > 12))
            val base = s.optDouble("d", 200.0)
            val dur = min(base * if (heavy && base >= 120) 1.5 else 1.0, 910.0).toInt() // a step may take up to 910 ms (DESIGN.md)
            val easing = when (s.optString("e")) { "lin" -> LinearEasing; "in" -> exit; "over" -> over; else -> pose }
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
        if (this["stand"] > 0.5 && !stay) // as CafeCat: a stay move ends where it is, standing if it stood
            run(JSONArray("""[{"d":240,"rot":-5,"hy":0.4,"stride":0,"gait":0,"tail":0},{"d":320,"stand":0,"rot":0,"by":0,"hy":0,"tailUp":0,"sy":0.97},{"d":260,"sy":1,"h":120}]"""))
        for (k in rest.keys()) if (k != "p1" && k != "p2" && !(stay && (k == "bx" || k == "face"))) set(k, rest.get(k), 280)
        delay(300)
        p1 = ""
        p2 = ""
        busy = false
    }

    fun stop() {
        job?.cancel()
        busy = false
    }
}
