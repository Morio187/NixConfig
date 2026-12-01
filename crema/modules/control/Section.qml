import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components

// One block of the control centre. Rises and fades in `order * 20` ms after the panel opens.
ColumnLayout {
    id: root

    property int order: 0
    property bool open: false
    property real p: 1

    Layout.fillWidth: true
    spacing: Theme.gap
    opacity: p
    transform: Translate { y: (1 - root.p) * 8 }

    onOpenChanged: {
        if (open) {
            p = 0;
            enter.restart();
        }
    }

    SequentialAnimation {
        id: enter
        PauseAnimation { duration: root.order * 20 }
        Anim { target: root; property: "p"; to: 1 }
    }
}
