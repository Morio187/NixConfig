package dev.crema.launcher

import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.*
import androidx.compose.ui.unit.dp
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout

// Home settings' app pages (moved, added, deleted; page 1 never), the layout lock, and new apps to home (off by default)
class PagesTest {
    @get:Rule(order = Int.MIN_VALUE) val prefsSnapshot = PrefsSnapshot() // the prefs, widgets and drawer sort put back after
    @get:Rule val rule = createEmptyComposeRule()
    @get:Rule val timeout: Timeout = Timeout.seconds(180)
    private val ctx: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val prefs = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    private lateinit var scenario: ActivityScenario<HomeActivity>
    private val before = listOf("pins", "pages", "dock").associateWith { prefs.getString(it, null) }

    @Before fun start() {
        ctx.getSharedPreferences("crema-guard", Context.MODE_PRIVATE).edit().clear().commit()
        ctx.getSharedPreferences("crema-sync", Context.MODE_PRIVATE).edit().clear().commit() // unpaired: no vault pull changes the look
        prefs.edit().putString("look", "").putBoolean("wallFollows", false).putBoolean("systemColors", false).putInt("columns", 4).remove("hidden")
            .putBoolean("rotate", false).remove("locked").remove("addNew").commit()
        scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitForIdle()
    }
    @After fun stop() {
        scenario.close(); Widgets.save(ctx, emptyList())
        prefs.edit().remove("locked").remove("addNew").apply { before.forEach { (k, v) -> putString(k, v) } }.commit()
        appPagesState.value = null
    }

    private fun relaunch() {
        scenario.close(); scenario = ActivityScenario.launch(HomeActivity::class.java)
        rule.waitUntil(10000) { rule.onAllNodes(hasTestTag("home"), true).fetchSemanticsNodes().size == 1 }
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).wait(androidx.test.uiautomator.Until.gone(androidx.test.uiautomator.By.pkg("dev.crema.launcher.test")), 5000)
        rule.waitForIdle()
    }
    private fun node(tag: String) = rule.onNodeWithTag(tag, useUnmergedTree = true)
    private fun click(tag: String) { node(tag).performClick(); rule.waitForIdle() }
    private fun homeMenu(item: String) {
        rule.waitUntil(5000) { rule.onAllNodesWithTag("home").fetchSemanticsNodes().size == 1 }
        repeat(3) {
            node("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
            val shown = runCatching { rule.waitUntil(3000) { rule.onAllNodesWithText(item).fetchSemanticsNodes().isNotEmpty() } }.isSuccess
            if (shown && runCatching { rule.onNodeWithText(item).performClick() }.isSuccess) return rule.waitForIdle()
        }
        throw AssertionError("home menu did not open three times")
    }
    private fun settingsRow(tag: String) { homeMenu("Home settings"); node("settings").performScrollToNode(hasTestTag(tag)); click(tag) }
    private fun fakeKeys(): Pair<List<android.content.pm.LauncherActivityInfo>, List<String>> {
        val la = ctx.getSystemService(android.content.pm.LauncherApps::class.java)
        val fakes = la.getActivityList(null, android.os.Process.myUserHandle()).filter { it.componentName.packageName.startsWith("dev.crema.fake") }
            .sortedBy { it.label.toString().lowercase() }
        org.junit.Assume.assumeTrue("needs tools/fakeapps.sh", fakes.size >= 7)
        return fakes to fakes.map { it.componentName.flattenToString() + "#" + it.user.hashCode() }
    }
    private fun layout(pins: List<String>, pages: List<List<String>>) {
        prefs.edit().putString("pins", pins.joinToString("\n")).putString("pages", org.json.JSONArray(pages.map { org.json.JSONArray(it) }).toString()).commit()
        appPagesState.value = null
        relaunch()
    }
    private fun pins() = prefs.getString("pins", "")!!.split("\n").filter { it.isNotEmpty() }
    // parsed as JSON on every read: a write that left it invalid fails here
    private fun pages() = org.json.JSONArray(prefs.getString("pages", "[]")).let { a ->
        (0 until a.length()).map { i -> a.getJSONArray(i).let { l -> (0 until l.length()).map { l.getString(it) } } } }

    // a full page (columns × 6 rows) on a large display size or font: every row and name stays on the page
    @Test fun aFullPageKeepsItsLastRowAtALargeDisplaySize() {
        val (_, k) = fakeKeys()
        org.junit.Assume.assumeTrue("needs 24 fake apps", k.size >= 24)
        val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
        fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(c)).bufferedReader().use { it.readText() }
        val was = Regex("Override density: (\\d+)").find(sh("wm density"))?.groupValues?.get(1)
        val font = sh("settings get system font_scale").trim()
        Widgets.save(ctx, emptyList()) // a page of apps only: a widget above takes rows of its own
        try {
            // a short page (4 rows): its rows are the page's sixths, as on a full one (the fixed grid)
            layout(emptyList(), listOf(k.take(16)))
            node("pager").performTouchInput { swipeLeft() }
            rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("cell:0:15"), true).fetchSemanticsNodes().isNotEmpty() }
            rule.waitForIdle()
            val first = node("cell:0:0").fetchSemanticsNode().boundsInRoot
            val below = node("cell:0:4").fetchSemanticsNode().boundsInRoot
            assertEquals("a short page's row", node("app-page-0").fetchSemanticsNode().boundsInRoot.height / 6, below.top - first.top, 1f)
            for ((density, scale) in listOf("600" to "1.0", "480" to "1.3")) {
                scenario.close() // home closed before the font changes: changed under it, it is relaunched and lost to the scenario
                sh("wm density $density"); Settled.font(scale) // layout() opens it anew
                layout(emptyList(), listOf(k.take(24)))
                node("pager").performTouchInput { swipeLeft() }
                val shown = runCatching { rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("cell:0:23"), true).fetchSemanticsNodes().isNotEmpty() } }.isSuccess
                assertTrue("at $density dpi, font ×$scale: the last row is on the page at all", shown)
                rule.waitForIdle()
                val page = node("pager").fetchSemanticsNode().boundsInRoot // the page box ends where the pager does
                // its own extent: boundsInRoot is clipped to the pager, so a row running past the page's end read as ending there
                val last = node("cell:0:23").fetchSemanticsNode().let { it.positionInRoot.y + it.size.height }
                // the cell is the row; the tile draws inside it, smaller when it must (its descenders and shadow too)
                assertTrue("at $density dpi, font ×$scale: the last row (bottom $last) ends inside its page ($page)", last <= page.bottom + 0.5f)
                node("cell:0:23").assertIsDisplayed()
            }
        } finally {
            scenario.close() // stop() closes it again
            sh(if (was != null) "wm density $was" else "wm density reset")
            Settled.font(font.takeIf { it.toFloatOrNull() != null } ?: "1.0")
        }
    }

    // a full page at a large display size: smaller icons show at once, without leaving home, as large as on a fresh
    // start and smaller than before (the tile's own size; the cells stay the page's sixths)
    @Test fun smallerIconsShowOnAFullPageAtOnce() {
        val (_, k) = fakeKeys()
        org.junit.Assume.assumeTrue("needs 24 fake apps", k.size >= 24)
        val ui = InstrumentationRegistry.getInstrumentation().uiAutomation
        fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(c)).bufferedReader().use { it.readText() }
        val was = Regex("Override density: (\\d+)").find(sh("wm density"))?.groupValues?.get(1)
        val scale = IconPrefs.of(ctx).scale
        Widgets.save(ctx, emptyList())
        fun tile() = node("cell:0:0").onChildAt(0).fetchSemanticsNode().boundsInRoot.height
        fun page2() { node("pager").performTouchInput { swipeLeft() }; rule.waitUntil(5000) { rule.onAllNodes(hasTestTag("cell:0:23"), true).fetchSemanticsNodes().isNotEmpty() }; rule.waitForIdle() }
        try {
            sh("wm density 560")
            InstrumentationRegistry.getInstrumentation().runOnMainSync { IconPrefs.set(ctx, scale = 1.25f) }
            layout(emptyList(), listOf(k.take(24)))
            page2()
            val large = tile()
            InstrumentationRegistry.getInstrumentation().runOnMainSync { IconPrefs.set(ctx, scale = 1f) }
            rule.waitForIdle()
            val after = tile()
            assertTrue("smaller: $after < $large", after < large - 5f)
            node("cell:0:23").assertIsDisplayed()
            relaunch(); page2()
            assertEquals("as a fresh start has it", tile(), after, 1.5f)
        } finally {
            InstrumentationRegistry.getInstrumentation().runOnMainSync { IconPrefs.set(ctx, scale = scale) }
            sh(if (was != null) "wm density $was" else "wm density reset")
        }
    }

    @Test fun aPageMovesAndPageOneStays() {
        val (_, k) = fakeKeys()
        layout(listOf(k[0]), listOf(listOf(k[1]), listOf(k[2])))
        settingsRow("app-pages")
        click("page-1-up")
        assertEquals(listOf(listOf(k[2]), listOf(k[1])), pages())
        click("page-0-down")
        assertEquals(listOf(listOf(k[1]), listOf(k[2])), pages())
        assertEquals("page 1 untouched", listOf(k[0]), pins())
    }

    @Test fun aDeletedPageAsksFirstAndItsAppsLeaveHome() {
        val (_, k) = fakeKeys()
        layout(listOf(k[0]), listOf(listOf(k[1], "~", k[3]), listOf(k[2])))
        settingsRow("app-pages")
        click("page-0-delete")
        rule.onNodeWithText("Cancel").performClick(); rule.waitForIdle()
        assertEquals("cancel keeps it", 2, pages().size)
        click("page-0-delete")
        click("page-delete-confirm")
        assertEquals(listOf(listOf(k[2])), pages())
        assertEquals(listOf(k[0]), pins())
    }

    // an added page is kept empty (home tidies empty pages away on every start), and a layout backup reads it back
    @Test fun anAddedPageStaysThroughARelaunchAndABackup() {
        val (_, k) = fakeKeys()
        layout(emptyList(), listOf(listOf(k[1])))
        settingsRow("app-pages")
        click("page-add")
        assertEquals(listOf(listOf(k[1]), listOf(Grid.ADDED)), pages())
        relaunch()
        assertEquals("kept by a fresh home", listOf(listOf(k[1]), listOf(Grid.ADDED)), pages())
        assertEquals("a backup reads it back", pages(), LayoutFile.parse(LayoutBackup.write(ctx)).values["pages"])
        settingsRow("app-pages")
        click("page-1-delete") // empty: no question
        assertEquals(listOf(listOf(k[1])), pages())
    }

    @Test fun aWidgetGoesWithItsPage() {
        val (_, k) = fakeKeys()
        Widgets.init(ctx)
        val mgr = android.appwidget.AppWidgetManager.getInstance(ctx)
        val info = mgr.getInstalledProvidersForProfile(null).first { it.configure == null }
        val id = Widgets.host.allocateAppWidgetId()
        try {
            org.junit.Assume.assumeTrue("bound", mgr.bindAppWidgetIdIfAllowed(id, info.provider))
            Widgets.save(ctx, listOf(Widgets.Spec(id, 0, 2, 2)))
            layout(emptyList(), listOf(listOf(k[1]), listOf(k[2])))
            settingsRow("app-pages")
            click("page-0-down")
            assertEquals(listOf(listOf(k[2]), listOf(k[1])), pages())
            assertEquals("the widget follows its page", 1, Widgets.specs(ctx).first { it.id == id }.page)
            click("page-1-delete"); click("page-delete-confirm")
            assertTrue("the widget went with it", Widgets.specs(ctx).none { it.id == id })
        } finally { Widgets.remove(ctx, id) }
    }

    // locked: a hold still opens the app's menu, a move lifts nothing (no Remove zone) and the layout stays; unlocked the
    // same move lifts it, so the test sees a lift when there is one
    @Test fun aLockedHomeLiftsNothingButTheMenuOpens() {
        val (fakes, k) = fakeKeys()
        layout(listOf(k[0], k[1]), emptyList())
        settingsRow("lock-layout")
        assertTrue(prefs.getBoolean("locked", false))
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); rule.waitForIdle()
        fun tryLift(): Boolean {
            val tile = rule.onNode(hasText(fakes[0].label.toString()) and hasAnyAncestor(hasTestTag("grid:0")), true)
            tile.performTouchInput { down(center) }
            rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() } // the menu opens
            tile.performTouchInput { moveBy(Offset(0f, -40f)); moveBy(Offset(0f, -200f)) }
            rule.waitForIdle()
            val lifted = rule.onAllNodesWithTag("remove", true).fetchSemanticsNodes().isNotEmpty()
            tile.performTouchInput { up() }
            rule.waitForIdle()
            return lifted
        }
        assertFalse("locked: nothing lifted", tryLift())
        assertEquals("locked: page 1 as it was", listOf(k[0], k[1]), pins())
        UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).pressBack(); rule.waitForIdle() // the menu
        prefs.edit().putBoolean("locked", false).commit()
        assertTrue("unlocked: the same move lifts it", tryLift())
    }

    @Test fun aNewAppJoinsHomeOnlyWhenAsked() {
        val (fakes, k) = fakeKeys()
        val pkg = fakes[6].componentName.packageName
        fun away(gone: Boolean) {
            UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).executeShellCommand("pm ${if (gone) "disable-user --user 0" else "enable"} $pkg")
            Thread.sleep(2000); rule.waitForIdle()
        }
        layout(emptyList(), listOf(listOf(k[1])))
        try {
            away(true); away(false)
            assertEquals("on by default: at the end of the last page", listOf(listOf(k[1], k[6])), pages())
            layout(emptyList(), listOf(listOf(k[1])))
            settingsRow("add-new-apps")
            assertTrue(!prefs.getBoolean("addNew", true))
            away(true); away(false)
            assertEquals("off: home as it was", listOf(listOf(k[1])), pages())
        } finally { away(false) }
    }

    // an app page's glass is judged on the still under it once the page rests, whichever way it came there: here a dark
    // still, so the page wears the dark glass, never the phone mode's while it was never judged (seen on the Pixel: page 2
    // dark, then light after a carry; here page 3, reached by a second swipe, stayed unjudged). The still is the test's own
    @Test fun anAppPageJudgesItsGlassOnceItRests() {
        val (_, k) = fakeKeys()
        val ui = androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().uiAutomation
        fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(c)).bufferedReader().use { it.readText() }
        val nightWas = (ctx.resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK) == android.content.res.Configuration.UI_MODE_NIGHT_YES
        val dir = ctx.getExternalFilesDir("walls")!!.apply { mkdirs() }
        val files = listOf("espresso", "latte").map { java.io.File(dir, "house-$it.webp") }
        val kept = files.associateWith { if (it.exists()) it.readBytes() else null }
        val was = listOf("wallFollows", "wallOwn").associateWith { if (prefs.contains(it)) prefs.getBoolean(it, false) else null }
        val wallSet = prefs.getString("wallSet", null)
        try {
            // a dark wall in light mode, and the Pixel's case, a light wall in dark mode: the glass follows the wall, never the mode
            for (night in listOf(false, true)) {
                sh("cmd uimode night ${if (night) "yes" else "no"}")
                val f = files[if (night) 0 else 1]
                f.outputStream().use { android.graphics.Bitmap.createBitmap(64, 128, android.graphics.Bitmap.Config.ARGB_8888).apply { eraseColor(if (night) 0xfff0f0f0.toInt() else 0xff202020.toInt()) }.compress(android.graphics.Bitmap.CompressFormat.WEBP_LOSSLESS, 100, it) }
                // marked as already set: no wallpaper is set (that would recolour the system and recreate home)
                prefs.edit().putBoolean("wallFollows", true).remove("wallOwn").putString("wallSet", Walls.stamp(f)).commit()
                layout(emptyList(), listOf(k.take(3), k.subList(3, 6)))
                fun glass(p: Int) = node("app-page-$p").fetchSemanticsNode().config.getOrElseNullable(GlassDark) { null }
                for (p in 0..1) {
                    node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
                    rule.waitForIdle()
                    assertEquals("${if (night) "dark" else "light"} mode: page ${p + 2} judged ${if (night) "light" else "dark"}", !night, glass(p))
                }
            }
        } finally {
            sh("cmd uimode night ${if (nightWas) "yes" else "no"}")
            kept.forEach { (f, b) -> if (b != null) f.writeBytes(b) else f.delete() }
            prefs.edit().apply { was.forEach { (n, v) -> if (v == null) remove(n) else putBoolean(n, v) }; if (wallSet == null) remove("wallSet") else putString("wallSet", wallSet) }.commit()
        }
    }

    // a switch row switches from a tap anywhere on it, not only on its switch (as Android's settings): its words here,
    // on a home row and a glance row (seen on the Pixel: "Weather" took only the switch)
    @Test fun aSwitchRowSwitchesFromItsWords() {
        val addNew = HomePrefs.addsNew(ctx); val weather = GlanceLines.on(ctx, "weather")
        try {
            homeMenu("Home settings")
            for ((words, tag, now) in listOf(Triple("A new install goes on the last app page", "add-new-apps", { HomePrefs.addsNew(ctx) }),
                    Triple("Here and now, rain soon, sunrise and sunset", "glance-on-weather", { GlanceLines.on(ctx, "weather") }))) {
                node("settings").performScrollToNode(hasTestTag(tag))
                val was = now()
                rule.onNodeWithText(words, useUnmergedTree = true).performClick(); rule.waitForIdle()
                assertEquals("$tag: a tap on its words switches it", !was, now())
                rule.onNodeWithText(words, useUnmergedTree = true).performClick(); rule.waitForIdle()
                assertEquals("$tag: and back", was, now())
            }
        } finally {
            prefs.edit().putBoolean("addNew", addNew).commit(); GlanceLines.switch(ctx, "weather", weather)
        }
    }

    // a carried app and the Remove bar wear the glass judged for the page in view, as the plates under them: a dark still
    // here, so dark glass whatever the phone's mode, over page 1's row and over an app page
    @Test fun aCarriedAppWearsThePagesGlass() {
        val (_, k) = fakeKeys()
        val ui = androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().uiAutomation
        fun sh(c: String) = android.os.ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(c)).bufferedReader().use { it.readText() }
        val nightWas = (ctx.resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK) == android.content.res.Configuration.UI_MODE_NIGHT_YES
        val dir = ctx.getExternalFilesDir("walls")!!.apply { mkdirs() }
        val files = listOf("espresso", "latte").map { java.io.File(dir, "house-$it.webp") }
        val kept = files.associateWith { if (it.exists()) it.readBytes() else null }
        val was = listOf("wallFollows", "wallOwn").associateWith { if (prefs.contains(it)) prefs.getBoolean(it, false) else null }
        val wallSet = prefs.getString("wallSet", null)
        try {
            // a dark wall in light mode, a light wall in dark mode: the plate follows the wall of the page in view
            for (night in listOf(false, true)) {
                sh("cmd uimode night ${if (night) "yes" else "no"}")
                val f = files[if (night) 0 else 1]
                f.outputStream().use { android.graphics.Bitmap.createBitmap(64, 128, android.graphics.Bitmap.Config.ARGB_8888).apply { eraseColor(if (night) 0xfff0f0f0.toInt() else 0xff202020.toInt()) }.compress(android.graphics.Bitmap.CompressFormat.WEBP_LOSSLESS, 100, it) }
                prefs.edit().putBoolean("wallFollows", true).remove("wallOwn").putString("wallSet", Walls.stamp(f)).commit()
                layout(k.subList(3, 6), listOf(k.take(3)))
                fun carried(from: String) {
                    rule.waitUntil(5000) { rule.onAllNodesWithTag(from, true).fetchSemanticsNodes().isNotEmpty() }
                    node(from).performTouchInput { down(center) }
                    rule.waitUntil(5000) { rule.onAllNodes(hasText("App info"), true).fetchSemanticsNodes().isNotEmpty() }
                    node(from).performTouchInput { moveBy(Offset(0f, 60f)); moveBy(Offset(0f, 60f)) }
                    rule.waitForIdle()
                    // proof for the review: files/shots/carry-<mode>-<place>.png (the plate and the Remove bar on top)
                    androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.compress(android.graphics.Bitmap.CompressFormat.PNG, 100,
                        java.io.File(java.io.File(ctx.filesDir, "shots").apply { mkdirs() }, "carry-${if (night) "dark" else "light"}-${from.replace(":", "")}.png").outputStream())
                    // -e shotsOnly true: pictures of an older app, which has no such mark to check
                    if (androidx.test.platform.app.InstrumentationRegistry.getArguments().getString("shotsOnly") == null) assertEquals("${if (night) "dark" else "light"} mode, $from: ${if (night) "light" else "dark"} glass", !night, node("carried").fetchSemanticsNode().config.getOrElseNullable(GlassDark) { null })
                    node(from).performTouchInput { up() }
                    rule.waitForIdle()
                }
                carried("grid:0")
                node("pager").performTouchInput { swipeLeft(startX = right * 0.8f, endX = left + width * 0.15f) }
                rule.waitForIdle()
                carried("cell:0:0")
            }
        } finally {
            sh("cmd uimode night ${if (nightWas) "yes" else "no"}")
            kept.forEach { (f, b) -> if (b != null) f.writeBytes(b) else f.delete() }
            prefs.edit().apply { was.forEach { (n, v) -> if (v == null) remove(n) else putBoolean(n, v) }; if (wallSet == null) remove("wallSet") else putString("wallSet", wallSet) }.commit()
        }
    }

    // Home settings → Reset layout asks first: Cancel keeps the layout; Reset leaves page 1 bare and the pages made again
    @Test fun resetLayoutAsksFirst() {
        val (_, k) = fakeKeys()
        val unsuggested = prefs.getStringSet("unsuggested", null)
        try {
            layout(listOf(k[0]), listOf(listOf(k[1], k[2])))
            settingsRow("layout-reset")
            rule.onNodeWithText("Cancel").performClick(); rule.waitForIdle()
            assertEquals("Cancel keeps it", listOf(k[0]), pins())
            click("layout-reset")
            click("layout-reset-confirm")
            rule.waitUntil(10000) { pins().isEmpty() && rule.onAllNodesWithText("Reset", useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
            assertTrue("the pages are made again from the apps", pages() != listOf(listOf(k[1], k[2])))
        } finally {
            LayoutBackup.said.value = null
            prefs.edit().putStringSet("unsuggested", unsuggested).commit()
        }
    }

    private fun shot(name: String) { UiDevice.getInstance(InstrumentationRegistry.getInstrumentation()).takeScreenshot(java.io.File(ctx.filesDir, "shots").apply { mkdirs() }.resolve("$name.png")) }
    // the user, 2026-12-24: the hold menu mustn't get long; seven rows a list, the rest under More
    @Test fun theHomeMenuStaysShort() {
        val rows = androidx.compose.ui.test.hasClickAction() and androidx.compose.ui.test.hasAnyAncestor(androidx.compose.ui.test.isPopup())
        fun count() = rule.onAllNodes(rows).fetchSemanticsNodes().size
        rule.waitUntil(5000) { rule.onAllNodesWithTag("home").fetchSemanticsNodes().size == 1 }
        repeat(3) { // a recolour can close the menu, as homeMenu() knows
            if (rule.onAllNodesWithText("More").fetchSemanticsNodes().isEmpty()) {
                node("home").performTouchInput { longClick(Offset(width / 2f, height * 0.42f)) }
                runCatching { rule.waitUntil(3000) { rule.onAllNodesWithText("More").fetchSemanticsNodes().isNotEmpty() } }
            }
        }
        rule.waitForIdle()
        assertTrue("first list: ${count()}", count() in 6..7)
        rule.onNodeWithText("Napkin").assertDoesNotExist()
        rule.onNodeWithText("Home settings").assertIsDisplayed()
        shot("menu-1")
        rule.onNodeWithText("More").performClick()
        rule.waitUntil(5000) { rule.onAllNodesWithText("Napkin").fetchSemanticsNodes().isNotEmpty() }
        assertTrue("second list: ${count()}", count() in 1..7)
        rule.onNodeWithText("Control centre").assertIsDisplayed()
        shot("menu-2")
    }

    // home's long-press menu opens all apps, as a swipe up does
    @Test fun theHomeMenuOpensAllApps() {
        homeMenu("More")
        rule.waitUntil(5000) { rule.onAllNodesWithText("All apps").fetchSemanticsNodes().isNotEmpty() }
        rule.onNodeWithText("All apps").performClick()
        rule.waitUntil(5000) { runCatching { node("drawer-grid").assertIsDisplayed() }.isSuccess }
    }
}
