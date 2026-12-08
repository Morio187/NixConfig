import QtQuick
import QtQuick.Shapes
import QtQuick.Effects
import qs.theme
import qs.components
import "../../services/Counter.js" as K

// The order being made, written out line by line on a ticket hung from a brass rail (like the Alt + Tab rail's):
// straight top, torn zigzag foot. Each line ticks once the cup in hand matches it.
Item {
    id: root

    property var order: null // { drink, size, shots, liquid, syrup, topping }
    property var cup: ({}) // the cup in hand, as Counter.js scores it
    readonly property var lines: {
        if (!order)
            return [];
        const d = K.drinkById[order.drink];
        return [
            { t: d.name + ", " + ({ S: "small", M: "medium", L: "large" })[order.size], ok: cup.size === order.size },
            { t: order.shots + (order.shots > 1 ? " shots" : " shot") + ` · ${order.shots * K.DOSE} g`, ok: cup.shots.length === order.shots },
            { t: order.liquid ? (order.liquid === "water" ? "hot water" : order.liquid + " milk") + " to the line" : "nothing poured", ok: cup.liquid === order.liquid && (!order.liquid || Math.abs(cup.fill - d.fill) < 0.05) },
            { t: order.syrup ? order.syrup + " syrup" : "no syrup", ok: cup.syrup === order.syrup },
            { t: order.topping ? order.topping + " on top" : "nothing on top", ok: cup.topping === order.topping }
        ];
    }
    readonly property int teeth: 5

    implicitHeight: sheet.y + sheet.height + 6

    Item {
        id: sheet
        y: 5
        width: parent.width
        height: col.implicitHeight + 40 + root.teeth
        Behavior on height { Anim { duration: Theme.anim.fast } }

        Shape {
            id: paper
            anchors.fill: parent
            visible: false
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                fillColor: Theme.c.surface
                strokeColor: Theme.c.brass
                strokeWidth: Theme.border
                joinStyle: ShapePath.RoundJoin
                PathSvg {
                    path: {
                        const w = sheet.width, h = sheet.height, z = root.teeth, n = Math.round(w / 12), t = (w - 2) / n;
                        let p = `M1 0 H${w - 1} V${h - z}`;
                        for (let i = 1; i <= n; i++)
                            p += ` L${w - 1 - (i - 0.5) * t} ${h - 1} L${w - 1 - i * t} ${h - z}`;
                        return p + " Z";
                    }
                }
            }
        }
        MultiEffect {
            source: paper
            anchors.fill: paper
            shadowEnabled: true
            shadowColor: Theme.c.shadow
            shadowBlur: 0.5
            shadowVerticalOffset: 3
        }

        Column {
            id: col
            x: 18
            y: 22
            width: parent.width - 36
            spacing: 10
            Txt {
                text: root.order ? "Order" : "Nobody in line"
                display: true
                font.pixelSize: Theme.size.large
            }
            Txt {
                visible: !root.order
                width: parent.width
                wrapMode: Text.WordWrap
                text: "Someone comes in each minute, ten wait at most."
                color: Theme.c.inkSoft
            }
            Repeater {
                model: root.lines
                Row {
                    required property var modelData
                    spacing: 10
                    MIcon {
                        anchors.verticalCenter: parent.verticalCenter
                        icon: modelData.ok ? "check_circle" : "radio_button_unchecked"
                        fill: modelData.ok ? 1 : 0
                        size: 18
                        color: modelData.ok ? Theme.c.sage : Theme.c.inkFaint
                    }
                    Txt {
                        anchors.verticalCenter: parent.verticalCenter
                        text: modelData.t
                        color: modelData.ok ? Theme.c.ink : Theme.c.inkSoft
                    }
                }
            }
        }
    }

    // the rail: a brass bar on two screws, over the ticket's top
    Rectangle {
        id: rail
        x: -14
        width: parent.width + 28
        height: 10
        radius: 5
        readonly property color metal: Qt.rgba(Theme.c.brass.r, Theme.c.brass.g, Theme.c.brass.b, 1)
        gradient: Gradient {
            GradientStop { position: 0; color: Qt.lighter(rail.metal, 1.35) }
            GradientStop { position: 0.45; color: rail.metal }
            GradientStop { position: 1; color: Qt.darker(rail.metal, 1.35) }
        }
        border.width: 1
        border.color: Qt.darker(metal, 1.5)
        Repeater {
            model: 2
            Rectangle {
                required property int index
                x: index ? parent.width - 12 : 6
                anchors.verticalCenter: parent.verticalCenter
                width: 6
                height: 6
                radius: 3
                color: Qt.darker(rail.metal, 1.6)
            }
        }
    }
}
