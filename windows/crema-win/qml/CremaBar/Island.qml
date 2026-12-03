import QtQuick
import QtQuick.Window
import CremaWin
import qs.theme
import qs.components

// One glass island as its own always-on-top window, sized to its content. Windows blurs behind it
// (Sys.decorate), standing in for Hyprland's layer-rule blur; the space between islands stays the desktop's.
Window {
    id: win

    default property alias content: glass.data
    property int contentWidth: 0
    property bool alignRight: false
    readonly property int edge: 10 // GlazeWM's outer gap
    // a fullscreen window on this monitor (a video, a game): the island steps aside until it goes
    readonly property bool covered: Desk.fullscreen.length > 0 && Desk.fullscreen.indexOf(Desk.monitorOf(win)) >= 0

    width: glass.width
    height: Theme.barHeight
    x: alignRight ? Screen.virtualX + Screen.width - width - edge : Screen.virtualX + edge
    y: Screen.virtualY + edge
    color: "transparent"
    flags: Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool | Qt.WindowDoesNotAcceptFocus
    visible: !covered

    Glass {
        id: glass
        width: win.contentWidth + 12
        height: Theme.barHeight
        Behavior on width { Anim { duration: Theme.anim.fast } }
    }

    Component.onCompleted: Sys.decorate(win)
}
