package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Test

// the dock garland sways a while after a stir, then hangs still: a sway forever redrew home 60 times a second (Garland.kt)
class GarlandSwayTest {
    @Test fun itGrowsToFullFromWhereItWas() {
        assertEquals(0f, Sway.envelope(0, 0f), 1e-4f)
        assertEquals(0.5f, Sway.envelope(0, 0.5f), 1e-4f) // a stir mid-sway keeps its size: no jump
        assertEquals(1f, Sway.envelope(400, 0.3f), 1e-4f)
    }

    @Test fun itSettlesStillBySixSeconds() {
        assertEquals(0.5f, Sway.envelope(3200, 0f), 1e-4f)
        assertEquals(0f, Sway.envelope(6000, 0f), 1e-4f)
        assertEquals(0f, Sway.envelope(60_000, 1f), 1e-4f)
    }
}
