package dev.crema.launcher

import kotlin.math.cbrt
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.sqrt

// An app's mark as ink: one alpha channel, cropped tight, so every look can tint it and every tile shows it the same size.
// A drawing on clear ground is its own silhouette. A full icon (its fill plus its mark) is read by colour: the ink is how
// far each pixel is from the icon's own fill, so a white note on green, or a red N on black, comes out as the note and
// the N with their inner lines, never a filled blob. Pure over ARGB pixels, so it is tested off the device (GlyphTest).
object Glyph {
    class Ink(val alpha: IntArray, val side: Int, val kind: String)

    // the themed (monochrome) layer when it holds a mark, else the full icon read by colour: a themed layer that is one
    // solid block would come out as a filled square on the plate
    fun pick(mono: IntArray?, full: IntArray, w: Int, h: Int): Ink? {
        val m = mono?.let { of(it, w, h, mono = true) }
        return if (m != null && m.alpha.count { it > 200 } < m.alpha.size * 0.9f) m else of(full, w, h, mono = false)
    }

    fun of(px: IntArray, w: Int, h: Int, mono: Boolean): Ink? {
        val n = w * h
        val opaque = px.count { it ushr 24 > 128 }
        val ink = IntArray(n)
        val kind: String
        if (mono || opaque < n * 0.38f) {
            for (i in 0 until n) ink[i] = px[i] ushr 24
            kind = if (mono) "mono" else "shape"
        } else {
            val fill = fill(px)
            val d = FloatArray(n) { i -> if (px[i] ushr 24 < 16) 0f else dist(px[i], fill) }
            val top = d.sorted()[(n * 0.98f).toInt().coerceAtMost(n - 1)]
            if (top < 0.08f) return null // one colour throughout: nothing to read
            val lo = 0.05f; val hi = max(top * 0.6f, lo + 0.02f)
            for (i in 0 until n) ink[i] = (((d[i] - lo) / (hi - lo)).coerceIn(0f, 1f) * (px[i] ushr 24)).toInt()
            kind = if (busy(d, top)) { posterize(ink); "art" } else "tonal"
        }
        // crop to the mark, centred in a square
        var x0 = w; var y0 = h; var x1 = -1; var y1 = -1; var sum = 0L
        for (y in 0 until h) for (x in 0 until w) { val a = ink[y * w + x]; sum += a
            if (a > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y } }
        if (x1 < 0 || sum < n * 255L / 100 || max(x1 - x0, y1 - y0) < w / 8) return null // near-empty: not a mark
        val side = max(x1 - x0, y1 - y0) + 1
        val ox = x0 - (side - (x1 - x0 + 1)) / 2; val oy = y0 - (side - (y1 - y0 + 1)) / 2
        val out = IntArray(side * side)
        for (y in 0 until side) for (x in 0 until side) {
            val sx = ox + x; val sy = oy + y
            if (sx in 0 until w && sy in 0 until h) out[y * side + x] = ink[sy * w + sx]
        }
        return Ink(out, side, kind)
    }

    // a painting rather than a mark: a mark's colours sit at its fill or far from it (only its edges between); a
    // painting's spread across. Busy when over 45 % of what is not fill lies in the middle half
    private fun busy(d: FloatArray, top: Float): Boolean {
        val on = d.count { it > top * 0.1f }
        return on > 0 && d.count { it > top * 0.25f && it < top * 0.75f } > on * 0.45f
    }
    // a painting as two tones, cut at Otsu's level: the shapes of the art without its noise
    private fun posterize(ink: IntArray) {
        val h = IntArray(256); for (a in ink) h[a]++
        val total = ink.size; val sumAll = (0..255).sumOf { it.toLong() * h[it] }
        var wB = 0; var sumB = 0L; var best = -1.0; var cut = 128
        for (t in 0..255) { wB += h[t]; if (wB == 0) continue; val wF = total - wB; if (wF == 0) break
            sumB += t.toLong() * h[t]; val mB = sumB.toDouble() / wB; val mF = (sumAll - sumB).toDouble() / wF
            val v = wB.toDouble() * wF * (mB - mF) * (mB - mF); if (v > best) { best = v; cut = t } }
        for (i in ink.indices) ink[i] = if (ink[i] > cut) 255 else 0
    }

    // the icon's fill: the most common colour among its solid pixels (4 bits a channel), averaged
    private fun fill(px: IntArray): Int {
        val count = HashMap<Int, IntArray>()
        for (c in px) if (c ushr 24 > 200) {
            val k = ((c shr 20) and 0xF shl 8) or ((c shr 12) and 0xF shl 4) or ((c shr 4) and 0xF)
            val s = count.getOrPut(k) { IntArray(4) }
            s[0]++; s[1] += (c shr 16) and 0xFF; s[2] += (c shr 8) and 0xFF; s[3] += c and 0xFF
        }
        val s = count.values.maxByOrNull { it[0] } ?: return 0
        return (0xFF shl 24) or (s[1] / s[0] shl 16) or (s[2] / s[0] shl 8) or (s[3] / s[0])
    }

    // distance in OKLab, where equal steps look equal
    private fun dist(a: Int, b: Int): Float { val p = lab(a); val q = lab(b)
        return sqrt((p[0] - q[0]).pow(2) + (p[1] - q[1]).pow(2) + (p[2] - q[2]).pow(2)) }
    private fun lab(c: Int): FloatArray {
        fun lin(v: Int) = (v / 255f).let { if (it <= 0.04045f) it / 12.92f else ((it + 0.055f) / 1.055f).pow(2.4f) }
        val r = lin((c shr 16) and 0xFF); val g = lin((c shr 8) and 0xFF); val b = lin(c and 0xFF)
        val l = cbrt(0.4122214708f * r + 0.5363325363f * g + 0.0514459929f * b)
        val m = cbrt(0.2119034982f * r + 0.6806995451f * g + 0.1073969566f * b)
        val s = cbrt(0.0883024619f * r + 0.2817188376f * g + 0.6299787005f * b)
        return floatArrayOf(0.2104542553f * l + 0.7936177850f * m - 0.0040720468f * s,
            1.9779984951f * l - 2.4285922050f * m + 0.4505937099f * s,
            0.0259040371f * l + 0.7827717662f * m - 0.8086757660f * s)
    }
}
