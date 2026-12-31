package dev.crema.launcher

import androidx.compose.ui.test.junit4.ComposeTestRule
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario

// a compose rule with a queueing test dispatcher: the default one lets a coroutine go on in the thread that did the reading, so
// what was read could be set in the middle of a page's first composition and was then never drawn. The app itself sets it
// on the main thread
@OptIn(androidx.compose.ui.test.ExperimentalTestApi::class, kotlinx.coroutines.ExperimentalCoroutinesApi::class)
internal fun queueRule() = createEmptyComposeRule(kotlinx.coroutines.test.StandardTestDispatcher())

// home for one test under such a rule: its page is taken down, and what that queues is run, before the activity ends
internal fun ComposeTestRule.home(body: () -> Unit) = ActivityScenario.launch(HomeActivity::class.java).use { s ->
    try { body() } finally { s.onActivity { it.setContentView(android.view.View(it)) }; mainClock.advanceTimeByFrame() }
}
