package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Test

// the dock keeps an app that is away (a paused work profile) through a change, in its own slot (audit 16)
class WorkTest {
    private val away = setOf("w1", "w2")
    private fun keep(shown: List<String>, stored: List<String>) = Work.keepAway(shown, stored) { it in away }

    @Test fun anAwayAppKeepsItsSlot() =
        assertEquals(listOf("b", "w1", "a") to emptyList<String>(), keep(listOf("b", "a"), listOf("a", "w1", "b")))

    @Test fun severalAwayKeepTheirOrder() =
        assertEquals(listOf("a", "w1", "w2", "b", "e") to emptyList<String>(), keep(listOf("a", "b", "e"), listOf("a", "w1", "w2", "b")))

    // the old code stored six: the away app then sat past the fifth slot, never shown again and never put elsewhere
    @Test fun aFullDockSendsTheAwayAppToThePages() =
        assertEquals(listOf("a", "b", "c", "d", "e") to listOf("w1"), keep(listOf("a", "b", "c", "d", "e"), listOf("a", "w1", "b", "c", "d")))

    @Test fun nothingAwayChangesNothing() =
        assertEquals(listOf("a", "b") to emptyList<String>(), keep(listOf("a", "b"), listOf("b", "a")))
}
