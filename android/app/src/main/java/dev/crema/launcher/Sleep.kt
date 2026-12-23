package dev.crema.launcher

import android.accessibilityservice.AccessibilityService
import android.content.ComponentName
import android.content.Context
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityManager

// Double tap on home to sleep. A launcher can only lock the screen through an accessibility service's global action
// (DevicePolicyManager.lockNow would make the next unlock ask for the PIN, not the fingerprint). It reads nothing:
// no event types, no window content (res/xml/crema_sleep.xml); it only presses the lock when home asks
class SleepService : AccessibilityService() {
    override fun onServiceConnected() { live = this }
    override fun onUnbind(intent: android.content.Intent?): Boolean { live = null; return super.onUnbind(intent) }
    override fun onDestroy() { live = null; super.onDestroy() }
    override fun onAccessibilityEvent(event: AccessibilityEvent?) {}
    override fun onInterrupt() {}

    companion object {
        @Volatile private var live: SleepService? = null
        fun lock() = live?.performGlobalAction(AccessibilityService.GLOBAL_ACTION_LOCK_SCREEN) == true
        // turned on in the system's accessibility settings (it may not be bound yet)
        fun on(ctx: Context): Boolean {
            val me = ComponentName(ctx, SleepService::class.java)
            return ctx.getSystemService(AccessibilityManager::class.java).getEnabledAccessibilityServiceList(android.accessibilityservice.AccessibilityServiceInfo.FEEDBACK_ALL_MASK)
                .any { ComponentName(it.resolveInfo.serviceInfo.packageName, it.resolveInfo.serviceInfo.name) == me }
        }
        // the system's accessibility page, where it is turned on (the page for one service is a system-only action)
        // on top of crema, not in Settings' own task: there Back would land on whatever page Settings was last left at
        fun ask(ctx: Context) = ctx.startActivity(android.content.Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS)
            .apply { if (generateSequence(ctx) { (it as? android.content.ContextWrapper)?.baseContext }.none { it is android.app.Activity }) addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK) })
    }
}
