package dev.crema.launcher

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.unit.IntSize
import org.junit.Assert.assertEquals
import org.junit.Test

// The crop of an own photo (WallPick.kt's Frame): however far it is dragged or pinched, it covers the screen, no edge shows.
class WallCropTest {
    private val screen = IntSize(1000, 2000)

    @Test fun aDragStopsAtThePhotosEdge() {
        val f = Frame(2000, 2000) // a square photo on a tall screen: 2000 px wide at cover, 500 to spare each side
        f.move(Offset.Zero, Offset(-10_000f, 0f), 1f, screen)
        assertEquals(-500f, f.tx, 0.01f)
        f.move(Offset.Zero, Offset(0f, 300f), 1f, screen)
        assertEquals("no room up or down at cover size", 0f, f.ty, 0.01f)
    }

    @Test fun aPinchStaysBetweenCoverAndFourTimes() {
        val f = Frame(2000, 2000)
        f.move(Offset.Zero, Offset.Zero, 0.2f, screen)
        assertEquals("never smaller than the screen", 1f, f.z, 0.001f)
        f.move(Offset.Zero, Offset.Zero, 10f, screen)
        assertEquals(4f, f.z, 0.001f)
        // zoomed in, there is room up and down too, and a drag still stops at the edge
        f.move(Offset.Zero, Offset(0f, 100_000f), 1f, screen)
        assertEquals((2000f * 4 - 2000f) / 2, f.ty, 0.01f)
    }
}
