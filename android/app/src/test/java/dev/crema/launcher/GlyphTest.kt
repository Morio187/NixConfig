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

    @Test fun aPaintingComesOutTwoToned() {
        // a fill with a painted, mottled scene across it: art, not a mark
        val rnd = java.util.Random(7)
        val px = IntArray(w * w) { i -> val x = i % w; val y = i / w
            if (x in 8..55 && y in 8..55) { val v = 40 + rnd.nextInt(110); (0xFF shl 24) or (v shl 16) or (v shl 8) or v } else 0xFF102030.toInt() }
        val ink = Glyph.of(px, w, w, mono = false)!!
        assertEquals("art", ink.kind)
        assertTrue(ink.alpha.all { it == 0 || it == 255 })
    }

    // the blank Bershka tile on the Pixel (not confirmed on its icon): a themed layer that is one solid block came out
    // as a filled square; the full icon's own mark is read instead
    @Test fun aSolidThemedLayerFallsBackToTheIconsMark() {
        val mono = IntArray(w * w) { 0xFFFFFFFF.toInt() }
        val full = icon(0xFF000000.toInt(), 0xFFFFFFFF.toInt()) { x, y -> x in 24..39 && y in 20..43 }
        val ink = Glyph.pick(mono, full, w, w)!!
        assertEquals("tonal", ink.kind)
        assertEquals(24, ink.side)
    }

    @Test fun aThemedLayerWithAMarkIsKept() {
        val mono = icon(0, 0xFFFFFFFF.toInt()) { x, y -> x in 20..43 && y in 20..43 && (x < 26 || y < 26) }
        assertEquals("mono", Glyph.pick(mono, IntArray(w * w) { 0xFF000000.toInt() }, w, w)!!.kind)
    }
}
