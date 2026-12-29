package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

// its own small zips: made-up bytes, no real wallpaper. "Decodes" here means the bytes start with "PIC"
class WallImportTest {
    @get:Rule val tmp = TemporaryFolder()
    private val ids = setOf("house", "teashop", "neon-rain")
    private val pic = { f: java.io.File -> f.readBytes().let { it.size >= 3 && String(it, 0, 3) == "PIC" } }

    private fun zip(vararg e: Pair<String, ByteArray>) = ByteArrayOutputStream().also { b ->
        ZipOutputStream(b).use { z -> for ((n, d) in e) { z.putNextEntry(ZipEntry(n)); z.write(d); z.closeEntry() } }
    }.toByteArray()
    private fun good(n: Int = 10) = "PIC".toByteArray() + ByteArray(n)

    @Test fun onlyPlainNamesOfKnownLooks() {
        assertEquals("teashop.jpg", WallImport.name("teashop.jpg", ids))
        assertEquals("neon-rain-espresso.webp", WallImport.name("neon-rain-espresso.webp", ids))
        assertEquals("house-latte.webp", WallImport.name("house-latte.webp", ids))
        for (bad in listOf("../teashop.jpg", "walls/teashop.jpg", "..\\teashop.jpg", "/teashop.jpg", "unknown.jpg", "teashop.png",
                "teashop-latte.jpg", "teashop.webp", ".teashop.jpg", "neon.jpg", ""))
            assertNull(bad, WallImport.name(bad, ids))
    }

    @Test fun takesTheGoodSkipsTheRestAndNeverWritesOutside() {
        val dir = tmp.newFolder("walls")
        val d = WallImport.unpack(ByteArrayInputStream(zip(
            "teashop.jpg" to good(), "teashop-latte.webp" to good(), "neon-rain-espresso.webp" to good(),
            "../house-latte.webp" to good(), "unknown-latte.webp" to good(), "house-espresso.webp" to "broken".toByteArray(),
            "house.jpg" to good(200))), dir, ids, perFile = 100, decodes = pic)
        assertEquals(WallImport.Done(looks = 2, skipped = 4, full = false), d)
        assertEquals(setOf("teashop.jpg", "teashop-latte.webp", "neon-rain-espresso.webp"), dir.list()!!.toSet()) // no temp file left
        assertFalse(java.io.File(tmp.root, "house-latte.webp").exists())
    }

    @Test fun aBadFileNeverReplacesAGoodOne() {
        val dir = tmp.newFolder("walls")
        java.io.File(dir, "teashop-latte.webp").writeBytes(good(5))
        val before = java.io.File(dir, "teashop-latte.webp").readBytes()
        val d = WallImport.unpack(ByteArrayInputStream(zip("teashop-latte.webp" to "cut".toByteArray())), dir, ids, decodes = pic)
        assertEquals(WallImport.Done(0, 1, false), d)
        assertTrue(before.contentEquals(java.io.File(dir, "teashop-latte.webp").readBytes()))
        // a good one does
        WallImport.unpack(ByteArrayInputStream(zip("teashop-latte.webp" to good(50))), dir, ids, decodes = pic)
        assertEquals(53, java.io.File(dir, "teashop-latte.webp").length())
    }

    @Test fun stopsAtTheTotal() {
        val dir = tmp.newFolder("walls")
        val d = WallImport.unpack(ByteArrayInputStream(zip("teashop.jpg" to good(40), "house.jpg" to good(40), "neon-rain.jpg" to good(40))),
            dir, ids, perFile = 100, total = 100, decodes = pic)
        assertEquals(WallImport.Done(looks = 2, skipped = 1, full = true), d)
        assertEquals(setOf("teashop.jpg", "house.jpg"), dir.list()!!.toSet())
    }
}
