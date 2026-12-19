import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components
import "../bar"
import "../../services/Counter.js" as K

// One customer in the counter's line: a regular from the bar's rim, big, with its order on a slip above it. A group's
// slip counts its drinks; the critic's is black with a pen on it, an office's has a briefcase, and the week's famous
// guest stands in a golden light. Click to make its order the one being made.
Tap {
    id: root

    property var modelData // the guest, set by the line's row for it
    property bool up: false // its order is the one on the ticket
    readonly property var wants: K.wants(modelData)
    readonly property int made: modelData.made?.length ?? 0
    readonly property int n: wants.length + made
    readonly property var first: wants[0] ?? null
    readonly property var d: first ? K.drinkById[first.drink] : null
    readonly property string vip: modelData.vip ?? ""
    readonly property bool dark: vip === "critic" && !up
    readonly property color ink: up ? Theme.c.accentInk : dark ? "#f4ece0" : Theme.c.ink
    readonly property color soft: up ? Theme.c.accentInk : dark ? "#b8a890" : Theme.c.inkSoft

    width: 84
    z: containsMouse || up ? 1 : 0
    height: 150
    tint: false

    // in through the door: a short rise and fade
    opacity: 0
    property real rise: 12
    Component.onCompleted: {
        opacity = 1;
        rise = 0;
    }
    Behavior on opacity { Anim { duration: Theme.anim.slow } }
    Behavior on rise { Anim { duration: Theme.anim.slow } }

    // the famous guest's light, behind it, and a few glints round it
    Shape {
        visible: root.vip === "star"
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: "transparent"
            fillGradient: RadialGradient {
                centerX: root.width / 2; centerY: root.height - 44 + root.rise; centerRadius: 46
                focalX: centerX; focalY: centerY
                GradientStop { position: 0; color: "#80f6dc90" }
                GradientStop { position: 0.6; color: "#30f6dc90" }
                GradientStop { position: 1; color: "#00f6dc90" }
            }
            startX: root.width / 2 - 46; startY: root.height - 44 + root.rise
            PathArc { x: root.width / 2 + 46; y: root.height - 44 + root.rise; radiusX: 46; radiusY: 46 }
            PathArc { x: root.width / 2 - 46; y: root.height - 44 + root.rise; radiusX: 46; radiusY: 46 }
        }
    }
    Repeater {
        model: root.vip === "star" ? 3 : 0
        MIcon {
            required property int index
            readonly property var at: [[8, 70, 12], [70, 62, 9], [64, 104, 7]][index]
            x: at[0]
            y: at[1] + root.rise
            icon: "star"
            fill: 1
            size: at[2]
            color: "#e8c160"
        }
    }

    Rectangle {
        id: slip
        anchors.horizontalCenter: parent.horizontalCenter
        y: root.rise
        width: 80
        height: 44
        radius: Theme.radiusSmall
        color: root.up ? Theme.c.accent : root.dark ? "#120d0b" : Theme.c.raised
        border.width: root.vip === "star" || root.vip === "critic" ? (root.containsMouse ? 2 : 1.5) : root.containsMouse && !root.up ? 1 : 0
        border.color: root.vip === "star" || root.vip === "critic" ? "#c9a25a" : Theme.c.inkFaint
        Behavior on color { CAnim { duration: Theme.anim.fast } }
        Column {
            anchors.centerIn: parent
            Txt {
                anchors.horizontalCenter: parent.horizontalCenter
                text: root.vip === "office" ? `Office · ${root.n}` : root.vip === "catering" ? `Catering · ${root.n}` : (root.d?.name ?? "") + (root.wants.length > 1 ? ` +${root.wants.length - 1}` : "")
                width: Math.min(implicitWidth, slip.width - 8) // a long name stays on its slip
                elide: Text.ElideRight
                font.pixelSize: Theme.size.small
                font.weight: Font.DemiBold
                color: root.ink
            }
            Txt {
                anchors.horizontalCenter: parent.horizontalCenter
                text: root.n > 1 ? `${root.made} of ${root.n} made`
                    : !root.first ? "" : root.first.size + (root.first.ware === "paper" ? " · to go" : "") + (root.first.shots > 1 ? ` · ${root.first.shots} shots` : "")
                width: Math.min(implicitWidth, slip.width - 8)
                elide: Text.ElideRight
                font.pixelSize: Theme.size.small
                color: root.soft
            }
        }
        // a badge on its corner: who this is
        Rectangle {
            visible: root.vip !== ""
            x: -7
            y: -7
            width: 22
            height: 22
            radius: 11
            color: root.vip === "critic" ? "#f4ece0" : root.vip === "star" ? "#c9a25a" : Theme.c.surface
            border.width: 1
            border.color: root.vip === "critic" ? "#2b2420" : Theme.c.brass
            MIcon {
                anchors.centerIn: parent
                icon: ({ critic: "edit", star: "star", office: "business_center", catering: "takeout_dining" })[root.vip] ?? "star"
                fill: 1
                size: 14
                color: root.vip === "star" ? "#fff8e6" : root.vip === "office" || root.vip === "catering" ? Theme.c.ink : "#2b2420"
            }
        }
    }
    // the regular itself, feet on the counter's edge
    PropShape {
        kind: root.modelData.kind
        x: root.width / 2
        y: root.height - 14 + root.rise
        scale: 11
    }
}
