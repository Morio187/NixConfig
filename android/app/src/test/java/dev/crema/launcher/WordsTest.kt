package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

// every word in words.xml has its German twin, and the English one there is the very text the code looks it up by
class WordsTest {
    private fun words(dir: String) = Regex("""<string name="(w_\w+)">(.*)</string>""").findAll(File("src/main/res/$dir/words.xml").readText())
        .associate { it.groupValues[1] to it.groupValues[2].replace("\\'", "'").replace("&amp;", "&").replace("&lt;", "<") }

    @Test fun everyWordHasItsGermanTwin() {
        val en = words("values"); val de = words("values-de")
        assertEquals(en.keys, de.keys)
        assertTrue("the words are there", en.size > 80)
        for ((k, v) in en) assertTrue("$k: \"$v\" is no text Words.of knows", Words.known(v))
    }
}
