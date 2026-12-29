package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Test

// the drawer's folders (DrawerFolders): an app sits in one at most, and nothing done to a folder takes an app off the phone
class DrawerFoldersTest {
    private val apps = listOf("a/.A#0", "b/.B#0", "c/.C#0")

    @Test fun anAppGoesIntoOneFolderAtMost() {
        var l = DrawerFolders.put(emptyList(), "a/.A#0", null)
        assertEquals(listOf(Folder("", listOf("a/.A#0"))), l)
        l = DrawerFolders.put(l, "b/.B#0", 0)
        l = DrawerFolders.put(l, "a/.A#0", null) // into a new one: out of the first
        assertEquals(listOf(Folder("", listOf("b/.B#0")), Folder("", listOf("a/.A#0"))), l)
        assertEquals(listOf("c/.C#0"), DrawerFolders.loose(apps, l) { it })
    }

    @Test fun takingOutOrDeletingNeverRemovesTheApp() {
        val l = listOf(Folder("Mine", listOf("a/.A#0", "b/.B#0")))
        val out = DrawerFolders.takeOut(l, "a/.A#0")
        assertEquals(listOf(Folder("Mine", listOf("b/.B#0"))), out)
        assertEquals(listOf("a/.A#0", "c/.C#0"), DrawerFolders.loose(apps, out) { it }) // back in the list
        assertEquals(emptyList<Folder>(), DrawerFolders.takeOut(out, "b/.B#0")) // left empty, the folder goes
        assertEquals(apps, DrawerFolders.loose(apps, DrawerFolders.delete(l, 0)) { it }) // deleted: every app back
    }

    @Test fun renameKeepsTheApps() {
        val l = DrawerFolders.rename(listOf(Folder("", listOf("a/.A#0"))), 0, "Work")
        assertEquals(listOf(Folder("Work", listOf("a/.A#0"))), l)
        assertEquals(l, l.map { Folder.of(it.entry()) }) // as kept in the prefs
    }
}
