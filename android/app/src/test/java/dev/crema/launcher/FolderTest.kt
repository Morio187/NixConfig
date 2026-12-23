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

    // an uninstalled app leaves every list: a folder keeps the rest, one left stands alone, none left goes; a gap on pages
    @Test fun purgeGone() {
        val gone = { k: String -> k.startsWith("x/") }
        val f3 = Folder("F", listOf("x/a#0", "b/a#0", "c/a#0")).entry()
        val f2 = Folder("G", listOf("x/a#0", "b/a#0")).entry()
        val f1 = Folder("H", listOf("x/a#0", "x/b#0")).entry()
        assertEquals(listOf(Folder("F", listOf("b/a#0", "c/a#0")).entry(), "b/a#0", "d/a#0"), Folder.purge(listOf(f3, f2, f1, "x/a#0", "d/a#0"), gone))
        assertEquals(listOf("~", "d/a#0"), Folder.purge(listOf("x/a#0", "d/a#0"), gone, "~"))
        val kept = listOf("d/a#0", f3.replace("x/a#0", "e/a#0"))
        assertEquals(kept, Folder.purge(kept, gone))
    }
}
