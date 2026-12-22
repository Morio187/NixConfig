package dev.crema.launcher

import org.json.JSONArray
import org.junit.Assert.assertEquals
import org.junit.Test

// a page added in Home settings is kept empty by its mark, which goes once the page has an app (Grid in Settings.kt)
class AddedPageTest {
    private val added = listOf(Grid.ADDED)

    @Test fun anAddedPageKeepsItsMark() = assertEquals(added, Grid.trim(added))

    @Test fun theMarkGoesOnceAnAppIsThere() = assertEquals(listOf("a"), Grid.trim(listOf("a", Grid.ADDED, "~")))

    @Test fun aPageOfGapsStillEmpties() = assertEquals(emptyList<String>(), Grid.trim(listOf("~", "~")))

    @Test fun aNewGridDropsTheMark() = assertEquals(listOf(listOf("a", "b")), Grid.reflow(listOf(listOf("a"), added, listOf("b")), 4))

    // the "pages" pref stays an array of arrays of strings, as a layout file reads it back
    @Test fun anAddedPageRoundTripsThroughALayoutFile() {
        val pages = listOf(listOf("com.example/.Main#0"), added)
        val pref = JSONArray(pages.map { JSONArray(it) }).toString()
        val p = LayoutFile.parse("""{"app":"crema","version":1,"pages":$pref}""")
        assertEquals(pages, p.values["pages"])
    }
}
