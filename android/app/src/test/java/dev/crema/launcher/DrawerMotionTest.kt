package dev.crema.launcher

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

// when the drawer's open-point tick plays (DrawerMotion.opens): once on the way up past OPEN_AT, never on the way down
class DrawerMotionTest {
    private val at = DrawerMotion.OPEN_AT
    @Test fun passingItUpwardTicks() = assertTrue(DrawerMotion.opens(at - 0.01f, at + 0.01f))
    @Test fun fromExactlyThereUpwardTicks() = assertTrue(DrawerMotion.opens(at, at + 0.01f))
    @Test fun aFrameAlreadyPastItDoesNot() = assertFalse(DrawerMotion.opens(at + 0.01f, at + 0.2f))
    @Test fun pullingBackDownDoesNot() = assertFalse(DrawerMotion.opens(at + 0.01f, at - 0.01f))
    @Test fun belowItDoesNot() = assertFalse(DrawerMotion.opens(0f, at))
    @Test fun oneBigJumpFromShutToOpenTicks() = assertTrue(DrawerMotion.opens(0f, 1f))
}
