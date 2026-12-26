package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

// What Home settings' sync page says, from the phone's own record (Sync.synced, failed, waiting) and the doc
class SyncStatusTest {
    private val now = 1_800_000_000_000L
    private fun min(m: Long) = now - m * 60_000

    @Test fun ago() {
        assertEquals("just now", Sync.ago(now - 20_000, now))
        assertEquals("2 min ago", Sync.ago(min(2), now))
        assertEquals("59 min ago", Sync.ago(min(59), now))
        assertEquals("3 h ago", Sync.ago(min(3 * 60 + 10), now))
        assertEquals("yesterday", Sync.ago(min(30 * 60), now))
        assertEquals("4 days ago", Sync.ago(min(4 * 24 * 60), now))
        assertEquals("a clock set back says just now", "just now", Sync.ago(now + 60_000, now))
    }

    @Test fun headline() {
        assertEquals("Not paired", Sync.headline(false, "nixos"))
        assertEquals("Paired with nixos", Sync.headline(true, "nixos"))
        assertEquals("Paired with the laptop", Sync.headline(true, null))
    }

    @Test fun lastLine() {
        assertEquals("Not synced yet", Sync.lastLine(0, false, now))
        assertEquals("Synced 2 min ago", Sync.lastLine(min(2), false, now))
        assertEquals("The last sync didn't work · worked 2 min ago", Sync.lastLine(min(2), true, now))
        assertEquals("The last sync didn't work · never synced yet", Sync.lastLine(0, true, now))
    }

    @Test fun pending() {
        assertEquals("Changes waiting to sync", Sync.pending(true, min(2)))
        assertEquals("Changes waiting to sync", Sync.pending(true, 0))
        assertEquals("All synced", Sync.pending(false, min(2)))
        assertEquals("nothing claims a sync that never happened", "Nothing waiting to sync", Sync.pending(false, 0))
    }

    @Test fun theLaptopsNameIsTheNewestFieldNotFromAPhone() {
        val doc = """{"fields":{
            "a":{"v":1,"t":5,"d":"old-laptop"},
            "b":{"v":1,"t":9,"d":"nixos"},
            "c":{"v":1,"t":20,"d":"phone-me"},
            "d":{"v":1,"t":30,"d":"phone-other"},
            "e":{"v":1,"t":40,"d":"v1"}},"counters":{}}"""
        assertEquals("nixos", Sync.laptop(doc, "phone-me"))
        assertNull("only phones wrote", Sync.laptop("""{"fields":{"a":{"v":1,"t":1,"d":"phone-me"}},"counters":{}}""", "phone-me"))
        assertNull("no doc yet", Sync.laptop(null, "phone-me"))
        assertNull("a damaged doc names no one", Sync.laptop("{\"fields\":", "phone-me"))
    }
}
