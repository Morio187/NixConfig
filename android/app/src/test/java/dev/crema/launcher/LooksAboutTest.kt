package dev.crema.launcher

import org.json.JSONObject
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

// every look's about line has its German twin: in the laptop's Themes.js, where it lives, and in looks.json, which
// tools/export.js writes from it (Look.about(ctx) shows the German when the app speaks German)
class LooksAboutTest {
    @Test fun everyAboutHasItsGerman() {
        val lines = File("../../crema/theme/Themes.js").readLines()
        // the hand-made looks: { id: "…", … about: "…", aboutDe: "…", on one line
        val made = lines.filter { "about: \"" in it }
        // the brewed ones: ["id", "name", price, "about", "aboutDe", accent hue, …]
        val brewed = lines.mapNotNull { Regex("""^\s*\["(\w+)", "[^"]*", \d+, "[^"]*", (.*)$""").find(it) }
        assertTrue("the looks are there", made.size + brewed.size > 40)
        val missing = made.filter { !Regex("""aboutDe: "[^"]+"""").containsMatchIn(it) }.map { Regex("""id: "(\w+)"""").find(it)?.groupValues?.get(1) ?: it } +
            brewed.filter { !Regex("""^"[^"]+",""").containsMatchIn(it.groupValues[2]) }.map { it.groupValues[1] }
        assertTrue("looks in Themes.js with an about line but no German one (aboutDe): $missing", missing.isEmpty())
    }

    @Test fun looksJsonCarriesTheGerman() {
        val looks = JSONObject(File("src/main/assets/looks.json").readText()).getJSONArray("looks")
        val missing = (0 until looks.length()).map { looks.getJSONObject(it) }
            .filter { it.optString("about").isNotEmpty() && it.optString("aboutDe").isEmpty() }.map { it.getString("id") }
        assertTrue("looks in looks.json without their German about (rerun tools/export.js): $missing", missing.isEmpty())
    }
}
