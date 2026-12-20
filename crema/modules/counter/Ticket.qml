import QtQuick
import QtQuick.Shapes
import QtQuick.Effects
import qs.theme
import qs.components
import qs.services as Svc
import "../../services/Counter.js" as K

// The order being made, written out line by line on a ticket hung from a brass rail (like the Alt + Tab rail's):
// straight top, torn zigzag foot. Each line ticks once the cup in hand matches it. A group's drinks are chips above
// the lines: the ones on the tray ticked, the rest to click, the one being made lit.
Item {
    id: root

    property var order: null // { drink, size, ware, shots, liquid, syrup, topping, decaf, tea, note }
    property var cup: ({}) // the cup in hand, as Counter.js scores it
    property var group: [] // all its drinks still to make, order among them
    property int part: 0
    property var made: [] // the ones on the tray
    property string vip: ""
    property real due: 0 // a catering order's deadline, ms
    signal choose(int i)
    readonly property var lines: {
        if (!order)
            return [];
        const d = K.drinkById[order.drink], a = K.aim(order), milk = d.liquid === "milk";
        const l = [
            { t: d.name + ", " + K.wareText(order), ok: cup.size === order.size && (cup.ware ?? "glass") === (order.ware ?? "glass") },
            order.tea ? { t: `a ${order.tea} tea bag`, ok: cup.tea === order.tea }
                : { t: !order.shots ? "no coffee" : order.shots + (order.shots > 1 ? " shots" : " shot") + ` · ${order.shots * K.DOSE} g` + (order.decaf ? " · decaf" : ""),
                    ok: cup.shots.length === order.shots && !!cup.decaf === !!order.decaf },
            { t: order.liquid ? K.milkNames[order.liquid] + " to the line" : "nothing poured", ok: cup.liquid === order.liquid && (!order.liquid || Math.abs(cup.fill - a.fill) < 0.05) }
        ];
        if (d.iced)
            l.push({ t: "over ice", ok: !!cup.ice });
        if (milk)
            l.push({ t: K.milkText(order), ok: d.iced ? !!cup.ice : Math.abs((cup.temp ?? 0) - a.temp) <= K.WARM && Math.abs((cup.foam ?? 0) - a.foam) <= 0.15 });
        l.push({ t: order.syrup ? (K.syrupNames[order.syrup] ?? order.syrup) + " syrup" : "no syrup", ok: cup.syrup === order.syrup });
        l.push({ t: order.topping ? K.toppingNames[order.topping] + " on top" : "nothing on top", ok: cup.topping === order.topping });
        if (order.pastry)
            l.push({ t: `with ${K.pastryNames[order.pastry]}`, ok: cup.pastry === order.pastry });
        return l;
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
            shadowBlur: Theme.blur(0.5)
            shadowVerticalOffset: 3
        }

        Column {
            id: col
            x: 18
            y: 22
            width: parent.width - 36
            spacing: 10
            Txt {
                text: !root.order ? "Nobody in line" : ({ critic: "The critic", star: "A famous guest", office: "An office order", catering: "A catering order", late: "A catering order, late" })[root.vip]
                    ?? (root.group.length + root.made.length > 1 ? `Order for ${root.group.length + root.made.length}` : "Order")
                display: true
                font.pixelSize: Theme.size.large
            }
            Txt {
                visible: root.order !== null && root.vip !== ""
                width: parent.width
                wrapMode: Text.WordWrap
                font.italic: true
                font.pixelSize: Theme.size.small
                color: Theme.c.inkSoft
                text: ({ critic: "A cup of 95 or more pays ten times over, and a café star", star: "Pays five times over, and signs a photo for the wall",
                    office: "All to go, half as much again",
                    catering: `All to go, three times the pay, ${Math.max(0, Math.ceil((root.due - Svc.Time.now.getTime()) / 60000))} min to make them`,
                    late: "Past its time: half as much again, not three times" })[root.vip] ?? ""
            }
            Txt { // what they asked for on top of the drink
                visible: !!root.order?.note
                text: `“${root.order?.note ?? ""}”`
                font.italic: true
                font.pixelSize: Theme.size.title
                font.weight: Font.DemiBold
                color: Theme.c.cherry
            }
            Flow { // a group's drinks
                visible: root.group.length + root.made.length > 1
                width: parent.width
                spacing: 6
                Repeater {
                    model: root.made
                    Rectangle {
                        required property var modelData
                        width: doneName.implicitWidth + 30
                        height: 24
                        radius: 12
                        color: "transparent"
                        border.width: 1
                        border.color: Theme.c.sage
                        MIcon {
                            x: 6
                            anchors.verticalCenter: parent.verticalCenter
                            icon: "check"
                            size: 14
                            color: Theme.c.sage
                        }
                        Txt {
                            id: doneName
                            x: 22
                            anchors.verticalCenter: parent.verticalCenter
                            text: K.drinkById[modelData.drink]?.name ?? ""
                            font.pixelSize: Theme.size.small
                            color: Theme.c.inkSoft
                        }
                    }
                }
                Repeater {
                    model: root.group
                    Tap {
                        id: chip
                        required property var modelData
                        required property int index
                        readonly property bool on: index === root.part
                        width: chipName.implicitWidth + 18
                        height: 24
                        radius: 12
                        tint: false
                        onClicked: root.choose(index)
                        Rectangle {
                            anchors.fill: parent
                            radius: 12
                            color: chip.on ? Theme.c.accent : chip.containsMouse ? Theme.c.raised : "transparent"
                            border.width: chip.on ? 0 : 1
                            border.color: Theme.c.brass
                            Behavior on color { CAnim { duration: Theme.anim.fast } }
                        }
                        Txt {
                            id: chipName
                            anchors.centerIn: parent
                            text: (K.drinkById[chip.modelData.drink]?.name ?? "") + " " + chip.modelData.size
                            font.pixelSize: Theme.size.small
                            font.weight: chip.on ? Font.DemiBold : Font.Medium
                            color: chip.on ? Theme.c.accentInk : Theme.c.ink
                        }
                    }
                }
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
