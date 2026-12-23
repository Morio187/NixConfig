package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

// which notifications become order tickets, their stubs' order and the grouping by app (Tickets.kt)
class TicketsTest {
    @Test fun aMessageIsATicket() = assertTrue(Tickets.shows(summary = false, empty = false, media = false))
    @Test fun aGroupSummaryIsNot() = assertFalse(Tickets.shows(summary = true, empty = false, media = false))
    @Test fun nothingToReadIsNot() = assertFalse(Tickets.shows(summary = false, empty = true, media = false))
    @Test fun theMusicIsOnTheSpecialsBoardNotTheSpike() = assertFalse(Tickets.shows(summary = false, empty = false, media = true))

    // an action is (title, takes a reply)
    private fun stubs(vararg a: Pair<String?, Boolean>) = Tickets.stubs(a.toList(), { it.second }, { it.first }).map { it.first }
    @Test fun replyComesFirstThenTheButtons() = assertEquals(listOf("Reply", "Mark read", "Mute"), stubs("Mark read" to false, "Reply" to true, "Mute" to false))
    @Test fun onlyOneReplyStubAndUnlabelledButtonsLeftOut() = assertEquals(listOf("Reply", "Like"), stubs("Reply" to true, null to false, "Answer" to true, "Like" to false, "" to false))
    @Test fun noActionsNoStubs() = assertEquals(emptyList<String?>(), stubs())

    // a slip is (app, time)
    @Test fun byAppNewestAppFirstNewestSlipFirst() {
        val g = Tickets.byApp(listOf("Mail" to 1L, "Chat" to 5L, "Mail" to 7L, "Chat" to 2L), { it.first }, { it.second })
        assertEquals(listOf("Mail", "Chat"), g.map { it.first })
        assertEquals(listOf(7L, 1L), g[0].second.map { it.second })
        assertEquals(listOf(5L, 2L), g[1].second.map { it.second })
    }
}
