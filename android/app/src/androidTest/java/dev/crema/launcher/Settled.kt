package dev.crema.launcher

import android.app.LocaleManager
import android.content.res.Resources
import android.os.LocaleList
import android.os.ParcelFileDescriptor
import android.os.SystemClock
import androidx.test.platform.app.InstrumentationRegistry

// The font scale and the app's language, for tests. Changed under a live activity, the system relaunches it (neither is in
// configChanges): ActivityScenario loses the new one and Compose's test link never goes idle (1 run in 7, 900 s each). So
// the test closes its scenario first, calls these, and launches anew; each returns once the app's own resources carry the
// change, so nothing starts in the middle of a relaunch.
object Settled {
    private val ins get() = InstrumentationRegistry.getInstrumentation()
    private val app get() = ins.targetContext.applicationContext
    private fun sh(c: String) = ParcelFileDescriptor.AutoCloseInputStream(ins.uiAutomation.executeShellCommand(c)).bufferedReader().use { it.readText() }

    fun font(scale: String) {
        val f = scale.toFloat()
        sh("settings put system font_scale $scale")
        until("font scale $scale") { kotlin.math.abs(app.resources.configuration.fontScale - f) < 0.001f }
    }

    // tags: "" for the phone's own languages
    fun locales(tags: String) {
        ins.runOnMainSync { app.getSystemService(LocaleManager::class.java).applicationLocales = LocaleList.forLanguageTags(tags) }
        val want = (if (tags.isEmpty()) Resources.getSystem().configuration.locales else LocaleList.forLanguageTags(tags))[0].language
        until("languages \"$tags\"") { app.resources.configuration.locales[0].language == want } // the first decides the words
    }

    private fun until(what: String, ok: () -> Boolean) {
        val end = SystemClock.uptimeMillis() + 10_000
        while (!ok()) { if (SystemClock.uptimeMillis() > end) throw AssertionError("never applied to the app: $what"); Thread.sleep(20) }
    }
}
