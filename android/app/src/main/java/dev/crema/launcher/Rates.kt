package dev.crema.launcher

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import java.math.BigDecimal
import java.math.MathContext
import java.math.RoundingMode
import java.text.DecimalFormatSymbols
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Locale

// "20 usd in eur", "20 $ in €", "20 Dollar nach Euro": a currency in the drawer's search, from the European Central
// Bank's daily reference rates (the source the laptop's qalc takes its euro rates from). The whole table is fetched,
// at most once a day and only once a currency is asked; what was typed never leaves the phone. The last table is kept
// and answers offline, with its date.
object Rates {
    class Table(val date: LocalDate, val perEur: Map<String, BigDecimal>)

    const val URL = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml"
    private const val DAY = 24 * 3600_000L
    private const val RETRY = 15 * 60_000L // after a failed try (no network), the next currency asked may try again

    fun parse(xml: String): Table? {
        val date = Regex("time=['\"](\\d{4}-\\d{2}-\\d{2})['\"]").find(xml)?.groupValues?.get(1) ?: return null
        val rates = Regex("currency=['\"]([A-Z]{3})['\"]\\s+rate=['\"]([0-9.]+)['\"]").findAll(xml)
            .mapNotNull { m -> m.groupValues[2].toBigDecimalOrNull()?.takeIf { it.signum() > 0 }?.let { m.groupValues[1] to it } }.toMap()
        if (rates.isEmpty()) return null
        return Table(LocalDate.parse(date), rates + ("EUR" to BigDecimal.ONE))
    }

    // the ECB's currencies by code, and the signs and words people type for the common ones (English and German)
    private val codes = "EUR USD JPY BGN CZK DKK GBP HUF PLN RON SEK CHF ISK NOK TRY AUD BRL CAD CNY HKD IDR ILS INR KRW MXN MYR NZD PHP SGD THB ZAR".split(' ')
    private val names = mapOf(
        "€" to "EUR", "euro" to "EUR", "euros" to "EUR", "$" to "USD", "us$" to "USD", "dollar" to "USD", "dollars" to "USD",
        "£" to "GBP", "pound" to "GBP", "pounds" to "GBP", "pfund" to "GBP", "¥" to "JPY", "yen" to "JPY",
        "franc" to "CHF", "francs" to "CHF", "franken" to "CHF", "yuan" to "CNY", "rupee" to "INR", "rupees" to "INR",
        "zloty" to "PLN", "złoty" to "PLN", "won" to "KRW", "lira" to "TRY", "rand" to "ZAR", "real" to "BRL",
    )
    private fun code(s: String): String? = s.lowercase().let { names[it] ?: it.uppercase().takeIf { c -> c in codes } }

    private const val INTO = "(?:in|into|to|as|nach|zu)"
    private val amountFirst = Regex("(-?[0-9][0-9.,]*) ?([^\\s0-9.,]+) $INTO (\\S+)")
    private val signFirst = Regex("([^\\s0-9.,-]+) ?([0-9][0-9.,]*) $INTO (\\S+)")

    private class Ask(val amount: BigDecimal, val from: String, val into: String)
    private fun read(query: String, locale: Locale): Ask? {
        val q = query.trim().replace(Regex("\\s+"), " ").removeSuffix("?").trimEnd().lowercase()
        if (q.length > 60) return null
        val (n, from, into) = amountFirst.matchEntire(q)?.destructured?.let { (a, f, i) -> Triple(a, f, i) }
            ?: signFirst.matchEntire(q)?.destructured?.let { (f, a, i) -> Triple(a, f, i) } ?: return null
        val amount = Sums.number(n.removePrefix("-"), locale)?.let { if (n.startsWith("-")) it.negate() else it } ?: return null
        return Ask(amount, code(from) ?: return null, code(into) ?: return null)
    }

    // whether it is a currency question at all: the search fetches the table on the first one
    fun asks(query: String, locale: Locale = Locale.getDefault()) = read(query, locale) != null

    // null for anything not a currency question; without a table, one line that says there are no rates yet
    fun answer(query: String, table: Table?, locale: Locale = Locale.getDefault(), fetching: Boolean = false, say: (String) -> String = { it }): Sums.Answer? {
        val a = read(query, locale) ?: return null
        if (table == null) return Sums.Answer(say(if (fetching) "Getting the day's exchange rates…" else "No exchange rates yet: they need the internet once"), query.trim())
        val from = table.perEur[a.from] ?: return null
        val into = table.perEur[a.into] ?: return null
        val v = a.amount.divide(from, MathContext.DECIMAL128).multiply(into).setScale(2, RoundingMode.HALF_UP)
        val sep = DecimalFormatSymbols.getInstance(locale).decimalSeparator
        val asked = a.amount.stripTrailingZeros().toPlainString().replace('.', sep)
        val day = table.date.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(locale))
        return Sums.Answer("${v.toPlainString().replace('.', sep)} ${a.into}", say("%1\$s · ECB rates of %2\$s").format("$asked ${a.from}", day))
    }

    // fetch again once the kept table is a day old; a failed try waits a little before the next
    fun due(fetchedAt: Long, now: Long, triedAt: Long) = now - fetchedAt >= DAY && now - triedAt >= RETRY

    // ---- on the phone: the kept table, and the fetch

    val table = androidx.compose.runtime.mutableStateOf<Table?>(null)
    var fetching by androidx.compose.runtime.mutableStateOf(false)
    @Volatile internal var triedAt = 0L // internal: the tests start each case afresh
    private fun file(ctx: Context) = java.io.File(ctx.filesDir, "ecb-rates.xml")

    // the kept table, read once
    fun load(ctx: Context) {
        if (table.value == null) runCatching { parse(file(ctx).readText()) }.getOrNull()?.let { table.value = it }
    }

    // a currency was asked: the day's table, if the kept one is a day old (on a background thread)
    suspend fun want(ctx: Context) {
        val now = System.currentTimeMillis()
        val f = file(ctx)
        if (fetching || !due(if (f.exists()) f.lastModified() else 0L, now, triedAt)) return
        triedAt = now; fetching = true
        try {
            val got = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { runCatching { fetch(URL) }.getOrNull()?.takeIf { parse(it) != null } }
            if (got != null) {
                kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { f.writeText(got) }
                table.value = parse(got)
            }
        } finally { fetching = false }
    }
}
