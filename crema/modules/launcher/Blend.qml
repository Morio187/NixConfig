import QtQuick
import QtQuick.Shapes
import Quickshell
import qs.theme
import qs.components

// A house blend: a pinned app as a kraft coffee bag with a crimped, tin-tied top and the app's icon
// on its label. `ghost` draws only the outline, for the empty shelf. Live: unread tickets from the app put a
// round price sticker on its shoulder, and while it plays music its tag shows the track.
Tap {
    id: root

    property var entry: null
    property bool ghost: false
    property int unread: 0
    property string track: ""
    readonly property bool world: !!Theme.world.props // a theme world shelves the app's own tile, not a coffee bag
    readonly property color kraft: Theme.c.accentSoft
    readonly property color fold: Qt.darker(kraft, 1.18)
    readonly property color seam: Qt.darker(kraft, 1.45)

    tint: false
    enabled: !ghost
    acceptedButtons: Qt.LeftButton | Qt.RightButton
    implicitWidth: 72
    implicitHeight: 86

    Item {
        id: bag

        anchors.horizontalCenter: parent.horizontalCenter
        width: 52
        height: 64
        y: root.containsMouse ? 0 : 3 // lifted off the shelf under the pointer
        Behavior on y { Anim { duration: Theme.anim.fast } }

        // in a theme world: the app's tile in the world's own frame, or an empty dashed spot on the empty shelf
        AppIcon {
            visible: root.world && !root.ghost
            anchors.horizontalCenter: parent.horizontalCenter
            y: 14
            width: 46
            height: 46
            name: root.entry?.icon ?? ""
            source: root.entry ? Quickshell.iconPath(root.entry.icon, true) : ""
            sourceSize: Qt.size(46, 46)
        }
        Rectangle {
            visible: root.world && root.ghost
            anchors.horizontalCenter: parent.horizontalCenter
            y: 14
            width: 46
            height: 46
            radius: Theme.r(6)
            color: "transparent"
            border.width: 1
            border.color: Theme.c.inkFaint
            opacity: 0.6
        }
        Shape {
            visible: !root.world
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer

            // the bag's shadow on the shelf, narrower while it is lifted
            ShapePath {
                strokeColor: "transparent"
                fillColor: root.ghost ? "transparent" : Theme.c.shadow
                PathAngleArc { centerX: 26; centerY: 66 - bag.y; radiusX: 18 + bag.y; radiusY: 2; startAngle: 0; sweepAngle: 360 }
            }
            // the body, a little wider at the base
            ShapePath {
                strokeColor: root.ghost ? Theme.c.inkFaint : root.seam
                strokeWidth: 1
                strokeStyle: root.ghost ? ShapePath.DashLine : ShapePath.SolidLine
                dashPattern: [3, 2]
                joinStyle: ShapePath.RoundJoin
                fillGradient: root.ghost ? null : body
                fillColor: "transparent"
                PathSvg { path: "M8.5 16 L43.5 16 L46.5 60 Q46.7 63 43.5 63 L8.5 63 Q5.3 63 5.5 60 Z" }
            }
            // side gussets
            ShapePath {
                strokeColor: root.ghost ? "transparent" : Qt.alpha(root.seam, 0.35)
                strokeWidth: 1
                fillColor: "transparent"
                PathSvg { path: "M12 18 L11 61 M40 18 L41 61" }
            }
            // the rolled top, crimped along its edge
            ShapePath {
                strokeColor: root.ghost ? Theme.c.inkFaint : root.seam
                strokeWidth: 1
                strokeStyle: root.ghost ? ShapePath.DashLine : ShapePath.SolidLine
                dashPattern: [3, 2]
                joinStyle: ShapePath.RoundJoin
                fillColor: root.ghost ? "transparent" : root.fold
                PathSvg { path: "M9 16 L9.5 6 l2.75 -2 l2.75 2 l2.75 -2 l2.75 2 l2.75 -2 l2.75 2 l2.75 -2 l2.75 2 l2.75 -2 l2.75 2 l2.75 -2 l2.75 2 L43 16 Z" }
            }
            // the tin tie across the fold, longer than the bag is wide
            ShapePath {
                strokeColor: root.ghost ? "transparent" : Qt.rgba(Theme.c.brass.r, Theme.c.brass.g, Theme.c.brass.b, 1)
                strokeWidth: 2.2
                capStyle: ShapePath.RoundCap
                fillColor: "transparent"
                startX: 5
                startY: 11
                PathLine { x: 47; y: 11 }
            }
        }

        LinearGradient {
            id: body
            x1: 5
            x2: 47
            GradientStop { position: 0; color: Qt.darker(root.kraft, 1.08) }
            GradientStop { position: 0.35; color: root.kraft }
            GradientStop { position: 1; color: Qt.darker(root.kraft, 1.12) }
        }

        // the label, with the app's icon printed on it
        Rectangle {
            visible: !root.ghost && !root.world
            x: 13
            y: 25
            width: 26
            height: 28
            radius: Theme.r(3)
            color: Theme.c.foam
            border.width: 1
            border.color: Qt.alpha(root.seam, 0.4)

            AppIcon {
                anchors.centerIn: parent
                width: 20
                height: 20
                name: root.entry?.icon ?? ""
                source: root.entry ? Quickshell.iconPath(root.entry.icon, true) : ""
                sourceSize: Qt.size(20, 20)
            }
        }

        // a price sticker slapped on the shoulder, a little crooked
        Rectangle {
            visible: root.unread > 0 && !root.ghost
            x: 33
            y: 13
            width: Math.max(17, count.implicitWidth + 8)
            height: 17
            radius: Theme.r(8.5)
            rotation: -8
            color: Theme.c.accent
            border.width: 1
            border.color: Qt.darker(Theme.c.accent, 1.25)

            Txt {
                id: count
                anchors.centerIn: parent
                display: true
                text: Math.min(root.unread, 99)
                color: Theme.c.accentInk
                font.pixelSize: 10
                font.weight: Font.DemiBold
            }
        }
    }

    // its tag: the name, or the track while it plays
    Row {
        visible: !root.ghost
        anchors.horizontalCenter: parent.horizontalCenter
        y: 70
        spacing: 1

        MIcon {
            visible: root.track !== ""
            anchors.verticalCenter: parent.verticalCenter
            icon: "music_note"
            size: 12
            color: Theme.c.accent
        }
        Txt {
            width: Math.min(implicitWidth, root.width - (root.track ? 13 : 0))
            text: root.track || (root.entry?.name ?? "")
            color: root.track ? Theme.c.accent : Theme.c.inkSoft
            font.pixelSize: Theme.size.small
        }
    }
}
