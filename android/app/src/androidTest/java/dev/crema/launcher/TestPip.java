package dev.crema.launcher;

import android.app.Activity;
import android.app.PictureInPictureParams;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.os.Bundle;
import android.util.Log;
import android.widget.TextView;

// a stand-in video app in the test APK (its own process, as a real one): goes into picture-in-picture, plays a quiet
// looped tone and logs each start of its window, for PipKeepsPlayingTest. Java, as TestSettingsWidget: no Kotlin here
public class TestPip extends Activity {
    private static AudioTrack track;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Log.i("crema-pip", "create");
        TextView t = new TextView(this);
        t.setText("Test video");
        setContentView(t);
        if (b != null) return;
        if (getIntent().getBooleanExtra("sound", true)) play(getApplicationContext());
        if (getIntent().getBooleanExtra("pip", true)) enterPictureInPictureMode(new PictureInPictureParams.Builder().build());
    }
    @Override protected void onDestroy() { Log.i("crema-pip", "destroy"); super.onDestroy(); }

    private static void play(Context ctx) {
        if (track != null) return;
        short[] s = new short[44100];
        for (int i = 0; i < s.length; i++) s[i] = (short) (200 * Math.sin(i * 2 * Math.PI * 220 / 44100));
        track = new AudioTrack.Builder()
            .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).build())
            .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(44100).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
            .setTransferMode(AudioTrack.MODE_STATIC).setBufferSizeInBytes(s.length * 2).build();
        track.write(s, 0, s.length);
        track.setLoopPoints(0, s.length, -1);
        track.play();
        ctx.registerReceiver(new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent i) { c.unregisterReceiver(this); track.release(); track = null; }
        }, new IntentFilter("dev.crema.test.QUIET"), Context.RECEIVER_EXPORTED);
    }
}
