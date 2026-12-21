import QtQuick
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.modules.control // Paper
import qs.services as Svc // bare State would be QtQuick's State type

// Order pad: in tablet mode the pen's button (or the bar's pen) lays a napkin on the screen to write on by hand.
// Keep saves what is on it as a picture in ~/Pictures/Napkins; Throw away wipes it. Nothing closes it by accident.
PanelWindow {
    id: win

    readonly property bool shown: Svc.State.open === "pad"
    readonly property string dir: Quickshell.env("HOME") + "/Pictures/Napkins"
    property bool drawn: false
    property real t: shown ? 1 : 0
    Behavior on t {
        Anim {
            duration: win.shown ? Theme.anim.normal : Theme.anim.fast
            easing.bezierCurve: win.shown ? Theme.anim.curve : Theme.anim.exit
        }
    }

    function wipe(): void {
        ink.segs = [];
        ink.getContext("2d").reset();
        ink.requestPaint();
        drawn = false;
    }
    function keep(): void {
        const f = `${dir}/${Qt.formatDateTime(new Date(), "yyyy-MM-dd_HH-mm-ss")}.png`;
        page.grabToImage(r => {
            if (r.saveToFile(f))
                Svc.Notifs.fake("Napkin kept", f.slice(dir.length + 1), "Order pad", {
                    actions: [{ identifier: "open", text: "Open", invoke: () => Qt.openUrlExternally("file://" + f) }]
                });
            else
                Svc.Notifs.fake("Napkin not kept", `Could not write to ${dir}.`, "Order pad");
            wipe();
            Svc.State.close();
        });
    }
    onShownChanged: if (shown) Quickshell.execDetached(["mkdir", "-p", dir])

    visible: shown || t > 0
    color: "transparent"
    anchors { top: true; bottom: true; left: true; right: true }
    exclusionMode: ExclusionMode.Ignore
    WlrLayershell.namespace: "crema-pad"
    WlrLayershell.layer: WlrLayer.Overlay
    WlrLayershell.keyboardFocus: WlrKeyboardFocus.None // written on, not typed on
    mask: Region { item: win.shown ? catcher : null }

    Item {
        id: catcher
        anchors.fill: parent

        Rectangle {
            anchors.fill: parent
            color: Theme.c.shadow
            opacity: win.t
        }
        MouseArea { anchors.fill: parent } // a stray palm on the dimmed screen does nothing

        Item {
            width: 640
            height: 440
            anchors.centerIn: parent
            anchors.verticalCenterOffset: (1 - win.t) * 24
            rotation: -1
            opacity: win.t

            Paper {
                anchors.fill: parent
                fold: true

                Txt {
                    x: 22
                    y: 16
                    display: true
                    text: Theme.world.props ? "Note pad" : "Order pad" // a theme world drops the café words
                    color: Theme.c.inkSoft
                    font.pixelSize: Theme.size.title
                }

                // What Keep saves: the writing on the napkin's own colour, without its buttons.
                Rectangle {
                    id: page
                    x: 14
                    y: 52
                    width: parent.width - 28
                    height: parent.height - 52 - 64
                    color: Theme.c.surface

                    Canvas {
                        id: ink
                        property var segs: [] // drawn since the last paint: [x1, y1, x2, y2]
                        anchors.fill: parent
                        onPaint: {
                            const ctx = getContext("2d");
                            ctx.lineCap = "round";
                            ctx.lineJoin = "round";
                            ctx.lineWidth = 2.6; // shortcut: one width, no pen pressure; read it from a PointHandler if writing looks flat
                            ctx.strokeStyle = Theme.c.ink;
                            ctx.beginPath();
                            for (const s of segs) {
                                ctx.moveTo(s[0], s[1]);
                                ctx.lineTo(s[2], s[3]);
                            }
                            ctx.stroke();
                            segs = [];
                        }
                    }
                    // The pen and fingers arrive as mouse presses too (Qt makes them for anything that does not take them).
                    MouseArea {
                        property point last
                        anchors.fill: parent
                        onPressed: m => {
                            last = Qt.point(m.x, m.y);
                            ink.segs = ink.segs.concat([[m.x, m.y, m.x + 0.1, m.y]]);
                            ink.requestPaint();
                            win.drawn = true;
                        }
                        onPositionChanged: m => {
                            ink.segs = ink.segs.concat([[last.x, last.y, m.x, m.y]]);
                            last = Qt.point(m.x, m.y);
                            ink.requestPaint();
                        }
                    }
                }

                Row {
                    anchors.right: parent.right
                    anchors.bottom: parent.bottom
                    anchors.margins: 18
                    anchors.rightMargin: 22 // the title's inset, mirrored
                    spacing: 10

                    Tap {
                        implicitWidth: away.implicitWidth + 28
                        implicitHeight: 40
                        onClicked: {
                            win.wipe();
                            Svc.State.close();
                        }
                        Txt {
                            id: away
                            anchors.centerIn: parent
                            text: win.drawn ? "Throw away" : "Put away"
                            color: Theme.c.inkSoft
                        }
                    }
                    Tap {
                        implicitWidth: keepTxt.implicitWidth + 32
                        implicitHeight: 40
                        enabled: win.drawn
                        onClicked: win.keep()
                        Rectangle {
                            anchors.fill: parent
                            radius: Theme.radius
                            color: Theme.c.accent
                            z: -2
                        }
                        Txt {
                            id: keepTxt
                            anchors.centerIn: parent
                            text: "Keep"
                            color: Theme.c.accentInk
                            font.weight: Font.Medium
                        }
                    }
                }
            }
        }
    }
}
