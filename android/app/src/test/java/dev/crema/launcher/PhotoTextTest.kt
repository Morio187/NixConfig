package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

// Search text in photos: which photos a search finds, the words shown with a hit, and the private file the words are kept in
class PhotoTextTest {
    @Test fun everySearchedWordMustBeThereInAnyCase() {
        val t = "Rechnung Nr. 4711\nCafé Kaffeebohne GmbH"
        assertTrue(PhotoText.matches(t, "kaffeebohne"))
        assertTrue(PhotoText.matches(t, "  RECHNUNG   4711 "))
        assertFalse(PhotoText.matches(t, "rechnung espresso"))
        assertFalse(PhotoText.matches(t, "   "))
    }

    @Test fun theSnippetIsOneLineRoundTheFirstWord() {
        val t = "one two three four five six seven eight nine ten\neleven twelve Kaffeebohne thirteen fourteen fifteen sixteen seventeen eighteen nineteen"
        val s = PhotoText.snippet(t, "kaffeebohne", 40)
        assertTrue(s, s.contains("Kaffeebohne"))
        assertFalse(s, s.contains("\n"))
        assertTrue(s, s.startsWith("…") && s.endsWith("…"))
        assertTrue(s, s.length <= 42)
        assertEquals("short text", PhotoText.snippet("  short\n text ", "short"))
    }

    @Test fun theStoreKeepsEachPhotoOnceAndSurvivesACutLine() {
        val f = File.createTempFile("photo-text", ".tsv").apply { delete(); deleteOnExit() }
        assertTrue(PhotoText.Store.read(f).isEmpty())
        PhotoText.Store.append(f, PhotoText.Store.Entry(1, 10, "a.jpg", "hello\tworld\nagain"))
        PhotoText.Store.append(f, PhotoText.Store.Entry(2, 20, "b.png", ""))
        PhotoText.Store.append(f, PhotoText.Store.Entry(1, 11, "a.jpg", "changed"))
        f.appendText("\n3\t30\tc.jp") // a stop mid-write
        PhotoText.Store.append(f, PhotoText.Store.Entry(4, 40, "d.jpg", "next"))
        val m = PhotoText.Store.read(f)
        assertEquals(setOf(1L, 2L, 4L), m.keys)
        assertEquals("next", m[4]!!.text)
        assertEquals(PhotoText.Store.Entry(1, 11, "a.jpg", "changed"), m[1])
        assertEquals("", m[2]!!.text)
        PhotoText.Store.write(f, listOf(m[2]!!))
        assertEquals(listOf(2L), PhotoText.Store.read(f).keys.toList())
        PhotoText.Store.write(f, listOf(PhotoText.Store.Entry(5, 1, "x", "tab\there")))
        assertEquals("tab here", PhotoText.Store.read(f)[5]!!.text)
    }

    @Test fun aPhotoThatTookTheProcessDownIsKeptAsReadWithNoWords() {
        val f = File.createTempFile("photo-text", ".tsv").apply { delete(); deleteOnExit() }
        val trying = File(f.path + ".trying").apply { deleteOnExit() }
        PhotoText.Store.recover(f, trying) // nothing marked: nothing changes
        assertTrue(PhotoText.Store.read(f).isEmpty())
        PhotoText.Store.append(f, PhotoText.Store.Entry(1, 10, "a.jpg", "kept"))
        PhotoText.Store.mark(trying, PhotoText.Store.Entry(2, 20, "crash.jpg", "never"))
        PhotoText.Store.recover(f, trying)
        assertFalse(trying.exists())
        assertEquals(PhotoText.Store.Entry(2, 20, "crash.jpg", ""), PhotoText.Store.read(f)[2])
        assertEquals("kept", PhotoText.Store.read(f)[1]!!.text)
        // read and kept, then stopped before the mark went: its words stay
        PhotoText.Store.mark(trying, PhotoText.Store.Entry(1, 10, "a.jpg", ""))
        PhotoText.Store.recover(f, trying)
        assertEquals("kept", PhotoText.Store.read(f)[1]!!.text)
        assertFalse(trying.exists())
    }
}
