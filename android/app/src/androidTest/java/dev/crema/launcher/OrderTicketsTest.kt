package dev.crema.launcher

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.RemoteInput
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeLeft
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test

// order tickets in the control centre (Tickets.kt): crema posts its own notifications, then opens, tears stubs off,
// replies to and clears them from the spike; without the access the spike asks for it
class OrderTicketsTest {
    @get:Rule val rule = createEmptyComposeRule()
    private val ctx = InstrumentationRegistry.getInstrumentation().targetContext
    private val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
    private val nm = ctx.getSystemService(NotificationManager::class.java)
    private val component = "${ctx.packageName}/${Dots::class.java.name}"
    private var had = false
    private var font = ""
    private val got = mutableListOf<String>()
    private val receiver = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) {
            synchronized(got) { got += i.getStringExtra("what")!! + (RemoteInput.getResultsFromIntent(i)?.getCharSequence("text")?.let { ":$it" } ?: "") }
        }
    }
    private fun has(tag: String) = rule.onAllNodes(hasTestTag(tag), true).fetchSemanticsNodes().isNotEmpty()
    private fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(c)).bufferedReader().use { it.readText() }

    @Before fun setUp() {
        had = Tickets.allowed(ctx)
        sh("pm grant ${ctx.packageName} android.permission.POST_NOTIFICATIONS")
        nm.createNotificationChannel(NotificationChannel("tickets-test", "Ticket test", NotificationManager.IMPORTANCE_LOW))
        ctx.registerReceiver(receiver, IntentFilter("dev.crema.launcher.TICKET_TEST"), Context.RECEIVER_NOT_EXPORTED)
    }
    @After fun tidy() {
        if (font.isNotEmpty()) sh("settings put system font_scale $font")
        nm.cancelAll()
        runCatching { ctx.unregisterReceiver(receiver) }
        sh("cmd notification ${if (had) "allow_listener" else "disallow_listener"} $component")
    }

    // the made-up chat app's stubs: crema sends them at once (Tickets.act), and Android then queues the broadcast. A plain
    // one waits in the background queue, which under a loaded emulator took past 3 s (p9 of 7a63cae4, 27 Dec); a
    // chat app wants its reply heard at once too, so its intents ask for the foreground queue
    private fun pi(what: String, code: Int, mutable: Boolean = false) = PendingIntent.getBroadcast(ctx, code,
        Intent("dev.crema.launcher.TICKET_TEST").setPackage(ctx.packageName).putExtra("what", what).addFlags(Intent.FLAG_RECEIVER_FOREGROUND),
        PendingIntent.FLAG_UPDATE_CURRENT or if (mutable) PendingIntent.FLAG_MUTABLE else PendingIntent.FLAG_IMMUTABLE)
    private fun post(id: Int, title: String, actions: Boolean = false) {
        val b = Notification.Builder(ctx, "tickets-test").setSmallIcon(android.R.drawable.star_on).setContentTitle(title).setContentText("At the counter")
            .setContentIntent(pi("open-$id", id * 10)).setAutoCancel(true)
        if (actions) {
            b.addAction(Notification.Action.Builder(null, "Pick up", pi("pick-$id", id * 10 + 1)).build())
            b.addAction(Notification.Action.Builder(null, "Answer", pi("reply-$id", id * 10 + 2, mutable = true))
                .addRemoteInput(RemoteInput.Builder("text").setLabel("Write to the barista").build()).build())
        }
        nm.notify(id, b.build())
    }
    private fun open() {
        rule.waitUntil(8000) { rule.onAllNodes(hasTestTag("home")).fetchSemanticsNodes().size == 1 }
        rule.onNodeWithTag("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
        rule.waitUntil(5000) { rule.onAllNodes(hasText("More")).fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("More").performClick()
        rule.waitUntil(5000) { rule.onAllNodes(hasText("Control centre")).fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("Control centre").performClick()
        rule.waitUntil(5000) { has("centre") }
    }
    private fun shown(title: String) = rule.onAllNodes(hasText(title), true).fetchSemanticsNodes().isNotEmpty()
    // Android's own silent-group header also has id 1, but carries a tag
    private fun live(id: Int) = nm.activeNotifications.any { it.id == id && it.tag == null }
    private fun heard(s: String) = synchronized(got) { s in got }

    @Test fun ticketsOpenTearStubsReplyAndClear() {
        sh("cmd notification allow_listener $component")
        post(1, "Flat white ready", actions = true); post(2, "Croissant warm"); post(3, "Table four")
        rule.waitUntil(10_000) { Tickets.slips.value.size >= 3 }
        ActivityScenario.launch(HomeActivity::class.java).use {
            open()
            rule.waitUntil(5000) { shown("Flat white ready") }
            assertTrue(has("tickets-app")) // grouped under the app's name
            // the reply stub comes first and shows as Reply; Pick up tears off once tapped
            val stub = { s: String -> rule.onNode(hasText(s) and hasTestTag("ticket-stub"), true) }
            stub("Pick up").performScrollTo().performClick()
            rule.waitUntil(3000) { heard("pick-1") }
            rule.waitUntil(3000) { rule.onAllNodes(hasText("Pick up") and hasTestTag("ticket-stub"), true).fetchSemanticsNodes().isEmpty() }
            stub("Reply").performScrollTo().performClick()
            rule.waitUntil(3000) { has("ticket-reply") }
            rule.onNodeWithTag("ticket-reply", true).performTextInput("On my way")
            stub("Send").performScrollTo().performClick() // as the other stubs: at a large font the open reply can push it below the fold
            rule.waitUntil(3000) { heard("reply-1:On my way") }
            // the chat's next message comes under the same id: its Reply stub is back (it stayed torn before)
            val replyStub = { rule.onAllNodes(hasText("Reply") and hasTestTag("ticket-stub"), true).fetchSemanticsNodes().isNotEmpty() }
            rule.waitUntil(3000) { !replyStub() }
            Thread.sleep(20); post(1, "Flat white ready", actions = true)
            rule.waitUntil(5000) { replyStub() }
            // × clears one, a swipe another
            rule.onNode(hasTestTag("ticket-clear") and hasAnyAncestor(hasTestTag("ticket") and androidx.compose.ui.test.hasAnyDescendant(hasText("Flat white ready"))), true).performScrollTo().performClick()
            rule.waitUntil(5000) { !live(1) && !shown("Flat white ready") }
            rule.onNode(hasTestTag("ticket") and androidx.compose.ui.test.hasAnyDescendant(hasText("Croissant warm")), true).performScrollTo().performTouchInput { swipeLeft() }
            rule.waitUntil(5000) { !live(2) && !shown("Croissant warm") }
            // a tap opens it, and as in the shade an auto-cancel one goes
            rule.onNode(hasText("Table four"), true).performScrollTo().performClick()
            rule.waitUntil(5000) { heard("open-3") && !live(3) }
        }
    }

    private fun tree(v: android.view.View): String = "${v.javaClass.simpleName} ${v.height}/${v.paddingBottom}" +
        if (v is android.view.ViewGroup && v.childCount > 0) (0 until minOf(v.childCount, 3)).joinToString(", ", " (", ")") { tree(v.getChildAt(it)) } else ""

    // at font 2.0 the open reply field pushed Send under the keyboard (only the keyboard's own send key reached it): with
    // the reply field focused and the keyboard up, Send shows above the keys without the test scrolling
    @Test fun sendStaysAboveTheKeyboardAtLargeFont() {
        font = sh("settings get system font_scale").trim().takeIf { it.isNotEmpty() && it != "null" } ?: "1.0"
        sh("settings put system font_scale 2.0")
        sh("cmd notification allow_listener $component")
        post(1, "Flat white ready", actions = true)
        rule.waitUntil(10_000) { Tickets.slips.value.any { it.title == "Flat white ready" } }
        ActivityScenario.launch(HomeActivity::class.java).use {
            open()
            rule.waitUntil(5000) { shown("Flat white ready") }
            rule.onNode(hasText("Reply") and hasTestTag("ticket-stub"), true).performScrollTo().performClick()
            rule.waitUntil(3000) { has("ticket-reply") }
            rule.onNodeWithTag("ticket-reply", true).performClick() // as a finger: the field takes the focus, the keyboard comes up
            ui.serviceInfo = ui.serviceInfo.apply { flags = flags or android.accessibilityservice.AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS }
            val keys = { ui.windows.firstOrNull { it.type == android.view.accessibility.AccessibilityWindowInfo.TYPE_INPUT_METHOD }
                ?.let { w -> android.graphics.Rect().also { w.getBoundsInScreen(it) } }?.takeIf { it.height() > 0 } }
            rule.waitUntil(5000) { keys() != null }
            val send = { rule.onAllNodes(hasText("Send") and hasTestTag("ticket-stub"), true).fetchSemanticsNodes().singleOrNull() }
            // whole inside the centre's scroll (its bounds in the root are clipped to the fold) and over the keys
            val above = { send()?.let { n -> n.boundsInRoot.height >= n.size.height && n.positionOnScreen.y + n.size.height <= keys()!!.top && n.positionOnScreen.y >= 0 } == true }
            try { rule.waitUntil(5000) { above() } } catch (e: androidx.compose.ui.test.ComposeTimeoutException) {
                ui.takeScreenshot()?.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, java.io.File(androidx.test.core.app.ApplicationProvider.getApplicationContext<android.content.Context>().filesDir, "shots").apply { mkdirs() }.resolve("send-under-keys.png").outputStream())
                throw AssertionError("Send is not above the keyboard: its bottom ${send()?.let { it.positionOnScreen.y + it.size.height }}, the keys' top ${keys()?.top}, shown ${send()?.boundsInRoot?.height} of ${send()?.size?.height}; windows: " +
                    android.view.inspector.WindowInspector.getGlobalWindowViews().joinToString { v -> "h ${v.height} pad ${v.paddingBottom} mode ${(v.layoutParams as? android.view.WindowManager.LayoutParams)?.softInputMode} ime ${v.rootWindowInsets?.getInsets(android.view.WindowInsets.Type.ime())?.bottom} fits ${(v.layoutParams as? android.view.WindowManager.LayoutParams)?.fitInsetsTypes} tree ${tree(v)}" }, e)
            }
            rule.onNodeWithTag("ticket-reply", true).performTextInput("On my way")
            rule.onNode(hasText("Send") and hasTestTag("ticket-stub"), true).performClick()
            rule.waitUntil(3000) { heard("reply-1:On my way") }
        }
    }

    @Test fun withoutAccessTheSpikeAsks() {
        sh("cmd notification disallow_listener $component")
        ActivityScenario.launch(HomeActivity::class.java).use {
            open()
            rule.onNodeWithTag("tickets-allow", true).performScrollTo()
            assertTrue(has("tickets-allow"))
            assertEquals(false, has("tickets"))
        }
    }
}
