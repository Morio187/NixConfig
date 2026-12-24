package dev.crema.launcher

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import androidx.compose.runtime.mutableStateOf

// Notification dots: which apps have a notification up. The user grants notification access once (home's long-press
// menu → Notification dots); until then no app has a dot.
class Dots : NotificationListenerService() {
    companion object {
        val apps = mutableStateOf(emptySet<String>()) // key(package, user) of each app with a notification that shows a dot
        val timer = mutableStateOf<Long?>(null) // when the clock app's running timer rings (the glance's timer line)
        class Playing(val line: String, val pkg: String)
        val playing = mutableStateOf<Playing?>(null) // what plays right now, from the player's own notification (the glance's line)
        fun key(pkg: String, user: android.os.UserHandle) = pkg + "#" + user.hashCode() // per profile: work Gmail is not personal Gmail
        fun has(a: android.content.pm.LauncherActivityInfo) = key(a.componentName.packageName, a.user) in apps.value
        // Launcher3's rule: the channel allows a badge (the user's switch in the app's settings), not a group summary, not
        // ongoing (music, navigation), and something to read
        fun shows(canShowBadge: Boolean, summary: Boolean, ongoing: Boolean, empty: Boolean) = canShowBadge && !summary && !ongoing && !empty
    }
    private fun refresh() {
        val r = Ranking()
        apps.value = try {
            val ranks = currentRanking
            activeNotifications.orEmpty().filter { n ->
                val x = n.notification.extras
                shows(!ranks.getRanking(n.key, r) || r.canShowBadge(), n.notification.flags and android.app.Notification.FLAG_GROUP_SUMMARY != 0, n.isOngoing,
                    x.getCharSequence(android.app.Notification.EXTRA_TITLE).isNullOrBlank() && x.getCharSequence(android.app.Notification.EXTRA_TEXT).isNullOrBlank())
            }.map { key(it.packageName, it.user) }.toSet()
        } catch (_: SecurityException) { emptySet() }
        timer.value = runCatching {
            val clock = clockApp(this)
            activeNotifications.orEmpty().filter { it.packageName == clock }.firstNotNullOfOrNull { rings(it.notification) }
        }.getOrNull()
        Tickets.refresh(this) // the control centre's order tickets read the same grant
        playing.value = runCatching { activeNotifications.orEmpty().firstNotNullOfOrNull { plays(it) } }.getOrNull()
    }
    private fun plays(n: StatusBarNotification): Playing? {
        val token = n.notification.extras.getParcelable(android.app.Notification.EXTRA_MEDIA_SESSION, android.media.session.MediaSession.Token::class.java) ?: return null
        val c = android.media.session.MediaController(this, token)
        if (c.playbackState?.state != android.media.session.PlaybackState.STATE_PLAYING) return null
        val by = c.metadata?.getString(android.media.MediaMetadata.METADATA_KEY_ARTIST)
        val title = c.metadata?.getString(android.media.MediaMetadata.METADATA_KEY_TITLE)?.ifBlank { null } ?: return null
        return Playing("Playing $title" + if (by.isNullOrBlank()) "" else " · $by", n.packageName)
    }
    // the clock app puts a timer's countdown only into the view it draws, not into the notification's own fields; paused, it is plain text
    private fun rings(n: android.app.Notification): Long? {
        fun find(v: android.view.View): android.widget.Chronometer? = v as? android.widget.Chronometer
            ?: (v as? android.view.ViewGroup)?.let { g -> (0 until g.childCount).firstNotNullOfOrNull { find(g.getChildAt(it)) } }
        @Suppress("DEPRECATION") val view = n.contentView?.apply(this, android.widget.FrameLayout(this)) ?: return null
        val left = find(view)?.takeIf { it.isCountDown }?.let { it.base - android.os.SystemClock.elapsedRealtime() } ?: return null
        return if (left > 0) System.currentTimeMillis() + left else null
    }
    override fun onListenerConnected() { Tickets.self = this; refresh(); SystemColors.checkHome(this) }
    private var homeSeen = 0L
    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        refresh()
        // at most once a minute: whether crema is still home, else the phone's own colours go back (SystemColors)
        if (System.currentTimeMillis() - homeSeen > 60_000) { homeSeen = System.currentTimeMillis(); SystemColors.checkHome(this) }
    }
    override fun onNotificationRemoved(sbn: StatusBarNotification?) = refresh()
    override fun onListenerDisconnected() { apps.value = emptySet(); timer.value = null; playing.value = null; Tickets.self = null; Tickets.slips.value = emptyList() }
}
