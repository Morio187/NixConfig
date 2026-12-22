package dev.crema.launcher

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import androidx.compose.runtime.mutableStateOf

// Notification dots: which apps have a notification up. The user grants notification access once (home's long-press
// menu → Notification dots); until then no app has a dot.
class Dots : NotificationListenerService() {
    companion object {
        val apps = mutableStateOf(emptySet<String>()) // package names with a notification up that is not ongoing (music, navigation)
    }
    private fun refresh() {
        apps.value = try { activeNotifications.orEmpty().filter { !it.isOngoing }.map { it.packageName }.toSet() } catch (_: SecurityException) { emptySet() }
    }
    override fun onListenerConnected() { refresh(); SystemColors.checkHome(this) }
    private var homeSeen = 0L
    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        refresh()
        // at most once a minute: whether crema is still home, else the phone's own colours go back (SystemColors)
        if (System.currentTimeMillis() - homeSeen > 60_000) { homeSeen = System.currentTimeMillis(); SystemColors.checkHome(this) }
    }
    override fun onNotificationRemoved(sbn: StatusBarNotification?) = refresh()
    override fun onListenerDisconnected() { apps.value = emptySet() }
}
