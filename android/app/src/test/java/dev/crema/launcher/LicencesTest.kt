package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File

// every open-source part crema ships comes with its licence: each font tools/export.js put in the app has a row in the
// fonts' index, and every licence text the Licences page opens is there and not empty
class LicencesTest {
    private val assets = File("src/main/assets")
    private val index = File(assets, "licences/fonts/index.tsv").readLines().filter { it.isNotBlank() }.associate { it.split('\t').let { p -> p[0] to p[1] } }

    @Test fun everyFontInTheAppHasItsLicence() {
        val fonts = File(assets, "fonts")
        assumeTrue("run tools/export.js first", fonts.isDirectory)
        for (f in fonts.listFiles()!!) {
            val lic = index[f.name]
            assertTrue("${f.name} has no row in index.tsv", lic != null)
            assertTrue("${f.name}: $lic is missing or empty", File(assets, "licences/fonts/$lic").length() > 0)
        }
    }

    @Test fun everyLicenceTextIsThereAndNotEmpty() {
        val all = File(assets, "licences").walk().filter { it.isFile }.toList() + File(assets, "tessdata/LICENSE")
        assertTrue(all.size > 40)
        for (f in all) assertTrue("$f is empty", f.length() > 0)
        for (lic in index.values) assertTrue("$lic is missing", File(assets, "licences/fonts/$lic").isFile)
    }

    @Test fun thePageListsTheOcrPartsAndEachFontLicenceOnce() {
        val parts = openSourceParts(File(assets, "licences/fonts/index.tsv").readText())
        assertEquals(6 + index.values.toSet().size, parts.size)
        assertTrue(parts.any { it.first == "Tesseract" } && parts.any { it.first.startsWith("Fraunces") })
        for ((name, path) in parts) assertTrue("$name: $path", File(assets, path).length() > 0)
    }
}
