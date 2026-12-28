package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate
import java.util.Locale

class RatesTest {
    // the ECB's daily table as it comes, cut to a few rows: euros are the base
    private val xml = """<?xml version="1.0" encoding="UTF-8"?>
<gesmes:Envelope xmlns:gesmes="http://www.gesmes.org/xml/2002-08-01" xmlns="http://www.ecb.int/vocabulary/2002-08-01/eurofxref">
	<gesmes:subject>Reference rates</gesmes:subject>
	<Cube>
		<Cube time='2026-12-24'>
			<Cube currency='USD' rate='1.2500'/>
			<Cube currency='JPY' rate='160.00'/>
			<Cube currency='GBP' rate='0.8000'/>
			<Cube currency='CHF' rate='0.9400'/>
		</Cube>
	</Cube>
</gesmes:Envelope>"""
    private val table = Rates.parse(xml)!!
    private fun says(want: String, q: String, locale: Locale = Locale.UK) = assertEquals(q, want, Rates.answer(q, table, locale)?.text)

    @Test fun theTableReads() {
        assertEquals(LocalDate.of(2026, 12, 24), table.date)
        assertEquals("1.2500", table.perEur["USD"]!!.toPlainString())
        assertEquals(5, table.perEur.size) // EUR itself counts as 1
        assertNull(Rates.parse("<html>not the table</html>"))
    }
    @Test fun codesSignsAndWords() {
        says("16.00 EUR", "20 usd in eur"); says("16.00 EUR", "20 $ in €"); says("16.00 EUR", "20$ in €"); says("16.00 EUR", "$20 in €")
        says("16.00 EUR", "20 dollar in euro"); says("16.00 EUR", "20 Dollar in Euro"); says("16.00 EUR", "20 dollars to euros")
        says("25.00 USD", "20 eur to usd"); says("16.00 GBP", "25 usd in gbp"); says("3200.00 JPY", "25 usd in yen")
        says("16,00 EUR", "20 dollar in euro", Locale.GERMANY); says("16,00 EUR", "20 Dollar nach Euro", Locale.GERMANY)
    }
    @Test fun decimalCommaAndPoint() {
        says("10.00 EUR", "12.5 usd in eur"); says("10.00 EUR", "12,5 usd in eur"); says("10,00 EUR", "12,5 usd in eur", Locale.GERMANY)
        says("1000.00 EUR", "1,250 usd in eur"); says("1000,00 EUR", "1.250 usd in eur", Locale.GERMANY)
    }
    @Test fun theRatesDateShows() {
        val a = Rates.answer("20 usd in eur", table, Locale.UK)!!
        assertTrue(a.sub, a.sub.contains("24 Dec 2026"))
        assertTrue(a.sub, a.sub.startsWith("20 USD"))
    }
    @Test fun withoutATableItSaysSo() {
        val a = Rates.answer("20 usd in eur", null, Locale.UK)!!
        assertFalse(a.text, a.text.any { it.isDigit() })
        assertTrue(Rates.asks("20 $ in €", Locale.UK))
    }
    @Test fun notACurrencyQuestion() {
        for (q in listOf("250 ml to oz", "2+3", "20 in eur", "usd in eur", "20 usd in kg", "20 abc in eur", "time in Tokyo", "20 usd"))
            assertNull(q, Rates.answer(q, table, Locale.UK))
        assertFalse(Rates.asks("250 ml to oz", Locale.UK))
    }
    @Test fun aDayOldTableIsFetchedAgainOnlyOnce() {
        val day = 24 * 3600_000L
        assertTrue(Rates.due(fetchedAt = 0, now = day * 400, triedAt = 0))
        assertFalse(Rates.due(fetchedAt = day * 400 - 1000, now = day * 400, triedAt = 0))
        assertTrue(Rates.due(fetchedAt = day * 399 - 1, now = day * 400, triedAt = 0))
        assertFalse("a failed try waits", Rates.due(fetchedAt = 0, now = day * 400, triedAt = day * 400 - 60_000))
    }
}
