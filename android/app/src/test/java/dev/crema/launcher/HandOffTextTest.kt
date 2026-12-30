package dev.crema.launcher

import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.input.TextFieldValue
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

// what a search hands on, and where dictated words land (HandOff.kt)
class HandOffTextTest {
    @Test fun aQuestionIsWhatFollowsAskOrEndsInAQuestionMark() {
        assertEquals("why is the sky blue", HandOff.question("ask why is the sky blue"))
        assertEquals("why?", HandOff.question("Ask the barista: why?"))
        assertEquals("wie warm wird es", HandOff.question("frag den Barista wie warm wird es"))
        assertEquals("was ist das", HandOff.question("Frage: was ist das"))
        assertEquals("how far is the moon?", HandOff.question(" how far is the moon? "))
        for (q in listOf("", "ask", "asking price", "tasks today", "fragment", "maps", "?", "ab?")) assertNull(q, HandOff.question(q))
    }

    @Test fun onlyWordsAfterTranslateAreTranslated() {
        assertEquals("good morning", HandOff.toTranslate("translate good morning"))
        assertEquals("guten Tag", HandOff.toTranslate("Übersetze: guten Tag"))
        for (q in listOf("translate", "translate ", "translator app", "google translate")) assertNull(q, HandOff.toTranslate(q))
    }

    @Test fun whatWasSaidGoesInAtTheCursor() {
        fun said(t: String, a: Int, b: Int = a) = HandOff.said(TextFieldValue(t, TextRange(a, b)), "oat milk").let { it.text to it.selection.min }
        assertEquals("oat milk" to 8, said("", 0))
        assertEquals("buy oat milk" to 12, said("buy", 3))
        assertEquals("buy\noat milk" to 12, said("buy\n", 4))
        assertEquals("buy oat milk now" to 12, said("buy beans now", 4, 9))
        assertEquals("buy oat milk now" to 12, said("buy beans now", 9, 4)) // selected backwards
    }
}
