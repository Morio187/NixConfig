package dev.crema.launcher

import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

// When Walls.follow sets a look's still: only when it differs from the one set last, by name or by its file changing
// under the same name (a regraded still pushed from the laptop), and never over the user's own photo.
class WallsTest {
    private fun still(bytes: Int) = java.io.File.createTempFile("spice-latte", ".webp").apply { deleteOnExit(); writeBytes(ByteArray(bytes)) }

    @Test fun theSameStillIsNotSetAgain() {
        val f = still(10)
        assertFalse(Walls.needed(on = true, own = false, set = Walls.stamp(f), stamp = Walls.stamp(f)))
    }

    @Test fun aStillChangedUnderTheSameNameIsSetAgain() {
        val f = still(10)
        val was = Walls.stamp(f)
        f.writeBytes(ByteArray(12)); f.setLastModified(f.lastModified() + 60_000)
        assertNotEquals(was, Walls.stamp(f))
        assertTrue(Walls.needed(on = true, own = false, set = was, stamp = Walls.stamp(f)))
        // a stamp from before this check (the bare name) sets it once more
        assertTrue(Walls.needed(on = true, own = false, set = f.name, stamp = Walls.stamp(f)))
    }

    @Test fun theUsersOwnPhotoIsNeverReplaced() {
        val f = still(10)
        assertFalse("own photo", Walls.needed(on = true, own = true, set = "", stamp = Walls.stamp(f)))
        assertFalse("following off", Walls.needed(on = false, own = false, set = "", stamp = Walls.stamp(f)))
    }

    @Test fun aLockPictureCremaDidNotSetIsNeverReplaced() {
        assertTrue("none of its own", Walls.mayLock(-1, 7, true))
        assertTrue("crema's own", Walls.mayLock(7, 7, true))
        assertFalse("another's", Walls.mayLock(8, 7, true))
        assertTrue("before the ids were kept, once", Walls.mayLock(8, null, true))
        assertFalse("crema never set one", Walls.mayLock(8, null, false))
        assertFalse("none there is nobody's", Walls.ours(-1, -1))
    }
}
