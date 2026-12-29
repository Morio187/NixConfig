package dev.crema.launcher

import dev.crema.launcher.Clean.DAY
import dev.crema.launcher.Clean.Node
import dev.crema.launcher.Clean.Why
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File

// The Clean up page's rules on a made-up tree, and its moves, undo and trash on a temp folder: never a real file
class CleanTest {
    @get:Rule val tmp = TemporaryFolder()
    private val now = 2000 * DAY
    private var hashed = 0
    private fun f(path: String, days: Int = 365, size: Long = 10, hash: String? = null) =
        Node(path.substringAfterLast('/'), path, size, now - days * DAY, false, hash = { hashed++; hash ?: "h-$path" })
    private fun d(path: String, vararg kids: Node, days: Int = 365) = Node(path.substringAfterLast('/'), path, 0, now - days * DAY, true, kids.toList())
    private fun root(vararg kids: Node) = Node("0", "", 0, now, true, kids.toList())
    private fun moves(p: Clean.Plan) = p.moves.associate { it.from to it.to }

    @Test fun sortingFilesEachTypeIntoItsPlaceThroughNestedFolders() {
        val p = Clean.plan(root(
            f("notes.txt"),
            d("Download", f("Download/a.jpg"), f("Download/b.PDF"), f("Download/c.tar.gz"), f("Download/x.apk"), f("Download/odd.xyz"), f("Download/.secret.jpg"), f("Download/half.mp4.part")),
            d("Pictures", f("Pictures/old.jpg")),
            d("Documents", d("Documents/Work", f("Documents/Work/plan.pdf"))),
            d("MyStuff", d("MyStuff/Sub", f("MyStuff/Sub/song.mp3"), f("MyStuff/Sub/letter.docx"), d("MyStuff/Sub/Deeper", f("MyStuff/Sub/Deeper/clip.mkv")))),
        ))
        assertEquals(mapOf(
            "notes.txt" to "Documents/notes.txt",
            "Download/a.jpg" to "Pictures/a.jpg",
            "Download/b.PDF" to "Documents/b.PDF",
            "Download/c.tar.gz" to "Download/Archives/c.tar.gz",
            "Download/x.apk" to "Download/Installers/x.apk",
            "MyStuff/Sub/letter.docx" to "Documents/letter.docx",
            "MyStuff/Sub/song.mp3" to "Music/song.mp3",
            "MyStuff/Sub/Deeper/clip.mkv" to "Movies/clip.mkv",
        ), moves(p)) // already in place (Pictures, Documents/Work), hidden, unknown and half-done files stay
    }

    @Test fun aTakenNameGetsANumberNeverAnOverwrite() {
        val p = Clean.plan(root(d("Download", f("Download/a.jpg"), f("Download/b.pdf")), d("Pictures", f("Pictures/a.jpg")), d("Work", f("Work/b.pdf"))))
        assertEquals("Pictures/a (2).jpg", moves(p)["Download/a.jpg"])
        assertEquals("Documents/b.pdf", moves(p)["Download/b.pdf"])
        assertEquals("Documents/b (2).pdf", moves(p)["Work/b.pdf"])
        // sortdl.py's free(): the last dot splits, as Python's splitext
        assertEquals("x/c.tar (3).gz", Clean.free("x/c.tar.gz") { it in setOf("x/c.tar.gz", "x/c.tar (2).gz") })
        assertEquals("x/README (2)", Clean.free("x/README") { it == "x/README" })
    }

    @Test fun aFolderThatIsOneThingStaysWhole() {
        val p = Clean.plan(root(d("Download",
            d("Download/repo", f("Download/repo/.git"), f("Download/repo/a.md")),
            d("Download/site", f("Download/site/index.html"), f("Download/site/logo.png")),
            f("Download/page.html"), d("Download/page_files", f("Download/page_files/pic.jpg")),
            f("Download/pack.zip"), d("Download/pack", f("Download/pack/readme.txt")),
            d("Download/Holiday", f("Download/Holiday/1.jpg"), f("Download/Holiday/2.jpg")),
            d("Download/Game", f("Download/Game/.nomedia"), f("Download/Game/tex.png")),
            d("Download/app", f("Download/app/build.gradle.kts"), f("Download/app/icon.png")),
        )))
        assertEquals(mapOf("Download/pack.zip" to "Download/Archives/pack.zip"), moves(p))
        assertEquals(listOf("Download/Game", "Download/Holiday", "Download/app", "Download/pack", "Download/page_files", "Download/repo", "Download/site"),
            p.units.map { it.path }.sorted())
        assertEquals("An album", p.units.first { it.path == "Download/Holiday" }.why)
    }

    @Test fun systemAndAppFoldersAreLeftAloneAndSaySo() {
        val p = Clean.plan(root(
            d("Android", d("Android/data", f("Android/data/x.jpg"))),
            d("DCIM", d("DCIM/Camera", f("DCIM/Camera/1.jpg"))),
            d("WhatsApp", d("WhatsApp/Media", f("WhatsApp/Media/v.mp4"))),
            d("Pictures", d("Pictures/Telegram", f("Pictures/Telegram/t.jpg"))),
            d("Ringtones", f("Ringtones/r.mp3")),
            d("Download", d("Download/Screenshots", f("Download/Screenshots/s.png")), f("Download/keep.pdf")),
            d(".stash", f(".stash/x.pdf")),
            d("crema", f("crema/wall.png")),
            d("Snapseed", f("Snapseed/edit.pdf")),
        ), installed = setOf("com.niksoftware.snapseed"))
        assertEquals(mapOf("Download/keep.pdf" to "Documents/keep.pdf"), moves(p))
        assertEquals(setOf("Android", "DCIM", "WhatsApp", "Pictures/Telegram", "Ringtones", "Download/Screenshots", ".stash", "crema", "Snapseed"), p.alone.map { it.path }.toSet())
        assertTrue(p.alone.all { it.why.isNotBlank() })
    }

    private fun why(items: List<Clean.Item>) = items.associate { it.node.path to it.why }

    @Test fun whatIsOfferedAndWhy() {
        val items = Clean.find(root(
            d("Old", d("Old/Empty", days = 1), days = 1), // empty: offered however new
            d("com.example.gone", f("com.example.gone/db.bin", 400), days = 400),
            d("com.example.here", f("com.example.here/db.bin", 60), days = 60), // installed: not left behind
            d("Snapseed", f("Snapseed/x.bin", 400), days = 400),
            d("snapseed", f("snapseed/x.bin", 400), days = 400),
            d("notes.backup", f("notes.backup/x.bin", 60), days = 60),
            d("Projects2019", f("Projects2019/a.bin", 200), days = 200),
            d("Projects2025", f("Projects2025/a.bin", 100), days = 100),
            d("Download", f("Download/new.apk", 1), f("Download/big.iso", 100, 200L shl 20), f("Download/fresh.iso", 5, 200L shl 20),
                f("Download/a copy.pdf", 100, 5000, "X"), f("Download/other.pdf", 100, 5000, "Y"), f("Download/a.pdf", 100, 7000, "X")),
            d("Documents", f("Documents/a.pdf", 400, 5000, "X")),
        ), now, installed = setOf("com.example.here"))
        val w = why(items)
        assertEquals(mapOf(Why.EMPTY to ""), w["Old"]) // offered whole: Old/Empty isn't offered again
        assertEquals(mapOf(Why.LEFTOVER to "com.example.gone", Why.STALE to ""), w["com.example.gone"])
        assertEquals(mapOf(Why.LEFTOVER to "com.niksoftware.snapseed", Why.STALE to ""), w["Snapseed"])
        assertEquals(mapOf(Why.GUESS to "com.niksoftware.snapseed", Why.STALE to ""), w["snapseed"])
        assertEquals(mapOf(Why.GUESS to "notes.backup"), w["notes.backup"])
        assertEquals(mapOf(Why.STALE to ""), w["Projects2019"])
        assertEquals(mapOf(Why.INSTALLER to ""), w["Download/new.apk"])
        assertEquals(mapOf(Why.LARGE to ""), w["Download/big.iso"])
        assertEquals(mapOf(Why.DUPLICATE to "Documents/a.pdf"), w["Download/a copy.pdf"])
        assertEquals(setOf("Old", "com.example.gone", "Snapseed", "snapseed", "notes.backup", "Projects2019", "Download/new.apk", "Download/big.iso", "Download/a copy.pdf"), w.keys)
    }

    @Test fun twinsAreTheSameSizeFirstThenTheSameHash() {
        hashed = 0
        Clean.find(root(d("A", f("A/1.bin", 100, 10, "X"), f("A/2.bin", 100, 20, "X"), f("A/3.bin", 100, 30, "X"))), now)
        assertEquals("no two the same size: nothing is read", 0, hashed)
    }

    @Test fun neverOffered() {
        val old = 400
        val items = Clean.find(root(
            d("DCIM", d("DCIM/Camera", days = old), d("DCIM/Trip", f("DCIM/Trip/1.jpg", old), days = old), days = old),
            d("Pictures", d("Pictures/Screenshots", days = old), d("Pictures/Old", f("Pictures/Old/x.png", old), days = old), days = old),
            d("Movies", d("Movies/Old", f("Movies/Old/x.mkv", old), days = old), days = old),
            d("Music", days = old), // Android's own, even empty
            d("Android", d("Android/data", d("Android/data/com.gone.app", days = old), days = old), days = old),
            d(".hidden", days = old), f(".hidden.apk", old),
            d("Download", d("Download/.thumbs", days = old), f("Download/.old.apk", old)),
            d("WhatsApp", d("WhatsApp/Media", days = old), days = old),
            d("Telegram", f("Telegram/big.mp4", old, 500L shl 20), days = old),
            d("crema", d("crema/walls", days = old), days = old),
            Node("link", "link", 0, now - old * DAY, true, emptyList(), link = true),
            d("com.gone.recent", f("com.gone.recent/x", 10), days = 10), // a leftover changed lately
            d("Keep", f("Keep/.nomedia", 100), days = 100).let { d("Holder", it, f("Holder/new.txt", 3), days = 3) }, // .nomedia: not empty; new inside
            d("Docs", f("Docs/a.pdf", 400, 5000, "X"), f("Docs/b.pdf", 10, 5000, "X"), days = 10), // a twin changed lately
        ), now)
        assertEquals(emptyList<String>(), items.map { it.node.path })
    }

    @Test fun cameraAndMessengerFilesAreNeverLargeOrTwins() {
        val old = 400; val big = 500L shl 20
        val w = why(Clean.find(root(
            d("DCIM", d("DCIM/Camera", f("DCIM/Camera/v.mp4", old, big, "V"), f("DCIM/Camera/a.jpg", old, 10, "A"), days = old), days = old),
            d("Pictures", f("Pictures/a.jpg", old, 10, "A"), d("Pictures/WhatsApp", f("Pictures/WhatsApp/a.jpg", old, 10, "A"), days = old), days = old),
            d("Movies", f("Movies/v.mp4", old, big, "V"), f("Movies/w.mkv", old, big, "W"), days = old),
            d("Download", f("Download/w copy.mkv", 100, big, "W"), days = 100),
        ), now))
        // Pictures, Movies and Downloads are looked at; DCIM and messenger media never, not even as the copy that stays
        assertEquals(setOf("Movies/v.mp4", "Movies/w.mkv", "Download/w copy.mkv"), w.keys)
        assertEquals(mapOf(Why.LARGE to ""), w["Movies/w.mkv"])
        assertEquals(mapOf(Why.LARGE to "", Why.DUPLICATE to "Movies/w.mkv"), w["Download/w copy.mkv"])
    }

    @Test fun oneCopyOfEveryTwinStays() {
        val items = Clean.find(root(d("A", f("A/1.bin", 300, 10, "X"), f("A/2.bin", 200, 10, "X"), f("A/3.bin", 100, 10, "X"), days = 100)), now)
        val twins = items.filter { Why.DUPLICATE in it.why }.map { it.node.path }.toSet()
        assertEquals(setOf("A/2.bin", "A/3.bin"), twins) // ticking every one offered still leaves A/1.bin
    }

    // ---- on disk ----

    private fun file(root: File, path: String, text: String = path, days: Int = 400) =
        File(root, path).apply { parentFile!!.mkdirs(); writeText(text); setLastModified(now - days * DAY) }

    @Test fun aSortIsUndoneToTheExactOldPaths() {
        val root = tmp.newFolder("root"); val journal = File(tmp.root, "state/sorted.json")
        val a = file(root, "Download/a.jpg"); file(root, "Pictures/a.jpg", "there before"); val b = file(root, "Mine/Sub/b.pdf")
        val plan = Clean.plan(Clean.read(root))
        val seen = mutableListOf<Pair<String, String>>()
        assertEquals(2, Clean.sort(root, plan.moves, journal, now) { x, y -> seen += x.path to y.path })
        assertFalse(a.exists())
        assertEquals("Download/a.jpg", File(root, "Pictures/a (2).jpg").readText())
        assertEquals("there before", File(root, "Pictures/a.jpg").readText())
        assertEquals(now - 400 * DAY, File(root, "Documents/b.pdf").lastModified()) // the date stays
        assertEquals(2, seen.size) // each move told, for the media index
        assertTrue(File(root, "Mine/Sub").isDirectory) // an emptied folder stays: it is offered, never removed
        assertEquals(mapOf(Why.EMPTY to ""), Clean.find(Clean.read(root), now).associate { it.node.path to it.why }["Mine"])
        val back = Clean.undo(journal, 0)
        assertEquals(2, back.back); assertEquals(0, back.missing)
        assertEquals("Download/a.jpg", a.readText()); assertEquals("Mine/Sub/b.pdf", b.readText())
        assertEquals(now - 400 * DAY, b.lastModified())
        assertEquals("there before", File(root, "Pictures/a.jpg").readText())
        assertTrue(Clean.runs(journal).isEmpty())
    }

    @Test fun aRunKilledHalfwayIsUndoneFromItsJournal() {
        val root = tmp.newFolder("root"); val journal = File(tmp.root, "sorted.json")
        val a = file(root, "Download/a.jpg"); val b = file(root, "Download/b.pdf")
        // as a kill leaves it: both moves written ahead, only the first made, and a torn last line
        File(root, "Pictures").mkdirs(); a.renameTo(File(root, "Pictures/a.jpg"))
        journal.writeText(JSONObject().put("run", now).toString() + "\n" +
            JSONArray().put(a.path).put(File(root, "Pictures/a.jpg").path) + "\n" +
            JSONArray().put(b.path).put(File(root, "Documents/b.pdf").path) + "\n" + "[\"" + root.path)
        assertEquals(1, Clean.runs(journal).size)
        val back = Clean.undo(journal, 0)
        assertEquals(2, back.back); assertEquals(0, back.missing)
        assertTrue(a.exists()); assertTrue(b.exists()); assertFalse(File(root, "Pictures/a.jpg").exists())
    }

    @Test fun undoNeverOverwritesWhatTookTheOldName() {
        val root = tmp.newFolder("root"); val journal = File(tmp.root, "sorted.json")
        file(root, "Download/a.jpg")
        Clean.sort(root, Clean.plan(Clean.read(root)).moves, journal, now)
        file(root, "Download/a.jpg", "a new one")
        val back = Clean.undo(journal, 0)
        assertEquals(0, back.back); assertEquals(1, back.missing)
        assertEquals("a new one", File(root, "Download/a.jpg").readText())
        assertEquals("Download/a.jpg", File(root, "Pictures/a.jpg").readText())
    }

    @Test fun aLeftAloneFolderIsUntouchedOnDisk() {
        val root = tmp.newFolder("root"); val journal = File(tmp.root, "sorted.json")
        val w = file(root, "WhatsApp/Media/v.mp4"); val c = file(root, "DCIM/Camera/1.jpg"); val u = file(root, "Download/repo/.git", "x"); file(root, "Download/repo/a.png")
        val plan = Clean.plan(Clean.read(root))
        assertTrue(plan.moves.isEmpty())
        Clean.sort(root, plan.moves, journal, now)
        assertTrue(w.exists() && c.exists() && u.exists() && File(root, "Download/repo/a.png").exists())
    }

    @Test fun theTrashPutsBackAndOffersOldThingsWithoutEmptying() {
        val root = tmp.newFolder("root"); val trash = File(root, Clean.TRASH)
        val a = file(root, "Old/a.bin"); val dir = File(root, "Empty").apply { mkdirs() }
        assertEquals(2, Clean.bin(trash, listOf(a, dir), now))
        assertFalse(a.exists()); assertFalse(dir.exists())
        val inBin = Clean.binned(trash)
        assertEquals(setOf(a.path, dir.path), inBin.map { it.from }.toSet())
        // the 30 days: offered for emptying, and still there until the user empties it
        assertTrue(Clean.expired(inBin, now + 29 * DAY).isEmpty())
        assertEquals(2, Clean.expired(inBin, now + 30 * DAY).size)
        assertEquals(2, Clean.binned(trash).size)
        // its old name taken meanwhile: put back beside it with a number
        file(root, "Old/a.bin", "new")
        assertEquals(1, Clean.restore(trash, inBin.filter { it.from == a.path }))
        assertEquals("new", a.readText()); assertEquals("Old/a.bin", File(root, "Old/a (2).bin").readText())
        assertEquals(listOf(dir.path), Clean.binned(trash).map { it.from })
        // emptying is its own step, of what was asked only
        assertEquals(1, Clean.empty(trash, Clean.binned(trash)))
        assertTrue(Clean.binned(trash).isEmpty())
        assertFalse(dir.exists())
    }

    @Test fun readingNeverFollowsALinkOrOpensHiddenFolders() {
        val root = tmp.newFolder("root"); val outside = tmp.newFolder("outside")
        file(outside, "secret.pdf")
        java.nio.file.Files.createSymbolicLink(File(root, "out").toPath(), outside.toPath())
        file(root, ".h/x.pdf")
        val t = Clean.read(root)
        assertTrue(t.children.first { it.name == "out" }.let { it.link && it.children.isEmpty() })
        assertTrue(t.children.first { it.name == ".h" }.children.isEmpty())
        assertTrue(Clean.plan(t).moves.isEmpty())
        assertTrue(Clean.find(t, now).isEmpty())
    }

    // an unused folder's why and preview, as the laptop's sortdl.py stale: whole months, its first three names, no hidden ones
    @Test fun anUnusedFolderSaysItsMonthsAndItsFirstNames() {
        val now = 2_000_000_000_000L
        assertEquals(14, Clean.months(now - 430 * Clean.DAY, now))
        assertEquals(5, Clean.months(now - 179 * Clean.DAY, now))
        fun f(n: String) = Node(n, "Trip/$n", 1, 0, false)
        val trip = Node("Trip", "Trip", 0, 0, true, listOf(f("d.jpg"), f(".thumbs"), f("b.jpg"), Node("Raw", "Trip/Raw", 0, 0, true), f("a.jpg")))
        assertEquals(listOf("Raw", "a.jpg", "b.jpg"), Clean.preview(trip))
        assertEquals(emptyList<String>(), Clean.preview(Node("E", "E", 0, 0, true)))
    }
}
