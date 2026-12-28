package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.time.ZoneId
import java.time.ZonedDateTime
import java.util.Locale

// every word in words.xml has its German twin, and the English one there is the very text the code looks it up by
class WordsTest {
    private fun words(dir: String) = Regex("""<string name="(w_\w+)">(.*)</string>""").findAll(File("src/main/res/$dir/words.xml").readText())
        .associate { it.groupValues[1] to it.groupValues[2].replace("\\'", "'").replace("&amp;", "&").replace("&lt;", "<") }

    @Test fun everyWordHasItsGermanTwin() {
        val en = words("values"); val de = words("values-de")
        assertEquals(en.keys, de.keys)
        assertTrue("the words are there", en.size > 80)
        // the gear's slots go by their id (Gear.kt's slotWords): "Back" there is not the way back
        for ((k, v) in en) assertTrue("$k: \"$v\" is no text Words.of knows", k.startsWith("w_slot_n_") || Words.known(v))
        // the German says the same numbers and names: every %1$d, %2$s of the English, no more
        val args = Regex("""%\d\$[sd]""")
        for ((k, v) in en) {
            assertTrue("$k has no German", de[k]!!.isNotBlank())
            assertEquals("$k's German takes other values", args.findAll(v).map { it.value }.toSet(), args.findAll(de[k]!!).map { it.value }.toSet())
        }
    }

    // Words.of finds a German twin by the exact English: an English text changed in the code (or in an asset) and not in
    // words.xml would silently stay English. So every English text there must still stand in the app as a literal: in
    // Kotlin with its $ escaped, or quoted in an asset's JSON. A word used by its id (R.string.w_…, @string/w_…) needs none
    @Test fun everyEnglishTextIsStillInTheCode() {
        val en = words("values")
        fun read(dir: String) = File(dir).walk().filter { it.isFile && it.name != "Words.kt" }.joinToString("\n") { it.readText() }
        val code = read("src/main/java") + read("src/main/assets")
        val res = File("src/main/res").listFiles()!!.filter { !it.name.startsWith("values") }.joinToString("\n") { read(it.path) } + File("src/main/AndroidManifest.xml").readText()
        fun kotlin(s: String) = s.replace("\\", "\\\\").replace("\"", "\\\"").replace("$", "\\$")
        // texts that never stand whole as one literal: the counter's names come from Counter.js at run time
        // (theCountersNamesHaveGermanTwins checks them against it), the tins' from Skins.js and cat-bridge.js (theTinsHaveGermanTwins)
        val built = en.keys.filter { it.startsWith("w_counter_n_") || it.startsWith("w_tin_n_") || it.startsWith("w_tier_n_") || it.startsWith("w_slot_n_") }.toSet()
        val stale = en.filter { (k, v) ->
            k !in built && "R.string.$k" !in code && "@string/$k" !in res && "\"${kotlin(v)}\"" !in code && "\"$v\"" !in code
        }
        assertTrue("English texts in words.xml that no longer stand in the code (changed there? change words.xml too): $stale", stale.isEmpty())
    }

    // the coffee game's fixed names: Counter.js words them, and they are stored and synced in English; on the phone's
    // screen each shows in German through its twin here (milks, cups, syrups, toppings, teas, notes, pastries, the heat)
    @Test fun theCountersNamesHaveGermanTwins() {
        val en = words("values").values.toSet()
        val js = File("../../crema/services/Counter.js").readText()
        fun obj(n: String) = Regex("""const $n = \{([^}]*)\}""").find(js)!!.groupValues[1]
        fun quoted(t: String) = Regex("\"([^\"]+)\"").findAll(t).map { it.groupValues[1] }.toList()
        fun arr(n: String) = quoted(Regex("""const $n = \[([^\]]*)\]""").find(js)!!.groupValues[1])
        val named = listOf("milkNames", "wareNames", "pastryNames", "toppingNames", "syrupNames").flatMap { quoted(obj(it)) }
        val bare = Regex("""(\w+):""").findAll(obj("syrupTones")).map { it.groupValues[1] }.filter { "$it:" !in obj("syrupNames") }.toList() + arr("teas")
        val sized = listOf("glass", "to go").flatMap { w -> listOf("small", "medium", "large").map { "$it $w" } } // wareText's sizes
        val heat = listOf("cold, over ice", "steamed to %1\$d°, %2\$s", "all foam", "deep foam", "some foam", "a thin foam", "mixed") // milkText's words
        val missing = (named + bare + arr("notes") + sized + heat).filter { it !in en }
        assertTrue("the counter's names without a German twin: $missing", missing.isEmpty())
    }

    // the tins' names and lines, and the club's tier and slot filters: Skins.js names them (a holiday's tin after its holiday), cat-bridge.js words their
    // lines; they come synced in English and show in German through their twins here
    @Test fun theTinsHaveGermanTwins() {
        val en = words("values").values.toSet()
        val skins = File("../../crema/modules/bar/Skins.js").readText()
        val fixed = Regex("""const tins = \[(.*?)\]\.concat""").find(skins)!!.groupValues[1].let { t -> Regex("name: \"([^\"]+)\"").findAll(t).map { it.groupValues[1] }.toList() }
        val holidays = skins.substring(skins.indexOf("const H = ["), skins.indexOf("const holidays")).let { h ->
            Regex("""^    \{ id: "\w+", name: "([^"]+)"""", RegexOption.MULTILINE).findAll(h).map { it.groupValues[1] + " tin" }.toList() }
        val bridge = File("../tools/cat-bridge.js").readText()
        val lines = bridge.substring(bridge.indexOf("function tinView")).let { v -> v.substring(v.indexOf("sub:"), v.indexOf("};", v.indexOf("sub:"))) }
            .let { Regex("\"([^\"]+)\"").findAll(it).map { m -> m.groupValues[1] }.filter { s -> ' ' in s }.toList() }
        assertEquals("the café tin, the streak tin and eight holidays'", 10, fixed.size + holidays.size)
        assertEquals("four lines", 4, lines.size)
        // and the club's filters: the skins' tiers and the gear's slots (their stored ids stay)
        val filters = listOf("tiers", "slots").flatMap { n -> Regex("""const $n = \[(.*?)\];""", RegexOption.DOT_MATCHES_ALL).find(skins)!!.groupValues[1]
            .let { t -> Regex("name: \"([^\"]+)\"").findAll(t).map { it.groupValues[1] }.toList() } }
        assertEquals("seven tiers and five slots", 12, filters.size)
        val missing = (fixed + holidays + lines + filters).filter { it !in en }
        assertTrue("the tins' words without a German twin: $missing", missing.isEmpty())
    }

    // Sums' answers and Today's days, which are built outside Compose, speak German through their say: here the files' own twins
    @Test fun sumsAndTodayAnswerInGerman() {
        val en = words("values"); val de = words("values-de")
        val byEn = en.entries.associate { it.value to de.getValue(it.key) }
        val german = { s: String -> byEn[s] ?: s }
        val zone = ZoneId.of("Europe/Berlin")
        val now = ZonedDateTime.of(2026, 12, 23, 12, 0, 0, 0, zone)
        assertEquals("In 2 Tagen", Sums.answer("25 december 2026", now, Locale.GERMANY, german)?.sub)
        assertEquals("vor 1 Tag", Sums.answer("22 december 2026", now, Locale.GERMANY, german)?.sub)
        assertEquals("Heute", Sums.answer("23 december 2026", now, Locale.GERMANY, german)?.sub)
        assertEquals("In 2 days", Sums.answer("25 december 2026", now, Locale.UK)?.sub) // English unchanged without
        val tomorrow = ZonedDateTime.of(2026, 12, 24, 9, 0, 0, 0, zone).toInstant().toEpochMilli()
        assertEquals("Morgen 09:00", Today.whenOf(tomorrow, false, now.toInstant().toEpochMilli(), zone, Locale.GERMANY, say = german))
    }

    // Clean up's reasons and the brew's ticket, also built outside Compose, take the same say
    @Test fun cleanUpAndBrewAnswerInGerman() {
        val en = words("values"); val de = words("values-de")
        val byEn = en.entries.associate { it.value to de.getValue(it.key) }
        val german = { s: String -> byEn[s] ?: s }
        fun d(path: String, vararg kids: Clean.Node) = Clean.Node(path.substringAfterLast('/'), path, 0, 0, true, kids.toList())
        fun f(path: String) = Clean.Node(path.substringAfterLast('/'), path, 10, 0, false)
        val tree = Clean.Node("0", "", 0, 0, true, listOf(d("WhatsApp", f("WhatsApp/a.jpg")), d("Holiday", f("Holiday/1.jpg"), f("Holiday/2.jpg"))))
        val plan = Clean.plan(tree, say = german)
        assertEquals("WhatsApp legt hier seine eigenen Medien ab", plan.alone.single().why)
        assertEquals("Ein Album", plan.units.single().why)
        assertEquals("An album", Clean.plan(tree).units.single().why) // English unchanged without
        assertEquals("Gleich wie Download/a.jpg", CleanUp.said(Clean.Why.DUPLICATE, "Download/a.jpg", german))
        assertEquals("Seit 180 Tagen nichts geändert", CleanUp.said(Clean.Why.STALE, "", german))
        val (t, x, _) = Brew.ended(5, pomodoro = false, resting = false, lateMs = 0, say = german)
        assertEquals("Dein Aufguss ist fertig", t); assertEquals("Der 5-Minuten-Timer ist abgelaufen.", x)
    }
}
