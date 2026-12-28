package dev.crema.launcher;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

// a widget with a 40-row list, filled in place (no service), for WidgetScrollTest; its rows in the theme's colours (test_row). Java: it runs in the test APK's own
// process, which has no Kotlin runtime (the test APK leaves the app's libraries out)
public class TestListWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        RemoteViews.RemoteCollectionItems.Builder rows = new RemoteViews.RemoteCollectionItems.Builder().setViewTypeCount(1);
        for (int i = 0; i < 40; i++) {
            RemoteViews row = new RemoteViews(ctx.getPackageName(), dev.crema.launcher.test.R.layout.test_row);
            row.setTextViewText(android.R.id.text1, "Row " + i);
            rows.addItem(i, row);
        }
        RemoteViews.RemoteCollectionItems items = rows.build();
        for (int id : ids) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), dev.crema.launcher.test.R.layout.test_list_widget);
            v.setRemoteAdapter(dev.crema.launcher.test.R.id.list, items);
            mgr.updateAppWidget(id, v);
        }
    }
}
