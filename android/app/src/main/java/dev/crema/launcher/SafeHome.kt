package dev.crema.launcher

import android.content.pm.LauncherApps
import android.os.Process
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// After home crashed twice within a minute: a home that can't crash, so the phone stays usable without the user
// having to pick another launcher. Every app by name, opened with a tap, and a way back to the full home.
@Composable
fun SafeHome(apps: LauncherApps, why: String, restore: () -> Unit) {
    val all = remember { apps.getActivityList(null, Process.myUserHandle()).sortedBy { it.label.toString().lowercase() } }
    Column(Modifier.fillMaxSize().background(Color(0xFF1C1410)).safeDrawingPadding().padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("crema had a problem and opened a simple home", color = Color(0xFFEBDFCC), fontSize = 18.sp)
        Text(why, color = Color(0xFF9A8068), fontSize = 12.sp)
        Text("Restore home", color = Color(0xFF2A1A0E), fontSize = 16.sp,
            modifier = Modifier.background(Color(0xFFD9A877)).clickable(onClick = restore).padding(horizontal = 16.dp, vertical = 10.dp))
        LazyColumn(Modifier.fillMaxWidth()) {
            items(all, key = { it.componentName.flattenToString() }) { a ->
                Text(a.label.toString(), color = Color(0xFFEBDFCC), fontSize = 17.sp,
                    modifier = Modifier.fillMaxWidth().clickable { apps.startMainActivity(a.componentName, a.user, null, null) }.padding(vertical = 12.dp))
            }
        }
    }
}
