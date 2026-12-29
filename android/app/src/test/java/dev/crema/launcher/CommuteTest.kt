package dev.crema.launcher

import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

// the commute (Commute.kt): only stop numbers go out, to v6.bvg.transport.rest; the answers here are a fake receiver's
class CommuteTest {
    @After fun real() { fetchForTests = null }
    private val answer = """{"departures":[
        {"plannedWhen":"2026-12-29T07:54:00+01:00","delay":240,"cancelled":false,"direction":"S Wannsee Bhf","line":{"name":"S5"},"stop":{"name":"S Griebnitzsee Bhf"}},
        {"plannedWhen":"2026-12-29T07:44:00+01:00","cancelled":true,"delay":null,"direction":"S Wannsee Bhf","line":{"name":"S5"},"stop":{"name":"S Griebnitzsee Bhf"}},
        {"plannedWhen":"2026-12-29T08:04:00+01:00","delay":30,"direction":"S Wannsee Bhf","line":{"name":"S5"},"stop":{"name":"S Griebnitzsee Bhf"}},
        {"plannedWhen":"2026-12-29T08:14:00+01:00","delay":null,"direction":"S Wannsee Bhf","line":{"name":"S5"},"stop":{"name":"S Griebnitzsee Bhf"}}],
        "realtimeDataUpdatedAt":1}"""

    @Test fun onlyStopNumbersLeaveThePhone() {
        assertEquals(listOf("900230999", "900100003"), Commute.stops("900230999, home street 5, 900100003 x;y 900230999 ../stops 900100003;rm"))
        assertEquals(emptyList<String>(), Commute.stops("Alexanderplatz"))
        val asked = mutableListOf<String>()
        fetchForTests = { asked.add(it); answer }
        Commute.read(Commute.stops("900230999, Alexanderplatz")) { it }
        assertEquals(listOf("https://v6.bvg.transport.rest/stops/900230999/departures?duration=45&results=4&remarks=false"), asked)
        assertTrue(asked.all { java.net.URI(it).host == Commute.HOST })
    }

    @Test fun aBoardReadsAsTheLaptopsLines() {
        fetchForTests = { answer }
        val b = Commute.read(listOf("900230999")) { if (it == "cancelled") "fällt aus" else it }!!.single()
        assertEquals("Griebnitzsee", b.name)
        assertEquals(listOf("S5 → Wannsee 07:44 fällt aus", "S5 → Wannsee 07:54 +4 min", "S5 → Wannsee 08:04 on time", "S5 → Wannsee 08:14 scheduled"), b.lines)
    }

    @Test fun noAnswerIsNoBoardAndNoError() {
        fetchForTests = { throw java.io.IOException("offline") }
        assertNull(Commute.read(listOf("900230999")) { it })
        fetchForTests = { "<html>busy</html>" }
        assertNull(Commute.read(listOf("900230999")) { it })
    }

    @Test fun aStopIsFoundByNameAndOnlyStopsComeBack() {
        val asked = mutableListOf<String>()
        fetchForTests = { asked.add(it); """[{"type":"stop","id":"900230003","name":"S Griebnitzsee Bhf"},{"type":"station","id":"900230003","name":"S Griebnitzsee Bhf"},
            {"type":"stop","id":"de:12054:900230999","name":"Griebnitzsee/Ufer"},{"type":"location","id":"1","name":"Griebnitzstraße 5"},
            {"type":"stop","id":"900230004","name":""},{"type":"station","id":"900230005","name":"Griebnitzsee, Rudolf-Breitscheid-Str."}]""" }
        assertEquals(listOf("900230003" to "S Griebnitzsee Bhf", "900230005" to "Griebnitzsee, Rudolf-Breitscheid-Str."),
            Commute.search(" Griebnitzsee & Co ")!!.map { it.id to it.name })
        assertEquals(listOf("https://v6.bvg.transport.rest/locations?query=Griebnitzsee+%26+Co&results=6&poi=false&addresses=false"), asked)
        assertTrue(asked.all { java.net.URI(it).host == Commute.HOST })
        fetchForTests = { throw java.io.IOException("offline") }
        assertNull(Commute.search("Griebnitzsee"))
        fetchForTests = { "<html>busy</html>" }
        assertNull(Commute.search("Griebnitzsee"))
    }
}
