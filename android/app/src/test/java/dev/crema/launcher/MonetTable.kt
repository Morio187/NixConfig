package dev.crema.launcher

import com.google.android.material.color.utilities.DynamicScheme
import com.google.android.material.color.utilities.Hct
import com.google.android.material.color.utilities.MaterialDynamicColors
import com.google.android.material.color.utilities.SchemeContent
import com.google.android.material.color.utilities.SchemeExpressive
import com.google.android.material.color.utilities.SchemeRainbow
import com.google.android.material.color.utilities.SchemeTonalSpot
import com.google.android.material.color.utilities.SchemeVibrant
import org.json.JSONObject
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import kotlin.math.cbrt
import kotlin.math.pow
import kotlin.math.sqrt

// Each look's system colours: the seed and Android theme style whose generated scheme (the shade, Settings, other apps)
// lands closest to the look's own palette, measured in OKLab over both modes. Writes tools/monet.json, which
// tools/export.js folds into looks.json. Run: gradle testDebugUnitTest --tests '*MonetTable*'
class MonetTable {
    private val styles = mapOf<String, (Hct, Boolean) -> DynamicScheme>(
        "TONAL_SPOT" to { h, d -> SchemeTonalSpot(h, d, 0.0) }, "VIBRANT" to { h, d -> SchemeVibrant(h, d, 0.0) },
        "EXPRESSIVE" to { h, d -> SchemeExpressive(h, d, 0.0) }, "RAINBOW" to { h, d -> SchemeRainbow(h, d, 0.0) },
        "CONTENT" to { h, d -> SchemeContent(h, d, 0.0) })
    private val m = MaterialDynamicColors()
    // which system role wears which of the look's colours
    private val roles = listOf<Pair<String, (DynamicScheme) -> Int>>(
        "accent" to { s -> m.primary().getArgb(s) }, "surface" to { s -> m.surface().getArgb(s) },
        "raised" to { s -> m.surfaceContainer().getArgb(s) }, "ink" to { s -> m.onSurface().getArgb(s) },
        "accentSoft" to { s -> m.primaryContainer().getArgb(s) })

    @Test fun table() {
        val looks = JSONObject(File("src/main/assets/looks.json").readText()).getJSONArray("looks")
        val out = LinkedHashMap<String, JSONObject>() // in the looks' own order, so the file diffs cleanly
        for (i in 0 until looks.length()) {
            val l = looks.getJSONObject(i)
            val modes = listOf(false to l.getJSONObject("latte"), true to l.getJSONObject("espresso"))
            // seeds: the look's own colours, and a sweep round the hue circle at four strengths
            val seeds = modes.flatMap { (_, p) -> p.keys().asSequence().map { argb(p.getString(it)) }.toList() } +
                (0 until 360 step 4).flatMap { h -> listOf(16.0, 32.0, 48.0, 72.0).map { c -> Hct.from(h.toDouble(), c, 50.0).toInt() } }
            var best = Triple(0, "", Double.MAX_VALUE)
            for (seed in seeds.distinct()) for ((name, make) in styles) {
                var err = 0.0
                for ((dark, p) in modes) { val s = make(Hct.fromInt(seed), dark)
                    for ((role, get) in roles) err += dist(get(s), argb(p.getString(role))) }
                if (err < best.third) best = Triple(seed, name, err)
            }
            out.put(l.getString("id"), JSONObject().put("seed", "%06X".format(best.first and 0xFFFFFF)).put("style", best.second)
                .put("error", "%.3f".format(best.third / 10).toDouble())) // mean OKLab distance per role
        }
        File("../tools/monet.json").writeText(out.entries.joinToString(",\n", "{\n", "\n}\n") { (k, v) -> " \"$k\": $v" })
        assertTrue(out.size == looks.length())
    }

    private fun argb(hex: String): Int { val h = hex.removePrefix("#"); return (0xFF shl 24) or h.takeLast(6).toInt(16) }
    private fun dist(a: Int, b: Int): Double { val p = lab(a); val q = lab(b)
        return sqrt((p[0] - q[0]).pow(2) + (p[1] - q[1]).pow(2) + (p[2] - q[2]).pow(2)) }
    private fun lab(c: Int): DoubleArray {
        fun lin(v: Int) = (v / 255.0).let { if (it <= 0.04045) it / 12.92 else ((it + 0.055) / 1.055).pow(2.4) }
        val r = lin((c shr 16) and 0xFF); val g = lin((c shr 8) and 0xFF); val b = lin(c and 0xFF)
        val l = cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
        val m = cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
        val s = cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
        return doubleArrayOf(0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
            1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)
    }
}
