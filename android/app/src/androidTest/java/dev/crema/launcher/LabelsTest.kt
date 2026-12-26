package dev.crema.launcher

import android.os.ParcelFileDescriptor
import android.os.Process
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Rule
import org.junit.Test

// home keeps each app's label (HomeActivity's titles: a read loads the app's resources) and still shows the right one
// after an update with a new name, an uninstall and a reinstall, and a new language (which re-creates home). A stub app,
// dev.crema.stub, "Stub One" then "Stub Two" (tools/make-stubs.sh), is installed through the shell
class LabelsTest {
    @get:Rule val rule = createEmptyComposeRule()
    private val instr = InstrumentationRegistry.getInstrumentation()
    private val ctx = instr.targetContext
    private val stub = "dev.crema.stub"
    private val key = "$stub/android.app.Activity#${Process.myUserHandle().hashCode()}"

    private fun shell(c: String) = ParcelFileDescriptor.AutoCloseInputStream(instr.uiAutomation.executeShellCommand(c)).use { String(it.readBytes()) }
    private fun install(v: Int) {
        val apk = instr.context.assets.open("stub-$v.apk").use { it.readBytes() }
        val fds = instr.uiAutomation.executeShellCommandRw("pm install -r -S ${apk.size}"); val out = fds[0]; val inp = fds[1]
        ParcelFileDescriptor.AutoCloseOutputStream(inp).use { it.write(apk) }
        val said = ParcelFileDescriptor.AutoCloseInputStream(out).use { String(it.readBytes()) }
        assertEquals("pm install stub-$v", "Success", said.trim())
    }
    private fun kept(name: String?) = rule.waitUntil(10_000) { titles[key] == name }
    @After fun away() { shell("pm uninstall $stub") }

    @Test fun anAppsNewNameShows() {
        shell("pm uninstall $stub")
        ActivityScenario.launch(HomeActivity::class.java).use { s ->
            rule.waitUntil(8000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().isNotEmpty() }
            install(1); kept("Stub One")
            install(2); kept("Stub Two") // an update with a new name
            shell("pm uninstall $stub"); kept(null)
            install(1); kept("Stub One") // a reinstall under its first name
            // a new language re-creates home, which reads every label again: a stale one goes
            titles[key] = "Stale"
            s.recreate()
            rule.waitUntil(8000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().isNotEmpty() }
            assertEquals("Stub One", titles[key])
        }
    }

    // a work profile's copy of an app is its own key; a change to the app forgets it in every profile
    @Test fun everyProfilesLabelGoes() {
        titles["$stub/a#0"] = "Mine"; titles["$stub/a#10"] = "Work"; titles["$stub.other/a#0"] = "Other"
        forgetTitles(stub)
        assertNull(titles["$stub/a#0"]); assertNull(titles["$stub/a#10"])
        assertEquals("another app keeps its own", "Other", titles["$stub.other/a#0"])
        titles.remove("$stub.other/a#0")
    }
}
