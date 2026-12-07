import QtQuick
import Quickshell
import qs.theme
import qs.services as Svc // bare State would be QtQuick's State type

// The café club: a window like Settings, with the tabs down the left and the account's card under them.
// Opened with Super+B, from the wardrobe, a club notification or `qs ipc call crema club <tab>`.
LazyLoader {
    id: root

    active: Svc.State.club

    FloatingWindow {
        id: win

        title: "Café club"
        implicitWidth: 920
        implicitHeight: 700
        color: Theme.c.surface

        onVisibleChanged: if (!visible) Svc.State.club = false
        onClosed: Svc.State.club = false

        Item {
            anchors.fill: parent
            focus: true
            Keys.onEscapePressed: Svc.State.club = false

            ClubBody { anchors.fill: parent }
        }
    }
}
