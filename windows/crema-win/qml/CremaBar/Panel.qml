import QtQuick
import QtQuick.Window
import CremaWin
import qs.services as Svc

// A crema panel (launcher, control centre) as its own window, sized to its glass so Windows' blur stays
// behind the glass only. It takes the keyboard when it opens and closes when another window is clicked,
// standing in for the full-screen catcher the Wayland panels use.
Window {
    id: win

    property bool shown: false
    property bool fading: false // still on screen while the glass fades out

    color: "transparent"
    flags: Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool
    visible: shown || fading

    onVisibleChanged: if (visible) Qt.callLater(() => {
        win.raise();
        win.requestActivate();
        Sys.activate(win);
    })
    onActiveChanged: if (!active && shown) Svc.State.close()

    Component.onCompleted: Sys.decorate(win)
}
