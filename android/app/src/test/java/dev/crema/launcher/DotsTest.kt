package dev.crema.launcher

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

// which notifications put a dot on their app (Launcher3's rule)
class DotsTest {
    @Test fun aPlainMessageShowsADot() = assertTrue(Dots.shows(canShowBadge = true, summary = false, ongoing = false, empty = false))
    @Test fun aChannelWithBadgesOffShowsNone() = assertFalse(Dots.shows(canShowBadge = false, summary = false, ongoing = false, empty = false))
    @Test fun aGroupSummaryShowsNone() = assertFalse(Dots.shows(canShowBadge = true, summary = true, ongoing = false, empty = false))
    @Test fun ongoingMusicShowsNone() = assertFalse(Dots.shows(canShowBadge = true, summary = false, ongoing = true, empty = false))
    @Test fun nothingToReadShowsNone() = assertFalse(Dots.shows(canShowBadge = true, summary = false, ongoing = false, empty = true))
}
