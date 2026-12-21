package dev.crema.launcher

// The cat's per-frame geometry, a copy of CatMoves.js's ell, eyeLayers, tongueD and fangsD (they run every frame,
// too often for the JS isolate). CatGeometryTest checks it against fixtures the export writes from the JS itself.
object CatGeometry {
    const val NONE = "M0 0"

    private fun n(v: Double): String = if (v == Math.floor(v) && !v.isInfinite()) v.toLong().toString() else v.toString()

    fun ell(cx: Double, cy: Double, rx: Double, ry: Double): String =
        "M${n(cx - rx)} ${n(cy)}A${n(rx)} ${n(ry)} 0 1 0 ${n(cx + rx)} ${n(cy)}A${n(rx)} ${n(ry)} 0 1 0 ${n(cx - rx)} ${n(cy)}Z"

    fun tongueD(t: Double, k: Double): String {
        val l = 0.5 + 1.7 * t
        val y = 10.4 + l
        val c = k * t
        return "M5.9 10.4C6 ${n(y - 0.6)} 5.6 ${n(y)} ${n(4.9 - c)} ${n(y - 0.8 * c)}C${n(4.2 - 1.2 * c)} ${n(y - 0.2 - 1.4 * c)} 3.9 ${n(y - l / 2)} 4 10.4Z"
    }

    fun fangsD(m: Double): String {
        if (m < 0.9) return NONE
        val y = 10.2 + 0.5 * m - 1.05 * m + 0.15
        return "M4.3 ${n(y)}L4.55 ${n(y + 0.75)}L4.8 ${n(y)}ZM5.2 ${n(y)}L5.45 ${n(y + 0.75)}L5.7 ${n(y)}Z"
    }

    data class Eyes(val line: String = NONE, val iris: String = NONE, val pupil: String = NONE, val shine: String = NONE)

    fun eyeLayers(state: String, look: Double, lookY: Double): Eyes {
        val dx = look * 0.6
        val dy = lookY * 0.5
        val l = 4.3
        val rx = 8.1
        val y = 6.6
        fun dots(a: Double, b: Double) = ell(l + dx, y + dy, a, b) + ell(rx + dx, y + dy, a, b)
        val shutL = "M3.4 6.6Q4.3 7.5 5.2 6.6"
        val shutR = "M7.2 6.6Q8.1 7.5 9 6.6"
        return when (state) {
            "shut" -> Eyes(line = shutL + shutR)
            "happy" -> Eyes(line = "M3.4 7.1Q4.3 6 5.2 7.1M7.2 7.1Q8.1 6 9 7.1")
            "open" -> Eyes(pupil = dots(0.9, 1.05), shine = ell(l - 0.3 + dx, 6.2 + dy, 0.27, 0.27) + ell(rx - 0.3 + dx, 6.2 + dy, 0.27, 0.27))
            "wide" -> Eyes(pupil = dots(1.15, 1.3), shine = ell(l - 0.35 + dx, 6.1 + dy, 0.35, 0.35) + ell(rx - 0.35 + dx, 6.1 + dy, 0.35, 0.35))
            "half" -> Eyes(line = "M3.3 6.2H5.3M7.1 6.2H9.1", pupil = ell(l + dx, 6.8, 0.8, 0.55) + ell(rx + dx, 6.8, 0.8, 0.55))
            "squint" -> Eyes(line = "M3.4 5.9L5 6.6L3.4 7.3M9 5.9L7.4 6.6L9 7.3")
            "dizzy" -> Eyes(line = "M3.6 5.9L5 7.3M5 5.9L3.6 7.3M7.4 5.9L8.8 7.3M8.8 5.9L7.4 7.3")
            "winkL" -> Eyes(line = shutL, pupil = ell(rx + dx, y + dy, 0.9, 1.0))
            "winkR" -> Eyes(line = shutR, pupil = ell(l + dx, y + dy, 0.9, 1.0))
            "slit" -> Eyes(iris = ell(l, y, 1.0, 1.05) + ell(rx, y, 1.0, 1.05), pupil = ell(l + dx * 0.5, y, 0.28, 0.85) + ell(rx + dx * 0.5, y, 0.28, 0.85))
            else -> Eyes()
        }
    }
}
