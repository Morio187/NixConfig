package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class GlyphTest {
    private val w = 64
    private fun icon(fill: Int, mark: Int, inMark: (Int, Int) -> Boolean) =
        IntArray(w * w) { i -> if (inMark(i % w, i / w)) mark else fill }

    @Test fun aWhiteNoteOnGreenComesOutAsTheNoteNotABlob() {
        val px = icon(0xFF1DB954.toInt(), 0xFFFFFFFF.toInt()) { x, y -> x in 24..39 && y in 20..43 }
        val ink = Glyph.of(px, w, w, mono = false)!!
        assertEquals("tonal", ink.kind)
        assertEquals(24, ink.side) // cropped to the mark: 16 x 24, squared on its long side
        assertTrue(ink.alpha[ink.side * 12 + 12] > 200) // the mark is ink
        assertEquals(0, ink.alpha[ink.side * 12 + 2]) // the fill beside it is not
    }

    @Test fun aFlatIconHasNoMark() {
        assertNull(Glyph.of(IntArray(w * w) { 0xFFE04040.toInt() }, w, w, mono = false))
    }

    @Test fun aDrawingOnClearGroundIsItsOwnSilhouette() {
        val px = icon(0, 0xFF202020.toInt()) { x, y -> x in 10..29 && y in 10..29 }
        val ink = Glyph.of(px, w, w, mono = false)!!
        assertEquals("shape", ink.kind)
        assertEquals(20, ink.side)
    }

    @Test fun aSpeckIsNotAMark() {
        assertNull(Glyph.of(icon(0, 0xFFFFFFFF.toInt()) { x, y -> x == 5 && y == 5 }, w, w, mono = true))
    }
}
