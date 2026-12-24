package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Test

// the widget picker's suggested ones (Widgets.suggested): only the given apps', two an app at most, six in all, in list order
class WidgetSuggestTest {
    @Test fun twoAnAppSixInAll() {
        val pkgs = listOf("a", "x", "a", "a", "b", "c", "d", "b", "e", "x")
        assertEquals(listOf(0, 2, 4, 7), Widgets.suggested(pkgs, setOf("a", "b")))
        assertEquals(6, Widgets.suggested(pkgs, setOf("a", "b", "c", "d", "e")).size)
        assertEquals(emptyList<Int>(), Widgets.suggested(pkgs, emptySet()))
    }
}
