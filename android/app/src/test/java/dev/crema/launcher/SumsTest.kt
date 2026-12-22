package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.time.ZoneId
import java.time.ZonedDateTime
import java.util.Locale

class SumsTest {
    private val now = ZonedDateTime.of(2026, 12, 22, 15, 0, 0, 0, ZoneId.of("Europe/Berlin")) // a Tuesday
    private fun ask(q: String, locale: Locale = Locale.UK) = Sums.answer(q, now, locale)
    private fun says(want: String, q: String, locale: Locale = Locale.UK) = assertEquals(q, want, ask(q, locale)?.text)
    private fun silent(vararg qs: String) = qs.forEach { assertNull(it, ask(it)) }

    @Test fun precedenceAndBrackets() {
        says("14", "2+3*4"); says("20", "(2+3)*4"); says("1", "7 - 4 - 2"); says("512", "2^3^2"); says("-4", "-2^2")
        says("-6", "2*-3"); says("12", "3 x 4"); says("4", "12 ÷ 3"); says("4", "2+2="); says("0.5", "2^-1"); says("3", "9^0.5")
    }
    @Test fun numbersReadAndWritten() {
        says("0.3", "0.1+0.2"); says("0.333333333333", "1/3"); says("121932631112635269", "123456789*987654321")
        says("4", "1,5+2.5"); says("4", "1.5+2,5", Locale.GERMANY); says("0,5", "1/2", Locale.GERMANY)
        says("1235.5", "1,234.5+1"); says("1235.5", "1.234,5+1"); says("1235", "1,234+1"); says("2.234", "1.234+1")
        says("1235", "1.234+1", Locale.GERMANY); says("1234568", "1,234,567+1"); says("1E+30", "10^30")
    }
    @Test fun percent() {
        says("12", "15% of 80"); says("220", "200 + 10%"); says("180", "200 - 10%"); says("20", "200 * 10%"); says("205", "200 + 10% of 50")
    }
    @Test fun nothingToWorkOut() {
        silent("1/0", "0^-1", "5/(2-2)", "(-1)^0.5", "9^9^9^9") // no such number
        silent("", " ", "2+", "2+3*", "(2+3", "2+3)", "()", "*", "-", "%", ".", "1..2+1", "1.2.3+1", "250 ml to", "250 ml t", "3pm in", "days until", "in 3") // half typed
        silent("42", "-5", "(5)", "50%", "1.5", "24.12", "+49 170 1234567", "0170-1234567", "(".repeat(5000) + "1") // asks nothing
        silent("2048", "7-Zip", "1Password", "9GAG", "Chrome", "X", "Maps", "1.1.1.1", "Screen Time", "Real-Time", "Link to Windows", "3D Live", "F1 TV", "May", "Days")
        silent("20 eur to usd", "5 km to kg", "25:00 to Tokyo", "13pm to Tokyo", "3pm in Nowhere", "31 feb 2027", "days until nothing")
    }
    @Test fun measures() {
        says("8.454 fl oz", "250 ml to oz"); says("236.588 ml", "8 oz in ml"); says("8.818 oz", "250g to oz")
        says("3.107 mi", "5 km to miles"); says("8.047 km", "5 Miles TO km"); says("7.62 cm", "3 in to cm"); says("3 in", "7.62 cm in in")
        says("62.137 mph", "100 km/h to mph"); says("32.292 ft²", "3 m^2 to sq ft"); says("120 min", "2 hours to min"); says("1 week", "7 days to weeks")
        says("40 Mbit", "5 MB to Mb"); says("5000 kB", "5 mb to kb"); says("0.0000001 km", "0.0001 m to km"); says("3,307 lb", "1,5 kg to lb", Locale.GERMANY)
        says("500 g", "0.5 kg to g"); says("1 km", "1,000 m to km")
    }
    @Test fun temperatures() {
        says("68 °F", "20 C to F"); says("0 °C", "32°F to °C"); says("-40 °F", "-40 celsius in fahrenheit"); says("293.15 K", "20 C to K")
    }
    @Test fun timesElsewhere() {
        says("23:00 in Tokyo", "time in Tokyo"); says("06:00 in Los Angeles", "what time is it in los angeles?"); says("09:00 in New York", "New York time")
        assertEquals("Tuesday, 22 December", ask("time in Tokyo")?.sub)
        says("04:00 in Tokyo, next day", "8pm to Tokyo"); assertEquals("20:00 here", ask("8pm to Tokyo")?.sub)
        says("18:00 in San Francisco, day before", "3am in San Francisco"); says("00:30 in Zurich, next day", "11:30 pm London to Zürich")
        says("00:00 in Tokyo, next day", "15:00 in london to tokyo"); assertEquals("15:00 in London", ask("15:00 in london to tokyo")?.sub)
        says("13:00 in Amsterdam", "12:00 GMT to Amsterdam"); says("05:30 in India", "12am utc to India")
    }
    @Test fun dates() {
        says("2 days", "days until 24 Dec"); says("10 days", "days until Jan 1"); says("355 days", "days since 1 jan"); says("1 day", "days until 23.12.")
        says("Thursday, 24 December 2026", "24.12.2026"); assertEquals("In 2 days", ask("2026-12-24")?.sub); assertEquals("Today", ask("22/12/2026")?.sub)
        says("Thursday, 24 December 2026", "Dec 24th, 2026"); says("Saturday, 24 July 2027", "24 july")
        says("Friday, 5 February 2027", "in 45 days"); says("Tuesday, 1 December 2026", "3 weeks ago")
        says("10 days", "24 dec to 3 jan"); says("364 days", "1.1.2027 to 31.12.2027")
        says("Thursday, 4 March 2027", "3/4/2027", Locale.US); says("Saturday, 3 April 2027", "3/4/2027")
    }
}
