package dev.crema.launcher

import android.graphics.Bitmap
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

// the import with Android's own decoder: a made-up picture drawn here (no real wallpaper), a cut copy of it, and garbage.
// Only in a made-up folder under the cache, never the app's walls folder
class WallImportDeviceTest {
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext

    private fun webp(): ByteArray = ByteArrayOutputStream().also { o ->
        Bitmap.createBitmap(64, 128, Bitmap.Config.ARGB_8888).apply { eraseColor(0xff336699.toInt()) }.compress(Bitmap.CompressFormat.WEBP_LOSSLESS, 100, o)
    }.toByteArray()

    @Test fun onlyPicturesThatDecodeComeIn() {
        val dir = File(ctx.cacheDir, "wall-import-test").apply { deleteRecursively(); mkdirs() }
        try {
            val good = webp()
            val zip = ByteArrayOutputStream().also { b -> ZipOutputStream(b).use { z ->
                for ((n, d) in listOf("house-latte.webp" to good, "house-espresso.webp" to good.copyOf(good.size / 3), "teashop.jpg" to "not a picture".toByteArray())) {
                    z.putNextEntry(ZipEntry(n)); z.write(d); z.closeEntry()
                }
            } }.toByteArray()
            val d = WallImport.unpack(zip.inputStream(), dir, WallImport.ids(ctx))
            assertEquals(WallImport.Done(looks = 1, skipped = 2, full = false), d)
            assertTrue(File(dir, "house-latte.webp").exists())
            assertFalse(File(dir, "house-espresso.webp").exists()); assertFalse(File(dir, "teashop.jpg").exists())
            WallImport.said(ctx, d).let { assertTrue(it, "1" in it && "2" in it && " · " in it) } // the calm line, in the phone's language
        } finally { dir.deleteRecursively() }
    }
}
