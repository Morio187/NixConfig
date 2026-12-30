package dev.crema.launcher

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File

// The pilot6 and batch 1 set change (Skins.js recast: fourteen Origins and two Ghost tabbies leave their sets), and skins
// batches 2 and 3 (sixteen more Origins and three more Ghost tabbies: Origins 187 -> 171, Ghost tabbies 51 -> 48), and skins batches 4
// and 5 (fourteen more Origins: 171 -> 157), batches 6 and 7 (fifteen more: 157 -> 142), proved on a copy of a real
// save with the sets the phone runs (assets/cat.js: S.sets, and catGifts for the rewards it hands the cat). The copy is
// a folder holding the laptop's wardrobe.json and club.json, given as -DpilotSave=<dir> or PILOT_SAVE=<dir>; without one
// the test is skipped. Before: today's sets with the six put back. Rules: a set only gets smaller, no finished set comes
// undone, no reward goes off, no set drops below 3. A set the change newly completes is printed, loudly; only a set that
// shrinks may become newly complete.
class PilotSetsTest {
    private val left = mapOf(
        "main-origins" to listOf("yemeni-anaerobic", "peruvian-anaerobic", "honduran-anaerobic", "sumatran-french-press", "sumatran-anaerobic",
            "panama-anaerobic", "kenyan-anaerobic", "brazilian-anaerobic", "java-anaerobic", "kona-anaerobic", "colombian-anaerobic",
            "guatemalan-anaerobic", "costa-rican-anaerobic", "burundi-anaerobic",
            "ethiopian-cold-brew", "ethiopian-french-press", "kenyan-cold-brew", "kenyan-french-press", "colombian-french-press",
            "brazilian-cold-brew", "brazilian-french-press", "guatemalan-cold-brew", "guatemalan-french-press", "costa-rican-french-press",
            "peruvian-cold-brew", "java-cold-brew", "java-french-press", "mexican-cold-brew", "mexican-french-press", "nicaraguan-anaerobic",
            "peruvian-french-press", "kona-french-press", "panama-french-press", "rwandan-french-press", "rwandan-anaerobic", "ethiopian-anaerobic",
            "honduran-french-press", "panama-light-roast", "mexican-honey", "java-espresso", "sumatran-washed", "honduran-espresso",
            "kona-light-roast", "panama-cold-brew",
            "kona-ristretto", "peruvian-ristretto", "panama-ristretto", "guatemalan-ristretto", "burundi-ristretto", "rwandan-ristretto",
            "ethiopian-ristretto", "mexican-ristretto", "brazilian-ristretto",
            "kenyan-ristretto", "colombian-ristretto", "sumatran-ristretto", "honduran-ristretto", "java-ristretto", "costa-rican-ristretto",
            "ethiopian-espresso", "kenyan-espresso", "colombian-espresso", "brazilian-espresso", "guatemalan-espresso", "peruvian-espresso",
            "sumatran-espresso", "yemeni-espresso", "kona-espresso", "costa-rican-espresso", "rwandan-espresso", "panama-espresso"),
        "main-ghost-tabbies" to listOf("coconut-ghost-tabby", "almond-ghost-tabby", "cardamom-ghost-tabby", "honey-ghost-tabby", "magnolia-ghost-tabby"))

    @Test fun theSetChangeKeepsEveryFinishedSetAndReward() {
        val dir = System.getProperty("pilotSave") ?: System.getenv("PILOT_SAVE")
        assumeTrue("no save copy given (-DpilotSave or PILOT_SAVE)", dir != null)
        val js = File("src/main/assets/cat.js")
        assumeTrue("run tools/export.js first", js.isFile)
        val script = """
            const fs = require("fs"), path = require("path");
            const B = new Function(fs.readFileSync(process.argv[1], "utf8") + ";return { S, catGifts };")();
            const w = JSON.parse(fs.readFileSync(path.join(process.argv[2], "wardrobe.json"), "utf8"));
            const c = JSON.parse(fs.readFileSync(path.join(process.argv[2], "club.json"), "utf8"));
            const doc = { fields: { "wardrobe.json:owned": { v: w.owned || {} }, "club.json:rewardsOn": { v: c.rewardsOn || {} } }, counters: {} };
            process.stdout.write(JSON.stringify({ sets: B.S.sets.map(s => ({ id: s.id, skins: s.skins })), owned: w.owned || {}, on: c.rewardsOn || {},
                gifts: JSON.parse(B.catGifts(JSON.stringify(doc))).length }));
        """
        val got = try {
            val p = ProcessBuilder("node", "-e", script, js.absolutePath, dir).redirectErrorStream(false).start()
            val text = p.inputStream.bufferedReader().readText()
            if (p.waitFor() == 0) text else null
        } catch (_: java.io.IOException) { null }
        assumeTrue("node is not on the PATH", got != null)
        val all = JSONObject(got!!)
        val owned = all.getJSONObject("owned"); val on = all.getJSONObject("on")
        val sets = all.getJSONArray("sets").let { a -> List(a.length()) { a.getJSONObject(it) } }
        val after = sets.associate { s -> s.getString("id") to s.getJSONArray("skins").let { a -> List(a.length()) { a.getString(it) } } }
        for ((id, ids) in left) assertTrue("$id still holds one of $ids", ids.none { it in after.getValue(id) })
        val before = after.mapValues { (id, skins) -> skins + left[id].orEmpty() }
        fun done(skins: List<String>) = skins.all { owned.optInt(it) > 0 }
        val fresh = mutableListOf<String>()
        for ((id, a) in after) {
            val b = before.getValue(id)
            assertTrue("$id below 3", a.size >= 3)
            if (done(b)) assertTrue("$id was finished and comes undone", done(a))
            if (!done(b) && done(a)) fresh += id
            if (a.size != b.size) println("$id: ${b.count { owned.optInt(it) > 0 }}/${b.size} -> ${a.count { owned.optInt(it) > 0 }}/${a.size}" + if (done(a)) " complete" else " open")
        }
        // only a set that shrinks may become newly complete; a reward only lights up where that set's switch was already on
        // (the user switches a reward on only for a complete set: SetsTab shows the switch then, cat.js setTrick refuses otherwise)
        val shrunk = after.filter { (id, a) -> a.size != before.getValue(id).size }.keys
        assertTrue("newly complete without shrinking: ${fresh - shrunk}", shrunk.containsAll(fresh))
        val rewards = { m: Map<String, List<String>> -> m.filter { (id, s) -> on.optBoolean(id) && done(s) }.keys }
        assertTrue("a reward went off", rewards(after).containsAll(rewards(before)))
        assertTrue("a reward lit up outside the newly complete sets", fresh.containsAll(rewards(after) - rewards(before)))
        assertEquals("catGifts hands the cat every reward on", rewards(after).size, all.getInt("gifts"))
        println(if (fresh.isEmpty()) "no set newly completed" else "!!!!!!!! NEWLY COMPLETED BY THE CHANGE: ${fresh.joinToString()} !!!!!!!!")
    }
}
