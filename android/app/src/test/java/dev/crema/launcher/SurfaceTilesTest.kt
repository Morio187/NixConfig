package dev.crema.launcher

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.PathParser
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

// the looks' surfaces as looks.json carries them (tools/export.js from crema/theme/textures) and Surface.kt draws them
class SurfaceTilesTest {
    private val looks = JSONObject(File("src/main/assets/looks.json").readText()).getJSONArray("looks").let { a -> (0 until a.length()).map { a.getJSONObject(it) } }
    private fun world(id: String) = looks.first { it.getString("id") == id }.getJSONObject("world")
    private val cafe = listOf("matcha", "earlgrey", "strawberry", "lavender", "diner", "gold", "renowned")

    @Test fun everyTextureHasBothTilesWithPaths() {
        val textured = looks.filter { !it.getJSONObject("world").isNull("texture") }
        assertTrue("textures exported (rerun tools/export.js): ${textured.size}", textured.size > 40)
        for (l in textured) for (m in listOf("latte", "espresso")) {
            val t = Tile.of(l.getJSONObject("world").getJSONObject("texture").getJSONObject(m))!!
            assertTrue("${l.getString("id")} $m: a tile has a size", t.w > 0f && t.h > 0f)
            assertTrue("${l.getString("id")} $m: a tile has paths", t.layers.isNotEmpty() && t.layers.all { it.d.startsWith("M") && it.color.alpha > 0f })
        }
        assertTrue("the house has no texture", world("").isNull("texture"))
    }

    // a café look's texture only lightens a latte panel and only darkens an espresso one: it never costs the ink contrast
    @Test fun cafeTexturesMoveAwayFromTheInk() {
        for (id in cafe) {
            val tex = world(id).optJSONObject("texture")
            assertTrue("$id has a texture", tex != null)
            for ((m, c) in listOf("latte" to Color.White, "espresso" to Color.Black))
                for (l in Tile.of(tex!!.getJSONObject(m))!!.layers)
                    assertEquals("$id $m paints only in ${c}", c, l.color.copy(alpha = 1f))
        }
    }

    @Test fun theCafeLooksOutlines() {
        assertEquals("double", world("earlgrey").optString("trim"))
        assertTrue("gold and renowned are bevelled", world("gold").optBoolean("bevel") && world("renowned").optBoolean("bevel"))
        assertEquals("gold is square", 0.0, world("gold").getDouble("round"), 0.0)
        assertTrue("renowned is hard, not square", world("renowned").getDouble("round") in 0.1..0.5)
        assertEquals("renowned's thick edge", 2.0, world("renowned").getDouble("border"), 0.0)
        // no two of the seven and the house share corners, edge, texture and face
        val keys = (cafe + "").map { id -> world(id).let { listOf(it.getDouble("round"), it.getDouble("border"), it.optBoolean("bevel"), it.optString("trim"), it.optJSONObject("texture")?.toString(), it.getString("display")) } }
        assertEquals(keys.size, keys.toSet().size)
    }

    // the next four worlds' surfaces: a texture each, in both modes (filmgrain, honeycomb, plaid, halftone)
    @Test fun theNextFourHaveTheirSurfaces() {
        for ((id, tex) in listOf("cupsaucer" to 48f, "dalgona" to 32f, "refill" to 24f, "phantom" to 10f))
            for (m in listOf("latte", "espresso")) {
                val t = Tile.of(world(id).getJSONObject("texture").getJSONObject(m))!!
                assertEquals("$id $m tile", tex, t.w, 0f)
                assertTrue("$id $m: its layers", t.layers.isNotEmpty())
            }
    }

    // the last four worlds' surfaces: a texture each, in both modes (ribs, numbers, nomai, hatch)
    @Test fun theLastFourHaveTheirSurfaces() {
        for ((id, tex) in listOf("shipscat" to 32f, "macrodata" to 48f, "twentytwo" to 72f, "hollowroast" to 40f))
            for (m in listOf("latte", "espresso")) {
                val t = Tile.of(world(id).getJSONObject("texture").getJSONObject(m))!!
                assertEquals("$id $m tile", tex, t.w, 0f)
                assertTrue("$id $m: its layers", t.layers.isNotEmpty())
            }
    }

    // round 2 (themes-test.js the same): four looks read apart by their outline, buttons and sliders, as Surface.kt's
    // lookShape, lookButton and lookTrack draw them; the house and every other look keep the plain box
    @Test fun theFourOutlinesButtonsAndSliders() {
        val want = mapOf("matcha" to listOf("papergrid", "papergrid", "powder"), "earlgrey" to listOf("saucer", "saucer", "teatag"), "strawberry" to listOf("gingham", "gingham", "milkcarton"),
            "lavender" to listOf("sprigs", "sprigs", "budstem"), "renowned" to listOf("rosette", "rosette", "pressure"),
            "yeschef" to listOf("steelpass", "steelpass", "chives"), "orangecouch" to listOf("sofa", "sofa", "cuprow"), "spice" to listOf("dune", "dune", "wormsand"),
            // the next four worlds (themes-test.js the same): inked, pricked, a gable, skewed
            "cupsaucer" to listOf("inked", "inked", "straw"), "dalgona" to listOf("pricked", "pricked", ""),
            "refill" to listOf("gable", "gable", ""), "phantom" to listOf("skew", "skew", ""),
            // the last four (themes-test.js the same): a hull plate, a screen, taped, notched
            "shipscat" to listOf("hull", "hull", ""), "macrodata" to listOf("crt", "crt", ""),
            "twentytwo" to listOf("taped", "taped", ""), "hollowroast" to listOf("notched", "notched", ""),
            // the shaped looks (themes-test.js the same): outline, button and slider of their own
            "templecrumb" to listOf("stepped", "stepped", "bridge"), "biggerboat" to listOf("waterline", "waterline", "barrel"),
            "marmalade" to listOf("suitcase", "suitcase", "strap"), "pastrybox" to listOf("box", "box", "funicular"),
            "checkpoint" to listOf("dossier", "dossier", "shutter"),
            "erdgold" to listOf("ogee", "ogee", "bough"), "underworld" to listOf("pillars", "pillars", "river"), "vaultbrew" to listOf("cog", "cog", "dial"),
            "powersuit" to listOf("pauldron", "pauldron", "tanks"), "determination" to listOf("pixel", "pixel", "strike"),
            "inkturf" to listOf("splat", "splat", "roller"), "sumie" to listOf("brushed", "brushed", "stroke"), "impossible" to listOf("block", "block", "stairs"),
            "gardenhonk" to listOf("picket", "picket", "hose"), "rapture" to listOf("fan", "fan", "gauge"),
            "lineon" to listOf("ticket", "ticket", "belt"), "rollroast" to listOf("knobs", "knobs", "clump"), "summit" to listOf("shards", "shards", "climb"),
            "lookout" to listOf("cabin", "cabin", "trail"), "gaslamp" to listOf("ironwork", "ironwork", "wick"),
            "crewshift" to listOf("airlock", "airlock", "wires"), "deepbase" to listOf("dome", "dome", "depth"), "frontiertown" to listOf("falsefront", "falsefront", "lasso"),
            "box" to listOf("carton", "carton", "radar"), "sunsetcity" to listOf("ledges", "ledges", "boulevard"),
            "invaders" to listOf("bunker", "bunker", "march"), "overgrown" to listOf("ruin", "ruin", "ivy"), "puzzlehat" to listOf("jigsaw", "jigsaw", "pieces"),
            "pampas" to listOf("noren", "noren", "reeds"), "tavernsea" to listOf("sailcloth", "sailcloth", "pennants"),
            "leapoffaith" to listOf("rooftile", "rooftile", "leap"), "crystalmenu" to listOf("command", "command", "facetbar"), "huntcamp" to listOf("hide", "hide", "spit"),
            "crowbar" to listOf("hatchway", "hatchway", "conduit"), "hungryship" to listOf("crooked", "crooked", "footprints"),
            "dojo" to listOf("mat", "mat", "combo"), "ashfog" to listOf("peeling", "peeling", "static"), "mineshaft" to listOf("timbered", "timbered", "pitline"), "noirsepia" to listOf("impasto", "impasto", "smear"), "whiphall" to listOf("tracery", "tracery", "coils"),
            "generator" to listOf("grate", "grate", "coalbed"), "slugrain" to listOf("girder", "girder", "downpour"), "bonfire" to listOf("quoins", "quoins", "embers"), "skygarden" to listOf("turf", "turf", "updraft"), "potatofarm" to listOf("habitat", "habitat", "furrow"),
            "dreamhouse" to listOf("vanity", "vanity", "lipstick"), "wayfinder" to listOf("outrigger", "outrigger", "starpath"), "woe" to listOf("collar", "collar", "plait"), "balloonhouse" to listOf("clapboard", "clapboard", "bunch"), "islandlife" to listOf("awning", "awning", "bobber"),
            "greathall" to listOf("banner", "banner", "candles"), "littlechef" to listOf("copperpot", "copperpot", "chop"), "cursedrum" to listOf("raft", "raft", "anchorchain"), "breakfast" to listOf("rounddoor", "rounddoor", "smokerings"), "darkside" to listOf("blastdoor", "blastdoor", "corridor"), "forestspirit" to listOf("leafroof", "leafroof", "busroute"), "frontier" to listOf("elbow", "elbow", "segments"), "slimer" to listOf("ooze", "ooze", "stream"),
            "upsidedown" to listOf("tendrils", "tendrils", "fairylights"), "pocket" to listOf("handheld", "handheld", "healthbar"), "wilds" to listOf("tablet", "tablet", "bowdraw"), "teashop" to listOf("lattice", "lattice", "abacus"), "valleyfarm" to listOf("greenhouse", "greenhouse", "eggtray"), "trashplanet" to listOf("scrapcube", "scrapcube", "compactor"), "papercompany" to listOf("clipboard", "clipboard", "printout"), "pride" to listOf("prowrock", "prowrock", "savanna"),
            "frostaxe" to listOf("longhouse", "longhouse", "thaw"), "whiterussian" to listOf("lane", "lane", "rolling"), "hedgemaze" to listOf("hedge", "hedge", "maze"), "seabakery" to listOf("shutters", "shutters", "delivery"), "noodledojo" to listOf("steamer", "steamer", "noodle"),
            "nordcrest" to listOf("pelt", "pelt", "meadhorn"), "dustbowl" to listOf("shelf", "shelf", "dusttrail"), "truthin" to listOf("cabinet", "cabinet", "threadpins"), "futurecity" to listOf("tube", "tube", "hovertraffic"), "waxon" to listOf("bumper", "bumper", "waxswirl"),
            "kombat" to listOf("ropedart", "ropedart", "boards"), "heist" to listOf("chips", "chips", "deal"), "desertblue" to listOf("camper", "camper", "blueglass"), "precinct" to listOf("lightbar", "lightbar", "tape"), "flightdeck" to listOf("carrier", "carrier", "launch"),
            "letitsnow" to listOf("frostcurl", "frostcurl", "sledrun"), "donutyellow" to listOf("coolingtowers", "coolingtowers", "monorail"), "fluxtime" to listOf("clockgable", "clockgable", "firetracks"), "islandpark" to listOf("cablefence", "cablefence", "helix"), "powerpellet" to listOf("warptunnel", "warptunnel", "pelletrow"), "blueblur" to listOf("quarterpipe", "quarterpipe", "boostpads"),
            "checkmate" to listOf("clothboard", "clothboard", "inlay"), "settlers" to listOf("hexcoast", "hexcoast", "roadsticks"), "furyroast" to listOf("spikeplate", "spikeplate", "treadtrack"), "byorder" to listOf("sawtooth", "sawtooth", "racerail"), "yellowsuit" to listOf("cleancut", "cleancut", "steppingstones"),
            "fullhouse" to listOf("tuckedcards", "tuckedcards", "chiptray"), "tossacoin" to listOf("noticeboard", "noticeboard", "lutestrings"), "podbay" to listOf("paddedribs", "paddedribs", "spineship"), "standoff" to listOf("adobe", "adobe", "gunbelt"), "labspark" to listOf("coilmast", "coilmast", "arcrod"),
            "hyperspace" to listOf("cockpit", "cockpit", "starlines"), "mushroomkingdom" to listOf("pipe", "pipe", "hopcoins"), "testchamber" to listOf("wallarm", "wallarm", "lightbridge"), "lightcycle" to listOf("lightwall", "lightwall", "ribbonwall"), "neonrain" to listOf("fireladder", "fireladder", "wetsign"), "ghosttour" to listOf("banister", "banister", "portraits"), "nat20" to listOf("foldmap", "foldmap", "squares"), "towereve" to listOf("airduct", "airduct", "litfloor"), "weallfloat" to listOf("kerb", "kerb", "gutter"), "arena" to listOf("drums", "drums", "wheatrow"), "biscuits" to listOf("cornerflag", "cornerflag", "chalkline"),
            "reef" to listOf("coral", "coral", "current"), "potions" to listOf("flaskneck", "flaskneck", "condenser"), "bathhouse" to listOf("curvedeaves", "curvedeaves", "bathtag"), "cherrypie" to listOf("redcurtain", "redcurtain", "percolator"), "towelday" to listOf("towelrail", "towelrail", "improbability"), "spaceranger" to listOf("wings", "wings", "jet"), "diner" to listOf("chromeband", "chromeband", "jukebox"), "gold" to listOf("artdeco", "artdeco", "chain"))
        for (l in looks) {
            val id = l.getString("id"); val w = l.getJSONObject("world")
            assertEquals(id, want[id] ?: listOf("", "", ""), listOf(w.optString("outline"), w.optString("button"), w.optString("slider")))
        }
    }

    // the shaped looks' switch and page mark (Shaped.kt, as SwitchMark.qml and ShapePip.qml): exported, and every state
    // of each draws something and parses, the two states of a switch and the three of a mark each a different shape
    @Test fun theShapedLooksSwitchesAndPips() {
        val want = mapOf("templecrumb" to ("plate" to "route"), "biggerboat" to ("float" to "fin"), "marmalade" to ("lid" to "label"),
            "pastrybox" to ("bell" to "keys"), "checkpoint" to ("stamps" to "window"),
            "erdgold" to ("bud" to "leaf"), "underworld" to ("coin" to "seeds"), "vaultbrew" to ("vault" to "cap"), "powersuit" to ("door" to "rooms"), "determination" to ("choice" to "heart"),
            "inkturf" to ("ink" to "splash"), "sumie" to ("ring" to "blossom"), "impossible" to ("path" to "cube"), "gardenhonk" to ("gate" to "print"), "rapture" to ("valve" to "porthole"),
            "lineon" to ("hob" to "dish"), "rollroast" to ("ball" to "lump"), "summit" to ("crystal" to "berry"), "lookout" to ("beacon" to "tower"), "gaslamp" to ("lantern" to "cobble"),
            "crewshift" to ("vent" to "button"), "deepbase" to ("flare" to "pod"), "frontiertown" to ("saloon" to "wagon"), "box" to ("lurk" to "crate"), "sunsetcity" to ("palm" to "sundown"),
            "invaders" to ("critter" to "cannon"), "overgrown" to ("rollup" to "moth"), "puzzlehat" to ("tophat" to "riddle"), "pampas" to ("chime" to "maple"), "tavernsea" to ("chest" to "galleon"),
            "leapoffaith" to ("hood" to "pinion"), "crystalmenu" to ("potion" to "facetgem"), "huntcamp" to ("tentflap" to "haunch"), "crowbar" to ("breaker" to "prybar"), "hungryship" to ("ajar" to "raincoat"),
            "dojo" to ("headband" to "knot"), "ashfog" to ("radio" to "handset"), "mineshaft" to ("torch" to "pickaxe"), "noirsepia" to ("necktie" to "cravat"), "whiphall" to ("chandelier" to "lash"),
            "generator" to ("furnace" to "heattower"), "slugrain" to ("sluice" to "glowfruit"), "bonfire" to ("woodpile" to "ashsword"), "skygarden" to ("windmill" to "skystone"), "potatofarm" to ("solarwing" to "planttray"),
            "dreamhouse" to ("compact" to "prop"), "wayfinder" to ("clawsail" to "prop"), "woe" to ("umbrella" to "prop"), "balloonhouse" to ("balloon" to "prop"), "islandlife" to ("fossil" to "prop"),
            "greathall" to ("spellbook" to "prop"), "littlechef" to ("shaker" to "prop"), "cursedrum" to ("chart" to "prop"), "breakfast" to ("kettle" to "prop"), "darkside" to ("hilt" to "prop"), "forestspirit" to ("spintop" to "prop"), "frontier" to ("replicator" to "prop"), "slimer" to ("trap" to "prop"),
            "upsidedown" to ("mirrorhouse" to "prop"), "pocket" to ("cartslot" to "prop"), "wilds" to ("claypot" to "heart"), "teashop" to ("flowertile" to "prop"), "valleyfarm" to ("mailbox" to "prop"), "trashplanet" to ("bootsprout" to "prop"), "papercompany" to ("shredder" to "prop"), "pride" to ("lionhead" to "prop"),
            "frostaxe" to ("throwaxe" to "longhall"), "whiterussian" to ("ninepin" to "lanebowl"), "hedgemaze" to ("hotelkey" to "hallbike"), "seabakery" to ("breadoven" to "longloaf"), "noodledojo" to ("lidbowl" to "dumpling"),
            "nordcrest" to ("stein" to "ironbars"), "dustbowl" to ("wristwatch" to "spacebook"), "truthin" to ("desklamp" to "casefile"), "futurecity" to ("cryotube" to "tubestop"), "waxon" to ("bonsai" to "fencebrush"),
            "kombat" to ("gong" to "brimhat"), "heist" to ("slotlever" to "vaultwheel"), "desertblue" to ("scales" to "campervan"), "precinct" to ("handcuffs" to "badge"), "flightdeck" to ("aviators" to "windsock"),
            "letitsnow" to ("snowman" to "prop"), "donutyellow" to ("saxophone" to "prop"), "fluxtime" to ("amp" to "prop"), "islandpark" to ("goggles" to "prop"), "powerpellet" to ("balltop" to "prop"), "blueblur" to ("springpad" to "prop"),
            "checkmate" to ("kingpiece" to "knightpiece"), "settlers" to ("housetown" to "hextree"), "furyroast" to ("spraycan" to "ventblock"), "byorder" to ("tumbler" to "flatcap"), "yellowsuit" to ("bamboospout" to "standsword"),
            "fullhouse" to ("holecard" to "cardsuits"), "tossacoin" to ("coinpurse" to "twinswords"), "podbay" to ("redlens" to "loungechair"), "standoff" to ("fieldgun" to "bandedponcho"), "labspark" to ("knifeswitch" to "stormrod"),
            "hyperspace" to ("hyperlever" to "prop"), "mushroomkingdom" to ("pblock" to "prop"), "testchamber" to ("pedestal" to "prop"), "lightcycle" to ("discport" to "prop"), "neonrain" to ("sodabox" to "prop"), "ghosttour" to ("bellpull" to "prop"), "nat20" to ("spellscroll" to "polydice"), "towereve" to ("sprinkler" to "hightower"), "weallfloat" to ("manhole" to "stormlantern"), "arena" to ("drawgate" to "grilledhelm"), "biscuits" to ("biscuitbox" to "leatherball"),
            "matcha" to ("caddy" to "teabrush"), "earlgrey" to ("sugarbowl" to "bergamot"), "strawberry" to ("icelolly" to "berryflower"), "lavender" to ("lavshutter" to "sprig"), "renowned" to ("portafilter" to "coffeetwig"), "yeschef" to ("orderticket" to "prop"), "orangecouch" to ("aptdoor" to "prop"), "spice" to ("waterflask" to "prop"),
            "reef" to ("clam" to "prop"), "potions" to ("cauldron" to "prop"), "bathhouse" to ("bucket" to "prop"), "cherrypie" to ("pie" to "prop"), "towelday" to ("button" to "prop"), "spaceranger" to ("helmet" to "prop"), "diner" to ("milkshake" to "fries"), "gold" to ("foldfan" to "onyx"))
        // these older looks keep their picture marks, which Pages.kt paints (LookSheets shows them): no drawn page mark to check below
        assertEquals(setOf("dreamhouse", "wayfinder", "woe", "balloonhouse", "islandlife", "greathall", "littlechef", "cursedrum", "breakfast", "darkside", "forestspirit", "frontier", "slimer", "upsidedown", "pocket", "teashop", "valleyfarm", "trashplanet", "papercompany", "pride", "reef", "potions", "bathhouse", "cherrypie", "towelday", "spaceranger", "letitsnow", "donutyellow", "fluxtime", "islandpark", "powerpellet", "blueblur", "hyperspace", "mushroomkingdom", "testchamber", "lightcycle", "neonrain", "ghosttour", "yeschef", "orangecouch", "spice"), want.filterValues { it.second == "prop" }.keys)
        for (l in looks) {
            val id = l.getString("id"); val w = l.getJSONObject("world")
            assertEquals(id, want[id]?.first ?: "", w.optString("switch"))
            if (id in want) assertEquals(id, want.getValue(id).second, w.optString("pip"))
            // no house cup in the café looks with things of their own
            val sign = mapOf("diner" to "roadsign", "gold" to "coupe", "matcha" to "teabowl", "earlgrey" to "teapot", "strawberry" to "wholeberry", "lavender" to "sprigcup", "renowned" to "leverpress")[id] ?: ""
            assertEquals(id, sign, w.optString("sign"))
            if (sign.isNotEmpty()) assertTrue(sign, PathParser().parsePathString(pipPaths(sign, true, true).second).toNodes().isNotEmpty())
        }
        for ((sw, pip) in want.values) {
            val states = listOf(false, true).map { switchPaths(sw, it) }
            for ((a, b) in states) for (d in listOf(a, b).filter { it.isNotEmpty() }) assertTrue("$sw: $d", PathParser().parsePathString(d).toNodes().isNotEmpty())
            // the coin seen from its edge, the bare ball, the dull crystal and the palm in thin lines are outlines: their lines stand for the solid part
            assertTrue("$sw draws its solid part", states.withIndex().all { (on, p) -> p.first.isNotEmpty() || sw in setOf("coin", "ball", "crystal", "palm") && on == 0 && p.second.isNotEmpty() })
            assertTrue("$sw: on and off differ", states[0] != states[1] || sw == "lid") // the lid turns instead
            if (pip == "prop") continue
            val marks = listOf(false to false, false to true, true to false).map { (f, o) -> pipPaths(pip, f, o) }
            for (m in marks) for (d in m.toList().filter { it.isNotEmpty() }) assertTrue("$pip: $d", PathParser().parsePathString(d).toNodes().isNotEmpty())
            assertTrue("$pip: empty, windows and here differ", marks.toSet().size == 3 || pip == "fin") // the fin marks here over the wave
        }
    }
}
