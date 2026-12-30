package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.time.LocalDateTime

// which day's menu shows and how a dish reads (crema/services/Mensa.qml's rules)
class MensaTest {
    private fun day(date: String, closed: Boolean, vararg meals: String) = """{"date":"$date","closed":$closed,"meals":[${meals.joinToString(",")}]}"""
    private fun meal(cat: String, name: String, price: String) = """{"name":"$name","category":"$cat","prices":{"students":$price}}"""
    private val json = "[" + listOf(
        day("2027-01-11", false, meal("Salattheke", "Schale", "1.1"), meal("Angebot 3", "Currywurst  mit\\n Sauce, Pommes", "2.5"), meal("Angebot 1", "Suppe", "null")),
        day("2027-01-12", true),
        day("2027-01-13", false, meal("Angebot 2", "Pasta", "3.05")),
    ).joinToString(",") + "]"
    private fun at(s: String) = Mensa.pick(json, LocalDateTime.parse(s))

    @Test fun todayUntilThreeThenTheNextOpenDay() {
        assertEquals("2027-01-11", at("2027-01-10T20:00").let { it!!.date.toString() })
        assertEquals("2027-01-11", at("2027-01-11T14:59").let { it!!.date.toString() })
        assertEquals("2027-01-13", at("2027-01-11T15:00").let { it!!.date.toString() }) // the 12th is closed
        assertNull(at("2027-01-13T15:00"))
        assertNull(Mensa.pick("[]", LocalDateTime.parse("2027-01-11T10:00")))
    }

    @Test fun onlyTheFourOffersInTheirOrderAtTheStudentPrice() =
        assertEquals(listOf("Suppe" to "–", "Currywurst mit Sauce" to "2,50"), at("2027-01-11T10:00")!!.meals.map { it.name to it.price })
}
