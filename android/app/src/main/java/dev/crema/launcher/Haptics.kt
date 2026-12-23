package dev.crema.launcher

import androidx.compose.ui.hapticfeedback.HapticFeedback
import androidx.compose.ui.hapticfeedback.HapticFeedbackType

// Every touch crema answers with a feel, as the Pixel Launcher does, through one door: a hold (LongPress), a drop that
// lands (Confirm) or lands nowhere (Reject), a step through letters, tabs, pages or cells (SegmentTick), the Remove
// zone reached or the drawer carried past its open point (GestureThresholdActivate), a folder opening (ContextClick),
// a switch (ToggleOn / ToggleOff). Unlock is the system's own buzz: home adds none, or it would play twice. The view under it follows the phone's own
// touch-feedback setting. The suite listens on `heard` (named feels, never apps), as a test can't feel a vibration
object Haptics {
    @Volatile var heard: MutableList<String>? = null
    fun play(h: HapticFeedback, type: HapticFeedbackType, name: String) {
        h.performHapticFeedback(type)
        heard?.let { synchronized(it) { it.add(name) } }
    }
    fun toggle(h: HapticFeedback, on: Boolean) = play(h, if (on) HapticFeedbackType.ToggleOn else HapticFeedbackType.ToggleOff, if (on) "toggle-on" else "toggle-off")
}
