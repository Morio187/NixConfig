package dev.crema.launcher

import android.app.NotificationManager.INTERRUPTION_FILTER_ALARMS
import android.app.NotificationManager.INTERRUPTION_FILTER_ALL
import android.app.NotificationManager.INTERRUPTION_FILTER_PRIORITY
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class BaristaTest {
    @Test fun leavingGivesBackWhatWasThere() {
        assertEquals(INTERRUPTION_FILTER_ALL, Barista.giveBack(before = INTERRUPTION_FILTER_ALL, set = INTERRUPTION_FILTER_PRIORITY, now = INTERRUPTION_FILTER_PRIORITY))
    }
    @Test fun aChangeTheUserMadeMeanwhileStays() {
        assertNull(Barista.giveBack(before = INTERRUPTION_FILTER_ALL, set = INTERRUPTION_FILTER_PRIORITY, now = INTERRUPTION_FILTER_ALARMS))
        assertNull("turned off by hand", Barista.giveBack(before = INTERRUPTION_FILTER_ALL, set = INTERRUPTION_FILTER_PRIORITY, now = INTERRUPTION_FILTER_ALL))
    }
    @Test fun withoutAccessNothingWasSetAndNothingIsGivenBack() {
        assertNull(Barista.giveBack(before = null, set = null, now = INTERRUPTION_FILTER_PRIORITY))
    }
    @Test fun doNotDisturbAlreadyOnStaysOn() {
        // on before the mode: the mode changes nothing, so leaving it changes nothing either
        assertNull(Barista.giveBack(before = INTERRUPTION_FILTER_PRIORITY, set = INTERRUPTION_FILTER_PRIORITY, now = INTERRUPTION_FILTER_PRIORITY))
    }
    @Test fun theLaptopsModes() {
        assertEquals(listOf("work", "game"), Barista.modes)
    }
}
