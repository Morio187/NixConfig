package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

// a skin's sparkle on the phone, timed as CafeCat.qml's fx.spark Repeater
class TwinkleTest {
    @Test fun itPopsInHoldsAndFadesOut() {
        assertEquals(0f, Twinkle.opacity(0f), 1e-3f)
        assertEquals(1f, Twinkle.opacity(500f), 1e-3f)
        assertEquals(0f, Twinkle.opacity(Twinkle.SPAN), 1e-3f)
        assertEquals(0.2f, Twinkle.scale(0f), 1e-3f)
        assertEquals(0.55f, Twinkle.scale(Twinkle.SPAN), 1e-3f)
        assertTrue(Twinkle.scale(200f) > 0.55f) // it overshoots as it pops
    }

    @Test fun sparksRiseWhatFallsFalls() {
        assertEquals(0f, Twinkle.dy(500f, false), 1e-3f)
        assertEquals(-2f, Twinkle.dy(Twinkle.SPAN, false), 1e-3f)
        assertEquals(2f, Twinkle.dy(Twinkle.SPAN, true), 1e-3f)
        assertTrue(Twinkle.falls("snow") && !Twinkle.falls("ember"))
    }

    @Test fun eachTwinklesInItsOwnTime() {
        assertEquals(3560L, Twinkle.every(0))
        assertEquals(5760L, Twinkle.every(2))
        assertTrue(Twinkle.every(0) > Twinkle.SPAN) // one is gone before it comes again
    }
}
