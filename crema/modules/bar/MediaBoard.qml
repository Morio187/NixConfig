import QtQuick
import QtQuick.Effects
import QtQuick.Shapes
import Quickshell
import Quickshell.Io
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type

// The specials board: a raw slate lowered from the bar on two ropes, chalked with what's playing.
// It drops while the pointer is on the bar's music slot or on the board, and for 4s when the track changes.
PanelWindow {
    id: win

    required property real cx      // x of the hanging point (the music slot's centre)
    required property real hangY   // y of the island's bottom edge
    property bool slotHovered: false

    readonly property var player: Players.active
    readonly property color chalk: Theme.espresso.ink
    // Natural slate, the same in both themes like any real object: dark face, a lighter cleaved rim, a darker underside.
    readonly property color face: "#2e2c2b"
    readonly property color rim: "#4b4845"
    readonly property color side: "#1b1a19"
    readonly property color flake: "#3b3937"
    readonly property int boardW: 300
    readonly property int boardH: 76
    readonly property int rope: 14
    readonly property int pad: 16 // room for the shadow and the swing

    // A peek on track change waits out startup and stays off while a ticket is printing.
    property bool armed: false
    property bool peek: false
    readonly property bool want: player !== null && Svc.State.open === "" && (slotHovered || hover.hovered || peek || scrub.pressed)
    property bool shown: want
    onWantChanged: {
        if (want) {
            grace.stop();
            shown = true;
        } else {
            grace.restart();
        }
    }
    onShownChanged: if (shown) swing.restart()

    // 0 = rolled up out of sight, 1 = hanging
    property real t: shown ? 1 : 0
    Behavior on t {
        Anim {
            duration: win.shown ? Theme.anim.normal : Theme.anim.fast
            easing.bezierCurve: win.shown ? Theme.anim.curve : Theme.anim.exit
        }
    }

    Timer { id: grace; interval: 250; onTriggered: win.shown = false }
    Timer { interval: 2000; running: true; onTriggered: win.armed = true }
    Timer { id: peekTimer; interval: 4000; onTriggered: win.peek = false }
    Connections {
        target: win.player
        function onTrackTitleChanged(): void {
            if (win.armed && win.player.isPlaying && Notifs.popups.length === 0) {
                win.peek = true;
                peekTimer.restart();
            }
        }
    }
    // MprisPlayer.position only moves when told to.
    Timer {
        running: win.visible && (win.player?.isPlaying ?? false)
        interval: 1000
        repeat: true
        onTriggered: win.player.positionChanged()
    }

    // Lyrics from lrclib.net, fetched once per track: while a synced line is sung it takes the artist's place.
    readonly property string track: player ? (player.trackArtist ?? "") + "\n" + (player.trackTitle ?? "") : ""
    property var lyrics: [] // [{ t: seconds, text }]
    readonly property string lyric: {
        const p = player?.position ?? 0;
        let s = "";
        for (const l of lyrics) {
            if (l.t > p)
                break;
            s = l.text;
        }
        return s;
    }
    onTrackChanged: {
        lyrics = [];
        lrc.running = false;
        if (player?.trackArtist && player?.trackTitle)
            lrc.running = true;
    }
    Process {
        id: lrc
        property string asked
        onStarted: asked = win.track
        command: ["sh", "-c", 'curl -sfm 8 --get --data-urlencode "artist_name=$1" --data-urlencode "track_name=$2" https://lrclib.net/api/search | jq -r \'[.[] | select(.syncedLyrics)][0].syncedLyrics // empty\'', "sh", win.player?.trackArtist ?? "", win.player?.trackTitle ?? ""]
        stdout: StdioCollector {
            onStreamFinished: {
                if (lrc.asked !== win.track)
                    return;
                win.lyrics = text.split("\n").map(l => l.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/))
                    .filter(m => m).map(m => ({ t: m[1] * 60 + Number(m[2]), text: m[3] }));
            }
        }
    }

    anchors { top: true; left: true }
    margins.left: Math.round(Math.min(cx - implicitWidth / 2, (screen?.width ?? 1920) - implicitWidth))
    margins.top: hangY
    implicitWidth: boardW + 2 * pad
    implicitHeight: rope + boardH + pad
    exclusionMode: ExclusionMode.Ignore
    WlrLayershell.namespace: "crema-board"
    WlrLayershell.layer: Svc.State.overPlace ? WlrLayer.Overlay : WlrLayer.Top // over the cat's place while it shows
    color: "transparent"
    visible: shown || t > 0
    mask: Region { item: win.shown ? board : null }

    // Ropes and board swing together from the hanging point.
    Item {
        id: hang

        x: win.pad
        width: win.boardW
        height: parent.height
        transformOrigin: Item.Top

        // Lowered on arrival: tilted, swings past straight once, settles. 280ms in all.
        SequentialAnimation {
            id: swing
            NumberAnimation { target: hang; property: "rotation"; from: 4; to: -2; duration: Theme.anim.slow / 2; easing.type: Easing.OutQuad }
            NumberAnimation { target: hang; property: "rotation"; to: 0; duration: Theme.anim.slow / 2; easing.type: Easing.InOutQuad }
        }

        Repeater {
            model: [0.2, 0.8]

            Rectangle {
                required property real modelData
                x: hang.width * modelData - 1
                width: 2
                height: Math.max(0, board.y + 8)
                radius: 1
                color: Theme.c.inkSoft
            }
        }

        MultiEffect {
            source: board
            anchors.fill: board
            shadowEnabled: true
            shadowColor: Theme.c.shadow
            shadowBlur: Theme.blur(0.6)
            shadowVerticalOffset: 4
        }

        // the board: a slab of slate with chipped edges, chalk lettering
        Item {
            id: board

            y: -win.boardH + (win.rope + win.boardH) * win.t
            width: win.boardW
            height: win.boardH

            HoverHandler { id: hover }

            component Poly: ShapePath {
                id: poly
                property var pts: []
                strokeWidth: -1
                strokeColor: "transparent"
                PathPolyline { path: poly.pts }
            }

            // the underside, peeking out below as the slab's thickness
            Shape {
                y: 3
                width: parent.width
                height: parent.height
                preferredRendererType: Shape.CurveRenderer
                Poly { pts: board.rimPts; fillColor: win.side }
            }
            Shape {
                anchors.fill: parent
                preferredRendererType: Shape.CurveRenderer
                Poly { pts: board.rimPts; fillColor: win.rim }
                Poly { pts: board.facePts; fillColor: win.face }
                // a few cleaved flakes, a shade off the face
                Poly { pts: [Qt.point(84, 5), Qt.point(176, 4.5), Qt.point(166, 9), Qt.point(122, 10.5), Qt.point(92, 9), Qt.point(84, 5)]; fillColor: win.flake }
                Poly { pts: [Qt.point(board.width - 78, board.height - 5.5), Qt.point(board.width - 10, board.height - 6), Qt.point(board.width - 17, board.height - 11), Qt.point(board.width - 50, board.height - 12.5), Qt.point(board.width - 78, board.height - 5.5)]; fillColor: win.flake }
                Poly { pts: [Qt.point(5, 26), Qt.point(10, 23), Qt.point(12.5, 44), Qt.point(6, 53), Qt.point(5, 26)]; fillColor: win.flake }
            }

            readonly property var rimPts: outline(0, 2.5, 7)
            readonly property var facePts: outline(3.5, 1.5, 31)

            // A chipped outline: the corners knocked off, then every ~9px the edge is nudged inward by inset..inset+rough px, sometimes 2px more.
            // Seeded, so the slate keeps the same shape every time it drops.
            function outline(inset: real, rough: real, seed: int): var {
                const w = width, h = height;
                let s = seed;
                const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
                const c = [7, 4, 9, 5]; // corner chips: top-left, top-right, bottom-right, bottom-left
                const v = [[c[0], 0], [w - c[1], 0], [w, c[1]], [w, h - c[2]], [w - c[2], h], [c[3], h], [0, h - c[3]], [0, c[0]]];
                const pts = [];
                for (let i = 0; i < v.length; i++) {
                    const [x0, y0] = v[i], [x1, y1] = v[(i + 1) % v.length];
                    const len = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
                    const n = Math.max(1, Math.round(len / 9));
                    for (let j = 0; j < n; j++) {
                        const d = inset + rnd() * rough + (rnd() < 0.2 ? 2 : 0); // now and then a deeper chip
                        pts.push(Qt.point(x0 + (x1 - x0) * j / n + nx * d, y0 + (y1 - y0) * j / n + ny * d));
                    }
                }
                pts.push(pts[0]);
                return pts;
            }

            // the holes the ropes are threaded through
            Repeater {
                model: [0.2, 0.8]

                Item {
                    required property real modelData
                    x: board.width * modelData - 3.5
                    y: 6
                    width: 7
                    height: 7

                    Rectangle { anchors.fill: parent; radius: 3.5; color: win.side }
                    Rectangle { x: 2.5; y: -6; width: 2; height: 9.5; radius: 1; color: Theme.c.inkSoft }
                }
            }

            Column {
                anchors {
                    left: parent.left
                    right: controls.left
                    leftMargin: 16
                    rightMargin: 8
                    verticalCenter: parent.verticalCenter
                    verticalCenterOffset: 1
                }
                spacing: 1

                Txt {
                    width: parent.width
                    display: true
                    text: win.player?.trackTitle || "Unknown track"
                    color: win.chalk
                    font.pixelSize: Theme.size.title - 1
                    font.weight: Font.Medium
                }
                Txt {
                    width: parent.width
                    visible: text !== ""
                    text: win.lyric || (win.player?.trackArtist ?? "")
                    color: Qt.alpha(win.chalk, win.lyric ? 0.9 : 0.7)
                    font.italic: win.lyric !== ""
                    font.pixelSize: Theme.size.small + 1
                }
            }

            Row {
                id: controls
                anchors.right: parent.right
                anchors.rightMargin: 10
                anchors.verticalCenter: parent.verticalCenter
                spacing: 0

                component Btn: Tap {
                    property alias icon: glyph.icon
                    property real fill: 0 // chalk is drawn in outline
                    width: 30
                    height: 30
                    tint: false
                    MIcon {
                        id: glyph
                        anchors.centerIn: parent
                        size: 22
                        fill: parent.fill
                        color: parent.containsMouse ? Theme.espresso.accent : win.chalk
                    }
                }

                Btn {
                    icon: "skip_previous"
                    enabled: win.player?.canGoPrevious ?? false
                    onClicked: Players.previous()
                }
                Btn {
                    icon: win.player?.isPlaying ? "pause" : "play_arrow"

                    onClicked: Players.toggle()
                }
                Btn {
                    icon: "skip_next"
                    enabled: win.player?.canGoNext ?? false
                    onClicked: Players.next()
                }
            }

            // how far into the track, as a chalk crema line along the bottom; drag along it (or click) to scrub
            CremaFill {
                id: line
                anchors {
                    left: parent.left
                    right: parent.right
                    bottom: parent.bottom
                    margins: 9
                    leftMargin: 16
                    rightMargin: 16
                }
                height: 2
                radius: 1
                foamWidth: 0
                color: Qt.alpha(win.chalk, 0.18)
                liquid: win.chalk
                value: scrub.pressed ? scrub.at : (win.player?.length ?? 0) > 0 ? win.player.position / win.player.length : 0
            }
            MouseArea {
                id: scrub
                readonly property real at: Math.max(0, Math.min(1, (mouseX - 4) / (width - 8)))
                enabled: (win.player?.canSeek ?? false) && (win.player?.length ?? 0) > 0
                x: line.x - 4
                y: line.y - 6 // a 14 px band round the 2 px line, easy to hit
                width: line.width + 8
                height: 14
                cursorShape: enabled ? Qt.PointingHandCursor : Qt.ArrowCursor
                onReleased: if (win.player?.canSeek) win.player.position = at * win.player.length // one seek, where it is let go
            }
        }
    }
}
