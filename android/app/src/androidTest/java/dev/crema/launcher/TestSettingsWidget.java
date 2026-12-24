package dev.crema.launcher;

import android.app.Activity;
import android.appwidget.AppWidgetProvider;
import android.os.Bundle;
import android.widget.TextView;

// a widget that can be set up again (reconfigurable), for the frame's Widget settings chip; its initial layout is all
// it draws. Java, as TestListWidget: the test APK's process has no Kotlin runtime
public class TestSettingsWidget extends AppWidgetProvider {
    // its setup: one line to find on screen, and back closes it
    public static class Setup extends Activity {
        @Override protected void onCreate(Bundle b) {
            super.onCreate(b);
            TextView t = new TextView(this);
            t.setText("Test widget setup");
            setContentView(t);
        }
    }
}
