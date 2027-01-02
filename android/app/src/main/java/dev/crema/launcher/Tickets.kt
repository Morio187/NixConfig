package dev.crema.launcher

import android.app.ActivityOptions
import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.RemoteInput
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.service.notification.NotificationListenerService
import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.ime
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

// Order tickets: the phone's notifications as slips on the control centre's spike (ControlCentre.qml's Notifications and
// NotifRow.qml), by app. A tap opens one, × or a swipe clears it, its actions are stubs under a perforation (Ticket.qml),
// Reply first, and a tapped stub tears off. Read through the dots' listener (Dots.kt): one grant serves both.
object Tickets {
    // one notification, read once: what the slip shows and what its taps send
    class Slip(val key: String, val app: String, val title: String, val text: String, val time: Long, val clearable: Boolean,
               val open: PendingIntent?, val autoCancel: Boolean, val stubs: List<Notification.Action>)

    val slips = mutableStateOf(emptyList<Slip>())
    var self: NotificationListenerService? = null // the dots' listener while it is connected: what clears notifications
    fun allowed(ctx: Context) = ctx.getSystemService(NotificationManager::class.java).isNotificationListenerAccessGranted(ComponentName(ctx, Dots::class.java))
    // a slip for what has something to read; not a group's summary (its children are slips), not the music (the specials board)
    fun shows(summary: Boolean, empty: Boolean, media: Boolean) = !summary && !empty && !media
    // the reply stub comes first, as the main one, then the labelled buttons (Ticket.qml's stubs)
    fun <A> stubs(acts: List<A>, reply: (A) -> Boolean, title: (A) -> CharSequence?): List<A> =
        listOfNotNull(acts.firstOrNull(reply)) + acts.filter { !reply(it) && !title(it).isNullOrBlank() }
    // by app, the app with the newest slip first, the newest slip first in each
    fun <S> byApp(slips: List<S>, app: (S) -> String, time: (S) -> Long): List<Pair<String, List<S>>> =
        slips.sortedByDescending(time).groupBy(app).toList()
    // the laptop launcher's "@": every typed word in the slip's own words, newest first; "@" alone lists them all. Without
    // the sign it takes three letters, so a short app search stays clear of them
    fun <S> found(slips: List<S>, q: String, says: (S) -> String, time: (S) -> Long): List<S> {
        val t = q.trim().lowercase()
        if (!t.startsWith("@") && t.length < 3) return emptyList()
        val words = t.removePrefix("@").split(' ').filter { it.isNotEmpty() }
        return slips.filter { s -> says(s).lowercase().let { all -> words.all { it in all } } }.sortedByDescending(time)
    }
    fun replies(a: Notification.Action) = a.remoteInputs.orEmpty().any { it.allowFreeFormInput }

    // the sender's own activity may open from home, as a tap in the shade would
    private fun opts() = ActivityOptions.makeBasic().setPendingIntentBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED).toBundle()
    fun clear(s: Slip) { runCatching { self?.cancelNotification(s.key) }.onFailure { android.util.Log.w("crema-tickets", "clear", it) } }
    fun clearAll() { runCatching { self?.cancelAllNotifications() }.onFailure { android.util.Log.w("crema-tickets", "clear all", it) } }
    fun open(ctx: Context, s: Slip) {
        runCatching { s.open?.send(ctx, 0, null, null, null, null, opts()) }.onFailure { android.util.Log.w("crema-tickets", "open", it) }
        if (s.autoCancel) clear(s) // as a tap in the shade does
    }
    fun act(ctx: Context, a: Notification.Action, reply: String? = null) = runCatching {
        val fill = reply?.let { text ->
            val ins = a.remoteInputs.orEmpty()
            Intent().also { RemoteInput.addResultsToIntent(ins, it, android.os.Bundle().apply { ins.forEach { r -> putCharSequence(r.resultKey, text) } }) }
        }
        a.actionIntent.send(ctx, 0, fill, null, null, null, opts())
    }.onFailure { android.util.Log.w("crema-tickets", "stub", it) }.isSuccess

    private fun label(l: NotificationListenerService, pkg: String) = runCatching { l.packageManager.getApplicationLabel(l.packageManager.getApplicationInfo(pkg, 0)).toString() }.getOrDefault(pkg)
    // called by the dots' listener on each change
    fun refresh(l: NotificationListenerService) {
        slips.value = try {
            l.activeNotifications.orEmpty().mapNotNull { sb ->
                val n = sb.notification; val x = n.extras
                val title = x.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
                val text = (x.getCharSequence(Notification.EXTRA_BIG_TEXT) ?: x.getCharSequence(Notification.EXTRA_TEXT))?.toString().orEmpty()
                if (!shows(n.flags and Notification.FLAG_GROUP_SUMMARY != 0, title.isBlank() && text.isBlank(), x.containsKey(Notification.EXTRA_MEDIA_SESSION))) return@mapNotNull null
                Slip(sb.key, label(l, sb.packageName), title, text, sb.postTime, sb.isClearable, n.contentIntent, n.flags and Notification.FLAG_AUTO_CANCEL != 0,
                    stubs(n.actions.orEmpty().filter { !it.isContextual }, ::replies) { it.title })
            }
        } catch (e: SecurityException) { android.util.Log.w("crema-tickets", "read", e); emptyList() }
    }
}

// the Notifications part of the control centre: Clear all, the slips by app on the brass spike, or the empty spike
@Composable
fun OrderSpike(look: Look, p: Palette, opened: () -> Unit) {
    val ctx = LocalContext.current
    Row(Modifier.fillMaxWidth().padding(top = 18.dp, bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(Words.of("Notifications"), color = p.accent, fontFamily = look.world.ui, fontSize = 13.sp, modifier = Modifier.weight(1f))
        if (Tickets.slips.value.any { it.clearable }) Text(Words.of("Clear all"), color = p.accent, fontFamily = look.world.ui, fontSize = 13.sp, fontWeight = FontWeight.Medium,
            modifier = Modifier.testTag("tickets-clear-all").clip(RoundedCornerShape(8.dp)).clickable { Tickets.clearAll() }.padding(horizontal = 8.dp, vertical = 6.dp))
    }
    if (!Tickets.allowed(ctx)) {
        Text(Words.of("Allow notification access to see your orders here"), color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp,
            modifier = Modifier.testTag("tickets-allow").fillMaxWidth().clip(RoundedCornerShape(10.dp)).background(p.raised).clickable {
                runCatching { ctx.startActivity(Intent(android.provider.Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    .putExtra(android.provider.Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, ComponentName(ctx, Dots::class.java).flattenToString())) }
            }.padding(14.dp))
        return
    }
    val groups = Tickets.byApp(Tickets.slips.value, { it.app }, { it.time })
    if (groups.isEmpty()) {
        Column(Modifier.fillMaxWidth().testTag("tickets-none"), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(Words.of("No notifications"), color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp, fontWeight = FontWeight.Medium)
            Text(Words.of(if (look.world.props) "Nothing waiting." else "Nothing on the spike."), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp)
        }
        return
    }
    val rod = p["brass"]
    // the spike: a brass rod down the slips' left, through each one's punched hole
    Column(Modifier.fillMaxWidth().testTag("tickets").drawBehind { drawLine(rod, Offset(12.dp.toPx(), 0f), Offset(12.dp.toPx(), size.height), 2.dp.toPx()) },
        verticalArrangement = Arrangement.spacedBy(6.dp)) {
        for ((app, list) in groups) {
            Text(app, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 12.sp, fontWeight = FontWeight.Medium,
                modifier = Modifier.padding(start = 26.dp, top = 4.dp).background(p.surface).testTag("tickets-app"))
            for (s in list) key(s.key) { Slip(look, p, s, opened) }
        }
    }
}

// one slip (NotifRow.qml): punched onto the spike, summary, body, the app and time; × or a swipe pulls it off
@Composable
private fun Slip(look: Look, p: Palette, s: Tickets.Slip, opened: () -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val dx = remember { Animatable(0f) }
    var w by remember { mutableStateOf(1f) }
    // stubs already torn off, of this post: a chat app posts its next message under the same key, and its stubs come back
    var torn by remember(s.time) { mutableStateOf(emptySet<Int>()) }
    var replying by remember { mutableStateOf(false) }
    var reply by remember { mutableStateOf("") }
    val paper = if (p === look.espresso) p.raised else p["foam"] // NotifRow.qml: foam paper by day, raised by night
    val r = RoundedCornerShape((2 * look.world.round).dp)
    val time = android.text.format.DateFormat.getTimeFormat(ctx).format(java.util.Date(s.time))
    Column(Modifier.fillMaxWidth().padding(end = 4.dp).testTag("ticket")
        .onSizeChanged { w = it.width.coerceAtLeast(1).toFloat() }
        .offset { IntOffset(dx.value.toInt(), 0) }.alpha(1f - (kotlin.math.abs(dx.value) / w).coerceIn(0f, 1f))
        .then(if (s.clearable) Modifier.draggable(rememberDraggableState { d -> scope.launch { dx.snapTo(dx.value + d) } }, Orientation.Horizontal,
            onDragStopped = { if (kotlin.math.abs(dx.value) > w * 0.4f) Tickets.clear(s) else dx.animateTo(0f) }) else Modifier)
        .background(paper, r).border(1.dp, p["brass"], r)
        .semantics(mergeDescendants = false) {
            if (s.clearable) customActions = listOf(CustomAccessibilityAction(Words.of(ctx, "Clear")) { Tickets.clear(s); true })
        }) {
        Row(Modifier.clickable { Tickets.open(ctx, s); opened() }.padding(start = 7.dp, top = 6.dp, bottom = 8.dp)) {
            // the punched hole with the rod through it
            Box(Modifier.padding(top = 2.dp).size(10.dp).clip(RoundedCornerShape(50)).background(p.sunken).border(1.dp, p.inkFaint, RoundedCornerShape(50)), contentAlignment = Alignment.Center) {
                Box(Modifier.width(2.dp).height(10.dp).background(p["brass"]))
            }
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                if (s.title.isNotBlank()) Text(s.title, color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                if (s.text.isNotBlank()) Text(s.text, color = p.inkSoft, fontFamily = look.world.ui, fontSize = 13.sp, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Text("${s.app} · $time", color = p.inkFaint, fontFamily = look.world.ui, fontSize = 11.sp)
            }
            // the × as small as drawn, its touch the 48 dp a finger needs
            if (s.clearable) Text("×", color = p.ink, fontSize = 20.sp, modifier = Modifier.testTag("ticket-clear").semantics { contentDescription = Words.of(ctx, "Clear") }
                .clip(RoundedCornerShape(50)).clickable { Tickets.clear(s) }.sizeIn(minWidth = 48.dp, minHeight = 48.dp).wrapContentSize(Alignment.TopEnd).padding(horizontal = 10.dp))
        }
        fun send(a: Notification.Action, i: Int) { if (reply.isNotBlank() && Tickets.act(ctx, a, reply.trim())) { torn = torn + i; replying = false; reply = "" } }
        val stub = s.stubs.firstOrNull()
        // at a large font the window shrinks for the keyboard once the field has the focus, and only the field was kept in
        // view: Send, under it, went below the fold. So the stubs are asked into view when the pen opens and whenever the
        // window's height changes while it is open
        val sight = remember { androidx.compose.foundation.relocation.BringIntoViewRequester() }
        val view = androidx.compose.ui.platform.LocalView.current
        androidx.compose.runtime.DisposableEffect(replying, view) {
            if (!replying) return@DisposableEffect onDispose {}
            val l = android.view.View.OnLayoutChangeListener { _, _, top, _, bottom, _, oldTop, _, oldBottom ->
                if (bottom - top != oldBottom - oldTop) scope.launch { sight.bringIntoView() } }
            view.addOnLayoutChangeListener(l); scope.launch { sight.bringIntoView() }
            onDispose { view.removeOnLayoutChangeListener(l) }
        }
        // the same where the window keeps its height and the centre makes the room itself (its imePadding)
        val ime = WindowInsets.ime; val density = androidx.compose.ui.platform.LocalDensity.current
        LaunchedEffect(replying) { if (replying) snapshotFlow { ime.getBottom(density) }.collect { if (it > 0) { withFrameNanos {}; sight.bringIntoView() } } }
        // the reply, written on a dotted line above the stubs; the keyboard's send or the Send stub sends it
        if (replying && stub != null && Tickets.replies(stub)) {
            val faint = p.inkFaint
            Box(Modifier.fillMaxWidth().padding(start = 26.dp, end = 10.dp, bottom = 6.dp).drawBehind {
                drawLine(faint, Offset(0f, size.height), Offset(size.width, size.height), 1.5.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(2f, 6f)))
            }) {
                BasicTextField(reply, { reply = it }, Modifier.fillMaxWidth().testTag("ticket-reply").padding(vertical = 6.dp), singleLine = true,
                    textStyle = TextStyle(color = p.ink, fontFamily = look.world.ui, fontSize = 14.sp), cursorBrush = SolidColor(p.accent),
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send), keyboardActions = KeyboardActions(onSend = { send(stub, 0) }))
                if (reply.isEmpty()) Text(stub.remoteInputs.firstOrNull { it.allowFreeFormInput }?.label?.toString()?.ifBlank { null } ?: Words.of("Write a reply"),
                    color = p.inkFaint, fontFamily = look.world.ui, fontSize = 14.sp, fontStyle = androidx.compose.ui.text.font.FontStyle.Italic, modifier = Modifier.padding(vertical = 6.dp))
            }
        }
        // the stubs under a perforation; a tapped one tears off (Reply first opens the pen, then sends)
        val shown = s.stubs.withIndex().filter { it.index !in torn }
        if (shown.isNotEmpty()) {
            val faint = p.inkFaint
            Row(Modifier.fillMaxWidth().bringIntoViewRequester(sight).drawBehind {
                drawLine(faint, Offset(6.dp.toPx(), 0f), Offset(size.width - 6.dp.toPx(), 0f), 2.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(2f, 6f)))
            }) {
                for ((i, a) in shown) {
                    val isReply = i == 0 && Tickets.replies(a)
                    val send = isReply && replying
                    Text(if (send) Words.of("Send") else if (isReply) Words.of("Reply") else a.title.toString(), color = if (send && reply.isBlank()) p.inkFaint else if (i == 0) p.accent else p.ink,
                        fontFamily = look.world.ui, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f).testTag("ticket-stub").heightIn(min = 40.dp).clickable {
                            when {
                                isReply && !replying -> replying = true
                                send -> send(a, i)
                                else -> if (Tickets.act(ctx, a)) torn = torn + i
                            }
                        }.wrapContentHeight(Alignment.CenterVertically).padding(horizontal = 6.dp), textAlign = androidx.compose.ui.text.style.TextAlign.Center)
                }
            }
        }
    }
}

