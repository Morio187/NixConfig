package dev.crema.launcher

import android.app.AppOpsManager
import android.app.usage.StorageStatsManager
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.LauncherActivityInfo
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

// The drawer's order, as the Pixel's: by name (the default), by last use, or newest install first; and a dot on the
// apps installed since the drawer was last opened. Last use needs usage access, which only the system's settings
// screen grants: asked for only when the user picks that order, and by name while it is not granted.
// Not done: bulk uninstall (the system asks to confirm each app anyway, so it saves nothing) and drawer folders
// (home already has folders; a second kind in the A-Z list would break the scroller's letters).
object DrawerSort {
    var order by mutableStateOf("name"); private set // "name", "used", "installed" or "kind"
    var granted by mutableStateOf(false); private set // usage access
    private var loaded = false
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)

    fun of(ctx: Context): DrawerSort { if (!loaded) { loaded = true; order = prefs(ctx).getString("drawerSort", "name")!!; recheck(ctx) }; return this }
    fun set(ctx: Context, o: String) { of(ctx); order = o; prefs(ctx).edit().putString("drawerSort", o).apply() }
    fun recheck(ctx: Context) { granted = canUsage(ctx) }
    // what the drawer really sorts by
    val effective get() = if (order == "used" && !granted) "name" else order

    fun canUsage(ctx: Context) = ctx.getSystemService(AppOpsManager::class.java)
        .unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, android.os.Process.myUid(), ctx.packageName) == AppOpsManager.MODE_ALLOWED
    fun askUsage(ctx: Context) = tryOpen(ctx, "Usage access isn't available") {
        ctx.startActivity(Intent(android.provider.Settings.ACTION_USAGE_ACCESS_SETTINGS, android.net.Uri.fromParts("package", ctx.packageName, null)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    // first install per package, for the order and the new dot; set by ordered()
    internal var installed by mutableStateOf<Map<String, Long>>(emptyMap())
    // apps installed after this wear the dot, for this opening of the drawer; the next opening clears them
    internal var since by mutableLongStateOf(Long.MAX_VALUE)
    // one more at each opening: since stays the same over the first openings (drawerSeen not yet written), so what is read anew keys on this
    internal var openings by mutableIntStateOf(0)
    fun opened(ctx: Context) {
        recheck(ctx) // access may have been taken back meanwhile
        val now = System.currentTimeMillis()
        since = prefs(ctx).getLong("drawerSeen", now) // never opened before: nothing counts as new
        prefs(ctx).edit().putLong("drawerSeen", now).apply()
        openings++
    }
    fun isNew(a: LauncherActivityInfo) = (installed[a.componentName.packageName] ?: 0L) > since

    // a package's first install as this user knows it; 0 for one only another profile has
    fun installTime(ctx: Context, pkg: String) = runCatching { ctx.packageManager.getPackageInfo(pkg, 0).firstInstallTime }.getOrDefault(0L)
    internal fun lastUsed(ctx: Context): Map<String, Long> {
        val now = System.currentTimeMillis()
        return ctx.getSystemService(UsageStatsManager::class.java).queryAndAggregateUsageStats(now - 365L * 24 * 3600 * 1000, now).mapValues { it.value.lastTimeUsed }
    }

    // the long-press menu's line: install date, and the size when usage access lets crema read it. Blocking: call off the main thread
    fun facts(ctx: Context, a: LauncherActivityInfo): String? {
        val at = installTime(ctx, a.componentName.packageName).takeIf { it > 0 }
            ?.let { "Installed " + java.text.DateFormat.getDateInstance(java.text.DateFormat.MEDIUM).format(java.util.Date(it)) }
        val size = if (!canUsage(ctx)) null else runCatching {
            val s = ctx.getSystemService(StorageStatsManager::class.java).queryStatsForPackage(a.applicationInfo.storageUuid, a.componentName.packageName, a.user)
            android.text.format.Formatter.formatShortFileSize(ctx, s.appBytes + s.dataBytes + s.cacheBytes)
        }.getOrNull()
        return listOfNotNull(at, size).joinToString(" · ").ifEmpty { null }
    }
}

// the pure orders, free of Android so the JVM tests reach them. Ties, and apps never used, go by name
object Orders {
    const val OTHER = "Other" // the last shelf: apps that name no category
    fun <T> sort(apps: List<T>, order: String, label: (T) -> String, used: (T) -> Long, installed: (T) -> Long, kind: (T) -> String = { "" }): List<T> {
        val byName = compareBy<T> { label(it).lowercase() }
        return when (order) {
            "used" -> apps.sortedWith(compareByDescending(used).then(byName))
            "installed" -> apps.sortedWith(compareByDescending(installed).then(byName))
            "kind" -> apps.sortedWith(compareBy<T> { kind(it) == OTHER }.thenBy(kind).then(byName))
            else -> apps.sortedWith(byName)
        }
    }

    // the drawer's suggested row: the apps used last, newest first; never used, none
    fun <T> suggested(apps: List<T>, used: (T) -> Long, n: Int): List<T> =
        apps.filter { used(it) > 0 }.sortedByDescending(used).take(n)
}

// the suggested row's apps, as the Pixel's drawer shows them at its top: read anew at each opening (DrawerSort.openings
// moves then), off the main thread, from usage access; none without it. The drawer's row, the dock's free places and Today each have their own switch
@Composable
fun suggestedApps(all: List<LauncherActivityInfo>, n: Int): List<LauncherActivityInfo> {
    val ctx = LocalContext.current
    val sort = DrawerSort.of(ctx)
    // access given or taken back in Android's settings: the dock has no drawer opening to notice it
    androidx.lifecycle.compose.LifecycleEventEffect(androidx.lifecycle.Lifecycle.Event.ON_RESUME) { sort.recheck(ctx) }
    val list by produceState(emptyList<LauncherActivityInfo>(), all, sort.granted, DrawerSort.openings, HomePrefs.unsuggestedTurn.intValue) {
        value = if (!sort.granted) emptyList() else withContext(Dispatchers.IO) {
            val used = runCatching { DrawerSort.lastUsed(ctx) }.getOrDefault(emptyMap())
            val never = HomePrefs.unsuggested(ctx) + ctx.packageName
            Orders.suggested(all.filter { it.componentName.packageName !in never }, { used[it.componentName.packageName] ?: 0L }, n)
        }
    }
    return list
}

// the drawer's list in the chosen order; the install times (and usage, for that order) read off the main thread
@Composable
fun orderedApps(all: List<LauncherActivityInfo>): List<LauncherActivityInfo> {
    val ctx = LocalContext.current
    val sort = DrawerSort.of(ctx)
    val order = sort.effective
    val times by produceState<Pair<Map<String, Long>, Map<String, Long>>?>(null, all, order) {
        value = withContext(Dispatchers.IO) {
            all.map { it.componentName.packageName }.distinct().associateWith { DrawerSort.installTime(ctx, it) } to
                (if (order == "used") runCatching { DrawerSort.lastUsed(ctx) }.getOrDefault(emptyMap()) else emptyMap())
        }
    }
    LaunchedEffect(times) { times?.let { DrawerSort.installed = it.first } }
    return remember(all, order, times) {
        val (inst, used) = times ?: return@remember all // the name order the list already has, until the times are read
        Orders.sort(all, order, { it.title }, { used[it.componentName.packageName] ?: 0L }, { inst[it.componentName.packageName] ?: 0L }, Folder::kind)
    }
}

// the new-app dot: the accent, at the plate's top left (the notification dot keeps the top right)
@Composable
fun BoxScope.NewDot(a: LauncherActivityInfo, p: Palette) {
    if (DrawerSort.isNew(a)) Box(Modifier.align(Alignment.TopStart).offset(8.dp, 0.dp).size(7.dp).background(p.accent, CircleShape).testTag("new-dot"))
}
