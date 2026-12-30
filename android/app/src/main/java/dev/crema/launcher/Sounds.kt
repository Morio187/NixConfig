package dev.crema.launcher

import android.app.NotificationManager
import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.SoundPool

// The laptop's sounds (assets/sounds, made by crema/dev/make-sounds.py, Ogg here), with its gaps: a sound plays at most once
// in its gap, so a purr re-plays just before its 2.6 s file fades. A look with a sound family plays its own take.
// Three groups, each with its switch in Home settings, under one volume; the phone on silent, on vibrate or in
// Do not disturb mutes them all, as the laptop's Do not disturb does.
object Sounds {
    private var pool: SoundPool? = null
    private val ids = HashMap<String, Int>()
    private val last = HashMap<String, Long>()
    private val gaps = mapOf("purr" to 2200L, "meow" to 4000L, "chirp" to 300L, "click" to 150L, "whoosh" to 400L)
    private val familySounds = setOf("notification", "lock", "unlock", "dismiss", "bell", "quest", "click", "whoosh")
    private val groups = mapOf("purr" to "cat", "meow" to "cat", "chirp" to "cat", "quest" to "club", "click" to "taps", "whoosh" to "taps", "plug" to "taps")
    var family = ""
    @Volatile var heard: MutableList<String>? = null // the tests' ear, as Haptics.heard

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE)
    // taps are off until asked for: the phone's own launcher is silent
    fun on(ctx: Context, group: String) = prefs(ctx).getBoolean("sound-$group", group != "taps")
    fun switch(ctx: Context, group: String, on: Boolean) = prefs(ctx).edit().putBoolean("sound-$group", on).apply()
    fun volume(ctx: Context) = prefs(ctx).getFloat("soundVolume", 0.5f)
    fun volume(ctx: Context, v: Float) = prefs(ctx).edit().putFloat("soundVolume", v).apply()
    private fun quiet(ctx: Context) = ctx.getSystemService(AudioManager::class.java).ringerMode != AudioManager.RINGER_MODE_NORMAL ||
        ctx.getSystemService(NotificationManager::class.java).currentInterruptionFilter > NotificationManager.INTERRUPTION_FILTER_ALL

    fun play(ctx: Context, name: String, sample: Boolean = false) { // a sample is the volume slider's: heard whatever is switched off
        val now = System.currentTimeMillis()
        val v = volume(ctx)
        if (v <= 0f || !sample && !on(ctx, groups.getValue(name)) || now - (last[name] ?: 0) < (gaps[name] ?: 150) || quiet(ctx)) return
        last[name] = now
        heard?.let { synchronized(it) { it.add(name) } }
        val p = pool ?: SoundPool.Builder().setMaxStreams(4)
            .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION).build()).build().also { pool = it }
        val file = if (family.isNotEmpty() && name in familySounds) "sounds/$family/$name.ogg" else "sounds/$name.ogg"
        val id = ids[file]
        if (id != null) { p.play(id, v, v, 0, 0, 1f); return }
        // the first play loads it and plays once loaded
        p.setOnLoadCompleteListener { sp, sid, status -> if (status == 0 && sid == ids[file]) sp.play(sid, v, v, 0, 0, 1f) }
        ids[file] = p.load(ctx.assets.openFd(file), 1)
    }
}
