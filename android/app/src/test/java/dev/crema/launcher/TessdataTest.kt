package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Test
import java.io.File
import java.security.MessageDigest

// the photo text search reads these two language files: pinned, so a changed download never ships unnoticed
class TessdataTest {
    @Test fun bothLanguageFilesAreThePinnedOnes() {
        val pins = mapOf(
            "eng.traineddata" to "7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2",
            "deu.traineddata" to "19d219bbb6672c869d20a9636c6816a81eb9a71796cb93ebe0cb1530e2cdb22d")
        for ((f, sha) in pins) {
            val sum = MessageDigest.getInstance("SHA-256").digest(File("src/main/assets/tessdata", f).readBytes()).joinToString("") { "%02x".format(it) }
            assertEquals(f, sha, sum)
        }
    }
}
