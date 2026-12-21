package dev.crema.launcher

import android.content.Context
import android.media.AudioAttributes
import android.media.SoundPool

// The laptop's sounds (assets/sounds, made by crema/dev/make-sounds.py), with its gaps: a sound plays at most once
// in its gap, so a purr re-plays just before its 2.6 s file fades. A look with a sound family plays its own take.
object Sounds {
    private var pool: SoundPool? = null
    private val ids = HashMap<String, Int>()
    private val last = HashMap<String, Long>()
    private val gaps = mapOf("purr" to 2200L, "meow" to 4000L, "chirp" to 300L, "click" to 150L, "whoosh" to 400L)
    private val familySounds = setOf("notification", "lock", "unlock", "dismiss", "bell", "quest", "click", "whoosh")
    var on = true
    var family = ""

    fun play(ctx: Context, name: String) {
        val now = System.currentTimeMillis()
        if (!on || now - (last[name] ?: 0) < (gaps[name] ?: 150)) return
        last[name] = now
        val p = pool ?: SoundPool.Builder().setMaxStreams(4)
            .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION).build()).build().also { pool = it }
        val file = if (family.isNotEmpty() && name in familySounds) "sounds/$family/$name.wav" else "sounds/$name.wav"
        val id = ids[file]
        if (id != null) { p.play(id, 0.5f, 0.5f, 0, 0, 1f); return }
        // the first play loads it and plays once loaded
        p.setOnLoadCompleteListener { sp, sid, status -> if (status == 0 && sid == ids[file]) sp.play(sid, 0.5f, 0.5f, 0, 0, 1f) }
        ids[file] = p.load(ctx.assets.openFd(file), 1)
    }
}
