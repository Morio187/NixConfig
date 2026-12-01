import QtQuick
import QtQuick.Shapes
import QtQuick.Effects
import Quickshell
import Quickshell.Services.Notifications
import qs.theme
import qs.components

// One order ticket: a glass receipt torn off at both ends. The newest one feeds out of the
// printer's slot (the view's top edge). Delegate of the notifications stack; `modelData` is a Notifs Order.
Item {
    id: root

    required property var modelData
    required property int index
    readonly property var order: modelData
    readonly property bool critical: order?.urgency === NotificationUrgency.Critical
    readonly property var actions: Array.from(order?.actions ?? [])
    readonly property var primary: actions.find(a => a.identifier === "default")
    readonly property var buttons: actions.filter(a => a.identifier !== "default" && a.text)
    // The pointer (or a drag) keeps the ticket on screen; the stack reads this.
    readonly property bool holding: hover.hovered || drag.active || grace.running
    readonly property color mark: critical ? Theme.c.cherry : Theme.c.accent
    readonly property int teeth: 6
    // 0 = still inside the printer, 1 = fully out.
    property real feed: 0
    property int wait: 0 // ms until the printer is in place
    readonly property string iconSource: {
        const img = order?.image ?? "";
        if (img)
            return img;
        const icon = order?.appIcon ?? "";
        return !icon || icon.startsWith("/") || icon.includes(":/") ? icon : Quickshell.iconPath(icon, true);
    }

    // Keep b/i/u (StyledText), drop every other tag, and turn line breaks into spaces.
    function clean(s: string): string {
        return s.replace(/<br\s*\/?>/gi, " ").replace(/<(?!\/?(?:b|i|u)\s*>)[^>]*>/gi, "").trim();
    }
    // Receipt outline: zigzag at both ends (torn on the tear bar), inset 1px so the stroke is not clipped.
    function outline(w: real, h: real): string {
        const n = Math.round(w / 12), t = (w - 2) / n, a = 1 + teeth, b = h - 1, z = b - teeth;
        let p = `M1 ${a}`;
        for (let i = 1; i <= n; i++)
            p += ` L${1 + (i - 0.5) * t} 1 L${1 + i * t} ${a}`;
        p += ` V${z}`;
        for (let i = 1; i <= n; i++)
            p += ` L${w - 1 - (i - 0.5) * t} ${b} L${w - 1 - i * t} ${z}`;
        return p + " Z";
    }
    // Release: far or fast enough is thrown away, anything else springs back to the rail.
    function release(): void {
        const fast = drag.vx > 1200 && Date.now() - drag.lastT < 100;
        if (ticket.x > root.width * 0.4 || fast)
            away.start();
        else
            back.start();
    }

    width: ListView.view.width
    height: ticket.height

    // The newest ticket prints; one filling a gap lower in the stack just appears.
    Component.onCompleted: {
        if (index === 0) {
            wait = ListView.view.printed();
            printOut.start();
        } else {
            feed = 1;
            appear.start();
        }
    }

    // The printer's slot: while the paper feeds, nothing shows above the view's top edge.
    // Wide on purpose, so the clip never cuts the shadow at the sides.
    Item {
        x: -40
        width: root.width + 80
        height: root.height + 40
        clip: root.feed < 1

        Item {
            x: 40
            width: root.width
            height: root.height

            Item {
                id: ticket

                property real swing: 0

                width: root.width
                height: col.y + col.implicitHeight + root.teeth + 10
                y: -(1 - root.feed) * height
                transform: Rotation {
                    origin.x: ticket.width / 2
                    angle: ticket.swing
                }

                Shape {
                    id: paper
                    anchors.fill: parent
                    visible: false
                    preferredRendererType: Shape.CurveRenderer

                    ShapePath {
                        fillColor: Theme.c.glassStrong
                        strokeColor: root.critical ? Theme.c.cherry : Theme.c.brass
                        strokeWidth: root.critical ? 1.5 : Theme.border
                        joinStyle: ShapePath.RoundJoin
                        PathSvg { path: root.outline(paper.width, paper.height) }

                        Behavior on fillColor { CAnim {} }
                        Behavior on strokeColor { CAnim {} }
                    }
                }
                MultiEffect {
                    source: paper
                    anchors.fill: paper
                    shadowEnabled: true
                    shadowColor: Theme.c.shadow
                    shadowBlur: 0.6
                    shadowVerticalOffset: 4
                }

                MouseArea {
                    anchors.fill: parent
                    cursorShape: Qt.PointingHandCursor
                    onClicked: {
                        root.primary?.invoke();
                        root.order?.hide();
                    }
                }

                Column {
                    id: col
                    x: 14
                    y: 20
                    width: ticket.width - 28
                    spacing: 6

                    Item {
                        width: parent.width
                        height: 16

                        CoffeeIcon {
                            id: bell
                            name: "bell"
                            size: 16
                            color: root.mark
                            transformOrigin: Item.Bottom
                        }
                        Txt {
                            x: 22
                            width: parent.width - 22 - time.width - 8
                            anchors.verticalCenter: parent.verticalCenter
                            text: root.order?.appName || "Notification"
                            color: Theme.c.inkSoft
                            font.pixelSize: Theme.size.small
                            font.weight: Font.Medium
                        }
                        Txt {
                            id: time
                            anchors.right: parent.right
                            anchors.verticalCenter: parent.verticalCenter
                            display: true
                            text: root.order ? Qt.formatTime(root.order.time, "HH:mm") : ""
                            color: Theme.c.inkSoft
                            font.pixelSize: Theme.size.small
                        }
                    }

                    // Dashed rule under the header, as receipts print it.
                    Shape {
                        width: parent.width
                        height: 1
                        ShapePath {
                            strokeColor: Theme.c.inkFaint
                            strokeWidth: 1
                            strokeStyle: ShapePath.DashLine
                            dashPattern: [2, 3]
                            fillColor: "transparent"
                            startY: 0.5
                            PathLine { x: col.width; y: 0.5 }
                        }
                    }

                    Row {
                        width: parent.width
                        spacing: 10

                        Image {
                            id: art
                            visible: status === Image.Ready
                            width: visible ? 40 : 0
                            height: 40
                            source: root.iconSource
                            sourceSize: Qt.size(80, 80)
                            fillMode: Image.PreserveAspectFit
                            asynchronous: true
                        }
                        Column {
                            width: parent.width - (art.visible ? art.width + parent.spacing : 0)
                            spacing: 3

                            Txt {
                                width: parent.width
                                text: root.order?.summary ?? ""
                                font.pixelSize: Theme.size.label
                                font.weight: Font.DemiBold
                                wrapMode: Text.Wrap
                                maximumLineCount: 2
                            }
                            Txt {
                                width: parent.width
                                visible: text !== ""
                                text: root.clean(root.order?.body ?? "")
                                textFormat: Text.StyledText
                                color: Theme.c.inkSoft
                                wrapMode: Text.Wrap
                                maximumLineCount: 3
                            }
                        }
                    }

                    Flow {
                        width: parent.width
                        spacing: 6
                        visible: root.buttons.length > 0

                        Repeater {
                            model: root.buttons

                            Tap {
                                id: chip
                                required property var modelData
                                required property int index
                                readonly property bool main: index === 0

                                width: Math.min(label.implicitWidth + 20, parent.width)
                                height: 26
                                radius: Theme.radiusSmall
                                onClicked: {
                                    modelData.invoke();
                                    root.order?.hide();
                                }

                                Rectangle {
                                    anchors.fill: parent
                                    radius: chip.radius
                                    z: -1
                                    color: chip.main ? Theme.c.accent : "transparent"
                                    border.width: chip.main ? 0 : Theme.border
                                    border.color: Theme.c.brass
                                }
                                Txt {
                                    id: label
                                    anchors.centerIn: parent
                                    width: Math.min(implicitWidth, chip.width - 20)
                                    text: chip.modelData.text
                                    color: chip.main ? Theme.c.accentInk : Theme.c.ink
                                    font.pixelSize: Theme.size.small + 1
                                    font.weight: Font.DemiBold
                                }
                            }
                        }
                    }
                }

                HoverHandler {
                    id: hover
                    onHoveredChanged: if (!hovered)
                        grace.restart()
                }
                DragHandler {
                    id: drag

                    property real vx: 0
                    property real lastX: 0
                    property real lastT: 0

                    target: ticket
                    yAxis.enabled: false
                    xAxis.minimum: 0
                    onActiveChanged: {
                        if (active) {
                            back.stop();
                            vx = 0;
                            lastX = ticket.x;
                            lastT = Date.now();
                        } else {
                            grace.restart();
                            root.release();
                        }
                    }
                }
                Connections {
                    target: ticket
                    function onXChanged(): void {
                        if (!drag.active)
                            return;
                        const t = Date.now(), dt = t - drag.lastT;
                        if (dt > 0) {
                            drag.vx = 0.5 * drag.vx + 0.5 * (ticket.x - drag.lastX) / dt * 1000;
                            drag.lastX = ticket.x;
                            drag.lastT = t;
                        }
                    }
                }
            }
        }
    }

    // After the pointer leaves, linger a moment: Order's own timer may already have run out.
    Timer {
        id: grace
        interval: 1500
    }

    SequentialAnimation {
        id: printOut
        PauseAnimation { duration: root.wait }
        Anim { target: root; property: "feed"; to: 1; duration: Theme.anim.printTime; easing.bezierCurve: Theme.anim.feed }
        ScriptAction { script: ring.start() }
    }
    SequentialAnimation {
        id: appear
        Anim { target: ticket; property: "opacity"; from: 0; to: 1; duration: Theme.anim.fast }
        ScriptAction { script: ring.start() }
    }
    // Order up: the bell rocks on its base once the ticket is out.
    SequentialAnimation {
        id: ring
        Anim { target: bell; property: "rotation"; to: -16; duration: 55 }
        Anim { target: bell; property: "rotation"; to: 12; duration: 55 }
        Anim { target: bell; property: "rotation"; to: -7; duration: 55 }
        Anim { target: bell; property: "rotation"; to: 0; duration: 55 }
    }
    // Torn off: the printer drags the top edge along for a moment, then the ticket springs back.
    Connections {
        target: root.ListView.view
        function onRipped(): void {
            if (root.index === 0)
                tug.start();
        }
    }
    SequentialAnimation {
        id: tug
        ParallelAnimation {
            Anim { target: ticket; property: "x"; to: 6; duration: Theme.anim.fast; easing.bezierCurve: Theme.anim.exit }
            Anim { target: ticket; property: "swing"; to: 2; duration: Theme.anim.fast; easing.bezierCurve: Theme.anim.exit }
        }
        ParallelAnimation {
            Anim { target: ticket; property: "x"; to: 0; duration: Theme.anim.slow; easing.bezierCurve: Theme.anim.overshoot }
            Anim { target: ticket; property: "swing"; to: 0; duration: Theme.anim.slow; easing.bezierCurve: Theme.anim.overshoot }
        }
    }
    Anim {
        id: back
        target: ticket
        property: "x"
        to: 0
        easing.bezierCurve: Theme.anim.overshoot
    }
    SequentialAnimation {
        id: away
        ParallelAnimation {
            Anim { target: ticket; property: "x"; to: root.width + 60; duration: Theme.anim.fast; easing.bezierCurve: Theme.anim.exit }
            Anim { target: ticket; property: "swing"; to: 8; duration: Theme.anim.fast }
        }
        ScriptAction { script: root.order?.dismiss() }
    }
}
