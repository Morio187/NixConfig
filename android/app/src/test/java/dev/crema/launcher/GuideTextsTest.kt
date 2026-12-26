package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

// the house guide: every feature in English and German, and every Home settings section, page and home menu row named in it
class GuideTextsTest {
    private val code = "src/main/java/dev/crema/launcher"
    private fun words(dir: String) = Regex("""<string name="(w_\w+)">(.*)</string>""").findAll(File("src/main/res/$dir/words.xml").readText())
        .associate { it.groupValues[1] to it.groupValues[2].replace("\\'", "'").replace("&amp;", "&") }
    private val en = guideIn(false).flatMap { it.second }.joinToString("\n") { "${it.first} ${it.second}" }
    private val de = guideIn(true).flatMap { it.second }.joinToString("\n") { "${it.first} ${it.second}" }

    @Test fun everyFeatureHasBothLanguages() {
        for (a in guide) {
            assertTrue(a.name, a.name.isNotBlank() && a.nameDe.isNotBlank() && a.tips.isNotEmpty())
            for (t in a.tips) {
                assertTrue(t.name, listOf(t.name, t.text, t.nameDe, t.textDe).none { it.isBlank() })
                assertNotEquals("${t.name}: the German text is the English one", t.text, t.textDe)
            }
        }
        val names = guide.flatMap { a -> a.tips.map { it.name } }
        assertEquals("a feature twice", names.size, names.toSet().size)
    }

    // Home settings' sections, read from Settings.kt, each named after an arrow in its own words in both languages
    @Test fun everySettingsSectionIsInTheGuide() {
        val settings = File("$code/Settings.kt").readText()
        val main = settings.substringAfter("title(\"Home settings\")")
        val sections = Regex("""header\("([^"]+)"\)""").findAll(main).map { it.groupValues[1] }.toList()
        assertTrue("the sections were read", sections.size >= 10)
        val german = words("values-de")
        val twin = words("values").entries.associate { (k, v) -> v to german[k] }
        for (s in sections) {
            assertTrue("\"→ $s\" in the guide", "→ $s" in en)
            assertTrue("\"→ ${twin[s]}\" in the German guide", twin[s] != null && "→ ${twin[s]}" in de)
        }
    }

    // the pages Home settings opens (Settings.kt's and Clean up's titles) and home's hold menu, each named
    @Test fun everySettingsPageAndMenuRowIsInTheGuide() {
        val titles = listOf("Settings.kt", "CleanUp.kt").flatMap { f -> Regex("""title\("([^"]+)"\)""").findAll(File("$code/$f").readText()).map { it.groupValues[1] }.toList() } - "Home settings"
        assertTrue("the pages were read", titles.size >= 6)
        val menu = listOf("Looks", "Wallpaper", "Widgets", "Café club", "The cat's place", "More", "Home settings",
            "All apps", "Today", "Napkin", "Order pad", "To-dos", "House guide", "Control centre")
        for (k in titles + menu) assertTrue("\"$k\" in the guide", en.contains(k, true))
    }
}
