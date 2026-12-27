package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.time.ZoneId
import java.time.ZonedDateTime
import java.util.Locale

// every word in words.xml has its German twin, and the English one there is the very text the code looks it up by
class WordsTest {
    private fun words(dir: String) = Regex("""<string name="(w_\w+)">(.*)</string>""").findAll(File("src/main/res/$dir/words.xml").readText())
        .associate { it.groupValues[1] to it.groupValues[2].replace("\\'", "'").replace("&amp;", "&").replace("&lt;", "<") }

    @Test fun everyWordHasItsGermanTwin() {
        val en = words("values"); val de = words("values-de")
        assertEquals(en.keys, de.keys)
        assertTrue("the words are there", en.size > 80)
        for ((k, v) in en) assertTrue("$k: \"$v\" is no text Words.of knows", Words.known(v))
        // the German says the same numbers and names: every %1$d, %2$s of the English, no more
        val args = Regex("""%\d\$[sd]""")
        for ((k, v) in en) {
            assertTrue("$k has no German", de[k]!!.isNotBlank())
            assertEquals("$k's German takes other values", args.findAll(v).map { it.value }.toSet(), args.findAll(de[k]!!).map { it.value }.toSet())
        }
    }

    // Sums' answers and Today's days, which are built outside Compose, speak German through their say: here the files' own twins
    @Test fun sumsAndTodayAnswerInGerman() {
        val en = words("values"); val de = words("values-de")
        val byEn = en.entries.associate { it.value to de.getValue(it.key) }
        val german = { s: String -> byEn[s] ?: s }
        val zone = ZoneId.of("Europe/Berlin")
        val now = ZonedDateTime.of(2026, 12, 23, 12, 0, 0, 0, zone)
        assertEquals("In 2 Tagen", Sums.answer("25 december 2026", now, Locale.GERMANY, german)?.sub)
        assertEquals("vor 1 Tag", Sums.answer("22 december 2026", now, Locale.GERMANY, german)?.sub)
        assertEquals("Heute", Sums.answer("23 december 2026", now, Locale.GERMANY, german)?.sub)
        assertEquals("In 2 days", Sums.answer("25 december 2026", now, Locale.UK)?.sub) // English unchanged without
        val tomorrow = ZonedDateTime.of(2026, 12, 24, 9, 0, 0, 0, zone).toInstant().toEpochMilli()
        assertEquals("Morgen 09:00", Today.whenOf(tomorrow, false, now.toInstant().toEpochMilli(), zone, Locale.GERMANY, say = german))
    }
}
