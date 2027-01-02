package dev.crema.launcher

import androidx.compose.ui.graphics.vector.PathParser
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.security.MessageDigest

// the looks' icon pens as tools/pens.js writes them (assets/pens.json), and Circuit.snap's port; the expected values
// are Circuit.js's own, from node
class PensTest {
    private val kit = Pens.parse(File("src/main/assets/pens.json").readText())
    private val circuit = kit.rules.getValue("circuit")

    @Test fun everySetParses() {
        assertEquals(setOf("house", "nib", "circuit", "handheld", "console", "blocks", "voxel", "maze", "rain", "mercy", "bubble", "leaf", "rope", "lace"), kit.sets.keys)
        assertEquals(listOf("house", "nib", "circuit", "circuit", "circuit", "circuit", "circuit", "circuit", "circuit", "circuit", "nib", "nib", "nib", "nib"),
            listOf("house", "nib", "circuit", "handheld", "console", "blocks", "voxel", "maze", "rain", "mercy", "bubble", "leaf", "rope", "lace").map { kit.rules.getValue(it).engine })
        for ((set, ds) in kit.sets) {
            assertTrue("$set: too few drawings (run tools/pens.js)", ds.size > 50)
            assertTrue("$set: smallAt", kit.rules.getValue(set).smallAt > 0)
            fun ok(n: String, g: Pens.Drawing) {
                assertTrue("$set/$n: nothing drawn", listOfNotNull(g.d, g.fill, g.gilt).isNotEmpty())
                for (p in listOfNotNull(g.d, g.fill, g.gilt, g.faint, g.level)) {
                    assertTrue("$set/$n parses to nothing", PathParser().parsePathString(p).toNodes().isNotEmpty())
                    if (kit.rules.getValue(set).engine == "circuit") assertTrue("$set/$n: snap takes absolute M L H V Z only: $p", Regex("[MLHVZ0-9 .,-]*").matches(p))
                }
            }
            for ((n, g) in ds) { ok(n, g); g.s?.let { ok("$n.s", it) } }
        }
        assertEquals(listOf("#e8b850", "#9a6a0c"), kit.rules.getValue("nib").gilt)
        assertTrue("a skeleton in the nib's pen", kit.sets.getValue("nib").getValue("wifi").d != null)
        // House.swap comes along, every swap a drawing the house set has
        assertEquals("units", kit.swap.getValue("house")["scale"])
        assertTrue("the house's swaps name drawings it has", kit.swap.getValue("house").values.all { it in kit.sets.getValue("house") })
    }

    // no half-drawn lists: every mark of the hold menu and the control centre has a drawing in every pen
    @Test fun theMenuAndTogglesAreDrawnInEveryPen() {
        for (pen in kit.sets.keys) for (n in menuIcon.values + toggleIcon.values)
            assertNotNull("$pen draws no $n", Pens.drawnIn(kit, pen, emptyMap(), n))
    }

    // MIcon.qml's order: the house draws only the café's swapped glyph (Material where it has none of its own), while a
    // world's own set draws the plain name where it has it
    @Test fun aCafeSwapComesFirstInTheHouse() {
        assertEquals("music_note", Pens.drawnIn(kit, "house", emptyMap(), "music_note"))
        assertNull(Pens.drawnIn(kit, "house", mapOf("music_note" to "graphic_eq"), "music_note"))
        assertEquals("units", Pens.drawnIn(kit, "house", emptyMap(), "scale"))
        assertEquals("music_note", Pens.drawnIn(kit, "nib", mapOf("music_note" to "graphic_eq"), "music_note"))
    }

    // the house family's page markers (Pages.kt): every look's counter prop drawn in its pen, and its pip in three
    // different forms (empty, with apps, focused) as the bar's workspaces show them
    @Test fun theHouseFamilyDrawsItsCounterAndThreePipForms() {
        val looks = org.json.JSONObject(File("src/main/assets/looks.json").readText()).getJSONArray("looks")
        val family = listOf("donutyellow", "cherrypie", "breakfast", "littlechef", "spice", "pride", "orangecouch", "papercompany", "teashop", "yeschef", "cupsaucer", "dalgona", "refill", "phantom", "shipscat", "macrodata", "twentytwo", "hollowroast")
        for (id in family) {
            val w = (0 until looks.length()).map { looks.getJSONObject(it) }.first { it.getString("id") == id }.getJSONObject("world")
            val set = kit.props[w.getString("pen")]
            assertNotNull("$id: no props for its pen ${w.getString("pen")}", set)
            assertEquals("$id: the house rule", "house", kit.rules.getValue(w.getString("pen")).engine)
            val props = w.getJSONObject("props")
            val counter = set!![props.getString("counter")]
            assertTrue("$id: its counter ${props.getString("counter")} draws", counter != null && listOfNotNull(counter.d, counter.fill).isNotEmpty())
            val pip = props.getJSONArray("pip").getString(0)
            val forms = listOf("_empty", "", "_active").map { set[pip + it] }
            assertTrue("$id: $pip has its three forms", forms.all { it?.d != null })
            assertEquals("$id: three different forms", 3, forms.map { it!!.d + it.fill }.toSet().size)
        }
    }

    // a page mark and the counter of every look are painted or in its pen's set or props: none left blank (Pages.kt)
    @Test fun everyPageMarkIsDrawn() {
        val looks = JSONObject(File("src/main/assets/looks.json").readText()).getJSONArray("looks")
        for (w in List(looks.length()) { looks.getJSONObject(it).getJSONObject("world") }.filter { it.optString("pip") == "prop" }) {
            val pen = w.getString("pen"); val names = w.getJSONObject("props").getJSONArray("pip"); val painted = w.getJSONArray("pips")
            for (i in 0 until names.length()) assertTrue("$pen ${names.getString(i)}",
                painted.getJSONArray(i).length() > 0 || names.getString(i) in (kit.props[pen] ?: kit.sets[pen]).orEmpty())
        }
    }

    // pens.json stores each family's marks once (a family set names its base and keeps only what differs); every set and
    // every look's props still resolve to the very drawings the full file held before (sha-256 of each, the drawings in
    // name order, from the full pens.json at 8c1e5723; the painted families' props added since). A drawing changed on
    // purpose changes its digest: update it then.
    @Test fun everyLookResolvesToTheSameMarksAsBefore() {
        fun sig(g: Pens.Drawing?): String = if (g == null) "" else listOf(g.d, g.fill, g.gilt, g.faint, g.level).joinToString("\t") { it ?: "" } + "\t[" + sig(g.s) + "]"
        fun digest(m: Map<String, Pens.Drawing>) = MessageDigest.getInstance("SHA-256")
            .digest(m.keys.sorted().joinToString("\n") { it + "\t" + sig(m.getValue(it)) }.toByteArray()).joinToString("") { "%02x".format(it) }.take(16)
        val sets = mapOf("house" to "ca350795266746bf", "nib" to "04245b7e1c561509", "circuit" to "0d0e9f29052b40aa", "handheld" to "b03c98ff7ba71f57", "console" to "7011b3fc6debdbbb", "blocks" to "acd501b3a32c1c1f", "voxel" to "fe7ae43e21e87234", "maze" to "06121b7a9f5887aa", "rain" to "d6501d8921db5906", "bubble" to "720a44c8ec9dda02", "leaf" to "40fe15d92083e0dd", "rope" to "f43b848e0c69e400", "lace" to "11e3d420bcdb801a", "mercy" to "84de79b9e4c41cc6")
        val props = mapOf("sprinkle" to "979d1f548aecfee3", "lattice" to "51c4b38caa2901e1", "round" to "097b11f21856dcd4", "piping" to "90d9b3429c3ccee8", "grain" to "5a848f76e83dda79", "tuft" to "0366a93955fc6840", "bean" to "f788e27e4e3f4282", "staple" to "8e0b1e7373b1afc1", "patch" to "feea21bd8f67c250", "heart" to "abb0816ad1adcaa7", "jasmine" to "150ff43c1c35c734", "pass" to "4e9aecf369d52518", "saucer" to "c79b1c9c9b5b077b", "candy" to "65687c46adb939c2", "gazebo" to "8cbc1e32f0037dd1", "calling" to "13448dce126b5e05", "hull" to "90ef33ece37c5d2a", "bins" to "71530780384d60b7", "hearth" to "55617e48f7657ff7", "lumen" to "361570a9f1cdedd9", "carved" to "d3c643e93d8bad48", "barrel" to "dd59d2602b0cbe44", "luggage" to "7b7aa3a3bbb364a8", "ribbon" to "aaa387ebe6abec1b", "stamp" to "167f1b0a3084ea30", "pebble" to "70ffa0a9171c8d3d", "facet" to "31700edbd08fc0b7", "coral" to "81da70fafb812802", "wave" to "b60cc06b225f6728", "neon" to "80b38d70182512bf", "lab" to "eee5e68228b915c3", "flux" to "879f0abbf3f1e8ed", "scrap" to "f14c448e327ab55c", "twinkle" to "751ab9bae357cb7d", "saber" to "4d718d9e74c3df1e", "stud" to "1c57b577c06ee689", "guide" to "3f3888ed904121de", "brush" to "8471254ff3aff1c1", "droplet" to "51c1eb17782fefc3", "flake" to "36b7698a4eb04c25", "bauble" to "37b1fca4bfc87336", "bulbs" to "0db75b112a0a41a9", "puff" to "1a3ea416d073eeed", "slime" to "04943a6e70ed5467", "pane" to "95cb1e8a4e1961c1", "overworld" to "744a776054a417ad", "rings" to "75705b2e009422ee", "blocks" to "0d72a1d6b033eb35", "voxel" to "3de3df13385d4532", "maze" to "3efe12c1f1b48d30", "rain" to "e81c8aabe171e1df", "bubble" to "2f56330eb2eee4f0", "leaf" to "150b5794e58dffd2", "rope" to "cfcdf9621574aee3", "lace" to "45887ab1404ec57f", "marble" to "47bdd917cc254b79", "visor" to "a68b3ffb1a383b41", "shelter" to "5e0f25638ef485bd", "gilt" to "4712bef0b1a5bf98", "mercy" to "0d6b014dd4433d79", "wetpaint" to "061750e755b45b59", "inkwash" to "dfb6fbbbf17b4d1c", "isles" to "669ecdcfb1f84c14", "hedge" to "643d3dad2c551ada", "deepbrass" to "cd4450662b59ff9e", "galley" to "b328d7a958976556", "scraps" to "0f4df459ceb8bb4a", "icefall" to "3d0767462f413547", "ranger" to "a55cf74f9fd5bb9c", "nightwatch" to "e3501f275766b7c0", "crewship" to "02926499a762cacb", "sealab" to "e7677b125e1d7e22", "frontier" to "e911adb6816da9cf", "kraft" to "0fa56d6df9cb9db9", "boulevard" to "88b05c3e0c413b22", "coinop" to "91719c2557673f9d", "thicket" to "3c58d6c25147e770", "riddler" to "e6d577eb5379d751", "reedwind" to "97c2cf4b2cd47a81", "deckhand" to "813551577e57ed02", "rooftop" to "c84bdb057e12ff89", "crystalcave" to "9667f8ec4fc4369c", "huntgear" to "8e0cbc89d64dd0e0", "labgrime" to "0dd8e37c8abd6624", "galleydark" to "64d018db306fdced", "sparring" to "e26bf38c33f3e9a7", "foghush" to "ae129c7642d36509", "minegear" to "f13cfa7f4efbd2dd", "paintwall" to "c0ffda418375cdb9", "castlehall" to "3971b05925a5d818", "embergear" to "46131bfdd0faa93a", "drainworks" to "cebf00ecc7a0060e", "ashkeep" to "32a19e5fb7e9dbea", "skyruin" to "8516e2db3876bd57", "redfield" to "b6193e95b4d198b2", "coldhearth" to "75d6d4d771680488", "lanenight" to "a883c9ef64eca386", "wintercare" to "adfb8f87a7a04eee", "harbouroven" to "a38bf1d39a9dafac", "brothhouse" to "d208a3adc9c851ad", "snowinn" to "e7ecd0c9d67241c4", "farmcoord" to "788850620c60f6dc", "basementoffice" to "1d01f5e4ba2897ab", "parceldock" to "bd84f7dff31ed38e", "porchdojo" to "b7f8675e49c66c41", "templeyard" to "5b49319cf54ebb08", "cashcage" to "e098b049ff1a10ac", "roadsidelab" to "f805075f1c09ee03", "squadroom" to "38f16434e2e2fa8a", "readyroom" to "96d87093a82ea0f7", "tavernkit" to "b5180ce84da0cdb4", "serviceshaft" to "ca1a66d67839e969", "oldtown" to "15371c9d6d0d2338", "pithall" to "f042a947b63c04fa", "bootroom" to "6306bde256ae2e70", "chessclub" to "2e721a30d1be4a4b", "harbourtown" to "6e481b77cdc8d5b7", "warrigyard" to "cc7098c6548fd1ad", "canalworks" to "4f9d499db9e5f2be", "snowgarden" to "b5a833ec6bd50258", "cardroom" to "b9c2261f8640909d", "bogvillage" to "9f48a5107fdb30c0", "pearlship" to "437b387bae897ffb", "dustfort" to "a2d58adabaae0209", "stormtower" to "93b9df57cf247217")
        assertEquals(sets.keys, kit.sets.keys)
        assertEquals(props.keys, kit.props.keys)
        for ((k, d) in sets) assertEquals("sets.$k", d, digest(kit.sets.getValue(k)))
        for ((k, d) in props) assertEquals("props.$k", d, digest(kit.props.getValue(k)))
    }

    @Test fun circuitWidthIsCircuitJs() {
        for ((size, w) in listOf(10 to 2, 16 to 2, 20 to 2, 24 to 2, 36 to 2, 48 to 3, 63 to 4))
            assertEquals("width($size)", w.toDouble(), Pens.width(circuit, size.toDouble()), 0.0)
    }

    @Test fun circuitSnapIsCircuitJs() {
        val cell = "M10 3H14V5H16L18 7V19L16 21H8L6 19V7L8 5H10V3"
        for ((input, size, out) in listOf(
            Triple(cell, 16, "M7 2H9V3H11L12 5V13L11 14H5L4 13V5L5 3H7V2"),
            Triple(cell, 24, "M10 3H14V5H16L18 7V19L16 21H8L6 19V7L8 5H10V3"),
            Triple("M8.75 8H15.25V18.5H8.75Z", 20, "M7 7H13V15H7Z"),
            Triple("M10.8 18.3L13.2 18.3L13.2 20.7L10.8 20.7Z", 42, "M18.5 32.5L23.5 32.5L23.5 36.5L18.5 36.5Z"),
            Triple("M9 7H9.5V4H10.5V7H13.5V4", 126, "M47 37H50V21H55V37H71V21"),
            Triple("M 1,2 L3 4Z", 33, "M1 3L4 6Z"),
        )) assertEquals("snap($input, $size)", out, Pens.snap(input, circuit, size.toDouble()))
    }
}
