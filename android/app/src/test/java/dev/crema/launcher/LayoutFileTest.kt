package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

// a layout file is untrusted: only known keys, of the right shape, within bounds, reach home
class LayoutFileTest {
    private val app = "com.example/.Main#0"
    private fun file(body: String) = """{"app":"crema","version":1$body}"""
    private fun rejects(text: String) = try { LayoutFile.parse(text); false } catch (_: IllegalArgumentException) { true }

    @Test fun aGoodFileComesBackWhole() {
        val p = LayoutFile.parse(file(""","pins":["$app"],"dock":["$app"],"pages":[["$app","~","folder\tTools\t$app"]],
            "widgets":["12@0:2:1"],"columns":5,"hidden":["$app"],"unsuggested":["com.example"],"look":"greathall","starLooks":["greathall",""]"""))
        assertEquals(listOf(app), p.values["pins"])
        assertEquals(listOf(listOf(app, "~", "folder\tTools\t$app")), p.values["pages"])
        assertEquals(listOf("12@0:2:1"), p.values["widgets"])
        assertEquals(5, p.values["columns"])
        assertEquals(setOf(app), p.values["hidden"])
        assertEquals(setOf("com.example"), p.values["unsuggested"])
        assertEquals("greathall", p.values["look"])
        assertEquals(setOf("greathall", ""), p.values["starLooks"]) // "": the house look's id
        assertTrue(p.skipped.isEmpty())
    }

    @Test fun unknownKeysAreIgnored() {
        val p = LayoutFile.parse(file(""","secret":"x","base":"https://evil","pins":[]"""))
        assertEquals(setOf("pins"), p.values.keys)
        assertTrue(p.skipped.isEmpty())
    }

    @Test fun wrongTypesAreLeftOutAndSaid() {
        val p = LayoutFile.parse(file(""","pins":"$app","dock":[1,2],"pages":[["$app"],"x"],"columns":"5","hidden":{},"look":3,"widgets":["12"],"starLooks":"house""""))
        assertTrue(p.values.isEmpty())
        assertEquals(listOf("pins", "dock", "pages", "widgets", "columns", "hidden", "look", "starLooks"), p.skipped)
        assertTrue(LayoutFile.said(p).startsWith("Nothing to restore"))
    }

    @Test fun boundsAreKept() {
        val many = (1..65).joinToString(",") { "\"a$it\"" }
        val p = LayoutFile.parse(file(""","pins":[$many],"columns":9,"look":"../x","pages":[],"dock":["a\nb"],"hidden":["${"x".repeat(3000)}"],"starLooks":["../x"]"""))
        assertTrue(p.values.isEmpty())
        assertEquals(7, p.skipped.size)
    }

    @Test fun onlyCremaLayoutsOfThisVersion() {
        assertTrue(rejects("not json"))
        assertTrue(rejects("[]"))
        assertTrue(rejects("""{"version":1,"pins":[]}"""))
        assertTrue(rejects("""{"app":"crema","version":2}"""))
        assertTrue(rejects("""{"app":"crema","version":"1"}"""))
        assertTrue(rejects(file(""","pad":"${"x".repeat(LayoutFile.MAX_CHARS)}"""")))
        assertFalse(rejects(file("")))
    }

    @Test fun saysWhatCameBack() {
        val p = LayoutFile.parse(file(""","pins":[],"dock":[],"columns":"4""""))
        assertEquals("Restored page 1, dock; left out, not valid: grid", LayoutFile.said(p))
    }

    // a widget's place: "id@x:y", nothing else
    @Test fun widgetPlacesAreChecked() {
        assertEquals(listOf("12@1:3"), LayoutFile.parse(file(""","widgetCells":["12@1:3"]""")).values["widgetCells"])
        for (bad in listOf("\"12@1\"", "\"12@1:3:4\"", "\"x@1:3\"", "\"12@-1:3\"", "3"))
            assertEquals(bad, listOf("widgetCells"), LayoutFile.parse(file(""","widgetCells":[$bad]""")).skipped)
        // places are part of the widgets: never said on their own
        assertEquals("Restored widgets", LayoutFile.said(LayoutFile.parse(file(""","widgets":["12@0:2:1"],"widgetCells":["12@0:0"]"""))))
    }

    // a stack: its ids in order, at least two, nothing else; part of the widgets, never said on its own
    @Test fun widgetStacksAreChecked() {
        assertEquals(listOf("12|7|30"), LayoutFile.parse(file(""","widgetStacks":["12|7|30"]""")).values["widgetStacks"])
        for (bad in listOf("\"12\"", "\"12|\"", "\"12|x\"", "\"|12|7\"", "\"12,7\"", "3"))
            assertEquals(bad, listOf("widgetStacks"), LayoutFile.parse(file(""","widgetStacks":[$bad]""")).skipped)
        assertEquals("Restored widgets", LayoutFile.said(LayoutFile.parse(file(""","widgets":["12@0:2:1"],"widgetStacks":["12|7"]"""))))
    }
}
