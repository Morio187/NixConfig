package dev.crema.launcher

import org.json.JSONObject
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.hypot

// The kitsune's tails popped when a move started: the sway clock went back to 0 and every tail jumped (the user, 2026-12-25).
class BreathTest {
    private val kit = JSONObject(javaClass.classLoader!!.getResource("geometry.json").readText()).getJSONArray("plans").let { a ->
        (0 until a.length()).map { a.getJSONObject(it) }.first { it.getString("id") == "kitsune" } }

    @Test fun tailsDoNotJumpWhenAMoveStarts() {
        val plan = CatGeometry.Plan.of(kit.getJSONObject("plan")); val n = kit.getInt("n")
        val g = kit.getJSONArray("poses").getJSONObject(0).getJSONArray("args")
        val c = CatGeometry.trunk(g.getDouble(0), g.getDouble(1), g.getDouble(2), g.getDouble(3), g.getDouble(4), g.getDouble(5), g.getDouble(6), g.getDouble(7), g.getDouble(8), plan)
        fun tips(at: Float) = (0 until n).map { CatGeometry.fanP(c, it, n, g.getDouble(0), 6.0, 3.0, 0.0, 0.0, 2 * PI * at / 4100).last() }
        val b = Breath(); var last = tips(0f); var breath = 0f; var sway = 0.0 // the most a tip moves in a step of its sway asleep
        for (s in 0 until 40) { // 30 steps asleep (mid-breath), then a move
            b.step(s < 30)
            val now = tips(b.at)
            val moved = now.zip(last).maxOf { (p, q) -> hypot(p[0] - q[0], p[1] - q[1]) }
            if (s < 30) sway = maxOf(sway, moved)
            else assertTrue("step $s: a tail tip moved $moved, asleep at most $sway", moved <= 1.5 * sway)
            assertTrue("step $s: breath ${b.breath} from $breath", abs(b.breath - breath) <= Breath.STEP / 200f + 1e-6f)
            last = now; breath = b.breath
        }
    }
}
