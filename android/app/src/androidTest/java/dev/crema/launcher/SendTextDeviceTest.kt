package dev.crema.launcher

import android.content.Context
import android.content.Intent
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import java.io.File

// text to and from the laptop on the phone's own copy of a made-up state; nothing is paired (one test: with a server that
// does not exist), so nothing leaves the phone
class SendTextDeviceTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot()
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val file = File(ctx.filesDir, "sync-doc.json")
    private var was: String? = null
    private fun field(id: String) = JSONObject(Sync.doc(ctx)!!).getJSONObject("fields").optJSONObject("send.json:$id")?.opt("v")
    private fun laptop(vararg v: Pair<String, Any>) { // the laptop's fields, as a pull would bring them
        val o = JSONObject(Sync.doc(ctx)!!); v.forEach { (id, x) -> o.getJSONObject("fields").put("send.json:$id", JSONObject().put("v", x).put("t", 1).put("d", "laptop")) }
        Sync.Kept(ctx).doc = o.toString()
    }
    private fun texts(vararg t: Pair<Long, String>) = JSONArray(t.map { JSONObject().put("t", it.first).put("text", it.second) })
    private fun until(what: String, ok: () -> Boolean) { val end = System.currentTimeMillis() + 5000; while (!ok()) { assertTrue(what, System.currentTimeMillis() < end); Thread.sleep(20) } }
    // whether crema stands in the share sheet for text
    private fun shares() = ctx.packageManager.queryIntentActivities(Intent(Intent.ACTION_SEND).setType("text/plain"), 0).any { it.activityInfo.name == SendToLaptop::class.java.name }

    @Before fun start() {
        was = file.takeIf { it.exists() }?.readText()
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().remove("received").commit()
        Sync.Kept(ctx).doc = """{"fields":{},"counters":{}}"""
        SendText.switch(ctx, false)
    }
    @After fun stop() { SendText.switch(ctx, false); was?.let { file.writeText(it) } ?: file.delete() }

    @Test fun offTakesAndSendsNothing() = runBlocking {
        assertFalse("not in the share sheet", shares())
        laptop("fromLaptop" to texts(5L to "hello"))
        val before = Sync.doc(ctx)
        SendText.take(ctx); SendText.send(ctx, "secret"); InstrumentationRegistry.getInstrumentation().waitForIdleSync(); Thread.sleep(300)
        assertEquals(before, Sync.doc(ctx)); assertEquals(0, SendText.received(ctx).size)
    }

    @Test fun aTextIsTakenOnceAndOursLeavesOnceTaken() = runBlocking {
        SendText.switch(ctx, true); assertTrue("in the share sheet", shares())
        SendText.send(ctx, "milk\nhttps://example.org"); until("sent") { field("fromPhone") != null }
        val ours = SendText.waiting(field("fromPhone"), 0).single()
        assertEquals("milk\nhttps://example.org", ours.text)
        laptop("fromLaptop" to texts(5L to "one", 6L to "two"), "gotLaptop" to ours.t) // the laptop took ours and sent two
        SendText.take(ctx)
        assertEquals(listOf("one", "two"), SendText.received(ctx).map { it.text })
        assertEquals(6L, (field("gotPhone") as Number).toLong())
        assertEquals("ours is out of the state", 0, (field("fromPhone") as JSONArray).length())
        val doc = Sync.doc(ctx); SendText.take(ctx)
        assertEquals("a second pull changes nothing, so nothing is sent", doc, Sync.doc(ctx)); assertEquals(2, SendText.received(ctx).size)
        SendText.forget(ctx, 5); assertEquals(listOf("two"), SendText.received(ctx).map { it.text })
    }

    @Test fun switchedOffWhatWaitsIsTakenBack() = runBlocking {
        SendText.switch(ctx, true)
        SendText.send(ctx, "later"); until("sent") { field("fromPhone") != null }
        SendText.switch(ctx, false); until("taken back") { (field("fromPhone") as JSONArray).length() == 0 }
        assertFalse(shares())
    }

    private fun shot(name: String) = InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot().compress(android.graphics.Bitmap.CompressFormat.PNG, 90, File(ctx.filesDir, "shots/$name.png").apply { parentFile!!.mkdirs() }.outputStream())

    // any app can open the share page with a text of its own: it must not send before the tap
    @Test fun theSharePageSendsOnlyOnTheTap() {
        SendText.switch(ctx, true)
        fun open(then: (ActivityScenario<SendToLaptop>) -> Unit) = ActivityScenario.launch<SendToLaptop>(Intent(ctx, SendToLaptop::class.java).setAction(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, "https://example.org")).use(then)
        open { rule.onNodeWithText("https://example.org").assertIsDisplayed(); shot("send-ask"); Thread.sleep(300); assertEquals("not before the tap", null, field("fromPhone"))
            rule.onNodeWithText("Cancel").performClick() }
        assertEquals(null, field("fromPhone"))
        open { rule.onNodeWithTag("send-laptop-yes").performClick(); until("sent") { field("fromPhone") != null } }
        assertEquals("https://example.org", SendText.waiting(field("fromPhone"), 0).single().text)
    }

    @Test fun theNoteOpensTheSyncPageWithTheTexts() {
        val wasPaired = Sync.paired(ctx); org.junit.Assume.assumeFalse("this phone is really paired", wasPaired)
        try {
            assertTrue(Sync.pair(ctx, """{"u":"https://crema-sync.invalid","s":"AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8="}"""))
            Sync.Kept(ctx).doc = """{"fields":{},"counters":{}}"""
            SendText.switch(ctx, true)
            laptop("fromLaptop" to texts(5L to "<b>Looks</b>", 6L to "Tickets: https://example.org/t.")); runBlocking { SendText.take(ctx) }
            ActivityScenario.launch<HomeActivity>(Intent(ctx, HomeActivity::class.java).putExtra("sync", true)).use { // the notification's own intent
                rule.waitUntil(8000) { rule.onAllNodesWithTag("settings").fetchSemanticsNodes().size == 1 }
                rule.onNodeWithTag("settings").performScrollToNode(hasTestTag("send-text")); rule.onNodeWithTag("send-text").assertIsOn()
                rule.onNodeWithTag("settings").performScrollToNode(hasText("<b>Looks</b>")) // as text, not as markup
                shot("send-page")
                rule.onAllNodesWithTag("laptop-text-open").assertCountEquals(1) // only the text with a web address has the button
                rule.onNodeWithTag("settings").performScrollToNode(hasText("Tickets: https://example.org/t."))
                rule.onAllNodesWithTag("laptop-text-remove")[0].performClick() // the newest is on top
                rule.waitUntil(3000) { SendText.received(ctx).map { it.text } == listOf("<b>Looks</b>") }
            }
        } finally { Sync.unpair(ctx) }
    }
}
