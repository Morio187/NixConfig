package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

// what the web suggestions may ask DuckDuckGo for, and what is shown of its answer (WebSuggest.kt)
class WebSuggestTest {
    @Test fun wordsAreAskedForFromThreeLettersOn() {
        assertEquals("esp", WebSuggest.wants("esp"))
        assertEquals("how to descale", WebSuggest.wants(" how to descale "))
        for (q in listOf("", "es", "e 5 s", "a1 2")) assertNull(q, WebSuggest.wants(q))
    }

    @Test fun sumsCommandsAndAddressesStayHere() {
        for (q in listOf("12*3 cm", "20 usd in eur", "5 miles in km", "ask why is it brown", "ask", "translate good morning", "translate", "übersetze hallo", "why is it brown?",
            "me@example.com", "https://example.com", "call 0331 123456")) assertNull(q, WebSuggest.wants(q))
    }

    @Test fun aPastedTextStaysHereUntilItsWordsChange() {
        for (q in listOf("flat white", "flat white ", " flat white")) assertNull(q, WebSuggest.wants(q, "flat white"))
        assertEquals("flat whites", WebSuggest.wants("flat whites", "flat white"))
    }

    @Test fun aContactsNameStaysHere() {
        val names = WebSuggest.words("Anna-Lena Müller").toSet()
        for (t in listOf("anna", "ANN", "müll", "mull", "anna birthday", "flowers for lena", "flowers for len")) assertTrue(t, WebSuggest.named(t, names))
        for (t in listOf("espresso", "milk", "an espresso")) assertFalse(t, WebSuggest.named(t, names))
        assertFalse(WebSuggest.named("anna", emptySet()))
    }

    @Test fun threeAnswersThatSayMore() {
        assertEquals(listOf("latte art", "latte macchiato", "latte bowl"), WebSuggest.parse("""["latte",["Latte","latte art","latte macchiato","latte art","latte bowl","latte cup"]]""", "latte"))
        assertEquals("https://duckduckgo.com/ac/?type=list&q=caf%C3%A9+%26+bar", WebSuggest.url("café & bar"))
    }
}
