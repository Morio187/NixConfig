package dev.crema.launcher

import org.json.JSONArray
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

// text to and from the laptop: the same rules as the laptop's (crema/dev/tests/send-test.js)
class SendTextTest {
    private fun w(vararg t: Long) = t.map { SendText.Item(it, "x") }
    @Test fun onlyWellFormedNewerTextsWaitOldestFirst() {
        val l = JSONArray("""[{"t":3,"text":"c"},null,{"t":"4","text":"no"},{"t":2},{"t":1,"text":"a"}]""")
        assertEquals(listOf("a", "c"), SendText.waiting(l, 0).map { it.text })
        assertEquals(listOf("c"), SendText.waiting(l, 1).map { it.text })
        assertEquals(emptyList<SendText.Item>(), SendText.waiting(null, 0))
        assertEquals(SendText.waiting(l, 0), SendText.waiting(JSONArray(SendText.json(SendText.waiting(l, 0))), 0))
    }
    @Test fun theTimeAlwaysRises() {
        assertEquals(100L, SendText.next(emptyList(), 0, 100))
        assertEquals(101L, SendText.next(w(100), 0, 100))
        assertEquals(501L, SendText.next(emptyList(), 500, 100))
    }
    @Test fun emptyLongAndTooManyStayHere() {
        assertEquals("There is no text to send", SendText.wrong(emptyList(), " \n"))
        assertNull(SendText.wrong(emptyList(), "x".repeat(4000)))
        assertEquals("Not sent: longer than 4,000 characters", SendText.wrong(emptyList(), "x".repeat(4001)))
        assertNull(SendText.wrong(w(*LongArray(9) { it + 1L }), "x"))
        assertEquals("Not sent: 10 texts are waiting for the laptop already", SendText.wrong(w(*LongArray(10) { it + 1L }), "x"))
    }
    @Test fun onlyWebAddressesAreLinks() {
        assertEquals("https://example.org/a?b=1&c=2", SendText.link("see https://example.org/a?b=1&c=2."))
        assertEquals("http://example.org", SendText.link("(http://example.org)"))
        for (t in listOf("javascript:alert(1)", "file:///etc/passwd", "intent://x#Intent;end", "example.org", "xhttps://a.b", "")) assertNull(t, SendText.link(t))
    }
    @Test fun sendInTheSearch() {
        assertEquals("milk and eggs", SendText.toSend("send milk and eggs"))
        assertEquals("Milch", SendText.toSend("Sende: Milch"))
        assertNull(SendText.toSend("sender"))
        assertNull(SendText.toSend("send "))
    }
}
