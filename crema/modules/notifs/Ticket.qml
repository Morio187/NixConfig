import QtQuick
import QtQuick.Shapes
import QtQuick.Effects
import Quickshell
import Quickshell.Services.Notifications
import qs.theme
import qs.components

// One order ticket: a glass receipt torn off at both ends. The newest one feeds out of the
// printer's slot (the view's top edge). Delegate of the notifications stack; `modelData` is a Notifs Order.
// Actions are stubs under a perforation: a tapped stub tears off. A picture prints in dots, like a
// thermal printer's. Older tickets from the same app sit under this one in a bulldog clip (`under`).
Item {
    id: root

    Keys.onEscapePressed: replying = false // from the reply line or a stub Tab reached
    required property var modelData
    required property int index
    readonly property var order: modelData
    readonly property bool critical: order?.urgency === NotificationUrgency.Critical
    readonly property var actions: Array.from(order?.actions ?? [])
    readonly property var primary: actions.find(a => a.identifier === "default")
    readonly property var buttons: actions.filter(a => a.identifier !== "default" && a.identifier !== "inline-reply" && a.text)
    // the reply stub comes first, as the main one
    readonly property var stubs: (order?.hasReply ? [{ reply: true, text: "Reply" }] : []).concat(buttons)
    readonly property int stubH: 32
    property int torn: -1 // the stub coming off
    property bool replying: false
    property bool gone: false // torn or clicked: the hover no longer keeps it
    property int under: 0 // tickets from the same app clipped behind this one
    // the signature exits (the view's remove transition, Exits.qml): Falling blocks' row clear (LineClear),
    // Green rain's drop, and the other worlds' moves, all on these: squash/stretch scale about (ox, middle),
    // fall and slide move, spin turns about the centre
    property real clearing: 0
    property real squash: 1
    property real stretch: 1
    property real ox: 0.5
    property real fall: 0
    property real slide: 0
    property real spin: 0
    transform: [
        Scale {
            origin.x: root.width * root.ox
            origin.y: root.height / 2
            xScale: root.stretch
            yScale: root.squash
        },
        Rotation {
            origin.x: root.width / 2
            origin.y: root.height / 2
            angle: root.spin
        },
        Translate {
            x: root.slide
            y: root.fall
        }
    ]
    signal unclip
    readonly property bool halftone: !!order?.image
    // The pointer (or a drag) keeps the ticket on screen; the stack reads this.
    readonly property bool holding: !gone && (hover.hovered || drag.active || grace.running || replying)
    readonly property color mark: critical ? Theme.c.cherry : Theme.c.accent
    readonly property string edge: Theme.world.edge // zig, crenel (square teeth), tractor or straight (no teeth)
    readonly property int teeth: edge === "tractor" || edge === "straight" ? 0 : 6
    readonly property int join: Theme.world.round > 0 ? ShapePath.RoundJoin : ShapePath.MiterJoin
    // 0 = still inside the printer, 1 = fully out.
    property real feed: 0
    property int wait: 0 // ms until the printer is in place
    readonly property string iconSource: {
        const icon = order?.appIcon ?? "";
        return !icon || icon.startsWith("/") || icon.includes(":/") || icon.startsWith("data:") ? icon : Quickshell.iconPath(icon, true);
    }

    // Keep b/i/u (StyledText), drop every other tag, and turn line breaks into spaces.
    function clean(s: string): string {
        return s.replace(/<br\s*\/?>/gi, " ").replace(/<(?!\/?(?:b|i|u)\s*>)[^>]*>/gi, "").trim();
    }
    // One tooth from the current point to x1 along an end at `base`, its tip at `tip`: a zigzag or a square crenel.
    function tooth(x1: real, tip: real, base: real, mid: real): string {
        return teeth === 0 ? ` H${x1}` : edge === "crenel" ? ` V${tip} H${mid} V${base} H${x1}` : ` L${mid} ${tip} L${x1} ${base}`;
    }
    // Receipt outline: zigzag at both ends (torn on the tear bar), inset 1px so the stroke is not clipped.
    function outline(w: real, h: real): string {
        if (teeth === 0) // a plain cut: one segment a side, so the stroke has no seams
            return `M1 1 H${w - 1} V${h - 1} H1 Z`;
        const n = Math.round(w / 12), t = (w - 2) / n, a = 1 + teeth, b = h - 1, z = b - teeth;
        let p = `M1 ${a}`;
        for (let i = 1; i <= n; i++)
            p += tooth(1 + i * t, 1, a, 1 + (i - 0.5) * t);
        p += ` V${z}`;
        for (let i = 1; i <= n; i++)
            p += tooth(w - 1 - i * t, b, z, w - 1 - (i - 0.5) * t);
        return p + " Z";
    }
    // Receipt top: zigzag, then the sides down to y = h. Open (for the stroke) or closed (for the fill).
    function tornTop(w: real, h: real, closed: bool): string {
        const n = Math.round(w / 12), t = (w - 2) / n, a = 1 + teeth;
        let p = `M1 ${h} V${a}`;
        for (let i = 1; i <= n; i++)
            p += tooth(1 + i * t, 1, a, 1 + (i - 0.5) * t);
        return p + ` V${h}` + (closed ? " Z" : "");
    }
    // Stub i of the strip from y0 down to the zigzag bottom, whose teeth run on across the stubs.
    // Only the strip's outer sides and the bottom are stroked; the stubs part along perforations.
    function stub(i: int, w: real, y0: real, h: real, closed: bool): string {
        const n = Math.round(w / 12), t = (w - 2) / n, b = h - 1, z = b - teeth, k = stubs.length;
        const x0 = i === 0 ? 1 : i * w / k, x1 = i === k - 1 ? w - 1 : (i + 1) * w / k;
        const zig = x => {
            const u = (w - 1 - x) / t, f = u - Math.floor(u);
            return edge === "crenel" ? (f < 0.5 ? b : z) : z + (b - z) * (1 - Math.abs(2 * f - 1));
        };
        // a crenel holds its level to the next half tooth, then steps: read the level just left of x
        const sq = edge === "crenel", lv = x => zig(sq ? x - 0.01 : x);
        const xs = [x1];
        for (let j = Math.ceil((w - 1 - x1) / (t / 2)); w - 1 - j * t / 2 > x0; j++)
            if (w - 1 - j * t / 2 < x1)
                xs.push(w - 1 - j * t / 2);
        xs.push(x0);
        let p = closed ? `M${x0} ${y0} H${x1} V${lv(x1)}` : i === k - 1 ? `M${x1} ${y0} V${lv(x1)}` : `M${x1} ${lv(x1)}`;
        if (teeth === 0) // a plain cut: the bottom in one segment
            p += ` H${x0}`;
        else
            for (const x of xs.slice(1))
                p += sq ? ` H${x} V${lv(x)}` : ` L${x} ${zig(x)}`;
        return p + (closed ? " Z" : i === 0 ? ` V${y0}` : "");
    }
    function done(): void {
        gone = true;
        replying = false;
        order?.hide();
    }
    function tear(i: int): void {
        const s = stubs[i];
        if (s.reply && !replying) {
            replying = true;
            return;
        }
        if (s.reply && !replyField.text.trim())
            return;
        if (s.reply)
            order?.reply(replyField.text.trim());
        else
            s.invoke();
        torn = i;
        fall.start();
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
        if (index === 0 && !order.printed) {
            order.printed = true;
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
        visible: root.feed > 0 // the shadow showed as a sliver before the printer was in place

        Item {
            x: 40
            width: root.width
            height: root.height

            Item {
                id: ticket

                property real swing: 0
                readonly property color edge: root.critical ? Theme.c.cherry : Theme.c.brass
                readonly property real edgeW: root.critical ? 1.5 : Theme.border
                // the perforation the stubs tear along
                readonly property real perf: col.y + col.implicitHeight + 12

                width: root.width
                height: root.stubs.length > 0 ? perf + root.stubH + root.teeth : col.y + col.implicitHeight + root.teeth + 10
                y: -(1 - root.feed) * height
                transform: Rotation {
                    origin.x: ticket.width / 2
                    angle: ticket.swing
                }

                // Everything made of paper, drawn once more as one shadow: the tickets clipped behind,
                // this ticket and its stubs. Taller than the ticket, so the sheets behind are not cut.
                Item {
                    id: paper
                    width: ticket.width
                    height: ticket.height + 10
                    visible: false

                    Repeater {
                        model: Math.min(root.under, 2)

                        Shape {
                            required property int index
                            width: ticket.width
                            height: ticket.height
                            y: 4 + 3 * index
                            rotation: index % 2 ? -1.4 : 1.1
                            z: -1 - index
                            preferredRendererType: Shape.CurveRenderer

                            ShapePath {
                                fillColor: Theme.c.glassStrong
                                strokeColor: Theme.c.brass
                                strokeWidth: Theme.border
                                joinStyle: root.join
                                PathSvg { path: root.outline(ticket.width, ticket.height) }
                            }
                        }
                    }
                    Shape {
                        width: ticket.width
                        height: ticket.height
                        preferredRendererType: Shape.CurveRenderer

                        ShapePath { // the whole receipt when it has no stubs; else the part above the perforation
                            fillColor: Theme.c.glassStrong
                            strokeColor: "transparent"
                            PathSvg { path: root.stubs.length > 0 ? root.tornTop(ticket.width, ticket.perf, true) : root.outline(ticket.width, ticket.height) }
                        }
                        ShapePath {
                            fillColor: "transparent"
                            strokeColor: ticket.edge
                            strokeWidth: ticket.edgeW
                            joinStyle: root.join
                            PathSvg { path: root.stubs.length > 0 ? root.tornTop(ticket.width, ticket.perf, false) : root.outline(ticket.width, ticket.height) }
                        }
                    }
                    Repeater {
                        model: root.stubs.length

                        Shape {
                            required property int index
                            visible: index !== root.torn
                            width: ticket.width
                            height: ticket.height
                            preferredRendererType: Shape.CurveRenderer

                            ShapePath {
                                fillColor: Theme.c.glassStrong
                                strokeColor: "transparent"
                                PathSvg { path: root.stub(index, ticket.width, ticket.perf, ticket.height, true) }
                            }
                            ShapePath {
                                fillColor: "transparent"
                                strokeColor: ticket.edge
                                strokeWidth: ticket.edgeW
                                joinStyle: root.join
                                PathSvg { path: root.stub(index, ticket.width, ticket.perf, ticket.height, false) }
                            }
                        }
                    }
                }
                MultiEffect {
                    source: paper
                    width: paper.width
                    height: paper.height
                    shadowEnabled: true
                    shadowColor: Theme.c.shadow
                    // a hard world drops a flat block down and right instead of a soft blur
                    shadowBlur: Theme.blur(0.6)
                    shadowHorizontalOffset: Theme.world.shadow === "hard" ? 4 : 0
                    shadowVerticalOffset: 4
                }

                MouseArea {
                    anchors.fill: parent
                    cursorShape: Qt.PointingHandCursor
                    onClicked: {
                        root.primary?.invoke();
                        root.done();
                    }
                }

                // The bulldog clip holding the older tickets, its handles folded down onto the paper.
                // It snaps on once the ticket is out; tap it to take the tickets out of the clip.
                Tap {
                    id: clip

                    readonly property bool shut: root.under > 0 && root.feed >= 1
                    readonly property color brass: Qt.rgba(Theme.c.brass.r, Theme.c.brass.g, Theme.c.brass.b, 1)

                    x: ticket.width / 2 - 20
                    y: -3
                    z: 2
                    width: 40
                    height: 32
                    tint: false
                    enabled: shut
                    opacity: shut ? 1 : 0
                    scale: shut ? 1 : 1.3
                    Behavior on opacity { Anim { duration: Theme.anim.fast } }
                    Behavior on scale { Anim { easing.bezierCurve: Theme.anim.overshoot } }
                    onClicked: root.unclip()

                    Shape {
                        anchors.fill: parent
                        preferredRendererType: Shape.CurveRenderer

                        ShapePath { // the wire handle, folded down
                            fillColor: "transparent"
                            strokeColor: Qt.darker(clip.brass, 1.35)
                            strokeWidth: 1.8
                            joinStyle: root.join
                            PathSvg { path: "M8 6 L10 27 Q10.3 29.5 12.5 29.5 L27.5 29.5 Q29.7 29.5 30 27 L32 6" }
                        }
                        ShapePath { // the jaw, a little wider at its lip
                            strokeColor: Qt.darker(clip.brass, 1.6)
                            strokeWidth: 1
                            joinStyle: root.join
                            fillGradient: LinearGradient {
                                y1: 3
                                y2: 18
                                GradientStop { position: 0; color: Qt.lighter(clip.brass, 1.3) }
                                GradientStop { position: 1; color: Qt.darker(clip.brass, 1.15) }
                            }
                            PathSvg { path: "M5 4 L35 4 L37.5 16 Q38 18.5 35.5 18.5 L4.5 18.5 Q2 18.5 2.5 16 Z" }
                        }
                        ShapePath { // the rolled hinge along the top
                            strokeColor: Qt.darker(clip.brass, 1.6)
                            strokeWidth: 1
                            fillColor: Qt.darker(clip.brass, 1.2)
                            PathSvg { path: "M6.5 1 L33.5 1 Q36 1 36 3.5 Q36 6 33.5 6 L6.5 6 Q4 6 4 3.5 Q4 1 6.5 1 Z" }
                        }
                    }
                }

                Loader {
                    active: root.edge === "tractor"
                    sourceComponent: TractorFeed {
                        width: ticket.width
                        height: ticket.height
                    }
                }

                Column {
                    id: col
                    x: root.edge === "tractor" ? 26 : 14
                    y: root.under > 0 ? 32 : 20
                    width: ticket.width - 2 * x
                    spacing: 6
                    Behavior on y { Anim { duration: Theme.anim.fast } }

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
                            text: (root.order?.appName || "Notification") + (root.under > 0 ? ` · ${root.under + 1} orders` : "")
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

                        Item {
                            id: art
                            visible: icon.status === Image.Ready
                            width: visible ? (root.halftone ? 56 : 40) : 0
                            height: root.halftone ? 56 : 40

                            AppIcon {
                                id: icon
                                anchors.fill: parent
                                visible: !root.halftone
                                // a picture is printed as dots, never as a tile
                                name: root.halftone ? "" : (root.order?.appIcon.startsWith("data:") ? "" : root.order?.appIcon) || root.order?.appName || "" // a drawn icon (data:) is no app name to match a tile on
                                source: root.halftone ? root.order.image : root.iconSource
                                sourceSize: root.halftone ? Qt.size(56, 56) : Qt.size(80, 80)
                                onStatusChanged: if (status === Image.Ready && root.halftone)
                                    dots.loadImage(source)
                            }
                            // The picture as a thermal printer prints it: one ink, error-diffused dots.
                            // Dark parts get dots on light paper; on dark paper the light parts do, so it stays a positive.
                            Canvas {
                                id: dots

                                anchors.fill: parent
                                visible: root.halftone
                                onImageLoaded: requestPaint()
                                onPaint: {
                                    const ctx = getContext("2d"), w = width, h = height;
                                    ctx.clearRect(0, 0, w, h);
                                    if (icon.status !== Image.Ready || !icon.implicitWidth || !isImageLoaded(icon.source))
                                        return;
                                    const k = Math.min(w / icon.implicitWidth, h / icon.implicitHeight);
                                    const dw = icon.implicitWidth * k, dh = icon.implicitHeight * k;
                                    ctx.drawImage(icon.source, (w - dw) / 2, (h - dh) / 2, dw, dh);
                                    const d = ctx.getImageData(0, 0, w, h).data, v = new Float32Array(w * h);
                                    const dark = Theme.dark, l = new Float32Array(w * h);
                                    let lo = 1, hi = 0;
                                    for (let i = 0; i < w * h; i++) {
                                        l[i] = (0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2]) / 255;
                                        if (d[4 * i + 3] > 0) {
                                            lo = Math.min(lo, l[i]);
                                            hi = Math.max(hi, l[i]);
                                        }
                                    }
                                    // Levels stretched first: a soft photo would otherwise print as an even grey checker.
                                    for (let i = 0; i < w * h; i++) {
                                        const s = (l[i] - lo) / Math.max(hi - lo, 0.01);
                                        v[i] = d[4 * i + 3] / 255 * (dark ? s : 1 - s);
                                    }
                                    ctx.clearRect(0, 0, w, h); // putImageData would land on top of the photo, not replace it
                                    ctx.fillStyle = Theme.c.ink;
                                    for (let y = 0; y < h; y++)
                                        for (let x = 0; x < w; x++) {
                                            const i = y * w + x, dot = v[i] >= 0.5 ? 1 : 0, e = v[i] - dot;
                                            if (x + 1 < w)
                                                v[i + 1] += e * 7 / 16;
                                            if (y + 1 < h) {
                                                if (x > 0)
                                                    v[i + w - 1] += e * 3 / 16;
                                                v[i + w] += e * 5 / 16;
                                                if (x + 1 < w)
                                                    v[i + w + 1] += e / 16;
                                            }
                                            if (dot)
                                                ctx.fillRect(x, y, 1, 1);
                                        }
                                }
                                Connections {
                                    target: Theme
                                    function onDarkChanged(): void {
                                        dots.requestPaint();
                                    }
                                }
                            }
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

                    // A fake's itemised rows (a receipt's lines): name left, figure right, beans for a tally.
                    Column {
                        width: parent.width
                        visible: (root.order?.lines ?? []).length > 0
                        topPadding: 2

                        Repeater {
                            model: root.order?.lines ?? []

                            Item {
                                id: line
                                required property var modelData
                                width: parent.width
                                height: 20

                                Txt {
                                    width: 44
                                    anchors.verticalCenter: parent.verticalCenter
                                    visible: line.modelData.beans !== undefined
                                    text: line.modelData.text
                                    color: Theme.c.inkSoft
                                    font.pixelSize: Theme.size.small
                                }
                                Row {
                                    x: 44
                                    anchors.verticalCenter: parent.verticalCenter
                                    visible: line.modelData.beans !== undefined
                                    spacing: 1
                                    Repeater {
                                        model: Math.min(line.modelData.beans ?? 0, 12)
                                        CoffeeIcon {
                                            required property int index
                                            name: "bean"
                                            size: 11
                                            filled: true
                                            color: Theme.c.accent
                                            cutColor: Theme.c.glassStrong
                                            rotation: index % 2 ? 24 : -18
                                        }
                                    }
                                }
                                Txt {
                                    anchors.left: parent.left
                                    anchors.right: value.left
                                    anchors.rightMargin: 8
                                    anchors.verticalCenter: parent.verticalCenter
                                    visible: line.modelData.beans === undefined
                                    text: line.modelData.text
                                    font.pixelSize: Theme.size.small
                                }
                                Txt {
                                    id: value
                                    anchors.right: parent.right
                                    anchors.verticalCenter: parent.verticalCenter
                                    text: line.modelData.value ?? ""
                                    color: Theme.c.inkSoft
                                    font.pixelSize: Theme.size.small
                                    font.features: { "tnum": 1 }
                                }
                            }
                        }
                    }

                    // The reply, written on a dotted line above the stubs. Enter sends, Escape puts the pen down.
                    Item {
                        width: parent.width
                        height: root.replying ? 30 : 0
                        visible: root.replying
                        clip: true

                        MIcon {
                            anchors.verticalCenter: replyField.verticalCenter
                            icon: "edit"
                            size: 16
                            color: Theme.c.accent
                        }
                        TextInput {
                            id: replyField
                            x: 24
                            y: 6
                            width: parent.width - 24
                            font.family: Theme.ui
                            font.pixelSize: Theme.size.body
                            color: Theme.c.ink
                            selectionColor: Theme.c.accentSoft
                            clip: true
                            onAccepted: root.tear(0)
                        }
                        Txt {
                            x: replyField.x
                            anchors.verticalCenter: replyField.verticalCenter
                            visible: !replyField.text
                            text: root.order?.replyHint || "Write a reply"
                            color: Theme.c.inkFaint
                            font.italic: true
                        }
                        Shape {
                            x: replyField.x
                            y: 27
                            width: replyField.width
                            height: 2
                            ShapePath {
                                strokeColor: Theme.c.inkFaint
                                strokeWidth: 1.5
                                strokeStyle: ShapePath.DashLine
                                dashPattern: [0.01, 2.5]
                                capStyle: ShapePath.RoundCap
                                fillColor: "transparent"
                                startY: 1
                                PathLine { x: replyField.width; y: 1 }
                            }
                        }
                    }
                }

                // The perforation the stubs tear along, and the ones between the stubs.
                Shape {
                    visible: root.stubs.length > 0
                    width: ticket.width
                    height: ticket.height
                    ShapePath {
                        strokeColor: Theme.c.inkFaint
                        strokeWidth: 2.2
                        strokeStyle: ShapePath.DashLine
                        dashPattern: [0.01, 2.6]
                        capStyle: ShapePath.RoundCap
                        fillColor: "transparent"
                        PathSvg {
                            path: {
                                let p = `M6 ${ticket.perf} H${ticket.width - 6}`;
                                for (let i = 1; i < root.stubs.length; i++)
                                    p += ` M${i * ticket.width / root.stubs.length} ${ticket.perf + 5} V${ticket.perf + root.stubH - 2}`;
                                return p;
                            }
                        }
                    }
                }
                Repeater {
                    model: root.stubs

                    Tap {
                        id: cell

                        required property var modelData
                        required property int index
                        readonly property bool main: index === 0
                        readonly property bool send: !!modelData.reply && root.replying

                        x: index * ticket.width / root.stubs.length
                        y: ticket.perf + 2
                        width: ticket.width / root.stubs.length
                        height: root.stubH
                        tint: false
                        visible: index !== root.torn
                        onClicked: root.tear(index)

                        Rectangle {
                            anchors.fill: parent
                            anchors.margins: 3
                            radius: Theme.radiusSmall
                            color: Theme.c.ink
                            opacity: cell.pressed ? 0.12 : cell.containsMouse ? 0.06 : 0
                            Behavior on opacity { Anim { duration: Theme.anim.tap } }
                        }
                        Txt {
                            anchors.centerIn: parent
                            width: Math.min(implicitWidth, cell.width - 16)
                            horizontalAlignment: Text.AlignHCenter
                            text: cell.send ? "Send" : cell.modelData.text
                            color: cell.send && !replyField.text.trim() ? Theme.c.inkFaint : cell.main ? Theme.c.accent : Theme.c.ink
                            font.pixelSize: Theme.size.small + 1
                            font.weight: Font.DemiBold
                        }
                    }
                }
                // The stub coming off: it drops away from the perforation, turning as it goes.
                Item {
                    id: piece

                    visible: root.torn >= 0
                    width: ticket.width
                    height: ticket.height
                    transform: Rotation {
                        id: turn
                        origin.x: root.torn >= 0 ? (root.torn + 0.5) * ticket.width / Math.max(1, root.stubs.length) : 0
                        origin.y: ticket.perf
                    }

                    Shape {
                        anchors.fill: parent
                        preferredRendererType: Shape.CurveRenderer
                        ShapePath {
                            fillColor: Theme.c.glassStrong
                            strokeColor: ticket.edge
                            strokeWidth: ticket.edgeW
                            joinStyle: root.join
                            PathSvg { path: root.torn >= 0 ? root.stub(root.torn, ticket.width, ticket.perf, ticket.height, true) : "" }
                        }
                    }
                    Txt {
                        x: (root.torn + 0.5) * ticket.width / Math.max(1, root.stubs.length) - width / 2
                        y: ticket.perf + 2 + (root.stubH - height) / 2
                        text: root.torn >= 0 ? (root.stubs[root.torn]?.reply ? "Send" : root.stubs[root.torn]?.text ?? "") : ""
                        color: root.torn === 0 ? Theme.c.accent : Theme.c.ink
                        font.pixelSize: Theme.size.small + 1
                        font.weight: Font.DemiBold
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

                LineClear {
                    y: root.teeth
                    width: ticket.width
                    height: ticket.height - 2 * root.teeth
                    flash: root.clearing
                }
            }
        }
    }

    onReplyingChanged: if (replying)
        replyField.forceActiveFocus()
    else
        replyField.text = ""

    SequentialAnimation {
        id: fall
        ParallelAnimation {
            Anim { target: piece; property: "y"; to: 18; duration: Theme.anim.normal; easing.bezierCurve: Theme.anim.exit }
            Anim { target: turn; property: "angle"; to: root.torn === 0 ? -7 : 7; duration: Theme.anim.normal; easing.bezierCurve: Theme.anim.exit }
            Anim { target: piece; property: "opacity"; to: 0; duration: Theme.anim.normal; easing.bezierCurve: Theme.anim.exit }
        }
        ScriptAction { script: root.done() }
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
        Anim { target: bell; property: "rotation"; to: -16; duration: Theme.pace * 55 }
        Anim { target: bell; property: "rotation"; to: 12; duration: Theme.pace * 55 }
        Anim { target: bell; property: "rotation"; to: -7; duration: Theme.pace * 55 }
        Anim { target: bell; property: "rotation"; to: 0; duration: Theme.pace * 55 }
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
