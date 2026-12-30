package dev.crema.launcher

import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.SoundPool
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.nio.ByteOrder
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit
import kotlin.math.abs

// the Ogg sounds against the laptop's WAVs (sounds.json, written by tools/export.js): decoded by the phone, each is as
// long as its WAV and starts when it does, so no silence is added and no end is cut; and SoundPool takes every one
class SoundFilesTest {
    private val ins = InstrumentationRegistry.getInstrumentation()
    private val facts = JSONObject(ins.context.assets.open("sounds.json").reader().readText())
    private val files = facts.keys().asSequence().toList()

    @Test fun everySoundKeepsItsLengthAndStart() {
        assertTrue("only ${files.size} sounds", files.size >= 157)
        val wrong = mutableListOf<String>(); var most = 0; var latest = 0
        for (f in files) {
            val want = facts.getJSONObject(f); val pcm = decode(f)
            val whole = pcm.sumOf { it.toDouble() * it }; var sum = 0.0
            val start = pcm.indexOfFirst { sum += it.toDouble() * it; sum >= whole / 100 }
            val longer = pcm.size - want.getInt("frames"); val later = start - want.getInt("start")
            if (abs(longer) > abs(most)) most = longer
            if (abs(later) > abs(latest)) latest = later
            if (abs(longer) > 441 || abs(later) > 441) wrong += "$f: $longer frames longer, starts $later later" // 10 ms
        }
        android.util.Log.i("crema-count", "sounds: ${files.size}, length off by at most $most frames, start by at most $latest")
        assertEquals(emptyList<String>(), wrong)
    }

    @Test fun soundPoolLoadsEverySound() {
        val pool = SoundPool.Builder().build(); val done = LinkedBlockingQueue<Pair<Int, Int>>()
        try {
            pool.setOnLoadCompleteListener { _, id, status -> done += id to status }
            val ids = files.associateBy { f -> ins.targetContext.assets.openFd("sounds/$f").use { pool.load(it, 1) } }
            val bad = files.mapNotNull { val (id, status) = done.poll(10, TimeUnit.SECONDS) ?: return@mapNotNull "not loaded"; if (status == 0) null else ids[id] }
            assertEquals(emptyList<String>(), bad)
        } finally { pool.release() }
    }

    private fun decode(file: String): ShortArray {
        val ex = MediaExtractor(); ins.targetContext.assets.openFd("sounds/$file").use { ex.setDataSource(it) }
        val format = ex.getTrackFormat(0); ex.selectTrack(0)
        assertEquals(file, 44100, format.getInteger(MediaFormat.KEY_SAMPLE_RATE))
        val codec = MediaCodec.createDecoderByType(format.getString(MediaFormat.KEY_MIME)!!)
        val out = ArrayList<ShortArray>(); val info = MediaCodec.BufferInfo(); var fed = false
        try {
            codec.configure(format, null, null, 0); codec.start()
            while (true) {
                if (!fed) { val i = codec.dequeueInputBuffer(0)
                    if (i >= 0) { val n = ex.readSampleData(codec.getInputBuffer(i)!!, 0)
                        fed = n < 0
                        codec.queueInputBuffer(i, 0, maxOf(n, 0), if (fed) 0 else ex.sampleTime, if (fed) MediaCodec.BUFFER_FLAG_END_OF_STREAM else 0)
                        if (!fed) ex.advance() } }
                val o = codec.dequeueOutputBuffer(info, 10_000)
                if (o < 0) continue
                out += codec.getOutputBuffer(o)!!.order(ByteOrder.nativeOrder()).asShortBuffer().let { b -> ShortArray(b.remaining()).also { b.get(it) } }
                codec.releaseOutputBuffer(o, false)
                if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) break
            }
        } finally { codec.release(); ex.release() }
        return out.fold(ShortArray(0)) { a, b -> a + b }
    }
}
