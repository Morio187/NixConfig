package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.*
import androidx.compose.ui.unit.dp
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import androidx.compose.ui.geometry.Offset
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// Every interaction on crema's surfaces, driven as a finger would, each asserting what it should do.
// The rows are listed in android/INTERACTIONS.md; run with tools/interact.sh before every phone install.
class InteractionTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private lateinit var scenario: ActivityScenario<HomeActivity>

    // the drawer's own folders, kept and put back: on a real phone they are the user's
    private var keptFolders: String? = null
    @Before fun start() {
        keptFolders = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("drawerFolders", null)
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit() // unpaired: no vault pull changes the look
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().remove("drawerFolders").putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden").remove("addNew").remove("drawerKeyboard").remove("recentSearches").putBoolean("rotate", false).commit()
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
    }
    @After fun stop() { scenario.close(); Widgets.save(ctx, emptyList())
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().apply { keptFolders?.let { putString("drawerFolders", it) } ?: remove("drawerFolders") }.commit()
    }

    // a fresh home: until the old one's window is gone, every lookup would find two and a tap could go to the dying one
    private fun relaunch() {
        scenario.close(); scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        // ActivityScenario starts it through a see-through activity of the test package (its own uid): until that is
        // gone, a tap over it is refused or lost
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).wait(androidx.test.uiautomator.Until.gone(androidx.test.uiautomator.By.pkg("dev.crema.launcher.test")), 5000)
        rule.waitForIdle()
    }

    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun offset(tag: String) = node(tag).fetchSemanticsNode().config[SemanticsProperties.VerticalScrollAxisRange].value()
    private fun canScroll(tag: String) = node(tag).fetchSemanticsNode().config[SemanticsProperties.VerticalScrollAxisRange].maxValue() > 0f
    private fun drawerOpen() = rule.onAllNodesWithTag("drawer-grid", true).fetchSemanticsNodes().isNotEmpty() &&
        runCatching { node("drawer-grid").assertIsDisplayed() }.isSuccess

    // long-press an empty spot of home and pick an item from its menu
    private fun homeMenu(item: String) {
        // a new look can set a new wallpaper, and the system recreates home for its colours: wait for that to settle
        rule.waitUntil(5000) { rule.onAllNodesWithTag("home").fetchSemanticsNodes().size == 1 }
        // the recolour lands up to a few seconds after a pick and closes a menu that is open then: try again, as a person would
        repeat(3) {
            node("home").performTouchInput { longClick(androidx.compose.ui.geometry.Offset(width / 2f, height * 0.42f)) }
            val shown = runCatching { rule.waitUntil(3000) { rule.onAllNodesWithText(item).fetchSemanticsNodes().isNotEmpty() } }.isSuccess
            if (shown && runCatching { rule.onNodeWithText(item).performClick() }.isSuccess) return rule.waitForIdle()
        }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).takeScreenshot(java.io.File(ctx.filesDir, "shots").apply { mkdirs() }.resolve("fail-home-menu.png"))
        throw AssertionError("$item was not in home's menu three times (fail-home-menu.png)")
    }
    private fun scrolls(tag: String) {
        val before = offset(tag)
        node(tag).performTouchInput { swipeUp(startY = bottom * 0.8f, endY = top + height * 0.2f, durationMillis = 250) }
        rule.waitForIdle()
        assertNotEquals("$tag scrolled up", before, offset(tag))
        val mid = offset(tag)
        node(tag).performTouchInput { swipeDown(startY = top + height * 0.3f, endY = bottom * 0.8f, durationMillis = 250) }
        rule.waitForIdle()
        assertTrue("$tag scrolled back down", offset(tag) < mid)
    }

    @Test fun looksPickerScrollsWithoutOpeningTheDrawer() {
        homeMenu("Looks")
        scrolls("looks")
        assertTrue("drawer stayed shut", !drawerOpen())
    }

    @Test fun widgetPickerScrolls() {
        homeMenu("Widgets")
        node("widgets").assertIsDisplayed()
        if (canScroll("widgets")) scrolls("widgets")
    }

    @Test fun backClosesLooksPicker() {
        homeMenu("Looks")
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
        // the key comes through the system too
        runCatching { rule.waitUntil(5000) { rule.onAllNodesWithTag("looks", useUnmergedTree = true).fetchSemanticsNodes().isEmpty() } }
        node("looks").assertDoesNotExist()
    }

    @Test fun homeGestureClosesLooksPicker() {
        homeMenu("Looks")
        // what the system sends home on the home gesture when crema is home (the suite runs with the stock one as home)
        ctx.startActivity(android.content.Intent(android.content.Intent.ACTION_MAIN).addCategory(android.content.Intent.CATEGORY_HOME)
            .setClass(ctx, HomeActivity::class.java).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK))
        // the intent comes through the system, later than an idle screen on a slow machine
        runCatching { rule.waitUntil(5000) { rule.onAllNodesWithTag("looks", useUnmergedTree = true).fetchSemanticsNodes().isEmpty() } }
        node("looks").assertDoesNotExist()
    }

    @Test fun drawerOpensScrollsAndClosesFromTheTop() {
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
        assertTrue("drawer opened", drawerOpen())
        if (canScroll("drawer-grid")) scrolls("drawer-grid")
        // scrolls() only brings the list back part way (its fling's length varies): a pull down mid-list scrolls it, as on the Pixel
        node("drawer-grid").performScrollToIndex(0); rule.waitForIdle()
        node("drawer-grid").performTouchInput { swipeDown(startY = top + 20f, endY = bottom * 0.9f, durationMillis = 200) }
        rule.waitForIdle()
        assertTrue("drawer closed from the top", !drawerOpen())
    }

    // a search typed, the drawer shut on home (no app opened): it opens again with its search empty, as on the Pixel
    @Test fun drawerSearchIsEmptyAfterAClose() {
        openDrawer()
        node("drawer-search").performTextInput("clock"); rule.waitForIdle()
        node("drawer-search").performTouchInput { swipeDown(startY = centerY, endY = centerY + 900f, durationMillis = 200) }
        rule.waitForIdle()
        assertTrue("drawer closed", !drawerOpen())
        openDrawer()
        assertEquals("search emptied", "", node("drawer-search").fetchSemanticsNode().config[SemanticsProperties.EditableText].text)
    }

    // group B 10: a pull down on the drawer's header (the search field, above its list) closes it, as on the Pixel
    @Test fun drawerClosesFromItsSearchField() {
        openDrawer()
        assertTrue("drawer opened", drawerOpen())
        node("drawer-search").performTouchInput { swipeDown(startY = centerY, endY = centerY + 900f, durationMillis = 200) }
        rule.waitForIdle()
        assertTrue("drawer closed from the search field", !drawerOpen())
    }

    // group B 11: a touch that stops a fling only stops it, as on the Pixel; it opens nothing
    @Test fun aTouchThatStopsAFlingOpensNothing() {
        val dev = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand(c)).bufferedReader().use { it.readText() }
        fun focus() = sh("dumpsys window").lines().firstOrNull { "mCurrentFocus" in it }.orEmpty()
        fun spot(): Pair<Int, Int> { // a tile in the middle of the list, in screen pixels
            val g = node("drawer-grid").fetchSemanticsNode().boundsInRoot
            val cd = androidx.compose.ui.semantics.SemanticsProperties.ContentDescription
            val n = rule.onAllNodes(hasAnyAncestor(hasTestTag("drawer-grid")) and SemanticsMatcher.keyIsDefined(cd), true).fetchSemanticsNodes()
                .filter { m -> m.config[cd].none { it.contains("crema", true) } } // crema's own tile only reopens home
                .minBy { kotlin.math.abs(it.boundsInRoot.center.y - g.center.y) + kotlin.math.abs(it.boundsInRoot.center.x - g.center.x) }
            val t = n.boundsInRoot
            return t.center.x.toInt() to t.center.y.toInt()
        }
        // the keyboard that comes with the opening covers the list's lower half: put away, as before a flick through the list
        fun noKeyboard() { scenario.onActivity { androidx.core.view.WindowCompat.getInsetsController(it.window, it.window.decorView).hide(androidx.core.view.WindowInsetsCompat.Type.ime()) }; rule.waitForIdle(); Thread.sleep(400) }
        // the control: at rest, a tap on the tile opens its app (so the taps below land on tiles)
        openDrawer(); noKeyboard()
        val (x, y) = spot()
        dev.click(x, y)
        assertTrue("the control tap opened nothing", runCatching { rule.waitUntil(5000) { "dev.crema.launcher" !in focus() } }.isSuccess)
        sh("am start -n dev.crema.launcher/.HomeActivity"); rule.waitUntil(5000) { "dev.crema.launcher" in focus() }; rule.waitForIdle()
        // three flicks, each stopped by a touch on the moving list (one could land in a gap: three cannot all)
        openDrawer(); noKeyboard()
        assertTrue("drawer opened", drawerOpen())
        val g = node("drawer-grid").fetchSemanticsNode().boundsInRoot
        repeat(3) { n ->
            if (n == 2) dev.swipe(x, (g.top + 40).toInt(), x, (g.bottom - 40).toInt(), 4) // back down the list for the last
            else dev.swipe(x, (g.bottom - 40).toInt(), x, (g.top + 40).toInt(), 4) // a quick flick: the list keeps going
            dev.click(x, y) // on a tile, while it still moves
            Thread.sleep(1500)
            assertTrue("flick ${n + 1}: an app opened under the touch that stopped it: ${focus()}", "dev.crema.launcher" in focus() && drawerOpen())
        }
    }

    @Test fun backClosesDrawer() {
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
        rule.waitForIdle()
        assertTrue("drawer closed", !drawerOpen())
    }

    @Test fun anEmptyPagesValueIsNoCrash() {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val before = prefs.getString("pages", null)
        try {
            prefs.edit().putString("pages", "").commit(); appPagesState.value = null // as a fresh process reads it
            relaunch()
            node("pager").assertExists() // failed before: JSONException "End of input at character 0" in Home()
        } finally { prefs.edit().putString("pages", before).commit(); appPagesState.value = null }
    }

    @Test fun backOnBareHomeKeepsHome() {
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
        rule.waitForIdle()
        org.junit.Assert.assertEquals(androidx.lifecycle.Lifecycle.State.RESUMED, scenario.state)
    }

    @Test fun pagesSwipeBothWays() {
        fun at() = node("pager").fetchSemanticsNode().config[SemanticsProperties.HorizontalScrollAxisRange].value()
        val first = at()
        node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
        rule.waitForIdle()
        assertTrue("moved to page 2", at() > first)
        node("pager").performTouchInput { swipeRight(startX = left + width * 0.2f, endX = right * 0.85f) }
        rule.waitForIdle()
        assertEquals("back on page 1", first, at())
    }

    // a look with its own wallpaper recolours the system; home stays (it takes the colours in place) and its menus still open
    // granted on the emulator by tools/interact.sh, as the user grants it from the laptop
    @Test fun phoneColoursFollowTheLookAndGoBack() {
        val cr = ctx.contentResolver
        // the dots' listener off for the test, as it was after: connected, it checks that crema is home (here it is not)
        // and rightly gives the colours back mid-test (a run killed inside a test that grants it once left it on)
        // emulator only: on a real phone the listener's access is the owner's to give, never a test's
        val emu = android.os.Build.FINGERPRINT.contains("generic") || android.os.Build.PRODUCT.contains("sdk")
        if (!emu) return followAndGoBack()
        val dots = "${ctx.packageName}/${Dots::class.java.name}"
        val listening = android.provider.Settings.Secure.getString(cr, "enabled_notification_listeners").orEmpty().contains(Dots::class.java.name)
        val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
        ui.executeShellCommand("cmd notification disallow_listener $dots").close()
        try { followAndGoBack() } finally { if (listening) ui.executeShellCommand("cmd notification allow_listener $dots").close() }
    }
    private fun followAndGoBack() {
        val cr = ctx.contentResolver
        val mine = """{"android.theme.customization.system_palette":"112233","x":"kept"}"""
        android.provider.Settings.Secure.putString(cr, SystemColors.KEY, mine)
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().remove("systemBefore").putBoolean("systemColors", true).commit()
        // pick's idle wait could spin through the recreate the new colours cause (1 run in 6 alone, 2026-12-23: f359e29b 4
        // of 30, b53678de 6 of 30): crema's main thread then sat in Espresso's loopMainThreadUntilIdle, no crema code on it,
        // no ANR, no frames; the harness, not the app. So this pick waits on what it changes instead (waitUntil runs
        // frames without that idle loop, so the colours' write still runs), then for the recreated home to be resumed,
        // with no node lookup until then: a lookup syncs the same way. interact.sh still retries this row once
        val matcha = Looks.all(ctx).first { it.id == "matcha" }
        pickThroughRecolour(matcha)
        val now = org.json.JSONObject(android.provider.Settings.Secure.getString(cr, SystemColors.KEY))
        assertEquals(matcha.seed, now.getString("android.theme.customization.system_palette"))
        assertEquals(matcha.style, now.getString("android.theme.customization.theme_style"))
        assertEquals("kept", now.getString("x"))
        homeMenu("Home settings")
        node("settings").performScrollToNode(hasTestTag("system-colours")) // below the fold since the Backup and App drawer groups
        node("system-colours").performClick()
        // the setting is the check, not the screen: the system recolours now, and Compose's idle wait can hang on that
        val until = System.currentTimeMillis() + 5000
        while (android.provider.Settings.Secure.getString(cr, SystemColors.KEY) != mine && System.currentTimeMillis() < until) Thread.sleep(100)
        assertEquals(mine, android.provider.Settings.Secure.getString(cr, SystemColors.KEY))
    }

    // a real widget on home's second page: a provider that needs no setup and resizes both ways (bind granted by interact.sh)
    private fun placeWidget(given: android.appwidget.AppWidgetProviderInfo? = null, pages: String = ""): Int {
        Widgets.init(ctx)
        val mgr = android.appwidget.AppWidgetManager.getInstance(ctx)
        // one that may be 2 × 2 at this display size (a column is a quarter of the screen, a row 98 dp): at a large
        // display size a wide provider's least width is more columns, and the resize rightly stops there
        val dm = ctx.resources.displayMetrics; val col = dm.widthPixels / dm.density / 4 * 0.9f
        val info = given ?: mgr.getInstalledProvidersForProfile(null).first { it.configure == null &&
            it.resizeMode == (android.appwidget.AppWidgetProviderInfo.RESIZE_HORIZONTAL or android.appwidget.AppWidgetProviderInfo.RESIZE_VERTICAL) &&
            (it.minResizeWidth.takeIf { w -> w > 0 } ?: it.minWidth) / dm.density <= 2 * col && (it.minResizeHeight.takeIf { h -> h > 0 } ?: it.minHeight) / dm.density <= 2 * 98f }
        val id = Widgets.host.allocateAppWidgetId()
        assertTrue("bound", mgr.bindAppWidgetIdIfAllowed(id, info.provider))
        Widgets.save(ctx, listOf(Widgets.Spec(id, 0, 2, 2)))
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("pages", pages).commit()
        appPagesState.value = null // the pages as just set, not an earlier test's
        relaunch()
        node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
        rule.waitForIdle()
        node("widget-$id").assertIsDisplayed()
        return id
    }
    private fun spec(id: Int) = Widgets.specs(ctx).firstOrNull { it.id == id }
    // proof frames for the review sheets: files/shots/<name>.png in the app's own storage (tools pull them)
    // a frame as it is now, not waited to idle: for a held clock, part way through a motion
    // the held clock moved in small steps, with real time between them for the cat's sandbox calls to answer
    private fun tick(ms: Int) = repeat(ms / 50) { rule.mainClock.advanceTimeBy(50); Thread.sleep(45) }
    private fun still(name: String) {
        Thread.sleep(150) // the frame the held clock made, on screen
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()
            ?.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, java.io.File(java.io.File(ctx.filesDir, "shots").apply { mkdirs() }, "$name.png").outputStream())
    }
    private fun shot(name: String) {
        val dir = java.io.File(ctx.filesDir, "shots").apply { mkdirs() }
        rule.waitForIdle()
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).waitForIdle() // the new frame on screen, not only composed
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()
            ?.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, java.io.File(dir, "$name.png").outputStream())
    }

    // Wallpaper → "Wallpaper follows the day" on: by day the dock's glass follows the still under it (a middling grey
    // reads light); at night the roast over the same still turns it to dark glass, so no dark words land on dark ground.
    // Then someone else's wallpaper (no still to read): the look's own glass for the phone's mode, under the night wash.
    // Pictures at dusk and night, in the house look and in greathall. The stills are the test's own, put back after
    @Test fun dayWashTurnsTheGlassAtNight() {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val night = (ctx.resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK) == android.content.res.Configuration.UI_MODE_NIGHT_YES
        val dir = ctx.getExternalFilesDir("walls")!!.apply { mkdirs() }
        val files = listOf("house", "greathall").flatMap { l -> listOf("latte", "espresso").map { java.io.File(dir, "$l-$it.webp") } }
        val kept = files.associateWith { f -> if (f.exists()) f.readBytes() else null }
        fun glass() = node("dock").fetchSemanticsNode().config.getOrElseNullable(GlassDark) { null }
        // the empty row's hint wears the row's judged glass; the status bar's icons follow the ground under them
        fun hint() = node("pin-hint").fetchSemanticsNode().config.getOrElseNullable(GlassDark) { null }
        fun marks() = node("page-selector").fetchSemanticsNode().config.getOrElseNullable(GlassDark) { null } // straight on the wallpaper
        fun icons() = node("home").fetchSemanticsNode().config[BarIconsDark]
        fun at(h: Int, m: Int) { DayWash.at = java.time.LocalDateTime.of(2026, 12, 23, h, m); relaunch() }
        val was = listOf("wallFollows", "wallOwn").associateWith { if (prefs.contains(it)) prefs.getBoolean(it, false) else null }
        val wasStrings = listOf("wallSet", "look", "pins").associateWith { prefs.getString(it, null) }
        try {
            prefs.edit().remove("pins").commit() // page 1's row empty, so its hint shows (put back after)
            // a middling grey still (lightness about 0.63) for both looks and modes; marked as already set, so no
            // wallpaper is set (that would recolour the system and recreate home)
            for (f in files) f.outputStream().use { android.graphics.Bitmap.createBitmap(64, 128, android.graphics.Bitmap.Config.ARGB_8888).apply { eraseColor(0xff8a8a8a.toInt()) }.compress(android.graphics.Bitmap.CompressFormat.WEBP_LOSSLESS, 100, it) }
            prefs.edit().putBoolean("wallFollows", true).remove("wallOwn").putString("wallSet", Walls.stamp(java.io.File(dir, "house-${if (night) "espresso" else "latte"}.webp"))).commit()
            // the same grey behind home, so the pictures show the ground the glass was judged on
            android.app.WallpaperManager.getInstance(ctx).setBitmap(android.graphics.Bitmap.createBitmap(108, 240, android.graphics.Bitmap.Config.ARGB_8888).apply { eraseColor(0xff8a8a8a.toInt()) }, null, true, android.app.WallpaperManager.FLAG_SYSTEM)
            Thread.sleep(3000) // the system's recolour for the new wallpaper, before home is started fresh
            at(12, 0)
            rule.waitUntil(8000) { glass() != null }
            assertEquals("by day a middling still reads light", false, glass())
            assertEquals("the hint too", false, hint())
            assertEquals("the page marks too", false, marks())
            assertEquals("dark icons on the light ground", !night, icons())
            homeMenu("Wallpaper")
            node("wallpaper").performScrollToNode(hasTestTag("wall-tint"))
            node("wall-tint").performClick(); rule.waitForIdle()
            assertTrue("turned on", DayWash.on && prefs.getBoolean("wallTint", false))
            at(12, 0)
            rule.waitUntil(8000) { glass() != null }
            assertEquals("no wash by day: still light", false, glass())
            at(21, 0)
            rule.waitUntil(8000) { glass() == true }
            assertEquals("the hint turns with the dock", true, hint())
            assertEquals("and the page marks", true, marks())
            assertEquals("light icons over the roast", false, icons())
            shot("day-wash-house-night")
            at(16, 20)
            rule.waitUntil(8000) { glass() == false } // the dusk's amber is thin: still light
            assertEquals(false, hint()); assertEquals(!night, icons())
            shot("day-wash-house-dusk")
            prefs.edit().putString("look", "greathall").putString("wallSet", Walls.stamp(java.io.File(dir, "greathall-${if (night) "espresso" else "latte"}.webp"))).commit()
            at(21, 0)
            rule.waitUntil(8000) { glass() == true }
            assertEquals(true, hint()); assertEquals(true, marks()); assertEquals(false, icons())
            shot("day-wash-greathall-night")
            at(16, 20)
            rule.waitUntil(8000) { glass() == false }
            shot("day-wash-greathall-dusk")
            // someone else's wallpaper, a dark photo (a night sky over a darker hill, a few lit windows): nothing to read,
            // so the look's own glass for the phone's mode, the wash over it
            val photo = android.graphics.Bitmap.createBitmap(108, 240, android.graphics.Bitmap.Config.ARGB_8888)
            android.graphics.Canvas(photo).apply {
                drawPaint(android.graphics.Paint().apply { shader = android.graphics.LinearGradient(0f, 0f, 0f, 240f, 0xff1b2340.toInt(), 0xff0b0d16.toInt(), android.graphics.Shader.TileMode.CLAMP) })
                drawOval(-40f, 150f, 150f, 300f, android.graphics.Paint().apply { color = 0xff06070a.toInt() })
                val lit = android.graphics.Paint().apply { color = 0xffe8c060.toInt() }
                for ((x, y) in listOf(30f to 190f, 52f to 200f, 70f to 185f)) drawRect(x, y, x + 3f, y + 3f, lit)
            }
            android.app.WallpaperManager.getInstance(ctx).setBitmap(photo, null, true, android.app.WallpaperManager.FLAG_SYSTEM)
            prefs.edit().putString("look", "").putBoolean("wallFollows", false).commit()
            Thread.sleep(3000) // the system's recolour for the new wallpaper
            at(21, 0)
            rule.waitUntil(8000) { rule.onAllNodesWithTag("dock", true).fetchSemanticsNodes().isNotEmpty() }
            assertEquals("unknown wallpaper: the look's own glass", null, glass())
            assertEquals("light icons over the dark photo, from the system's hint", false, icons())
            shot("day-wash-other-night")
        } finally {
            DayWash.at = null; DayWash.set(ctx, false)
            for ((f, b) in kept) if (b == null) f.delete() else f.writeBytes(b)
            prefs.edit().apply {
                for ((k, v) in was) if (v == null) remove(k) else putBoolean(k, v)
                for ((k, v) in wasStrings) if (v == null) remove(k) else putString(k, v)
            }.commit()
        }
    }

    // Home settings → Uninstall apps: "Uninstall" is off with nothing ticked; two apps ticked, Android asks about one at a
    // time: the one confirmed goes (and leaves page 1, its folder, the dock and the app pages), the one cancelled stays
    // and stays ticked. Then the page in the house look and in greathall, without and with usage access (sizes).
    // The uninstalled fake app is installed again from a copy, as the suite counts 79
    @Test fun uninstallAppsAsksOneAtATime() {
        val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
        fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(c)).bufferedReader().use { it.readText() }
        val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val a = "dev.crema.fake.a1"; val b = "dev.crema.fake.a2" // Acorn Notes, Amber Tide
        val user = "#${android.os.Process.myUserHandle().hashCode()}"
        val ka = "$a/android.app.Activity$user"; val kc = "dev.crema.fake.a3/android.app.Activity$user"
        fun installed(pkg: String) = runCatching { ctx.packageManager.getPackageInfo(pkg, 0); true }.getOrDefault(false)
        val copy = "/data/local/tmp/crema-a1.apk"
        sh("cp ${sh("pm path $a").trim().removePrefix("package:")} $copy")
        val was = listOf("pins", "dock", "pages").associateWith { prefs.getString(it, null) }
        fun open() {
            homeMenu("Home settings")
            node("settings").performScrollToNode(hasTestTag("uninstall-apps"))
            node("uninstall-apps").performClick()
            rule.waitUntil(8000) { rule.onAllNodesWithTag("uninstall-go", true).fetchSemanticsNodes().isNotEmpty() }
            // the rows come once the install dates are read, already in their order
            rule.waitUntil(8000) { rule.onAllNodesWithText("Installed", substring = true, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
        }
        fun on(pkg: String) = runCatching {
            node("settings").performScrollToNode(hasTestTag("uninstall-$pkg"))
            rule.onNode(isToggleable() and hasAnyAncestor(hasTestTag("uninstall-$pkg")), true).assertIsOn()
        }.onFailure { android.util.Log.w("crema-test", "$pkg not ticked", it) }.isSuccess
        // to the row, then all of it into view (a row left at the list's edge can't take a tap at its middle), and a tap
        fun tick(pkg: String) {
            node("settings").performScrollToNode(hasTestTag("uninstall-$pkg")); node("uninstall-$pkg").performScrollTo().performClick()
            rule.waitForIdle()
            assertTrue("$pkg ticked", on(pkg))
        }
        try {
            sh("appops set ${ctx.packageName} GET_USAGE_STATS default")
            // on page 1 alone and in a folder with another, in the dock and on an app page
            prefs.edit().putString("pins", listOf(ka, Folder("Two", listOf(ka, kc)).entry()).joinToString("\n")).putString("dock", ka)
                .putString("pages", org.json.JSONArray(listOf(org.json.JSONArray(listOf(ka, kc)))).toString()).commit()
            appPagesState.value = null
            relaunch(); open()
            node("uninstall-go").assertIsNotEnabled()
            node("uninstall-sizes").assertExists() // sizes offered, not asked for
            tick(a); tick(b)
            node("settings").performScrollToNode(hasTestTag("uninstall-go"))
            rule.onNode(hasTestTag("uninstall-go") and hasText("Uninstall 2")).assertIsEnabled().performClick()
            // the system's dialogs, one after the other, each naming its app: confirm Acorn Notes, cancel Amber Tide. Waited
            // for through the compose rule: home composes only as its clock is advanced, and the next dialog starts from there
            val button = { t: String -> androidx.test.uiautomator.By.text(java.util.regex.Pattern.compile("(?i)$t")) }
            repeat(2) {
                rule.waitUntil(15000) { d.hasObject(button("ok|cancel")) }
                val acorn = d.hasObject(androidx.test.uiautomator.By.textContains("Acorn Notes"))
                d.findObject(button(if (acorn) "ok" else "cancel")).click()
                rule.waitUntil(15000) { !d.hasObject(androidx.test.uiautomator.By.textContains(if (acorn) "Acorn Notes" else "Amber Tide")) }
            }
            rule.waitUntil(15000) { !installed(a) && rule.onAllNodesWithTag("uninstall-$a", true).fetchSemanticsNodes().isEmpty() }
            assertTrue("the cancelled one stays", installed(b))
            assertTrue("the cancelled one stays ticked", on(b))
            node("settings").performScrollToNode(hasTestTag("uninstall-go"))
            rule.onNode(hasTestTag("uninstall-go") and hasText("Uninstall 1")).assertExists()
            // gone from home: the folder's other app stands alone in its place, a gap on the app page
            // pins, pages and dock are written one after another: wait for the last of them, not the first
            rule.waitUntil(8000) { prefs.getString("pins", "") == kc && !prefs.getString("dock", "")!!.contains(ka) && !prefs.getString("pages", "")!!.contains(ka) }
            assertFalse("dock", prefs.getString("dock", "")!!.contains(ka))
            assertFalse("pages", prefs.getString("pages", "")!!.contains(ka))
            d.pressBack(); d.pressBack()
            // the pictures
            for (look in listOf("", "greathall")) for (sizes in listOf(false, true)) {
                prefs.edit().putString("look", look).commit()
                sh("appops set ${ctx.packageName} GET_USAGE_STATS ${if (sizes) "allow" else "default"}")
                relaunch(); open()
                if (look.isEmpty() && !sizes) { // the page closed since: nothing comes back ticked
                    node("settings").performScrollToNode(hasTestTag("uninstall-$b"))
                    rule.onNode(isToggleable() and hasAnyAncestor(hasTestTag("uninstall-$b")), true).assertIsOff()
                    node("settings").performScrollToNode(hasTestTag("uninstall-go"))
                }
                if (sizes) rule.waitUntil(15000) { rule.onAllNodesWithText("Largest", useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
                shot("uninstall-${look.ifEmpty { "house" }}-${if (sizes) "sizes" else "dates"}")
                d.pressBack(); d.pressBack()
            }
        } finally {
            if (!installed(a)) sh("pm install -r --user 0 $copy")
            sh("rm -f $copy")
            sh("appops set ${ctx.packageName} GET_USAGE_STATS default")
            prefs.edit().apply { for ((k, v) in was) if (v == null) remove(k) else putString(k, v) }.putString("look", "").commit()
            appPagesState.value = null
        }
    }

    // Home settings → Night light: Android's own page opens (crema sets nothing), and Back comes home to Home settings
    @Test fun nightLightOpensAndroidsPage() {
        val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        homeMenu("Home settings")
        val ctx = InstrumentationRegistry.getInstrumentation().targetContext
        if (android.content.Intent(android.provider.Settings.ACTION_NIGHT_DISPLAY_SETTINGS).resolveActivity(ctx.packageManager) == null) {
            // a phone (or emulator) without the page: no row that would lead nowhere
            node("settings").performScrollToNode(hasTestTag("uninstall-apps"))
            assertTrue("no night light row", rule.onAllNodesWithTag("night-light", true).fetchSemanticsNodes().isEmpty())
            return
        }
        node("settings").performScrollToNode(hasTestTag("night-light"))
        node("night-light").performClick()
        assertTrue("Android's settings in front", d.wait(androidx.test.uiautomator.Until.hasObject(androidx.test.uiautomator.By.pkg("com.android.settings").depth(0)), 8000))
        assertTrue("its Night Light page", d.hasObject(androidx.test.uiautomator.By.textContains("Night Light")))
        d.pressBack()
        rule.waitUntil(8000) { rule.onAllNodesWithTag("night-light", true).fetchSemanticsNodes().isNotEmpty() }
        node("night-light").assertIsDisplayed()
    }

    @Test fun widgetHoldFramesItAndHandlesResizeByCells() {
        val id = placeWidget()
        node("widget-$id").performTouchInput { longClick(center) }
        rule.waitForIdle()
        node("handle-right").assertIsDisplayed()
        shot("widget-framed")
        // one and a half cells to the right: a whole cell more, snapped
        val cell = node("pager").fetchSemanticsNode().size.width / 4f
        node("handle-right").performTouchInput { down(center); moveBy(androidx.compose.ui.geometry.Offset(cell * 0.6f, 0f)); moveBy(androidx.compose.ui.geometry.Offset(cell * 0.6f, 0f)); up() }
        rule.waitForIdle()
        assertEquals(3, spec(id)!!.w)
        // and a cell and a bit down: a row taller (shrinking stops at the provider's own minimum, often two rows)
        val row = with(rule.density) { 98.dp.toPx() }
        node("handle-bottom").performTouchInput { down(center); moveBy(androidx.compose.ui.geometry.Offset(0f, row * 0.6f)); moveBy(androidx.compose.ui.geometry.Offset(0f, row * 0.6f)); up() }
        rule.waitForIdle()
        assertEquals(3, spec(id)!!.h)
        shot("widget-resized")
    }

    @Test fun backLeavesTheWidgetFrame() {
        val id = placeWidget()
        node("widget-$id").performTouchInput { longClick(center) }
        rule.waitForIdle()
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
        rule.waitForIdle()
        node("handle-right").assertDoesNotExist()
    }

    @Test fun widgetCarriedToRemoveLeavesHome() {
        val id = placeWidget()
        // hold, then start carrying: the Remove zone shows across the top; then on into it and let go
        node("widget-$id").performTouchInput { down(center); advanceEventTime(900); moveBy(androidx.compose.ui.geometry.Offset(0f, -60f)) }
        rule.waitForIdle()
        val zone = node("remove").fetchSemanticsNode().boundsInRoot.center
        val at = node("widget-$id").fetchSemanticsNode().positionInRoot
        node("widget-$id").performTouchInput {
            repeat(10) { moveTo(androidx.compose.ui.geometry.Offset(center.x + (zone.x - at.x - center.x) * (it + 1) / 10f, center.y - 60f + (zone.y - at.y - center.y + 60f) * (it + 1) / 10f)) }
            up()
        }
        rule.waitForIdle()
        assertTrue("removed", spec(id) == null)
    }

    // carried to the screen's right edge and held there, the page turns; let go on that page, the widget is on it
    @Test fun aWidgetCarriedToThePageEdgeMovesToTheNextPage() {
        // an app stays on the first page: it stays, and the widget's new page is the second
        val id = placeWidget(pages = org.json.JSONArray(listOf(org.json.JSONArray(listOf(fakeKeys().second[0])))).toString())
        val n = node("widget-$id")
        n.performTouchInput { down(center); advanceEventTime(900); moveBy(androidx.compose.ui.geometry.Offset(0f, -60f)) }
        rule.waitForIdle()
        val home = node("home").fetchSemanticsNode().boundsInRoot
        // the held finger goes on through home, which stays put: the widget's page is unplaced once it has slid away, and the
        // widget's own coordinates then count from 0,0
        fun fingerTo(to: androidx.compose.ui.geometry.Offset) {
            node("home").performTouchInput { val from = currentPosition()!!; repeat(8) { moveTo(from + (to - home.topLeft - from) * ((it + 1) / 8f)) } }
            rule.waitForIdle()
        }
        fingerTo(androidx.compose.ui.geometry.Offset(home.right - 8f, home.center.y))
        // the page turns under the finger: the new page slides in
        rule.waitUntil(5000) { rule.onAllNodesWithTag("app-page-1").fetchSemanticsNodes().any { it.boundsInRoot.contains(home.center) } }
        fingerTo(home.center) // off the edge at once, before a second turn
        node("home").performTouchInput { up() }
        rule.waitForIdle()
        assertEquals("on the next app page", 1, spec(id)!!.page)
    }

    // a widget that can be set up again: its frame has Widget settings, which opens the widget's own setup (the test
    // APK's TestSettingsWidget); back comes home with the widget still there
    @Test fun widgetSettingsChipOpensItsSetup() {
        val mgr = android.appwidget.AppWidgetManager.getInstance(ctx)
        val id = placeWidget(mgr.getInstalledProvidersForProfile(null).first { it.provider.className == TestSettingsWidget::class.java.name })
        node("widget-$id").performTouchInput { longClick(center) }
        rule.waitForIdle()
        rule.onNodeWithText("Widget settings").performClick()
        val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        assertTrue("its setup in front", d.wait(androidx.test.uiautomator.Until.hasObject(androidx.test.uiautomator.By.text("Test widget setup")), 8000))
        d.pressBack()
        rule.waitUntil(8000) { rule.onAllNodesWithTag("widget-$id", true).fetchSemanticsNodes().isNotEmpty() }
        assertTrue("still on home", spec(id) != null)
    }

    // a widget without a setup of its own: no Widget settings chip in its frame
    @Test fun aWidgetWithoutSetupHasNoSettingsChip() {
        val id = placeWidget()
        node("widget-$id").performTouchInput { longClick(center) }
        rule.waitForIdle()
        rule.onNodeWithText("Done").assertExists()
        rule.onNodeWithText("Widget settings").assertDoesNotExist()
    }

    // a placed widget let go over the dock, off any page or widget, stays where it was (only a new one from the picker
    // falls back to the page in view)
    @Test fun aPlacedWidgetLetGoOffThePageStaysPut() {
        val a = placeWidget()
        val mgr = android.appwidget.AppWidgetManager.getInstance(ctx)
        val b = Widgets.host.allocateAppWidgetId()
        assertTrue("bound", mgr.bindAppWidgetIdIfAllowed(b, mgr.getAppWidgetInfo(a).provider))
        Widgets.save(ctx, listOf(Widgets.Spec(a, 0, 2, 2), Widgets.Spec(b, 0, 2, 2)))
        relaunch()
        node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
        rule.waitForIdle()
        node("widget-$a").performTouchInput { down(center); advanceEventTime(900); moveBy(androidx.compose.ui.geometry.Offset(0f, 60f)) }
        rule.waitForIdle()
        val dock = node("dock").fetchSemanticsNode().boundsInRoot.center
        val at = node("widget-$a").fetchSemanticsNode().positionInRoot
        node("widget-$a").performTouchInput {
            repeat(10) { moveTo(androidx.compose.ui.geometry.Offset(center.x + (dock.x - at.x - center.x) * (it + 1) / 10f, center.y + 60f + (dock.y - at.y - center.y - 60f) * (it + 1) / 10f)) }
            up()
        }
        rule.waitForIdle()
        assertEquals("stays first on its page", listOf(a to 0, b to 0), Widgets.specs(ctx).map { it.id to it.page })
    }

    @Test fun settingsSetsTheGridAndBackCloses() {
        homeMenu("Home settings")
        shot("settings")
        node("columns-5").performClick()
        rule.waitForIdle()
        assertEquals(5, ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getInt("columns", 4))
        node("columns-4").performClick()
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
        rule.waitForIdle()
        node("settings").assertDoesNotExist()
    }

    @Test fun pairingScansOrTakesAPastedCode() {
        val sync = ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE)
        fun open() {
            homeMenu("Home settings")
            node("settings").performScrollToNode(hasTestTag("sync-row"))
            node("sync-row").performClick(); rule.waitForIdle() // the sync page, then its pairing
            node("sync-pair").performClick(); rule.waitForIdle()
        }
        try {
            open()
            node("pair-ask").assertExists() // no camera yet (interact.sh revokes it): a tap asks, the paste field still works
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); rule.waitForIdle()
            node("pair-ask").assertDoesNotExist()
            InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand("pm grant ${ctx.packageName} android.permission.CAMERA").close()
            open()
            // the camera's viewfinder, or (the headless emulator has none to open) the sheet says so and keeps the paste field
            rule.waitUntil(5000) { listOf("pair-camera", "pair-no-camera").any { rule.onAllNodesWithTag(it, true).fetchSemanticsNodes().isNotEmpty() } }
            node("pair-ask").assertDoesNotExist()
            Thread.sleep(1500); rule.waitForIdle() // CameraX settles: a viewfinder, or the no-camera note
            shot("pairing")
            node("pair-paste").performTextInput("not a code")
            rule.onNodeWithText("Pair").performClick()
            rule.onNodeWithText("That isn't a crema pairing code.").assertExists()
            node("pair-paste").performTextClearance()
            node("pair-paste").performTextInput("""{"u":"http://crema-sync.invalid","s":"AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8="}""")
            rule.onNodeWithText("Pair").performClick()
            assertFalse(Sync.paired(ctx)) // a code naming a plain-HTTP server is refused
            node("pair-paste").performTextClearance() // a dead server: nothing leaves the emulator
            node("pair-paste").performTextInput("""{"u":"https://crema-sync.invalid","s":"AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8="}""")
            rule.onNodeWithText("Pair").performClick()
            rule.waitUntil(3000) { Sync.paired(ctx) }
            node("pair-camera").assertDoesNotExist(); node("pair-no-camera").assertDoesNotExist()
        } finally { sync.edit().clear().commit() }
    }

    // Home settings' sync page (pairing again and unpairing each ask twice while changes wait), on a made-up pairing to a dead server (nothing leaves the emulator) and a made-up doc. Paired
    // after home's first look found no pairing, so no pull runs and the page shows exactly what was set here
    @Test fun syncPageSaysWhereItStandsAndUnpairsOnASecondTap() {
        val sync = ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE)
        val doc = java.io.File(ctx.filesDir, "sync-doc.json")
        val was = doc.takeIf { it.exists() }?.readText()
        try {
            assertTrue(Sync.pair(ctx, """{"u":"https://crema-sync.invalid","s":"AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8="}"""))
            doc.writeText("""{"fields":{"prefs.json:cafeTheme":{"v":"reef","t":5,"d":"test-laptop"},"club.json:catName":{"v":"Mo","t":9,"d":"phone-other"}},"counters":{}}""")
            sync.edit().putLong("synced", System.currentTimeMillis() - 2 * 60_000).putBoolean("failed", false).putBoolean("dirty", true).commit()
            homeMenu("Home settings")
            node("settings").performScrollToNode(hasTestTag("sync-row"))
            rule.waitUntil(3000) { rule.onAllNodesWithText("Paired with test-laptop").fetchSemanticsNodes().isNotEmpty() } // the laptop's name, from the doc
            node("settings").performScrollToNode(hasTestTag("sync-row")) // a lazy list: scrolled to, not assumed on screen
            node("sync-row").performClick(); rule.waitForIdle()
            node("sync-status").assert(hasAnyDescendant(hasText("Paired with test-laptop"))).assert(hasAnyDescendant(hasText("Synced 2 min ago")))
            node("sync-pending").assert(hasAnyDescendant(hasText("Changes waiting to sync")))
            shot("sync-page")
            // with changes waiting, pairing again asks twice: it starts from the laptop's copy, and they would be lost
            node("settings").performScrollToNode(hasTestTag("sync-pair"))
            node("sync-pair").performClick(); rule.waitForIdle()
            node("pair-paste").assertDoesNotExist()
            node("sync-pair").assert(hasAnyDescendant(hasText("Tap again to pair")))
            node("sync-pair").performClick(); rule.waitForIdle()
            node("pair-paste").assertExists()
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); rule.waitForIdle()
            node("pair-paste").assertDoesNotExist()
            assertTrue("opening the sheet pairs nothing", Sync.paired(ctx))
            homeMenu("Home settings")
            node("settings").performScrollToNode(hasTestTag("sync-row"))
            node("sync-row").performClick(); rule.waitForIdle()
            node("settings").performScrollToNode(hasTestTag("sync-unpair"))
            node("sync-unpair").performClick(); rule.waitForIdle()
            assertTrue("one tap only asks", Sync.paired(ctx))
            node("sync-unpair").assert(hasAnyDescendant(hasText("Tap again to unpair", substring = true)))
            node("sync-unpair").performClick(); rule.waitForIdle()
            assertFalse(Sync.paired(ctx))
            node("sync-status").assert(hasAnyDescendant(hasText("Not paired")))
            assertTrue("the phone's copy stays", doc.exists())
        } finally { sync.edit().clear().commit(); if (was != null) doc.writeText(was) else doc.delete() }
    }

    // a synced doc as the laptop's club and wardrobe would leave it (made up: no one's real state); its six skins' ids
    private fun clubDoc(doc: java.io.File): List<String> {
        val skins = org.json.JSONArray(kotlinx.coroutines.runBlocking { CatJs.open(ctx)!!.call("catSkins") })
        val ids = (0 until 6).map { skins.getJSONObject(it * 40).getString("id") }
        fun field(v: Any) = org.json.JSONObject().put("v", v).put("t", 1).put("d", "laptop")
        fun counter(n: Long) = org.json.JSONObject().put("laptop", org.json.JSONObject().put("n", n).put("s", 1))
        val fields = org.json.JSONObject()
        mapOf("stats" to org.json.JSONObject().put("deskMin", 600), "themes" to org.json.JSONArray(), "told" to org.json.JSONArray(), "letters" to org.json.JSONArray(),
            "furniture" to org.json.JSONArray(), "regulars" to org.json.JSONObject(), "gifts" to org.json.JSONObject(), "stars" to 0, "catName" to "Pip", "mood" to 70,
            "second" to "", "birthday" to "").forEach { (k, v) -> fields.put("club.json:$k", field(v)) }
        val owned = org.json.JSONObject().also { o -> ids.forEachIndexed { i, id -> o.put(id, i + 1) } }
        mapOf("owned" to owned, "shinies" to org.json.JSONObject(), "opened" to 21, "earned" to 300, "worn" to org.json.JSONArray().put(ids[0]), "accs" to org.json.JSONArray(),
            "tins" to 2, "equipped" to ids[0], "equippedShiny" to false).forEach { (k, v) -> fields.put("wardrobe.json:$k", field(v)) }
        val counters = org.json.JSONObject().put("club.json:xp", counter(5000)).put("club.json:catXp", counter(900)).put("wardrobe.json:beans", counter(1234))
        doc.writeText(org.json.JSONObject().put("fields", fields).put("counters", counters).toString())
        return ids
    }

    @Test fun clubShowsTheLaptopsAndWearsASkin() {
        val doc = java.io.File(ctx.filesDir, "sync-doc.json")
        val ids = clubDoc(doc)
        val crema = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        try {
            relaunch()
            // page 1 stays as it is: the way in is home's long-press menu, and the drawer's search
            Thread.sleep(1500) // the doc read on start
            homeMenu("Café club")
            node("club").assertExists()
            Thread.sleep(800); shot("club-profile") // the cat's look comes from the sandbox
            rule.onNodeWithText("1,234").assertExists() // the beans: the counter's total
            rule.onAllNodesWithText("Pip").onFirst().assertExists() // the head, and the field that renames it
            node("club-tab-1").performScrollTo().performClick(); rule.waitForIdle()
            rule.waitUntil(5000) { rule.onAllNodesWithTag("skin-${ids[2]}", true).fetchSemanticsNodes().isNotEmpty() }
            shot("club")
            node("skin-${ids[2]}").performClick()
            rule.waitUntil(3000) { crema.getString("skin", "") == ids[2] } // worn on the phone (and, paired, pushed to the laptop)
            node("club-tab-2").performScrollTo().performClick(); rule.waitForIdle()
            node("club-achievements").assertExists()
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); rule.waitForIdle()
            node("club").assertDoesNotExist()
            openDrawer()
            node("drawer-search").performTextInput("club"); rule.waitForIdle()
            node("search-club").performClick(); rule.waitForIdle()
            node("club").assertExists()
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); rule.waitForIdle()
        } finally { doc.delete(); crema.edit().putString("skin", "house").commit() }
    }

    // the Pixel after a reboot: the club's first read found no sandbox (slow to start, or dropped after a call ran past
    // its 8 s), and the club stayed away with no word until home came back. Now it reads again by itself
    @Test fun theClubComesBackAfterTheSandboxWasGone() {
        val doc = java.io.File(ctx.filesDir, "sync-doc.json")
        clubDoc(doc)
        try {
            CatJs.kill(); CatJs.off = true
            relaunch()
            Thread.sleep(3_000) // that first read found none
            CatJs.off = false
            Thread.sleep(15_000) // its next tries: 2 s, then 4, 8... apart
            homeMenu("Café club")
            node("club").assertExists()
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); rule.waitForIdle()
        } finally { CatJs.off = false; doc.delete() }
    }

    private fun placeCat(awake: Boolean = true, ms: Long = 8000) = rule.waitUntil(ms) {
        rule.onAllNodesWithContentDescription(if (awake) "The cat on its rug" else "The cat asleep on its rug").fetchSemanticsNodes().isNotEmpty()
    }
    private fun closePlace() {
        node("place-close").performClick()
        rule.waitUntil(3000) { rule.onAllNodesWithTag("cat-place", true).fetchSemanticsNodes().isEmpty() }
    }

    // the Pixel's empty room: with no answering sandbox the place drew nothing, where home kept its cat's last look;
    // and a first start with nothing kept draws the baked house cat
    @Test fun catsPlaceKeepsItsCatWithoutTheSandbox() {
        homeMenu("The cat's place"); placeCat(); closePlace() // the sandbox's answers, kept
        CatJs.kill(); CatJs.off = true
        try {
            homeMenu("The cat's place"); placeCat(awake = false); closePlace()
            ctx.getSharedPreferences("crema-cat", android.content.Context.MODE_PRIVATE).edit().clear().commit()
            homeMenu("The cat's place"); placeCat(awake = false); closePlace()
        } finally { CatJs.off = false }
    }

    // the system reclaims the sandbox's process at will; home crashed with it ("sandbox dead"). Now the cat on screen
    // wakes again by itself, on a new sandbox
    @Test fun homeOutlivesTheCatsSandbox() {
        homeMenu("The cat's place"); placeCat()
        CatJs.kill()
        node("place-treat").performClick() // its call finds the sandbox gone
        placeCat(awake = true, ms = 10_000) // a new sandbox, without leaving the room
        node("place-treat").performClick(); Thread.sleep(2500); rule.waitForIdle()
        node("cat-place").assertExists()
        closePlace()
    }

    // the system short of memory: home lets the sandbox's process go, the cat stays where it was and wakes again on a new one
    @Test fun aMemoryTrimLetsTheSandboxGoAndTheCatStays() {
        homeMenu("The cat's place"); placeCat()
        val lost = CatJs.lost.intValue
        scenario.onActivity { it.onTrimMemory(android.content.ComponentCallbacks2.TRIM_MEMORY_BACKGROUND) }
        assertTrue("the sandbox went", CatJs.lost.intValue > lost)
        node("cat-place").assertExists()
        placeCat(awake = true, ms = 10_000) // the cat on screen opens a new one
        closePlace()
    }

    // a call that never answers (the likely cause of the Pixel's still cat): after the limit the cat sleeps, then wakes
    @Test fun aStuckSandboxCallLetsTheCatWakeAgain() {
        homeMenu("The cat's place"); placeCat()
        CatJs.hang = true
        try {
            node("place-treat").performClick()
            placeCat(awake = false, ms = 12_000)
        } finally { CatJs.hang = false }
        placeCat(awake = true, ms = 10_000)
        closePlace()
    }

    // the wallpaper blurs behind the widgets, the looks and the drawer, and stops after: on the Pixel it never did, home's
    // window being opaque (the window background's blur shows only on a translucent window)
    @Test fun theWallpaperBlursBehindThePickersAndTheDrawer() {
        val wm = ctx.getSystemService(android.view.WindowManager::class.java)
        org.junit.Assume.assumeTrue("this device does not blur", wm.isCrossWindowBlurEnabled)
        fun settled(want: Boolean) = rule.waitUntil(3000) { blurs() == want }
        settled(false)
        homeMenu("Widgets"); settled(true)
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); settled(false)
        homeMenu("Looks"); settled(true)
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); settled(false)
        openDrawer(); settled(true)
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); settled(false)
    }

    private fun blurs(): Boolean { // the system really blurs the wallpaper behind home
        val pfd = InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand("dumpsys SurfaceFlinger")
        val out = android.os.ParcelFileDescriptor.AutoCloseInputStream(pfd).bufferedReader().use { it.readText() }
        return Regex("backgroundBlurRadius=[1-9]|blurRegions\\.size\\(\\)=[1-9]").containsMatchIn(out)
    }

    @Test fun catsPlaceOpensPlaysAndCloses() {
        homeMenu("The cat's place")
        node("cat-place").assertExists()
        Thread.sleep(1500); rule.waitForIdle(); shot("place") // the room, the cat on its rug
        val wasDay = Sky.day
        for (day in listOf(true, false)) { // the status bar's icons stand out on the room's wall, not on the look
            rule.runOnIdle { Sky.day = day }; rule.waitForIdle()
            org.junit.Assert.assertEquals("dark icons by day: $day", day, node("home").fetchSemanticsNode().config[BarIconsDark])
        }
        rule.runOnIdle { Sky.day = wasDay }
        // the clock held, so the frames show what a person sees part way: the treat in the air, then the cat at it
        rule.mainClock.autoAdvance = false
        node("place-treat").performClick()
        rule.mainClock.advanceTimeBy(140); still("place-toss")
        tick(1100); still("place-treat") // head down at it, chewing
        tick(1500)
        // held: the laser dot under the finger (the room's own gesture: a still hold, then the finger moves)
        node("cat-place").performTouchInput { down(androidx.compose.ui.geometry.Offset(width * 0.7f, height * 0.83f)) }
        tick(1000)
        node("cat-place").performTouchInput { moveTo(androidx.compose.ui.geometry.Offset(width * 0.68f, height * 0.84f)) }
        tick(2500); still("place-laser") // the cat ran to the dot
        node("cat-place").performTouchInput { up() }
        tick(4000); still("place-after") // the dot gone, it went back for the treat
        // the furniture, where CatPlace puts it (k = width / 86, 16 dp in from the edges, the floor at 78 %): the post it scratches, the basket it looks in, the lamp
        node("cat-place").performTouchInput { val k = width / 86f; click(androidx.compose.ui.geometry.Offset(width - 16.dp.toPx() - 7 * k, height * 0.78f - 21 * k)) }
        tick(3000); still("place-scratch")
        node("cat-place").performTouchInput { val k = width / 86f; click(androidx.compose.ui.geometry.Offset(16.dp.toPx() + 13 * k, height * 0.78f - 6 * k)) }
        tick(3500)
        node("cat-place").performTouchInput { val k = width / 86f; click(androidx.compose.ui.geometry.Offset(16.dp.toPx() + 8 * k, height * 0.55f - 30 * k)) }
        tick(500)
        rule.mainClock.autoAdvance = true
        node("place-close").performClick()
        rule.waitUntil(3000) { rule.onAllNodesWithTag("cat-place", true).fetchSemanticsNodes().isEmpty() } // it zooms back into the cat
        openDrawer()
        node("drawer-search").performTextInput("cat"); rule.waitForIdle()
        node("search-place").performClick(); rule.waitForIdle()
        node("cat-place").assertExists()
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
        rule.waitUntil(3000) { rule.onAllNodesWithTag("cat-place", true).fetchSemanticsNodes().isEmpty() }
    }

    @Test fun aHiddenAppLeavesTheDrawerAndComesBack() {
        val apps = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val list = apps.getActivityList(null, android.os.Process.myUserHandle()).sortedBy { it.label.toString().lowercase() }
        val a = list.first { it.componentName.packageName != ctx.packageName }
        val self = list.first { it.componentName.packageName == ctx.packageName }.let { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        val k = a.componentName.flattenToString() + "#" + a.user.hashCode()
        val inDrawer = hasText(a.label.toString()) and hasAnyAncestor(hasTestTag("drawer-grid"))
        homeMenu("Home settings")
        node("settings").performScrollToNode(hasTestTag("hidden-apps")) // below the fold since the App drawer group
        node("hidden-apps").performClick()
        node("settings").performScrollToNode(hasTestTag("hide-$k"))
        node("hide-$k").performClick()
        rule.waitForIdle()
        assertTrue(runCatching { node("settings").performScrollToNode(hasTestTag("hide-$self")) }.isFailure) // crema can't hide itself
        node("settings").performScrollToNode(hasTestTag("hide-$k"))
        shot("hidden-apps")
        if (canScroll("settings")) scrolls("settings") // the hidden-apps list scrolls as a list should
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
        assertEquals(0, rule.onAllNodes(inDrawer, true).fetchSemanticsNodes().size)
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().remove("hidden").commit()
    }

    @Test fun rotationSwitchFreesHome() {
        homeMenu("Home settings")
        node("rotate").performClick()
        rule.waitForIdle()
        scenario.onActivity { assertEquals(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_FULL_USER, it.requestedOrientation) }
        node("rotate").performClick()
        rule.waitForIdle()
        scenario.onActivity { assertEquals(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT, it.requestedOrientation) }
    }

    private fun openDrawer() {
        node("home").performTouchInput { swipeUp(startY = bottom * 0.85f, endY = top + height * 0.3f, durationMillis = 200) }
        rule.waitForIdle()
    }

    // the keyboard comes up once the drawer rests fully open (the user, 2026-12-22): never mid-swipe, never after a half
    // swipe that falls back, once an opening, and it still leaves with the drawer by the pull, Back and Home
    @Test fun theKeyboardComesWhenTheDrawerIsOpen() {
        val dev = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand(c)).bufferedReader().use { it.readText() }
        fun ime() = sh("dumpsys input_method").contains("mInputShown=true")
        sh("settings put secure show_ime_with_hard_keyboard 1") // the emulator has a hardware keyboard: without this no soft one shows, and nothing is proven
        assertEquals("1", sh("settings get secure show_ime_with_hard_keyboard").trim())
        fun up(e: String) = try { rule.waitUntil(5000) { ime() } } catch (t: Throwable) { throw AssertionError("no keyboard: $e", t) }
        fun stays(e: String) { Thread.sleep(1500); assertTrue("a keyboard $e", !ime()) }
        fun gone(e: String) = try { rule.waitUntil(4000) { !ime() } } catch (t: Throwable) { throw AssertionError("the keyboard stayed: $e", t) }
        // mid-swipe: none; let go fully up: it comes
        node("home").performTouchInput { down(Offset(width / 2f, height * 0.85f)); moveTo(Offset(width / 2f, height * 0.6f)); moveTo(Offset(width / 2f, height * 0.45f)) }
        stays("mid-swipe")
        node("home").performTouchInput { moveTo(Offset(width / 2f, height * 0.1f)); up() }
        up("with the drawer at rest, open")
        // put away: it stays away for this opening
        scenario.onActivity { androidx.core.view.WindowCompat.getInsetsController(it.window, it.window.decorView).hide(androidx.core.view.WindowInsetsCompat.Type.ime()) }
        gone("put away"); stays("again in the same opening")
        // the pull on the search field closes the drawer
        node("drawer-search").performTouchInput { swipeDown(startY = centerY, endY = centerY + 900f, durationMillis = 200) }
        rule.waitForIdle(); assertTrue("closed by the pull", !drawerOpen())
        // a half swipe that falls back: none
        node("home").performTouchInput { down(Offset(width / 2f, height * 0.85f)); repeat(12) { moveBy(Offset(0f, -12f)); advanceEventTime(50) }; up() } // slow and short: no fling, under a third
        rule.waitForIdle(); stays("after a half swipe that fell back"); assertTrue("the half swipe fell back", !drawerOpen())
        // a new opening brings it again; Back closes the drawer and takes it along
        openDrawer(); up("on the next opening")
        dev.pressBack(); rule.waitForIdle() // one Back, as before: not one for the keyboard and one more for the drawer
        gone("after Back"); assertTrue("closed by one Back", !drawerOpen())
        // Home settings → Keyboard with the drawer off: an opening brings none, a tap on the search does
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("drawerKeyboard", false).commit()
        openDrawer(); stays("with the option off")
        node("drawer-search").performClick(); up("on a tap on the search with the option off")
        dev.pressBack(); rule.waitForIdle(); gone("after Back, option off")
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().remove("drawerKeyboard").commit()
    }

    // the keyboard leaves with the drawer by every way out (the user: it stayed up after the drawer closed)
    @Test fun theKeyboardLeavesWithTheDrawer() {
        val dev = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand(c)).bufferedReader().use { it.readText() }
        fun ime() = sh("dumpsys input_method").contains("mInputShown=true")
        fun typing() {
            openDrawer()
            node("drawer-search").performClick()
            rule.waitUntil(5000) { ime() }
            // and wait out its slide in: on a cold phone a gesture during it was dropped (the drawer stayed open, so the
            // keyboard rightly stayed: the flake of "a swipe down" and "the Home gesture", 2026-12-22)
            fun inset(): Int = InstrumentationRegistry.getInstrumentation().uiAutomation.windows.firstOrNull { it.type == android.view.accessibility.AccessibilityWindowInfo.TYPE_INPUT_METHOD }
                ?.let { w -> android.graphics.Rect().also { w.getBoundsInScreen(it) }.height() } ?: 0 // the keyboard window, whichever activity is up
            var last = -1; rule.waitUntil(5000) { val now = inset(); (now > 0 && now == last).also { last = now; Thread.sleep(150) } }
        }
        fun gone(way: String) = try { rule.waitUntil(3000) { !ime() } } catch (e: Throwable) {
            throw AssertionError("the keyboard stayed after: $way; drawer open=${drawerOpen()}; list at ${runCatching { node("drawer-grid").fetchSemanticsNode().config[androidx.compose.ui.semantics.SemanticsProperties.VerticalScrollAxisRange].value() }.getOrNull()}; " + shot("keyboard-stayed").let { "" } + sh("dumpsys input_method").lines().filter { "mCurFocusedWindow" in it || "mServedView" in it || "mInputShown" in it }.joinToString(" | ") { it.trim() }, e) }
        fun opened() = try { rule.waitUntil(8000) { sh("dumpsys window").lines().any { "mCurrentFocus" in it && "dev.crema.fake.a6/" in it } }; Thread.sleep(1000) }
            catch (e: Throwable) { throw AssertionError("Beacon Mail did not open", e) } // its window up and crema stopped behind it: back at once (86 ms) home only paused
        fun backHome() { sh("am start -n dev.crema.launcher/.HomeActivity"); rule.waitForIdle(); Thread.sleep(800) }
        try {
            sh("cmd package set-home-activity dev.crema.launcher/.HomeActivity") // Home and its gesture come back to crema
            relaunch()
            typing(); dev.swipe(640, 900, 640, 2500, 25); gone("a swipe down")
            typing(); dev.pressHome(); gone("Home"); backHome()
            // a key from a hardware keyboard (or a keyboard's cursor keys) takes the window out of touch mode; Home still takes the keyboard
            typing(); sh("input keyevent KEYCODE_MOVE_END"); rule.waitForIdle(); dev.pressHome(); gone("Home after a key in the search"); backHome()
            typing(); dev.swipe(640, dev.displayHeight - 5, 640, dev.displayHeight / 2, 20); gone("the Home gesture"); backHome()
            typing(); dev.pressBack(); gone("Back") // one Back takes the keyboard and the drawer (theKeyboardComesWhenTheDrawerIsOpen); the second is on bare home
            dev.pressBack(); rule.waitForIdle(); Thread.sleep(500)
            typing(); node("drawer-search").performTextInput("Beacon"); rule.waitForIdle()
            rule.onNode(hasText("Beacon Mail") and hasAnyAncestor(hasTestTag("drawer-grid")), true).performClick(); opened(); backHome(); gone("an app opened from a result")
            typing(); node("drawer-search").performTextInput("Beacon"); node("drawer-search").performImeAction(); opened(); backHome(); gone("the search key")
            typing() // and the drawer still opens and takes the keyboard as before
            dev.pressBack(); dev.pressBack(); rule.waitForIdle()
        } finally {
            sh("cmd package set-home-activity com.google.android.apps.nexuslauncher/.NexusLauncherActivity")
        }
    }

    @Test fun drawerSearchFindsSettingsPagesAndTheWeb() {
        openDrawer()
        node("drawer-search").performTextInput("wifi")
        rule.waitForIdle()
        node("setting-Wi-Fi").assertExists()
        node("web").assertExists()
        // contacts stay unread until the user allows it: the row that asks is there instead (interact.sh revokes it)
        node("ask-contacts").assertExists()
        // Settings, then contacts, then the web, as on the Pixel (apps, when any match, sit above in the grid)
        val top = { t: String -> node(t).fetchSemanticsNode().boundsInRoot.top }
        assertTrue("settings above contacts above web", top("setting-Wi-Fi") < top("ask-contacts") && top("ask-contacts") < top("web"))
        // the app store's search under the web's, where the phone has a store
        if (Search.store(ctx) != null) assertTrue("store under web", top("web") < top("store")) else assertEquals(0, rule.onAllNodesWithTag("store", true).fetchSemanticsNodes().size)
        shot("search")
    }

    // Voice and Lens in the empty search field, each only where an installed app answers; typing puts them away.
    // Not tapped: the Google app's own screens (a microphone prompt) are not crema's to drive
    @Test fun voiceAndLensSitInTheEmptySearch() {
        openDrawer()
        for ((tag, say, can) in listOf(Triple("search-voice", "Voice search", Search.canVoice(ctx)), Triple("search-lens", "Search with Lens", Search.canLens(ctx))))
            if (can) node(tag).assert(hasContentDescription(say)) else assertEquals(0, rule.onAllNodesWithTag(tag, true).fetchSemanticsNodes().size)
        for (tag in listOf("search-voice", "search-lens")) if (rule.onAllNodesWithTag(tag, true).fetchSemanticsNodes().isNotEmpty())
            node(tag).assertHeightIsEqualTo(44.dp).assertWidthIsEqualTo(44.dp) // the touch size of Call and Message
        val tall = node("drawer-search").fetchSemanticsNode().size.height
        shot("search-voice-lens")
        node("drawer-search").performTextInput("ma")
        rule.waitForIdle()
        assertEquals("the field keeps its height as they go", tall, node("drawer-search").fetchSemanticsNode().size.height)
        assertEquals(0, rule.onAllNodesWithTag("search-voice", true).fetchSemanticsNodes().size + rule.onAllNodesWithTag("search-lens", true).fetchSemanticsNodes().size)
    }

    // a category's word lists its apps (Android's category, as each app declares it: tools/fakeapps.sh's Tiber Arcade is a
    // game); the search key still searches the web then, not the first game: only a name hit opens with it
    @Test fun aCategoryWordFindsItsApps() {
        openDrawer()
        node("drawer-search").performTextInput("games")
        rule.waitForIdle()
        rule.onAllNodes(hasText("Tiber Arcade") and hasAnyAncestor(hasTestTag("drawer-grid")), true).onFirst().assertExists()
        shot("search-games-house")
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", "greathall").commit()
        relaunch(); openDrawer()
        node("drawer-search").performTextInput("games")
        rule.waitForIdle()
        rule.onAllNodes(hasText("Tiber Arcade") and hasAnyAncestor(hasTestTag("drawer-grid")), true).onFirst().assertExists()
        shot("search-games-greathall")
        val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
        fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(c)).bufferedReader().use { it.readText() }
        sh("logcat -c")
        node("drawer-search").performImeAction()
        rule.waitUntil(8000) { sh("logcat -d -s ActivityTaskManager").lines().any { "START" in it && "android.intent.action.WEB_SEARCH" in it } }
        assertTrue("the game was opened", sh("logcat -d -s ActivityTaskManager").lines().none { "START" in it && "dev.crema.fake" in it })
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
    }

    // Home settings → Screen time, with usage access (granted by the shell here, by the system's screen for real): an app
    // used a moment ago is on today's list; the page opens at its top, its cups say their day and time, Back goes to
    // Home settings where the user was (Hidden apps too). Then a sample week (the emulator has little history) for the pictures
    @Test fun screenTimeListsTodaysApps() {
        val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
        fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(c)).bufferedReader().use { it.readText() }
        val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        fun open() {
            homeMenu("Home settings")
            node("settings").performScrollToNode(hasTestTag("screen-time"))
            rule.waitUntil(8000) { rule.onAllNodes(hasText("today", substring = true) and hasAnyAncestor(hasTestTag("screen-time")), true).fetchSemanticsNodes().isNotEmpty() }
            node("screen-time").performClick()
            rule.waitUntil(8000) { rule.onAllNodesWithTag("screen-time-today", true).fetchSemanticsNodes().isNotEmpty() }
            node("screen-time-today").assertIsDisplayed() // at its top, not scrolled down with the main list
        }
        sh("appops set ${ctx.packageName} GET_USAGE_STATS allow")
        try {
            sh("am start -W -n com.android.settings/.Settings"); Thread.sleep(3000)
            d.pressBack()
            rule.waitUntil(8000) { rule.onAllNodesWithTag("home", true).fetchSemanticsNodes().isNotEmpty() }
            open()
            rule.waitUntil(8000) { rule.onAllNodesWithTag("screen-time-com.android.settings", true).fetchSemanticsNodes().isNotEmpty() }
            val today = java.time.LocalDate.now().dayOfWeek.getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale.getDefault())
            rule.onNode(hasContentDescription("$today, ", substring = true), true).assertExists()
            d.pressBack(); rule.waitForIdle()
            node("screen-time").assertIsDisplayed() // Home settings, where the user was
            assertEquals(0, rule.onAllNodesWithTag("screen-time-today", true).fetchSemanticsNodes().size)
            node("hidden-apps").performClick(); rule.waitForIdle()
            d.pressBack(); rule.waitForIdle()
            node("hidden-apps").assertIsDisplayed()
            d.pressBack(); rule.waitForIdle() // and out of settings
            // a sample week for the pictures
            val now = java.time.LocalDate.now()
            ScreenTime.sample = (0..6).associate { i -> now.minusDays(i.toLong()) to mapOf("com.android.settings" to (20 + 15 * i) * 60_000L,
                "com.android.chrome" to (60 + 25 * ((i * 3) % 5)) * 60_000L, "dev.crema.fake.a6" to (10 + 7 * i) * 60_000L) }
            for (look in listOf("", "greathall")) {
                ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", look).commit()
                relaunch(); open()
                rule.onAllNodes(hasTestTag("screen-time-dev.crema.fake.a6"), true).onFirst().assertExists()
                shot("screen-time-${look.ifEmpty { "house" }}")
            }
        } finally {
            ScreenTime.sample = null
            sh("appops set ${ctx.packageName} GET_USAGE_STATS default")
        }
    }

    @Test fun searchKeyOpensTheTopApp() {
        openDrawer()
        node("drawer-search").performTextInput("settin")
        node("drawer-search").performImeAction()
        val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        d.wait(androidx.test.uiautomator.Until.hasObject(androidx.test.uiautomator.By.pkg("com.android.settings").depth(0)), 8000)
        assertEquals("com.android.settings", d.currentPackageName)
    }

    // a contact found by the search has Call (the dialer, the number typed) and Message buttons. Run alone and last
    // (interact.sh): it grants crema contacts, which only a revoke after the run takes back (a revoke kills the process)
    @Test fun aContactHasCallAndMessage() {
        val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
        ui.executeShellCommand("pm grant ${ctx.packageName} android.permission.READ_CONTACTS").close()
        ui.adoptShellPermissionIdentity(android.Manifest.permission.WRITE_CONTACTS, android.Manifest.permission.READ_CONTACTS)
        val cr = ctx.contentResolver
        val raw = cr.insert(android.provider.ContactsContract.RawContacts.CONTENT_URI, android.content.ContentValues())!!
        val id = android.content.ContentUris.parseId(raw)
        fun data(mime: String, vararg kv: Pair<String, String>) = cr.insert(android.provider.ContactsContract.Data.CONTENT_URI, android.content.ContentValues().apply {
            put(android.provider.ContactsContract.Data.RAW_CONTACT_ID, id); put(android.provider.ContactsContract.Data.MIMETYPE, mime); kv.forEach { (k, v) -> put(k, v) } })
        try {
            data(android.provider.ContactsContract.CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE, android.provider.ContactsContract.CommonDataKinds.StructuredName.DISPLAY_NAME to "Zelda Brewer")
            data(android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_ITEM_TYPE, android.provider.ContactsContract.CommonDataKinds.Phone.NUMBER to "+49301234567")
            ui.dropShellPermissionIdentity()
            fun find(look: String) {
                ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("look", look).commit()
                relaunch() // it reads the permission and the look as it starts
                openDrawer()
                node("drawer-search").performTextInput("zelda")
                rule.waitUntil(8000) { rule.onAllNodesWithTag("call-Zelda Brewer", true).fetchSemanticsNodes().isNotEmpty() }
                // drawn marks, no text: TalkBack says these
                rule.onNode(hasContentDescription("Call Zelda Brewer"), true).assertExists()
                rule.onNode(hasContentDescription("Message Zelda Brewer"), true).assertExists()
                shot("contact-buttons-${look.ifEmpty { "house" }}") // the handset must read as a phone at 20 dp, not a C
            }
            find("greathall"); find("")
            node("call-Zelda Brewer").performClick()
            val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
            rule.waitUntil(8000) { d.currentPackageName != ctx.packageName } // the dialer, the number in it; nothing is called
            assertTrue("a dialer opened: ${d.currentPackageName}", d.currentPackageName.contains("dialer"))
            d.pressHome()
        } finally {
            ui.adoptShellPermissionIdentity(android.Manifest.permission.WRITE_CONTACTS)
            cr.delete(raw, null, null)
            ui.dropShellPermissionIdentity()
        }
    }

    // a calendar event found by the search, with its day and time; a tap opens it in the calendar app. Run alone and
    // last (interact.sh): it grants crema the calendar, taken back after the run
    @Test fun anEventShowsInTheSearch() {
        val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
        ui.executeShellCommand("pm grant ${ctx.packageName} android.permission.READ_CALENDAR").close()
        // a local calendar of its own, made as its sync adapter (the only way without an account)
        val asAdapter = android.provider.CalendarContract.Calendars.CONTENT_URI.buildUpon().appendQueryParameter(android.provider.CalendarContract.CALLER_IS_SYNCADAPTER, "true")
            .appendQueryParameter(android.provider.CalendarContract.Calendars.ACCOUNT_NAME, "crema-test").appendQueryParameter(android.provider.CalendarContract.Calendars.ACCOUNT_TYPE, android.provider.CalendarContract.ACCOUNT_TYPE_LOCAL).build()
        ui.adoptShellPermissionIdentity(android.Manifest.permission.WRITE_CALENDAR, android.Manifest.permission.READ_CALENDAR)
        val cr = ctx.contentResolver
        val cal = cr.insert(asAdapter, android.content.ContentValues().apply {
            put(android.provider.CalendarContract.Calendars.ACCOUNT_NAME, "crema-test"); put(android.provider.CalendarContract.Calendars.ACCOUNT_TYPE, android.provider.CalendarContract.ACCOUNT_TYPE_LOCAL); put(android.provider.CalendarContract.Calendars.NAME, "crema-test")
            put(android.provider.CalendarContract.Calendars.CALENDAR_DISPLAY_NAME, "crema test"); put(android.provider.CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL, android.provider.CalendarContract.Calendars.CAL_ACCESS_OWNER); put(android.provider.CalendarContract.Calendars.OWNER_ACCOUNT, "crema-test"); put(android.provider.CalendarContract.Calendars.VISIBLE, 1); put(android.provider.CalendarContract.Calendars.SYNC_EVENTS, 1)
        })!!
        try {
            val start = System.currentTimeMillis() + 2 * 86_400_000L
            // the same title yesterday, over: it must not take a row (a daily one would fill them all with the past)
            cr.insert(android.provider.CalendarContract.Events.CONTENT_URI, android.content.ContentValues().apply {
                put(android.provider.CalendarContract.Events.CALENDAR_ID, android.content.ContentUris.parseId(cal)); put(android.provider.CalendarContract.Events.TITLE, "Cupping with Zelda")
                put(android.provider.CalendarContract.Events.DTSTART, start - 3 * 86_400_000L); put(android.provider.CalendarContract.Events.DTEND, start - 3 * 86_400_000L + 3_600_000L)
                put(android.provider.CalendarContract.Events.EVENT_TIMEZONE, java.util.TimeZone.getDefault().id)
            })
            cr.insert(android.provider.CalendarContract.Events.CONTENT_URI, android.content.ContentValues().apply {
                put(android.provider.CalendarContract.Events.CALENDAR_ID, android.content.ContentUris.parseId(cal)); put(android.provider.CalendarContract.Events.TITLE, "Cupping with Zelda"); put(android.provider.CalendarContract.Events.DTSTART, start); put(android.provider.CalendarContract.Events.DTEND, start + 3_600_000L)
                put(android.provider.CalendarContract.Events.EVENT_TIMEZONE, java.util.TimeZone.getDefault().id)
            })
            ui.dropShellPermissionIdentity()
            relaunch()
            openDrawer()
            node("drawer-search").performTextInput("cupping")
            rule.waitUntil(8000) { rule.onAllNodesWithTag("event-0", true).fetchSemanticsNodes().isNotEmpty() }
            rule.onNode(hasText("Cupping with Zelda") and hasAnyAncestor(hasTestTag("event-0")), true).assertExists()
            val day = java.text.SimpleDateFormat("EEE d MMM", java.util.Locale.getDefault()).format(java.util.Date(start))
            rule.onNode(hasText(day, substring = true) and hasAnyAncestor(hasTestTag("event-0")), true).assertExists()
            assertEquals("yesterday's is over", 0, rule.onAllNodesWithTag("event-1", true).fetchSemanticsNodes().size)
            shot("search-event")
            fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(c)).bufferedReader().use { it.readText() }
            sh("logcat -c")
            node("event-0").performClick()
            // the calendar app is started on the event (the emulator's Google Calendar shows it, then closes: the test's local
            // calendar is not one it syncs), so the system's start is what is checked, not what stays in front
            rule.waitUntil(8000) { sh("logcat -d -s ActivityTaskManager").lines().any { "START" in it && "act=android.intent.action.VIEW" in it && "dat=content://com.android.calendar/" in it } }
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
        } finally {
            ui.adoptShellPermissionIdentity(android.Manifest.permission.WRITE_CALENDAR)
            cr.delete(asAdapter.buildUpon().appendPath(android.content.ContentUris.parseId(cal).toString()).build(), null, null)
            ui.dropShellPermissionIdentity()
        }
    }

    // the glance's lines for what is near, seen on screen: the sunset within the hour on the weather line, a weather warning,
    // poor air, and the next event's countdown. The services' answers are the test's own (fetchForTests); the event is in
    // a local calendar of the test's. Run alone and last (part.sh tail): it grants crema the calendar, taken back after the run
    @Test fun theGlanceShowsWhatIsNear() {
        val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
        val now = System.currentTimeMillis() / 1000
        val iso = { t: Long -> java.time.OffsetDateTime.ofInstant(java.time.Instant.ofEpochSecond(t), java.time.ZoneId.systemDefault()).toString() }
        fetchForTests = { url -> when {
            "api.open-meteo.com/v1/forecast" in url && "minutely_15" in url -> """{"current":{"temperature_2m":14.2,"weather_code":0,"is_day":1},"minutely_15":{"time":[],"precipitation":[]},"daily":{"sunrise":[${now - 8 * 3600}],"sunset":[${now + 1800}]}}"""
            "brightsky.dev/alerts" in url -> """{"alerts":[{"event_en":"Strong wind","event_de":"Sturmböen","severity":"moderate","onset":"${iso(now + 7200)}","effective":"${iso(now)}","expires":"${iso(now + 6 * 3600)}"}]}"""
            "air-quality-api" in url -> """{"current":{"european_aqi":75}}"""
            else -> ""
        } }
        ui.executeShellCommand("pm grant ${ctx.packageName} android.permission.READ_CALENDAR").close()
        val asAdapter = android.provider.CalendarContract.Calendars.CONTENT_URI.buildUpon().appendQueryParameter(android.provider.CalendarContract.CALLER_IS_SYNCADAPTER, "true")
            .appendQueryParameter(android.provider.CalendarContract.Calendars.ACCOUNT_NAME, "crema-test").appendQueryParameter(android.provider.CalendarContract.Calendars.ACCOUNT_TYPE, android.provider.CalendarContract.ACCOUNT_TYPE_LOCAL).build()
        ui.adoptShellPermissionIdentity(android.Manifest.permission.WRITE_CALENDAR, android.Manifest.permission.READ_CALENDAR)
        val cr = ctx.contentResolver
        val cal = cr.insert(asAdapter, android.content.ContentValues().apply {
            put(android.provider.CalendarContract.Calendars.ACCOUNT_NAME, "crema-test"); put(android.provider.CalendarContract.Calendars.ACCOUNT_TYPE, android.provider.CalendarContract.ACCOUNT_TYPE_LOCAL)
            put(android.provider.CalendarContract.Calendars.NAME, "crema test"); put(android.provider.CalendarContract.Calendars.CALENDAR_DISPLAY_NAME, "crema test")
            put(android.provider.CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL, android.provider.CalendarContract.Calendars.CAL_ACCESS_OWNER); put(android.provider.CalendarContract.Calendars.VISIBLE, 1)
            put(android.provider.CalendarContract.Calendars.SYNC_EVENTS, 1)
        })!!
        try {
            val start = (now + 1800) * 1000
            cr.insert(android.provider.CalendarContract.Events.CONTENT_URI, android.content.ContentValues().apply {
                put(android.provider.CalendarContract.Events.CALENDAR_ID, android.content.ContentUris.parseId(cal)); put(android.provider.CalendarContract.Events.TITLE, "Tasting at the roastery")
                put(android.provider.CalendarContract.Events.DTSTART, start); put(android.provider.CalendarContract.Events.DTEND, start + 3_600_000L)
                put(android.provider.CalendarContract.Events.EVENT_TIMEZONE, java.util.TimeZone.getDefault().id)
            })
            ui.dropShellPermissionIdentity()
            relaunch()
            rule.waitUntil(15000) { listOf("glance-weather", "glance-warning", "glance-air", "glance-event").all { rule.onAllNodesWithTag(it, true).fetchSemanticsNodes().isNotEmpty() } }
            val hm = { t: Long -> java.text.SimpleDateFormat("HH:mm", java.util.Locale.getDefault()).format(java.util.Date(t * 1000)) }
            node("glance-weather").assertTextContains("sunset ${hm(now + 1800)}", substring = true)
            node("glance-warning").assertTextContains("Warning: Strong wind from ${hm(now + 7200)}")
            node("glance-air").assertTextContains("Air: poor")
            node("glance-event").assertTextContains("Tasting at the roastery · in ", substring = true)
            shot("glance-near")
        } finally {
            fetchForTests = null
            ui.adoptShellPermissionIdentity(android.Manifest.permission.WRITE_CALENDAR)
            cr.delete(asAdapter.buildUpon().appendPath(android.content.ContentUris.parseId(cal).toString()).build(), null, null)
            ui.dropShellPermissionIdentity()
        }
    }

    // a search that led out of home comes back as a chip under the search; a tap types it again; Clear forgets them all
    @Test fun recentSearchesComeBackAndClear() {
        openDrawer()
        assertEquals(0, rule.onAllNodesWithTag("drawer-recents", true).fetchSemanticsNodes().size)
        // typed, then home stopped with nothing opened (as when the screen goes off): not kept, it can be private
        node("drawer-search").performTextInput("half typed")
        rule.waitForIdle()
        scenario.moveToState(androidx.lifecycle.Lifecycle.State.CREATED)
        scenario.moveToState(androidx.lifecycle.Lifecycle.State.RESUMED)
        rule.waitForIdle()
        assertTrue("kept: ${Search.recents(ctx)}", Search.recents(ctx).isEmpty())
        openDrawer()
        node("drawer-search").performTextInput("settin")
        node("drawer-search").performImeAction()
        val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        d.wait(androidx.test.uiautomator.Until.hasObject(androidx.test.uiautomator.By.pkg("com.android.settings").depth(0)), 8000)
        d.pressBack()
        rule.waitUntil(8000) { rule.onAllNodesWithTag("home", true).fetchSemanticsNodes().isNotEmpty() }
        openDrawer()
        rule.waitUntil(5000) { rule.onAllNodes(hasText("settin") and hasAnyAncestor(hasTestTag("drawer-recents")), true).fetchSemanticsNodes().isNotEmpty() }
        rule.onNode(hasText("settin") and hasAnyAncestor(hasTestTag("drawer-recents")), true).performClick()
        rule.waitForIdle()
        node("drawer-search").assert(hasText("settin"))
        node("drawer-search").performTextClearance()
        node("recents-clear").performClick()
        rule.waitForIdle()
        assertEquals(0, rule.onAllNodesWithTag("drawer-recents", true).fetchSemanticsNodes().size)
        assertTrue(Search.recents(ctx).isEmpty())
    }

    // every app's glyph is kept on disk once made, so a reboot or a killed process opens the drawer full
    @Test fun glyphsAreKeptOnDisk() {
        relaunch() // home makes them
        // an app away and back while home is up gets its file again (memory still held it, and its file was pruned)
        val (fakes, _) = fakeKeys()
        away(fakes[7].componentName.packageName, true); away(fakes[7].componentName.packageName, false)
        val apps = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val n = apps.profiles.sumOf { apps.getActivityList(null, it).size }
        val dir = java.io.File(ctx.filesDir, "glyphs2")
        val until = System.currentTimeMillis() + 15000
        while ((dir.list { _, f -> f.endsWith(".png") }?.size ?: 0) < n && System.currentTimeMillis() < until) Thread.sleep(200)
        assertEquals(n, dir.list { _, f -> f.endsWith(".png") }?.size ?: 0)
    }

    // with a work profile (interact.sh makes one with Calendar), the drawer has Personal and Work tabs; Work lists
    // only the work apps, each with a briefcase, and pauses and unpauses them. Pausing is a home app's to ask: crema is
    // home for this row only (run on its own by tools/interact.sh)
    @Test fun workTabShowsWorkAppsAndPauses() {
        val u = Work.user(ctx)
        org.junit.Assume.assumeTrue("no work profile", u != null)
        val sh = InstrumentationRegistry.getInstrumentation().uiAutomation
        fun shell(c: String) = sh.executeShellCommand(c).close()
        fun waitFor(ok: () -> Boolean) { val until = System.currentTimeMillis() + 10000; while (!ok() && System.currentTimeMillis() < until) Thread.sleep(200) }
        shell("cmd package set-home-activity ${ctx.packageName}/.HomeActivity")
        try {
            openDrawer()
            // a fling left is the tabs' (before any hold): on to Work
            node("drawer-tabs").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.2f, durationMillis = 150) }
            rule.waitForIdle()
            node("work-pause").assertExists()
            val personalOnly = hasText("Acorn Notes") and hasAnyAncestor(hasTestTag("drawer-grid"))
            shot("work-tab")
            val placed = { rule.onAllNodes(personalOnly, true).fetchSemanticsNodes().count { it.layoutInfo.isPlaced } }
            assertEquals(0, placed())
            assertTrue("work apps wear the briefcase", rule.onAllNodes(hasTestTag("work-badge"), true).fetchSemanticsNodes().isNotEmpty())
            node("work-pause").performClick()
            waitFor { Work.paused(ctx, u!!) }
            assertTrue("paused", Work.paused(ctx, u!!))
            // the tab follows the profile's broadcast, which lands after the profile is paused (waitForIdle misses it)
            rule.waitUntil(10000) { rule.onAllNodesWithTag("work-paused", true).fetchSemanticsNodes().isNotEmpty() }
            node("work-paused").assertExists()
            shot("work-paused")
            node("work-resume").performClick()
            waitFor { !Work.paused(ctx, u) }
            assertTrue("unpaused", !Work.paused(ctx, u))
            // a fling right goes back to Personal
            node("drawer-tabs").performTouchInput { swipeRight(startX = left + width * 0.2f, endX = right * 0.8f, durationMillis = 150) }
            rule.waitForIdle()
            assertTrue("personal again", placed() > 0)
            // a hold, then a sideways drag, still carries the tile (the pager keeps still): it rides under the finger
            // and the drawer steps aside; let go on home, and it lands on the last app page (the layout is put back after)
            val pages = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("pages", null)
            val tile = rule.onAllNodes(personalOnly, true).onFirst()
            tile.performTouchInput { down(center); advanceEventTime(900); moveBy(Offset(-80f, 0f)); moveBy(Offset(-40f, 0f)) }
            rule.waitForIdle()
            node("carried").assertExists()
            tile.performTouchInput { up() }
            rule.waitForIdle()
            node("carried").assertDoesNotExist()
            ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("pages", pages).commit()
        } finally {
            if (Work.paused(ctx, u!!)) Work.pause(ctx, u, false)
            shell("cmd package set-home-activity com.google.android.apps.nexuslauncher/.NexusLauncherActivity")
        }
    }

    // hold an app, then move: it is carried; let go over a place and it lands there (DragDrop.kt)
    private fun carry(from: SemanticsNodeInteraction, to: String, shotName: String? = null, menu: String = "App info") {
        // a real hold: one performTouchInput sends its events together, so the hold is held until the app's menu says
        // it took (a just-booted phone's busy main thread can make that late)
        from.performTouchInput { down(center) }
        rule.waitUntil(5000) { rule.onAllNodes(hasText(menu), true).fetchSemanticsNodes().isNotEmpty() }
        from.performTouchInput { moveBy(Offset(0f, -40f)) }
        rule.waitForIdle()
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).waitForIdle() // the drawer and any keyboard gone
        val dst = node(to).fetchSemanticsNode().boundsInRoot.center // after the lift: the drawer has stepped aside by now
        val at = from.fetchSemanticsNode().positionInRoot
        from.performTouchInput { repeat(8) { moveTo(Offset(center.x + (dst.x - at.x - center.x) * (it + 1) / 8f, center.y - 40f + (dst.y - at.y - center.y + 40f) * (it + 1) / 8f)) } }
        rule.waitForIdle()
        if (shotName != null) shot(shotName)
        from.performTouchInput { up() }
        rule.waitForIdle()
    }

    // the dock as the Pixel's: five places; an app moves along it, comes in from the drawer to an empty place, goes
    // out to Remove, and one dropped on a full dock sends that place's app to the last app page, never off home
    @Test fun dockEditsAsThePixels() {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val dockBefore = prefs.getString("dock", null); val pagesBefore = prefs.getString("pages", null)
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val fakes = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName.startsWith("dev.crema.fake") }
            .sortedBy { it.label.toString().lowercase() }
        org.junit.Assume.assumeTrue("needs tools/fakeapps.sh", fakes.size >= 6)
        val k = fakes.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        fun dock() = prefs.getString("dock", "")!!.split("\n").filter { it.isNotEmpty() }
        fun relaunch(d: List<String>) { prefs.edit().putString("dock", d.joinToString("\n")).commit(); relaunch() }
        fun inDrawer(i: Int) = rule.onAllNodes(hasText(fakes[i].label.toString()) and hasAnyAncestor(hasTestTag("drawer-grid")), true).onFirst()
        try {
            relaunch(k.take(3))
            carry(node("dock-0"), "dock-2") // along the dock
            assertEquals(listOf(k[1], k[2], k[0]), dock())
            openDrawer()
            node("drawer-grid").performScrollToNode(hasText(fakes[3].label.toString())) // on screen, no keyboard to slide in under a hold
            rule.waitForIdle()
            carry(inDrawer(3), "dock-3", shotName = "dock-carry") // in from the drawer, to an empty place
            assertEquals(listOf(k[1], k[2], k[0], k[3]), dock())
            carry(node("dock-0"), "remove", shotName = "dock-remove") // out to Remove
            assertEquals(listOf(k[2], k[0], k[3]), dock())
            relaunch(k.take(5))
            openDrawer()
            node("drawer-grid").performScrollToNode(hasText(fakes[5].label.toString())) // on screen, no keyboard to slide in under a hold
            rule.waitForIdle()
            carry(inDrawer(5), "dock-1") // onto a full dock: the app there goes to the last app page
            assertEquals(listOf(k[0], k[5], k[2], k[3], k[4]), dock())
            assertTrue("pushed app kept on home", prefs.getString("pages", "")!!.replace("\\/", "/").contains(k[1])) // JSON escapes '/'
            shot("dock")
        } finally {
            prefs.edit().putString("dock", dockBefore).putString("pages", pagesBefore).commit()
        }
    }

    // every gesture answers with its feel (Haptics.kt): a switch, a letter on the scroller, a tab, a hold, the Remove
    // zone reached, a drop. Heard through Haptics.heard: named feels only
    @Test fun hapticsMarkEachGesture() {
        val heard = mutableListOf<String>()
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val dockBefore = prefs.getString("dock", null); val pagesBefore = prefs.getString("pages", null)
        Haptics.heard = heard
        try {
            // its own dock: the carry below takes its first app, whatever an earlier test left
            prefs.edit().putString("dock", fakeKeys().second.take(2).joinToString("\n")).commit()
            relaunch()
            homeMenu("Home settings")
            node("rotate").performClick(); rule.waitForIdle()
            node("rotate").performClick(); rule.waitForIdle()
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
            rule.waitForIdle()
            openDrawer()
            node("scroller").performTouchInput { down(Offset(centerX, height * 0.5f)); up() }
            rule.waitForIdle()
            if (Work.user(ctx) != null) {
                node("drawer-tabs").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.2f, durationMillis = 150) }
                rule.waitForIdle()
                node("drawer-tabs").performTouchInput { swipeRight(startX = left + width * 0.2f, endX = right * 0.8f, durationMillis = 150) }
                rule.waitForIdle()
            }
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
            rule.waitForIdle()
            carry(node("dock-0"), "remove")
            val want = listOf("toggle-on", "toggle-off", "letter", "hold", "remove", "drop") + if (Work.user(ctx) != null) listOf("tab") else emptyList()
            val got = synchronized(heard) { heard.toSet() }
            assertTrue("missing ${want - got}", got.containsAll(want))
        } finally {
            Haptics.heard = null
            prefs.edit().putString("dock", dockBefore).putString("pages", pagesBefore).putBoolean("rotate", false).commit()
        }
    }

    // page 1 with stock apps, the record shots: a full dock; a short curated row fits its glass and sits centred; a
    // full one fills the width
    @Test fun pageOneShortAndFullRows() {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val pinsBefore = prefs.getString("pins", null); val dockBefore = prefs.getString("dock", null)
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val mine = la.getActivityList(null, android.os.Process.myUserHandle())
        fun k(pkg: String) = mine.firstOrNull { it.componentName.packageName == pkg }?.let { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        val dock = listOf("com.google.android.dialer", "com.google.android.apps.messaging", "com.android.chrome", "com.google.android.GoogleCamera", "com.android.camera2", "com.google.android.apps.photos").mapNotNull(::k)
        val row = listOf("com.google.android.apps.maps", "com.google.android.gm", "com.google.android.calendar", "com.google.android.youtube", "com.google.android.deskclock").mapNotNull(::k)
        fun relaunch(pins: List<String>) {
            prefs.edit().putString("pins", pins.joinToString("\n")).putString("dock", dock.joinToString("\n")).commit()
            relaunch()
        }
        try {
            relaunch(row.takeLast(2))
            val glass = node("curated").fetchSemanticsNode().boundsInRoot
            val screen = node("home").fetchSemanticsNode().boundsInRoot
            assertTrue("short row fits its apps", glass.width < screen.width * 0.6f)
            assertEquals("short row centred", screen.center.x, glass.center.x, 4f)
            shot("home-short")
            relaunch(row)
            shot("home-full")
        } finally {
            prefs.edit().putString("pins", pinsBefore).putString("dock", dockBefore).commit()
        }
    }

    // a carry let go on the left edge of a place, not its middle: a move, not a folder
    private fun carryToEdge(from: SemanticsNodeInteraction, to: String) {
        from.performTouchInput { down(center) }
        rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
        from.performTouchInput { moveBy(Offset(0f, -40f)) }
        rule.waitForIdle()
        val r = node(to).fetchSemanticsNode().boundsInRoot
        val dst = Offset(r.left + r.width * 0.08f, r.center.y)
        val at = from.fetchSemanticsNode().positionInRoot
        from.performTouchInput { repeat(8) { moveTo(Offset(center.x + (dst.x - at.x - center.x) * (it + 1) / 8f, center.y - 40f + (dst.y - at.y - center.y + 40f) * (it + 1) / 8f)) }; up() }
        rule.waitForIdle()
    }

    // a real hold on a tile until its menu shows, then let go: the menu stays (performTouchInput's longClick sends its
    // events together, so no time would pass for the hold)
    private fun hold(n: SemanticsNodeInteraction) {
        n.performTouchInput { down(center) }
        rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
        n.performTouchInput { up() }
        rule.waitForIdle()
    }

    // the folder's name field: its keyboard goes when the folder does, by a tap outside or an app lifted in it;
    // with an app carried past its edge the folder is hidden, and so is the wallpaper's blur, as from the drawer
    @Test fun aFolderTakesItsKeyboardAndBlurWhenItGoes() {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val pinsBefore = prefs.getString("pins", null); val pagesBefore = prefs.getString("pages", null)
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val mine = la.getActivityList(null, android.os.Process.myUserHandle())
        fun k(pkg: String) = mine.first { it.componentName.packageName == pkg }.let { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        fun ime() = android.os.ParcelFileDescriptor.AutoCloseInputStream(InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand("dumpsys input_method")).bufferedReader().use { it.readText() }.contains("mInputShown=true")
        fun typing() {
            rule.onNode(hasTestTag("folder-tile") and hasAnyAncestor(hasTestTag("grid:0")), true).performClick()
            rule.waitForIdle()
            node("folder-name").performClick()
            rule.waitUntil(5000) { ime() }
        }
        fun gone(way: String) = try { rule.waitUntil(3000) { !ime() } } catch (e: Throwable) { throw AssertionError("the keyboard stayed after: $way", e) }
        try {
            prefs.edit().putString("pins", listOf(Folder("", listOf(k("com.google.android.apps.maps"), k("com.google.android.gm"), k("com.google.android.calendar"))).entry(), k("com.google.android.youtube")).joinToString("\n")).remove("pages").commit()
            relaunch()
            typing(); node("home").performTouchInput { click(Offset(width / 2f, 40f)) }; rule.waitForIdle(); gone("a tap outside")
            typing()
            val cal = rule.onNode(hasText("Calendar") and hasAnyAncestor(hasTestTag("folder")), true)
            cal.performTouchInput { down(center) }
            rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
            val calTop = cal.fetchSemanticsNode().positionInRoot.y
            cal.performTouchInput { moveBy(Offset(0f, -40f)); moveTo(Offset(center.x, 40f - calTop)) } // past the folder's top edge
            rule.waitForIdle()
            try {
                gone("an app carried out")
                if (ctx.getSystemService(android.view.WindowManager::class.java).isCrossWindowBlurEnabled)
                    try { rule.waitUntil(3000) { !blurs() } } catch (e: Throwable) { throw AssertionError("the wallpaper stayed blurred behind a lifted app", e) }
            } finally { cal.performTouchInput { up() }; rule.waitForIdle() }
        } finally {
            prefs.edit().putString("pins", pinsBefore).putString("pages", pagesBefore).commit()
        }
    }

    // folders as the Pixel's: open, rename with the keyboard, take an app out from its menu, back closes; an app dropped
    // on the middle of another makes a folder of the two, on the edge of a place it moves there
    // home's layout, as the user keeps it (the audit, 2026-12-22): a menu on an app page acts on that page, never on
    // page 1; carrying one copy of an app leaves its other copies; an app let go on a shortcut moves, no folder
    // group B 15: a dot belongs to the app in that profile only, and a folder wears one when an app inside has one
    @Test fun dotsFollowTheProfileAndShowOnFolders() = keepingLayout {
        val (fakes, keys) = fakeKeys()
        layout(listOf(keys[0], Folder("", listOf(keys[1], keys[2])).entry()), emptyList())
        val me = android.os.Process.myUserHandle()
        fun dots(set: Set<String>): Int { Dots.apps.value = set; rule.waitForIdle(); return rule.onAllNodes(hasTestTag("dot") and !hasAnyAncestor(hasTestTag("drawer")), true).fetchSemanticsNodes().size } // home's (the shut drawer is composed too)
        try {
            assertEquals("the same app in another profile", 0, dots(setOf(Dots.key(fakes[0].componentName.packageName, android.os.UserHandle.getUserHandleForUid(100_000 * (me.hashCode() + 10) + 10_000)))))
            assertEquals("the app's own", 1, dots(setOf(Dots.key(fakes[0].componentName.packageName, me))))
            assertEquals("an app inside the folder", 1, dots(setOf(Dots.key(fakes[2].componentName.packageName, me))))
            assertEquals("the dot is the folder's", 1, rule.onAllNodes(hasTestTag("dot") and hasAnyAncestor(hasTestTag("folder-tile")), true).fetchSemanticsNodes().size)
        } finally { Dots.apps.value = emptySet() }
    }

    private fun fakeKeys(): Pair<List<android.content.pm.LauncherActivityInfo>, List<String>> {
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val fakes = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName.startsWith("dev.crema.fake") }
            .sortedBy { it.label.toString().lowercase() }
        org.junit.Assume.assumeTrue("needs tools/fakeapps.sh", fakes.size >= 6)
        return fakes to fakes.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
    }
    private fun layout(pins: List<String>, pages: List<List<String>>) {
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putString("pins", pins.joinToString("\n"))
            .putString("pages", org.json.JSONArray(pages.map { org.json.JSONArray(it) }).toString()).commit()
        appPagesState.value = null // the app pages are kept for the process: read them again
        relaunch()
    }
    private fun pins() = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("pins", "")!!.split("\n").filter { it.isNotEmpty() }
    private fun pages() = org.json.JSONArray(ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("pages", "[]")).let { a ->
        (0 until a.length()).map { i -> a.getJSONArray(i).let { l -> (0 until l.length()).map { l.getString(it) } } } }
    private fun toPage(n: Int) { repeat(n) { node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }; rule.waitForIdle() } }
    private fun menu(n: SemanticsNodeInteraction, item: String) { hold(n); rule.onNode(hasText(item), true).performClick(); rule.waitForIdle() }
    private fun <T> keepingLayout(body: () -> T): T {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val pinsBefore = prefs.getString("pins", null); val pagesBefore = prefs.getString("pages", null); val dockBefore = prefs.getString("dock", null)
        try { return body() } finally { prefs.edit().putString("pins", pinsBefore).putString("pages", pagesBefore).putString("dock", dockBefore).commit() }
    }

    @Test fun anAppPagesMenusActOnThatPage() = keepingLayout {
        val (fakes, k) = fakeKeys()
        fun inFolder(i: Int) = rule.onNode(hasText(fakes[i].label.toString()) and hasAnyAncestor(hasTestTag("folder")), true)
        fun openAt(cell: String) { rule.onNode(hasTestTag("folder-tile") and hasAnyAncestor(hasTestTag(cell)), true).performClick(); rule.waitForIdle() }
        layout(listOf(k[0]), listOf(listOf(k[1], Folder("", listOf(k[2], k[3])).entry())))
        toPage(1)
        menu(rule.onNode(hasText(fakes[1].label.toString()) and hasAnyAncestor(hasTestTag("cell:0:0")), true), "New folder")
        assertEquals("New folder: page 1 untouched", listOf(k[0]), pins())
        assertEquals("New folder: in its place", Folder("", listOf(k[1])).entry(), pages()[0][0])
        openAt("cell:0:1")
        node("folder-name").performTextReplacement("Mail"); node("folder-name").performImeAction(); rule.waitForIdle()
        assertEquals("renamed where it is", "Mail", Folder.of(pages()[0][1])?.name)
        menu(inFolder(2), "Remove from home")
        assertEquals("removed from the folder; the one left stands alone", k[3], pages()[0][1])
        if (rule.onAllNodesWithTag("folder").fetchSemanticsNodes().isNotEmpty()) { UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); rule.waitForIdle() }
        openAt("cell:0:0")
        menu(inFolder(1), "Take out of folder")
        assertEquals("taken out where the folder was", k[1], pages()[0][0])
        menu(rule.onNode(hasText(fakes[3].label.toString()) and hasAnyAncestor(hasTestTag("cell:0:1")), true), "Remove from home")
        assertEquals("Remove from home: off this page", listOf(k[1]), pages()[0])
        assertEquals("Remove from home: page 1 untouched", listOf(k[0]), pins())
    }

    @Test fun carryingOneCopyLeavesTheOthers() = keepingLayout {
        val (fakes, k) = fakeKeys()
        layout(listOf(k[0]), listOf(listOf(k[1], k[2])))
        openDrawer()
        node("drawer-grid").performScrollToNode(hasText(fakes[1].label.toString())); rule.waitForIdle()
        carryToEdge(rule.onAllNodes(hasText(fakes[1].label.toString()) and hasAnyAncestor(hasTestTag("drawer-grid")), true).onFirst(), "grid:0") // its place, not a folder
        assertEquals("from the drawer onto page 1", listOf(k[1], k[0]), pins())
        assertEquals("its copy on page 2 stays", listOf(k[1], k[2]), pages()[0])
        carryToEdge(rule.onNode(hasText(fakes[1].label.toString()) and hasAnyAncestor(hasTestTag("grid:0")), true), "grid:1")
        assertEquals("moved along page 1", listOf(k[0], k[1]), pins())
        assertEquals("page 2 still as it was", listOf(k[1], k[2]), pages()[0])
    }

    // Uninstall in an app's menu asks the system, which shows its dialog (without REQUEST_DELETE_PACKAGES it closes
    // it at once); Cancel keeps the app. Only a fake app from tools/fakeapps.sh
    @Test fun uninstallShowsTheSystemsDialog() {
        val (fakes, _) = fakeKeys()
        val dev = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        openDrawer()
        node("drawer-grid").performScrollToNode(hasText(fakes[4].label.toString())); rule.waitForIdle()
        menu(rule.onAllNodes(hasText(fakes[4].label.toString()) and hasAnyAncestor(hasTestTag("drawer-grid")), true).onFirst(), "Uninstall")
        val asked = dev.wait(androidx.test.uiautomator.Until.hasObject(androidx.test.uiautomator.By.pkg(java.util.regex.Pattern.compile(".*packageinstaller.*"))), 5000)
        val cancel = dev.findObject(androidx.test.uiautomator.By.text(java.util.regex.Pattern.compile("(?i)cancel")))
        cancel?.click(); dev.waitForIdle()
        assertTrue("the system's uninstall dialog showed", asked == true)
        assertTrue("Cancel keeps the app", ctx.packageManager.getLaunchIntentForPackage(fakes[4].componentName.packageName) != null)
    }

    private fun away(pkg: String, gone: Boolean) {
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).executeShellCommand("pm ${if (gone) "disable-user --user 0" else "enable"} $pkg")
        Thread.sleep(2000); rule.waitForIdle() // home hears of it and reloads its apps
    }

    // an app that is away (disabled, a paused profile) keeps its dock place through a drop; one in a folder that comes
    // back is not added again at the end
    @Test fun anAppAwayKeepsItsPlace() = keepingLayout {
        val (fakes, k) = fakeKeys()
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        fun dock() = prefs.getString("dock", "")!!.split("\n").filter { it.isNotEmpty() }
        try {
            prefs.edit().putString("dock", listOf(k[0], k[5], k[1]).joinToString("\n")).commit()
            layout(emptyList(), listOf(listOf(Folder("", listOf(k[2], k[3])).entry())))
            away(fakes[5].componentName.packageName, true)
            carry(node("dock-0"), "dock-1")
            assertTrue("the away app keeps its dock place: ${dock()}", k[5] in dock())
            away(fakes[2].componentName.packageName, true); away(fakes[2].componentName.packageName, false)
            assertEquals("back, and not added twice: ${pages()}", 1, pages().flatten().flatMap { Folder.of(it)?.keys ?: listOf(it) }.count { it == k[2] })
        } finally { away(fakes[5].componentName.packageName, false); away(fakes[2].componentName.packageName, false) }
    }

    // a page that holds only a widget stays; a page before it that goes takes the widget's page along
    @Test fun aPageWithOnlyAWidgetStays() = keepingLayout {
        val (fakes, k) = fakeKeys()
        Widgets.init(ctx)
        val mgr = android.appwidget.AppWidgetManager.getInstance(ctx)
        val info = mgr.getInstalledProvidersForProfile(null).first { it.configure == null }
        val id = Widgets.host.allocateAppWidgetId()
        try {
            assertTrue("bound", mgr.bindAppWidgetIdIfAllowed(id, info.provider))
            Widgets.save(ctx, listOf(Widgets.Spec(id, 1, 2, 2)))
            layout(emptyList(), listOf(listOf(k[1]), listOf(k[2])))
            toPage(2)
            menu(rule.onNode(hasText(fakes[2].label.toString()) and hasAnyAncestor(hasTestTag("cell:1:0")), true), "Remove from home")
            assertEquals("the widget's page stays", 2, pages().size)
            node("widget-$id").assertIsDisplayed() // still on its page
            node("pager").performTouchInput { swipeRight(startX = left + width * 0.15f, endX = right * 0.8f) }; rule.waitForIdle()
            menu(rule.onNode(hasText(fakes[1].label.toString()) and hasAnyAncestor(hasTestTag("cell:0:0")), true), "Remove from home")
            assertEquals("an empty page before it goes", 1, pages().size)
            assertEquals("the widget's page follows", 0, Widgets.specs(ctx).first { it.id == id }.page)
        } finally { Widgets.remove(ctx, id) }
    }

    // a full last page (4 across, 6 down) takes no more: a new app starts a page
    @Test fun aFullLastPageStartsANewOne() = keepingLayout {
        val (fakes, k) = fakeKeys()
        org.junit.Assume.assumeTrue(fakes.size > 30)
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putInt("columns", 4).commit()
        layout(emptyList(), listOf(k.take(24)))
        try {
            away(fakes[30].componentName.packageName, true); away(fakes[30].componentName.packageName, false) // back: a new app to home
            assertEquals("the full page keeps 24: ${pages().map { it.size }}", 24, pages()[0].size)
            assertEquals("the new app on a new page", listOf(k[30]), pages().last())
        } finally { away(fakes[30].componentName.packageName, false) }
    }

    // an app installed, removed or changed while one is carried: the carry goes on and its drop lands (the app list
    // reloads with new objects, and the tile's gesture, keyed on its app, started over and left the carry stuck)
    @Test fun aCarryOutlivesAnAppChange() = keepingLayout {
        val (fakes, k) = fakeKeys()
        layout(listOf(k[0], k[1]), emptyList())
        val tile = rule.onNode(hasText(fakes[0].label.toString()) and hasAnyAncestor(hasTestTag("grid:0")), true)
        try {
            tile.performTouchInput { down(center) }
            rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
            tile.performTouchInput { moveBy(Offset(0f, -60f)) }
            rule.waitForIdle()
            node("remove").assertExists() // carrying
            away(fakes[6].componentName.packageName, true) // another app changes under the carry
            runCatching { tile.performTouchInput { moveBy(Offset(0f, -20f)); up() } }
            rule.waitForIdle()
            assertTrue("the carry ended with the finger", rule.onAllNodesWithTag("remove").fetchSemanticsNodes().isEmpty())
        } finally { away(fakes[6].componentName.packageName, false) }
    }

    // the same app on two app pages: a carry takes the copy under the finger, not the first one
    @Test fun aCarryTakesTheCopyUnderTheFinger() = keepingLayout {
        val (fakes, k) = fakeKeys()
        layout(emptyList(), listOf(listOf(k[1], k[2]), listOf(k[1], k[3])))
        toPage(2)
        carryToEdge(rule.onNode(hasText(fakes[1].label.toString()) and hasAnyAncestor(hasTestTag("cell:1:0")), true), "cell:1:1")
        assertEquals("the other page's copy stays: ${pages()}", listOf(k[1], k[2]), pages()[0])
        assertEquals("one copy on this page: ${pages()}", 1, pages()[1].count { it == k[1] })
    }

    // a home the system recreates (each look's new colours and wallpaper do) is let go: old ones were kept alive by
    // Icons' PackageManager, LauncherApps' callback and the looks' lazy fonts, each taken from the Activity (heap dumps, 2026-12-22)
    @Test fun aRecreatedHomeIsLetGo() {
        val homes = java.util.Collections.synchronizedList(mutableListOf<java.lang.ref.WeakReference<android.app.Activity>>())
        val app = ctx.applicationContext as android.app.Application
        val cb = object : android.app.Application.ActivityLifecycleCallbacks {
            override fun onActivityCreated(a: android.app.Activity, b: android.os.Bundle?) { if (a is HomeActivity) homes.add(java.lang.ref.WeakReference(a)) }
            override fun onActivityStarted(a: android.app.Activity) {}; override fun onActivityResumed(a: android.app.Activity) {}
            override fun onActivityPaused(a: android.app.Activity) {}; override fun onActivityStopped(a: android.app.Activity) {}
            override fun onActivitySaveInstanceState(a: android.app.Activity, b: android.os.Bundle) {}; override fun onActivityDestroyed(a: android.app.Activity) {}
        }
        app.registerActivityLifecycleCallbacks(cb)
        try {
            Looks.cache = null // made again by a home this test watches (the looks live for the process)
            relaunch()
            repeat(3) { scenario.recreate(); rule.waitForIdle() }
            fun kept() = homes.mapNotNull { it.get() }.count { it.isDestroyed }
            val until = System.currentTimeMillis() + 20000
            while (kept() > 0 && System.currentTimeMillis() < until) { Runtime.getRuntime().gc(); System.runFinalization(); Thread.sleep(500) }
            assertEquals("destroyed homes still held", 0, kept())
        } finally { app.unregisterActivityLifecycleCallbacks(cb) }
    }

    @Test fun anAppLetGoOnAShortcutMovesThere() = keepingLayout {
        val (fakes, k) = fakeKeys()
        val dev = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        val sm = ctx.getSystemService(android.content.pm.ShortcutManager::class.java)
        val dot = android.graphics.Bitmap.createBitmap(96, 96, android.graphics.Bitmap.Config.ARGB_8888)
        val sc = android.content.pm.ShortcutInfo.Builder(ctx, "test-onto").setShortLabel("Onto").setIcon(android.graphics.drawable.Icon.createWithBitmap(dot))
            .setIntent(android.content.Intent(ctx, HomeActivity::class.java).setAction(android.content.Intent.ACTION_VIEW)).build()
        try {
            dev.executeShellCommand("cmd package set-home-activity dev.crema.launcher/.HomeActivity") // only the default home may pin
            relaunch()
            assertTrue(sm.requestPinShortcut(sc, null))
            rule.waitUntil(5000) { runCatching { rule.onAllNodesWithTag("confirm-pin", true).fetchSemanticsNodes().isNotEmpty() }.getOrDefault(false) } // the confirm window opening: a moment with no compose root
            rule.onNodeWithText("Add to home").performClick()
            rule.waitUntil(5000) { pages().flatten().any { "test-onto" in it } }
            val e = pages().flatten().first { "test-onto" in it }
            layout(listOf(k[0]), listOf(listOf(e, k[1])))
            toPage(1)
            carry(rule.onNode(hasText(fakes[1].label.toString()) and hasAnyAncestor(hasTestTag("cell:0:1")), true), "cell:0:0") // onto its middle
            assertTrue("no folder made of a shortcut: ${pages()}", pages().flatten().none { Folder.of(it) != null })
            assertEquals("the app moved to the shortcut's place", listOf(k[1], e), pages()[0])
        } finally {
            sm.disableShortcuts(listOf("test-onto"))
            dev.executeShellCommand("cmd package set-home-activity com.google.android.apps.nexuslauncher/.NexusLauncherActivity")
        }
    }

    // pinned shortcuts, as on the Pixel: one an app asks to pin (the confirm sheet, Add to home), one held in an app's
    // menu; both land on the last page with their app's badge; Remove gives the pin back to the system
    @Test fun pinnedShortcutsConfirmAndFromTheMenu() {
        val dev = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val pagesBefore = prefs.getString("pages", null); val pinsBefore = prefs.getString("pins", null)
        val sm = ctx.getSystemService(android.content.pm.ShortcutManager::class.java)
        val dot = android.graphics.Bitmap.createBitmap(96, 96, android.graphics.Bitmap.Config.ARGB_8888).also {
            android.graphics.Canvas(it).drawCircle(48f, 48f, 36f, android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { color = android.graphics.Color.WHITE }) }
        fun sc(id: String, label: String) = android.content.pm.ShortcutInfo.Builder(ctx, id).setShortLabel(label)
            .setIcon(android.graphics.drawable.Icon.createWithBitmap(dot))
            .setIntent(android.content.Intent(ctx, HomeActivity::class.java).setAction(android.content.Intent.ACTION_VIEW)).build()
        fun pages() = prefs.getString("pages", "")!!
        try {
            dev.executeShellCommand("cmd package set-home-activity dev.crema.launcher/.HomeActivity") // only the default home may pin
            sm.setDynamicShortcuts(listOf(sc("test-menu", "From menu")))
            relaunch()
            // asked by an app: the confirm sheet, then Add to home
            assertTrue(sm.requestPinShortcut(sc("test-ask", "Asked"), null))
            // home pauses before the confirm window resumes: between the two no activity is resumed, so the rule finds
            // no compose root and throws (twice after a cold boot, where that gap is longest); that moment is not a failure
            rule.waitUntil(5000) { runCatching { rule.onAllNodesWithTag("confirm-pin", true).fetchSemanticsNodes().isNotEmpty() }.getOrDefault(false) }
            shot("shortcut-confirm")
            rule.onNodeWithText("Add to home").performClick()
            rule.waitUntil(5000) { pages().contains("test-ask") }
            // held in crema's own menu (the drawer's crema tile)
            openDrawer()
            val tile = rule.onNode(hasText("crema") and hasAnyAncestor(hasTestTag("drawer-grid")), true)
            tile.performTouchInput { down(center) }
            rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
            tile.performTouchInput { up() }
            node("shortcut-test-menu").performTouchInput { down(center) }
            rule.mainClock.advanceTimeBy(1000) // the hold, on compose's clock (a real sleep would not move it)
            runCatching { node("shortcut-test-menu").performTouchInput { up() } } // the pin closed the menu under the finger
            dev.pressBack(); rule.waitForIdle()
            rule.waitUntil(5000) { pages().contains("test-menu") }
            // both on the last page, each with its app's badge
            node("pager").performTouchInput { repeat(14) { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) } } // to the last page
            rule.waitForIdle()
            rule.onNodeWithText("Asked", useUnmergedTree = true).assertExists()
            rule.onNodeWithText("From menu", useUnmergedTree = true).assertExists()
            assertTrue(rule.onAllNodesWithTag("shortcut-badge", true).fetchSemanticsNodes().size >= 2)
            shot("shortcuts")
            // Remove from home: off the page, and the system's pin goes with it
            val asked = rule.onNode(hasText("Asked") and hasAnyAncestor(hasTestTag("pager")), true) // crema's own menu lists it too
            asked.performTouchInput { down(center) }
            rule.waitUntil(5000) { rule.onAllNodes(hasText("Remove from home"), true).fetchSemanticsNodes().isNotEmpty() }
            asked.performTouchInput { up() }
            rule.onNode(hasText("Remove from home"), true).performClick()
            rule.waitUntil(5000) { !pages().contains("test-ask") }
            rule.waitUntil(5000) { sm.pinnedShortcuts.none { it.id == "test-ask" } }
        } finally {
            sm.removeAllDynamicShortcuts()
            prefs.edit().putString("pages", pagesBefore).putString("pins", pinsBefore).commit()
            dev.executeShellCommand("cmd package set-home-activity com.google.android.apps.nexuslauncher/.NexusLauncherActivity")
        }
    }

    // a folder carries as an app does (a hold alone shows its menu); an app carried out of an open folder closes it, and
    // the one app left stands alone in the folder's place, as on the Pixel
    @Test fun foldersCarryAndAppsLeaveThem() {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val pinsBefore = prefs.getString("pins", null); val pagesBefore = prefs.getString("pages", null)
        val mine = ctx.getSystemService(android.content.pm.LauncherApps::class.java).getActivityList(null, android.os.Process.myUserHandle())
        fun k(pkg: String) = mine.first { it.componentName.packageName == pkg }.let { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        val maps = k("com.google.android.apps.maps"); val gmail = k("com.google.android.gm"); val cal = k("com.google.android.calendar"); val yt = k("com.google.android.youtube")
        fun pins() = prefs.getString("pins", "")!!.split("\n").filter { it.isNotEmpty() }
        fun tile(place: String) = rule.onNode(hasTestTag("folder-tile") and hasAnyAncestor(hasTestTag(place)), true)
        try {
            prefs.edit().putString("pins", listOf(Folder("", listOf(maps, gmail)).entry(), yt, cal).joinToString("\n")).remove("pages").commit()
            relaunch()
            // a hold alone: the folder's menu
            tile("grid:0").performTouchInput { down(center) }
            rule.waitUntil(5000) { rule.onAllNodes(hasText("Remove from home"), true).fetchSemanticsNodes().isNotEmpty() }
            tile("grid:0").performTouchInput { up() }
            rule.onNode(hasText("Open"), true).assertExists()
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
            rule.waitForIdle()
            // carried onto Calendar's middle: the folder takes its place (folders don't nest)
            carry(tile("grid:0"), "grid:2", menu = "Remove from home")
            assertEquals(listOf(yt, cal), pins().take(2))
            assertEquals(listOf(maps, gmail), Folder.of(pins()[2])!!.keys)
            // Gmail out of the open folder onto YouTube: a new folder of the two; Maps alone takes the old folder's place
            tile("grid:2").performClick()
            rule.waitForIdle()
            carry(rule.onNode(hasText("Gmail") and hasAnyAncestor(hasTestTag("folder")), true), "grid:0", shotName = "folder-carry")
            node("folder").assertDoesNotExist()
            assertEquals(3, pins().size)
            assertEquals(listOf(yt, gmail), Folder.of(pins()[0])!!.keys)
            assertEquals(cal, pins()[1]); assertEquals(maps, pins()[2])
            shot("folder-left")
        } finally {
            prefs.edit().putString("pins", pinsBefore).putString("pages", pagesBefore).commit()
        }
    }

    // an app carried inside its open folder takes the place of the one it is let go on, the rest shifting along, and the
    // folder stays open (as on the Pixel)
    @Test fun anAppMovesInsideItsFolder() {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val pinsBefore = prefs.getString("pins", null); val pagesBefore = prefs.getString("pages", null)
        val mine = ctx.getSystemService(android.content.pm.LauncherApps::class.java).getActivityList(null, android.os.Process.myUserHandle())
        fun k(pkg: String) = mine.first { it.componentName.packageName == pkg }.let { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        val maps = k("com.google.android.apps.maps"); val gmail = k("com.google.android.gm"); val cal = k("com.google.android.calendar"); val yt = k("com.google.android.youtube")
        fun pins() = prefs.getString("pins", "")!!.split("\n").filter { it.isNotEmpty() }
        fun inFolder(label: String) = rule.onNode(hasText(label) and hasAnyAncestor(hasTestTag("folder")), true)
        try {
            prefs.edit().putString("pins", Folder("", listOf(maps, gmail, cal, yt)).entry()).remove("pages").commit()
            relaunch()
            rule.onNode(hasTestTag("folder-tile") and hasAnyAncestor(hasTestTag("grid:0")), true).performClick()
            rule.waitForIdle()
            val from = inFolder("Gmail")
            from.performTouchInput { down(center) }
            rule.waitUntil(5000) { rule.onAllNodes(hasText("Take out of folder"), true).fetchSemanticsNodes().isNotEmpty() }
            from.performTouchInput { moveBy(Offset(0f, -40f)) }
            rule.waitForIdle()
            val dst = inFolder("YouTube").fetchSemanticsNode().boundsInRoot.center
            val at = from.fetchSemanticsNode().boundsInRoot.center
            from.performTouchInput { repeat(8) { moveTo(Offset(center.x + (dst.x - at.x) * (it + 1) / 8f, center.y - 40f + 40f * (it + 1) / 8f)) } }
            rule.waitForIdle()
            node("folder").assertExists() // still open while the app is over it
            from.performTouchInput { up() }
            rule.waitForIdle()
            assertEquals(listOf(maps, cal, yt, gmail), Folder.of(pins().single())!!.keys)
            node("folder").assertExists()
            shot("folder-reordered")
        } finally {
            prefs.edit().putString("pins", pinsBefore).putString("pages", pagesBefore).commit()
        }
    }

    @Test fun foldersOpenRenameTakeOutAndMerge() {
        val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
        val pinsBefore = prefs.getString("pins", null); val pagesBefore = prefs.getString("pages", null)
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val mine = la.getActivityList(null, android.os.Process.myUserHandle())
        fun k(pkg: String) = mine.first { it.componentName.packageName == pkg }.let { it.componentName.flattenToString() + "#" + it.user.hashCode() }
        val maps = k("com.google.android.apps.maps"); val gmail = k("com.google.android.gm"); val cal = k("com.google.android.calendar"); val yt = k("com.google.android.youtube")
        fun pins() = prefs.getString("pins", "")!!.split("\n").filter { it.isNotEmpty() }
        try {
            // the app pages rebuilt from scratch: a folder left on one by an earlier run would be a second "folder-tile"
            prefs.edit().putString("pins", listOf(Folder("", listOf(maps, gmail, cal)).entry(), yt).joinToString("\n")).remove("pages").commit()
            relaunch()
            rule.onNode(hasTestTag("folder-tile") and hasAnyAncestor(hasTestTag("grid:0")), true).performClick()
            rule.waitForIdle()
            node("folder").assertExists()
            node("folder-name").performTextReplacement("Daily")
            node("folder-name").performImeAction() // Done: the keyboard goes
            rule.waitForIdle()
            assertEquals("Daily", Folder.of(pins()[0])!!.name)
            shot("folder-open")
            hold(rule.onNode(hasText("Calendar") and hasAnyAncestor(hasTestTag("folder")), true))
            rule.onNode(hasText("Take out of folder"), true).performClick()
            rule.waitForIdle()
            assertEquals(listOf(maps, gmail), Folder.of(pins()[0])!!.keys)
            assertTrue("taken out onto home", cal in pins())
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack()
            rule.waitForIdle()
            node("folder").assertDoesNotExist()
            node("home").assertExists()
            // pins now: the folder, Calendar, YouTube. Calendar on the folder's edge: a move, the folder keeps its two
            carryToEdge(node("grid:${pins().indexOf(cal)}"), "grid:0")
            assertEquals(cal, pins()[0])
            assertEquals(3, pins().size)
            assertEquals(listOf(maps, gmail), Folder.of(pins()[1])!!.keys)
            // Calendar onto YouTube's middle: a new folder of the two
            carry(node("grid:0"), "grid:${pins().indexOf(yt)}")
            val merged = pins().mapNotNull { Folder.of(it) }.firstOrNull { cal in it.keys && yt in it.keys }
            assertTrue("a folder of the two", merged != null)
            assertEquals(2, pins().size)
            shot("folders")
        } finally {
            prefs.edit().putString("pins", pinsBefore).putString("pages", pagesBefore).commit()
        }
    }

    // hold the right edge and slide: a letter bubble follows the finger and the list jumps letter by letter
    // (interact.sh installs ~80 fake apps first, so the drawer runs several screens long like a real phone's)
    @Test fun fastScrollerJumpsByLetter() {
        val apps = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val labels = apps.getActivityList(null, android.os.Process.myUserHandle()).map { it.label.toString() }.sortedBy { it.lowercase() } // the Personal tab
        val secs = sections(labels)
        fun yOf(letter: String) = (secs.indexOfFirst { it.first == letter } + 0.5f) / secs.size
        fun shownInGrid(label: String) =
            rule.onAllNodes(hasText(label) and hasAnyAncestor(hasTestTag("drawer-grid")), true).fetchSemanticsNodes().isNotEmpty()
        openDrawer()
        shot("scroller-idle")
        node("scroller").performTouchInput { down(Offset(centerX, height * yOf("M"))) }
        rule.waitForIdle()
        node("scroller-letter").assertExists()
        assertTrue("jumped to M", shownInGrid(labels.first { it.startsWith("M") }))
        shot("scroller-held")
        node("scroller").performTouchInput { moveTo(Offset(centerX, height * yOf("S"))) }
        rule.waitForIdle()
        val firstS = labels.first { it.startsWith("S") }
        assertTrue("jumped to S", shownInGrid(firstS) && !shownInGrid(labels.first()))
        node("scroller").performTouchInput { up() }
        rule.waitForIdle()
        node("scroller-letter").assertDoesNotExist()
        node("drawer").assertExists() // the edge's drag stays the scroller's: the drawer doesn't close
        shot("scroller-after")
    }

    // the glance's lines open their app, and a hold on one is still home's menu (needs the emulator's Calendar and Clock)
    @Test fun theGlanceOpensWhatItShows() {
        val d = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        fun sh(c: String) = d.executeShellCommand(c)
        fun away(pkg: String) {
            // its activity, not its window: without an account, Google's sign-in covers the emulator's Calendar at once
            rule.waitUntil(8000) { sh("dumpsys activity activities").contains(Regex("ActivityRecord\\{[^}]* $pkg/")) }
            sh("am force-stop $pkg"); relaunch()
        }
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("glanceAsked", true).commit()
        // no old activity may pass; before the alarm is set, as a force-stop deletes it
        sh("am force-stop com.google.android.deskclock"); sh("am force-stop com.google.android.calendar")
        // 23 hours ahead: within the glance's day, and it never rings during the suite
        val at = java.time.LocalTime.now().minusHours(1)
        sh("am start -a android.intent.action.SET_ALARM --ei android.intent.extra.alarm.HOUR ${at.hour} --ei android.intent.extra.alarm.MINUTES ${at.minute} --es android.intent.extra.alarm.MESSAGE cremaglance --ez android.intent.extra.alarm.SKIP_UI true")
        try {
            val am = ctx.getSystemService(android.app.AlarmManager::class.java)
            rule.waitUntil(8000) { am.nextAlarmClock != null }
            relaunch()
            node("glance-alarm").assertTextContains("%02d:%02d".format(at.hour, at.minute), substring = true)
            shot("glance-alarm")
            node("glance-date").performTouchInput { longClick() }
            rule.waitUntil(3000) { rule.onAllNodesWithText("Looks").fetchSemanticsNodes().isNotEmpty() }
            d.pressBack(); rule.waitForIdle()
            node("glance-alarm").performClick(); away("com.google.android.deskclock")
            node("glance-date").performClick(); away("com.google.android.calendar")
        } finally {
            sh("am start -a android.intent.action.DISMISS_ALARM --es android.intent.extra.alarm.SEARCH_MODE android.label --es android.intent.extra.alarm.MESSAGE cremaglance")
            // the clock app shows itself for that, seconds late on a slow machine: over home in the next test
            runCatching { rule.waitUntil(8000) { ctx.getSystemService(android.app.AlarmManager::class.java).nextAlarmClock == null } }
            sh("am force-stop com.google.android.deskclock")
        }
    }

    // run on its own by tools/interact.sh: the system's recolour arrives seconds later and would land in the next test
    @Test fun pickerWorksAfterAWallpaperRecolour() {
        ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).edit().putBoolean("wallFollows", true).commit()
        for (id in listOf("lavender", "matcha", "")) pick(id)
    }

    // every look picked once through the picker: it applies and nothing crashes (wallpapers off: 52 recolours are slow)
    @Test fun everyLookPicks() {
        for (l in Looks.all(ctx)) pick(l.id)
    }

    // pick(), without its idle wait across the recolour (phoneColoursFollowTheLookAndGoBack)
    private fun pickThroughRecolour(l: Look) {
        val cr = ctx.contentResolver
        val instr = InstrumentationRegistry.getInstrumentation()
        fun resumedHome(): android.app.Activity? { var a: android.app.Activity? = null
            instr.runOnMainSync { a = androidx.test.runner.lifecycle.ActivityLifecycleMonitorRegistry.getInstance()
                .getActivitiesInStage(androidx.test.runner.lifecycle.Stage.RESUMED).firstOrNull { it is HomeActivity } }
            return a }
        val before = resumedHome()
        homeMenu("Looks")
        val name = if (l.world.caps) l.name.uppercase() else l.name
        node("looks").performScrollToNode(hasText(name))
        rule.onNodeWithText(name).performClick()
        rule.waitUntil(10_000) { ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("look", null) == l.id &&
            android.provider.Settings.Secure.getString(cr, SystemColors.KEY)?.contains("\"${l.seed}\"") == true }
        // the system applies the new colours as an assets change, in several overlays over some seconds (5 in 10 s seen):
        // home takes each in place (the manifest's assetsPaths) and is never re-created, which cost a look change ~1 s
        val until = System.currentTimeMillis() + 8000
        while (System.currentTimeMillis() < until) {
            Thread.sleep(100); val h = resumedHome()
            org.junit.Assert.assertTrue("home was re-created for the new colours ($h, before: $before)", h == null || h === before)
        }
        rule.waitUntil(10_000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        node("looks").assertDoesNotExist()
        org.junit.Assert.assertEquals("picked $name", l.id, ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("look", null))
    }

    private fun pick(id: String) {
        val l = Looks.all(ctx).first { it.id == id }
        homeMenu("Looks")
        val name = if (l.world.caps) l.name.uppercase() else l.name
        node("looks").performScrollToNode(hasText(name))
        rule.onNodeWithText(name).performClick()
        rule.waitForIdle()
        node("looks").assertDoesNotExist()
        org.junit.Assert.assertEquals("picked $name", l.id, ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getString("look", null))
    }
}
