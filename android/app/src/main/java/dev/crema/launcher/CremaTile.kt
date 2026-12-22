package dev.crema.launcher

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService

// crema's quick-settings tile: the looks, one pull and a tap away, with the look worn now as its subtitle. Read each
// time the shade opens (and asked again on a look change, CremaWidgets.refresh), so nothing runs in between
class CremaTile : TileService() {
    override fun onStartListening() {
        val t = qsTile ?: return
        t.label = getString(R.string.tile_looks)
        t.subtitle = Looks.byId(this, getSharedPreferences("crema", Context.MODE_PRIVATE).getString("look", "") ?: "").name
        t.state = Tile.STATE_INACTIVE // an action, not a switch: nothing to show as on
        t.updateTile()
    }

    override fun onClick() {
        // home opens with the looks up (HomeActivity reads the "looks" extra); the shade folds away
        val open = Runnable {
            startActivityAndCollapse(PendingIntent.getActivity(this, 0,
                Intent(this, HomeActivity::class.java).putExtra("looks", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
        }
        if (isLocked) unlockAndRun(open) else open.run()
    }
}
