package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

// Home's entries come from the user's own layout (imports, old saves): a malformed one must never take home down.
class FolderTest {
    @Test fun wellFormed() {
        val f = Folder.of("folder\tDating\ta/b#0\tc/d#0")!!
        assertEquals("Dating", f.name)
        assertEquals(listOf("a/b#0", "c/d#0"), f.keys)
        assertEquals(f, Folder.of(f.entry()))
    }
    @Test fun notFolders() {
        assertNull(Folder.of(""))
        assertNull(Folder.of("folder"))
        assertNull(Folder.of("a/b#0"))
        assertNull(Folder.of("~"))
    }
    @Test fun malformedInside() {
        assertEquals(listOf("a/b#0"), Folder.of("folder\t \t\ta/b#0\t~\t ")!!.keys)
        assertEquals("", Folder.of("folder\t")!!.name)
        assertEquals(emptyList<String>(), Folder.of("folder\tEmpty")!!.keys)
    }
}
