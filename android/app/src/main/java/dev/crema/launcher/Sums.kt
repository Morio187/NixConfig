package dev.crema.launcher

import java.math.BigDecimal
import java.math.MathContext
import java.math.RoundingMode
import java.text.DecimalFormatSymbols
import java.text.Normalizer
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit
import java.util.Locale

// What the drawer's search answers by itself: a date, a time elsewhere, a measure ("250 ml to oz", as the laptop's
// launcher) or a sum. All on the phone, and typed text is only ever parsed, never run. Currencies are Rates.kt's: they need the day's table.
object Sums {
    data class Answer(val text: String, val sub: String)

    // say: the answer's words in the app's language (Words.of), English without
    fun answer(query: String, now: ZonedDateTime = ZonedDateTime.now(), locale: Locale = Locale.getDefault(), say: (String) -> String = { it }): Answer? {
        val q = query.trim().replace(Regex("\\s+"), " ").removeSuffix("?").trimEnd()
        if (q.isEmpty() || q.length > 100) return null // the length also bounds how deep brackets can nest
        val low = q.lowercase()
        return dates(low, now.toLocalDate(), locale, say) ?: times(low, now, locale, say) ?: measure(q, locale) ?: sum(q, locale)
    }

    // ---- numbers

    private val MC = MathContext.DECIMAL128
    private val grouped = Regex("[1-9]\\d{0,2}([.,])\\d{3}(?:\\1\\d{3})*(?:(?!\\1)[.,]\\d*)?")

    // "1.234,5" and "1,234.5" both read; a lone separator is the decimal one ("1,5", "1.5"), unless it stands where this
    // phone's language groups thousands ("1.234" in German). A leading zero is a phone number or a date, not a number
    internal fun number(s: String, locale: Locale): BigDecimal? {
        val seps = s.count { it == '.' || it == ',' }
        val group = grouped.matchEntire(s)?.groupValues?.get(1)
        val plain = when {
            Regex("0\\d.*").matches(s) -> return null
            group != null && (seps > 1 || group == DecimalFormatSymbols.getInstance(locale).groupingSeparator.toString()) -> s.replace(group, "")
            seps <= 1 -> s
            else -> return null
        }
        return plain.replace(',', '.').toBigDecimalOrNull()
    }

    // no thousands separators, so a copied answer pastes into any field as a number
    private fun show(v: BigDecimal, locale: Locale): String {
        if (v.signum() == 0) return "0"
        val n = v.stripTrailingZeros()
        val digits = whole(n)
        val text = if (digits > 21 || digits < -8) n.round(MathContext(6)).stripTrailingZeros().toString() else n.toPlainString()
        return text.replace('.', DecimalFormatSymbols.getInstance(locale).decimalSeparator)
    }
    private fun whole(v: BigDecimal) = v.precision().toLong() - v.scale() // digits before the point

    // ---- sums

    private fun sum(q: String, locale: Locale): Answer? {
        val s = q.removeSuffix("=").lowercase().replace(Regex("% ?of "), "%*").replace('×', '*').replace('·', '*').replace('x', '*').replace('÷', '/').replace('−', '-')
        val v = try { Reader(s, locale).all() } catch (e: ArithmeticException) { null } ?: return null
        return Answer(show(v.round(MathContext((whole(v) + 2).coerceIn(12, 34).toInt())), locale), q)
    }

    // + - over * / over a leading minus over ^ (right to left) over %. Whatever isn't a whole sum, and a division by
    // zero, ends in an ArithmeticException, as BigDecimal's own do
    private class Reader(private val s: String, private val locale: Locale) {
        private var at = 0
        private var signs = 0
        private var percent = false // the last value read is a bare percentage, so "200 + 10%" is 220

        // null for a number on its own: it asks nothing
        fun all(): BigDecimal? {
            val v = sum()
            if (at < s.length) throw ArithmeticException()
            return v.takeIf { signs > 0 }
        }
        private fun take(of: String): Char? {
            while (at < s.length && s[at] == ' ') at++
            return if (at < s.length && s[at] in of) s[at++] else null
        }
        private fun sum(): BigDecimal {
            var v = product()
            while (true) {
                val sign = take("+-") ?: return v
                signs++
                val r = product()
                val by = if (percent) v.multiply(r, MC) else r
                v = if (sign == '+') v.add(by, MC) else v.subtract(by, MC)
                percent = false
            }
        }
        private fun product(): BigDecimal {
            var v = power()
            while (true) {
                val sign = take("*/") ?: return v
                signs++
                val r = power()
                v = if (sign == '*') v.multiply(r, MC) else v.divide(r, MC)
                percent = false
            }
        }
        private fun power(): BigDecimal {
            if (take("-") != null) return power().negate()
            val v = value()
            if (take("^") == null) return v
            signs++
            val e = power().stripTrailingZeros()
            percent = false
            if (e.abs() > BigDecimal(999_999_999)) throw ArithmeticException() // the most BigDecimal.pow takes
            if (e.scale() <= 0) return v.pow(e.intValueExact(), MC)
            val r = Math.pow(v.toDouble(), e.toDouble())
            return if (r.isNaN() || r.isInfinite()) throw ArithmeticException() else r.toBigDecimal()
        }
        private fun value(): BigDecimal {
            var v: BigDecimal
            if (take("(") != null) {
                v = sum()
                if (take(")") == null) throw ArithmeticException()
            } else {
                val from = at
                while (at < s.length && (s[at] in '0'..'9' || s[at] == '.' || s[at] == ',')) at++
                v = number(s.substring(from, at), locale) ?: throw ArithmeticException()
            }
            percent = false
            while (take("%") != null) { v = v.divide(BigDecimal(100), MC); percent = true }
            return v
        }
    }

    // ---- measures

    // factor: how many of its kind's base unit one is; offset is added first (temperatures). A label with a | is singular|plural
    private class Measure(val kind: String, val label: String, factor: String, names: String, val offset: BigDecimal = BigDecimal.ZERO) {
        val factor = BigDecimal(factor)
        val names = names.split(',')
    }
    // the names in the case they are written in: "Mb" is a megabit and "MB" a megabyte; any other case finds the first that fits.
    // Cups, spoons and the ton are the sizes the laptop's qalc uses
    private val measures = listOf(
        Measure("length", "nm", "1e-9", "nm,nanometre,nanometer"),
        Measure("length", "µm", "1e-6", "µm,um,micrometre,micrometer,micron"),
        Measure("length", "mm", "0.001", "mm,millimetre,millimeter"),
        Measure("length", "cm", "0.01", "cm,centimetre,centimeter"),
        Measure("length", "m", "1", "m,metre,meter"),
        Measure("length", "km", "1000", "km,kilometre,kilometer"),
        Measure("length", "in", "0.0254", "in,inch,inches,\""),
        Measure("length", "ft", "0.3048", "ft,foot,feet,'"),
        Measure("length", "yd", "0.9144", "yd,yard"),
        Measure("length", "mi", "1609.344", "mi,mile"),
        Measure("length", "nmi", "1852", "nmi,nautical mile"),
        Measure("mass", "mg", "1e-6", "mg,milligram"),
        Measure("mass", "g", "0.001", "g,gram"),
        Measure("mass", "kg", "1", "kg,kilo,kilogram"),
        Measure("mass", "t", "1000", "t,ton,tonne"),
        Measure("mass", "oz", "0.028349523125", "oz,ounce"),
        Measure("mass", "lb", "0.45359237", "lb,pound"),
        Measure("mass", "st", "6.35029318", "st,stone"),
        Measure("volume", "ml", "0.001", "ml,millilitre,milliliter,cm3,cc"),
        Measure("volume", "cl", "0.01", "cl,centilitre,centiliter"),
        Measure("volume", "dl", "0.1", "dl,decilitre,deciliter"),
        Measure("volume", "l", "1", "l,litre,liter"),
        Measure("volume", "m³", "1000", "m3,cubic metre,cubic meter"),
        Measure("volume", "fl oz", "0.0295735295625", "fl oz,floz,fluid ounce,oz,ounce"),
        Measure("volume", "tsp", "0.005", "tsp,teaspoon"),
        Measure("volume", "tbsp", "0.015", "tbsp,tablespoon"),
        Measure("volume", "cup|cups", "0.24", "cup"),
        Measure("volume", "pt", "0.473176473", "pt,pint"),
        Measure("volume", "qt", "0.946352946", "qt,quart"),
        Measure("volume", "gal", "3.785411784", "gal,gallon"),
        Measure("area", "cm²", "0.0001", "cm2,sq cm"),
        Measure("area", "m²", "1", "m2,sqm,sq m,square metre,square meter"),
        Measure("area", "ha", "10000", "ha,hectare"),
        Measure("area", "km²", "1e6", "km2,sq km,square kilometre,square kilometer"),
        Measure("area", "in²", "0.00064516", "in2,sq in,square inch,square inches"),
        Measure("area", "ft²", "0.09290304", "ft2,sqft,sq ft,square foot,square feet"),
        Measure("area", "yd²", "0.83612736", "yd2,sq yd,square yard"),
        Measure("area", "acre|acres", "4046.8564224", "ac,acre"),
        Measure("area", "mi²", "2589988.110336", "mi2,sq mi,square mile"),
        Measure("speed", "km/h", "1", "km/h,kmh,kph"),
        Measure("speed", "m/s", "3.6", "m/s"),
        Measure("speed", "mph", "1.609344", "mph,mi/h"),
        Measure("speed", "kn", "1.852", "kn,kt,knot"),
        Measure("speed", "ft/s", "1.09728", "ft/s,fps"),
        Measure("time", "ms", "0.001", "ms,millisecond"),
        Measure("time", "s", "1", "s,sec,second"),
        Measure("time", "min", "60", "min,minute"),
        Measure("time", "h", "3600", "h,hr,hour"),
        Measure("time", "day|days", "86400", "d,day"),
        Measure("time", "week|weeks", "604800", "wk,week"),
        Measure("time", "month|months", "2629800", "month"),
        Measure("time", "year|years", "31557600", "y,yr,year"),
        Measure("temperature", "°C", "1", "C,celsius", BigDecimal("273.15")),
        Measure("temperature", "°F", "0.5555555555555555555555555555555556", "F,fahrenheit", BigDecimal("459.67")),
        Measure("temperature", "K", "1", "K,kelvin"),
        Measure("data", "B", "1", "B,byte"),
        Measure("data", "kB", "1e3", "kB,KB,kilobyte"),
        Measure("data", "MB", "1e6", "MB,megabyte"),
        Measure("data", "GB", "1e9", "GB,gigabyte"),
        Measure("data", "TB", "1e12", "TB,terabyte"),
        Measure("data", "KiB", "1024", "KiB,kibibyte"),
        Measure("data", "MiB", "1048576", "MiB,mebibyte"),
        Measure("data", "GiB", "1073741824", "GiB,gibibyte"),
        Measure("data", "TiB", "1099511627776", "TiB,tebibyte"),
        Measure("data", "bit|bits", "0.125", "bit"),
        Measure("data", "kbit", "125", "Kb,kbit,kilobit"),
        Measure("data", "Mbit", "125000", "Mb,Mbit,megabit"),
        Measure("data", "Gbit", "125000000", "Gb,Gbit,gigabit"),
        Measure("energy", "J", "1", "J,joule"),
        Measure("energy", "kJ", "1000", "kJ,kilojoule"),
        Measure("energy", "cal", "4.184", "cal,calorie"),
        Measure("energy", "kcal", "4184", "kcal,kilocalorie"),
        Measure("energy", "Wh", "3600", "Wh,watt hour"),
        Measure("energy", "kWh", "3600000", "kWh,kilowatt hour"),
        Measure("power", "W", "1", "W,watt"),
        Measure("power", "kW", "1000", "kW,kilowatt"),
        Measure("power", "hp", "745.69987158227022", "hp,horsepower"),
        Measure("power", "PS", "735.49875", "PS"),
        Measure("pressure", "Pa", "1", "Pa,pascal"),
        Measure("pressure", "hPa", "100", "hPa,mbar,millibar"),
        Measure("pressure", "kPa", "1000", "kPa"),
        Measure("pressure", "bar", "100000", "bar"),
        Measure("pressure", "psi", "6894.757293168", "psi"),
        Measure("pressure", "atm", "101325", "atm,atmosphere"),
        Measure("pressure", "mmHg", "133.322387415", "mmHg"),
    )
    private fun named(name: String): List<Measure> {
        val n = name.replace("^", "").replace("°", "").replace('²', '2').replace('³', '3').trim()
        for (w in listOf(n, n.removeSuffix("s"))) for (anyCase in listOf(false, true))
            measures.filter { m -> m.names.any { it.equals(w, anyCase) } }.let { if (it.isNotEmpty()) return it }
        return emptyList()
    }

    private val measured = Regex("([-−]?)([\\d.,]+) ?([^\\s\\d].*?) (?:to|in) (.+)", RegexOption.IGNORE_CASE)
    private fun measure(q: String, locale: Locale): Answer? {
        val (minus, amount, from, into) = measured.matchEntire(q)?.destructured ?: return null
        val n = number(amount, locale) ?: return null
        val ends = named(into)
        // "oz" is a weight and a volume: the pair that measures the same thing is the one meant
        val (a, b) = named(from).firstNotNullOfOrNull { a -> ends.firstOrNull { it.kind == a.kind }?.let { a to it } } ?: return null
        val exact = (if (minus.isEmpty()) n else n.negate()).add(a.offset).multiply(a.factor).divide(b.factor, MC).subtract(b.offset).setScale(20, RoundingMode.HALF_UP)
        // three decimals, as the laptop's; four digits for what is under one, where three decimals can say 0
        val v = if (exact.abs() < BigDecimal.ONE) exact.round(MathContext(4)) else exact.setScale(3, RoundingMode.HALF_UP)
        val text = show(v, locale)
        return Answer(text + " " + if (text == "1") b.label.substringBefore('|') else b.label.substringAfter('|'), q)
    }

    // ---- times

    // names the time zone list lacks: the letters people write, and cities and countries it files under another city
    private val places = mapOf(
        "UTC" to "UTC, GMT", "Europe/London" to "BST, the UK, England, Scotland, Edinburgh, Manchester",
        "Europe/Berlin" to "CET, CEST, Germany, Munich, Hamburg, Frankfurt, Cologne", "Europe/Paris" to "France", "Europe/Rome" to "Italy, Milan",
        "Europe/Madrid" to "Spain, Barcelona", "Europe/Zurich" to "Switzerland, Geneva", "Europe/Vienna" to "Austria", "Europe/Athens" to "EET, EEST, Greece",
        "America/New_York" to "ET, EST, EDT, NYC, Boston, Washington, Miami, Atlanta, Philadelphia", "America/Chicago" to "CT, CST, CDT, Dallas, Houston, Austin",
        "America/Denver" to "MT, MST, MDT", "America/Los_Angeles" to "PT, PST, PDT, LA, SF, San Francisco, Seattle, San Diego, Las Vegas, Portland",
        "America/Sao_Paulo" to "Rio, Rio de Janeiro", "Asia/Kolkata" to "IST, India, Delhi, New Delhi, Mumbai, Bangalore, Chennai",
        "Asia/Shanghai" to "China, Beijing, Shenzhen", "Asia/Tokyo" to "JST, Japan, Osaka, Kyoto", "Asia/Seoul" to "KST, Korea, South Korea",
        "Asia/Dubai" to "Abu Dhabi", "Asia/Ho_Chi_Minh" to "Vietnam, Hanoi",
        "Australia/Sydney" to "AEST, AEDT, Canberra", "Africa/Johannesburg" to "South Africa, Cape Town", "Pacific/Auckland" to "New Zealand, NZST, NZDT, Wellington",
    )
    private val regions = setOf("Africa", "America", "Antarctica", "Asia", "Atlantic", "Australia", "Europe", "Indian", "Pacific")
    // a name as typed to the name as shown and its zone's id
    private val zones: Map<String, Pair<String, String>> by lazy {
        buildMap<String, Pair<String, String>> {
            for (id in ZoneId.getAvailableZoneIds()) if (id.substringBefore('/') in regions) id.substringAfterLast('/').replace('_', ' ').let { put(it.lowercase(), it to id) }
            for ((id, names) in places) for (n in names.split(", ")) put(n.lowercase().removePrefix("the "), n to id)
        }
    }
    private fun zone(typed: String): Pair<String, ZoneId>? {
        val plain = Normalizer.normalize(typed.removeSuffix(" time").removePrefix("the "), Normalizer.Form.NFD).replace(Regex("\\p{Mn}"), "") // Zürich, São Paulo
        return zones[plain]?.let { (name, id) -> name to ZoneId.of(id) }
    }

    private val asked = Regex("(?:what.* )?time(?: is it)? in (.+)|(.+) time")
    private val clock = Regex("(\\d{1,2})(?::(\\d{2}))? ?(?:(am|pm)\\b)? ?(.*)\\b(?:to|in) (.+)")
    private fun times(q: String, now: ZonedDateTime, locale: Locale, say: (String) -> String): Answer? {
        val hm = DateTimeFormatter.ofPattern("HH:mm", Locale.ROOT)
        asked.matchEntire(q)?.let { m ->
            val (name, id) = zone(m.groupValues[1] + m.groupValues[2]) ?: return null
            val there = now.withZoneSameInstant(id)
            return Answer("${hm.format(there)} in $name", DateTimeFormatter.ofPattern("EEEE, d MMMM", locale).format(there))
        }
        val (h, min, half, source, into) = clock.matchEntire(q)?.destructured ?: return null
        if (min.isEmpty() && half.isEmpty()) return null // "3 in to cm"
        if (half.isNotEmpty() && h.toInt() !in 1..12) return null
        val hour = when (half) { "am" -> h.toInt() % 12; "pm" -> h.toInt() % 12 + 12; else -> h.toInt() }
        val minute = min.ifEmpty { "0" }.toInt()
        if (hour > 23 || minute > 59) return null
        val from = source.trim()
        val (fromName, fromId) = if (from.isEmpty()) null to now.zone else zone(from.removePrefix("in ")) ?: return null
        val (toName, toId) = zone(into) ?: return null
        val start = now.withZoneSameInstant(fromId).with(LocalTime.of(hour, minute))
        val end = start.withZoneSameInstant(toId)
        val days = ChronoUnit.DAYS.between(start.toLocalDate(), end.toLocalDate()).toInt()
        val day = when { days == 0 -> ""; days == 1 -> say(", next day"); days == -1 -> say(", day before"); days > 0 -> say(", %1\$d days on").format(days); else -> say(", %1\$d days before").format(-days) }
        return Answer("${hm.format(end)} in $toName$day", "${hm.format(start)} ${if (fromName == null) say("here") else "in $fromName"}")
    }

    // ---- dates

    private val months = listOf("january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december")
    private val iso = Regex("(\\d{4})-(\\d{2})-(\\d{2})")
    private val dotted = Regex("(\\d{1,2})\\. ?(\\d{1,2})(?:\\. ?(\\d{4})?)?")
    private val slashed = Regex("(\\d{1,2})/(\\d{1,2})/(\\d{4})")
    private val dayFirst = Regex("(\\d{1,2})(?:st|nd|rd|th)?\\.? ([a-z]{3,9})\\.?(?:,? (\\d{4}))?")
    private val monthFirst = Regex("([a-z]{3,9})\\.? (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?")

    // without a year, the nearest such day from `today` on, or back from it
    private fun date(s: String, today: LocalDate, locale: Locale, back: Boolean = false): LocalDate? {
        fun on(d: String, m: Int, y: String) = runCatching {
            val day = LocalDate.of(if (y.isEmpty()) today.year else y.toInt(), m, d.toInt())
            if (y.isNotEmpty()) day else if (back && day > today) day.minusYears(1) else if (!back && day < today) day.plusYears(1) else day
        }.getOrNull()
        fun month(w: String) = months.indexOfFirst { it.startsWith(w) } + 1
        iso.matchEntire(s)?.destructured?.let { (y, m, d) -> return on(d, m.toInt(), y) }
        dotted.matchEntire(s)?.destructured?.let { (d, m, y) -> return on(d, m.toInt(), y) }
        slashed.matchEntire(s)?.destructured?.let { (a, b, y) -> return if (locale.country == "US") on(b, a.toInt(), y) ?: on(a, b.toInt(), y) else on(a, b.toInt(), y) ?: on(b, a.toInt(), y) }
        dayFirst.matchEntire(s)?.destructured?.let { (d, m, y) -> return on(d, month(m), y) }
        monthFirst.matchEntire(s)?.destructured?.let { (m, d, y) -> return on(d, month(m), y) }
        return null
    }

    private val until = Regex("(?:how many )?days (until|till|to|since) (.+)")
    private val away = Regex("(in )?(\\d{1,4}) (day|week|month|year)s?( ago| from now)?")
    private val span = Regex("(.+) (?:to|until|till) (.+)")
    private fun dates(q: String, today: LocalDate, locale: Locale, say: (String) -> String): Answer? {
        fun full(d: LocalDate) = DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy", locale).format(d)
        fun days(n: Long) = if (n == 1L) say("1 day") else say("%1\$d days").format(n)
        // after "in" and "ago" German counts days in the dative, so these are whole texts of their own
        fun inDays(n: Long, cap: Boolean) = if (n == 1L) say(if (cap) "In 1 day" else "in 1 day") else say(if (cap) "In %1\$d days" else "in %1\$d days").format(n)
        fun ago(n: Long) = if (n == 1L) say("1 day ago") else say("%1\$d days ago").format(n)
        until.matchEntire(q)?.destructured?.let { (way, day) ->
            val since = way == "since"
            val d = date(day, today, locale, since) ?: return null
            val n = ChronoUnit.DAYS.between(today, d)
            return Answer(if (since && n > 0) inDays(n, false) else if (!since && n < 0) ago(-n) else days(Math.abs(n)), full(d))
        }
        away.matchEntire(q)?.destructured?.let { (ahead, n, unit, way) ->
            if (ahead.isEmpty() == way.isEmpty()) return null // "3 days" alone, or "in 3 days ago"
            return Answer(full(today.plus(if (way == " ago") -n.toLong() else n.toLong(), ChronoUnit.valueOf(unit.uppercase() + "S"))), q)
        }
        // "24.12" and "1.5" alone are numbers: a date on its own names its month or its year
        fun named(s: String) = if (s.any { it in 'a'..'z' } || Regex("\\d{4}").containsMatchIn(s)) date(s, today, locale) else null
        named(q)?.let { d ->
            val n = ChronoUnit.DAYS.between(today, d)
            return Answer(full(d), when { n == 0L -> say("Today"); n > 0 -> inDays(n, true); else -> ago(-n) })
        }
        span.matchEntire(q)?.destructured?.let { (a, b) ->
            val start = named(a) ?: return null
            val end = date(b, start, locale) ?: return null
            return Answer(days(Math.abs(ChronoUnit.DAYS.between(start, end))), say("%1\$s to %2\$s").format(full(start), full(end)))
        }
        return null
    }
}
