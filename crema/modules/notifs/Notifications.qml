import QtQuick
import QtQuick.Shapes
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type

// Order tickets from a receipt printer under the right bar island: the printer slides in, the new
// ticket feeds out of its slot and pushes the older ones down, then the printer slides back out and
// tears it off. Newest on top. Tickets from one app go into a bulldog clip under the newest one.
Scope {
    id: root

    property var orders: Notifs.list
    // Orders kept on screen while the pointer rests on them (Order's own timer cannot be paused).
    property var held: []
    readonly property var live: orders.filter(o => o.popup || held.includes(o))
    // Apps whose clip was opened: their tickets show one by one until the last of them goes.
    property var unclipped: []
    onLiveChanged: unclipped = unclipped.filter(a => live.some(o => o.appName === a))
    // Newest first, one per app unless unclipped. A fifth ticket waits until one above it leaves.
    readonly property var shown: live.filter((o, i) => !o.appName || unclipped.includes(o.appName) || live.findIndex(p => p.appName === o.appName) === i).slice(0, 4)
    // the window is unmapped with none (a hidden ListView never updates its count, so this keys on the list)
    property int had: 0
    onShownChanged: {
        if (had && !shown.length)
            tearOff.restart(); // the last ticket's remove transition still runs
        had = shown.length;
    }
    // The ticket being answered gets the keyboard.
    property var replyingTo: null
    readonly property bool replying: !!replyingTo && shown.includes(replyingTo)

    function under(order: var): int {
        return !order?.appName || unclipped.includes(order.appName) ? 0 : live.filter(o => o !== order && o.appName === order.appName).length;
    }

    // Writes only on a real change: a ticket destroyed while `live` updates calls this, and a fresh
    // array every time would re-run `live` from inside itself (the binding loop).
    function hold(order: var, on: bool): void {
        if (orders.includes(order) && order.held !== on)
            order.held = on;
        const next = held.filter(h => h && h !== order).concat(on ? [order] : []);
        if (next.length !== held.length || next.some((h, i) => h !== held[i]))
            held = next;
    }

    PanelWindow {
        WlrLayershell.namespace: "crema-notifs"
        WlrLayershell.layer: Svc.State.overPlace ? WlrLayer.Overlay : WlrLayer.Top // over the cat's place while it shows
        WlrLayershell.keyboardFocus: root.replying ? WlrKeyboardFocus.Exclusive : WlrKeyboardFocus.None
        anchors { top: true; right: true; bottom: true }
        implicitWidth: 400
        // unmapped with no ticket out: an empty full-height window still holds its buffers
        visible: root.shown.length > 0 || tearOff.running || printing.running || slideIn.running || rip.running
        exclusionMode: ExclusionMode.Ignore
        color: "transparent"
        mask: Region { item: view }

        ListView {
            id: view
            anchors {
                top: parent.top
                right: parent.right
                topMargin: Theme.barTop + Theme.barHeight + Theme.gap + 16 // the slot, 16px into the printer
                rightMargin: 16 // centred in the printer, whose right edge lines up with the island
            }
            width: 360
            height: contentHeight
            interactive: false
            spacing: Theme.gap
            model: ScriptModel { values: root.shown }

            property int wait: 0 // how long the newest ticket waits for the printer to slide in
            signal ripped

            // Called by a new top ticket: brings the printer in and returns the wait before it may feed.
            function printed(): int {
                wait = printing.running ? 0 : Theme.anim.printerSlide; // still in from the last ticket
                printing.interval = wait + Theme.anim.printTime + 400; // feed, bell, a beat, then the rip
                printing.restart();
                rip.stop();
                slideIn.start();
                return wait;
            }

            delegate: Ticket {
                under: root.under(order)
                onHoldingChanged: root.hold(order, holding)
                onUnclip: root.unclipped = [...root.unclipped, order.appName]
                onReplyingChanged: root.replyingTo = replying ? order : root.replyingTo === order ? null : root.replyingTo
                // gone under the clip or past the fourth: nothing is resting on it any more
                Component.onDestruction: root.hold(order, false)
            }
            // The new paper pushes the older tickets down, line feed by line feed.
            addDisplaced: Transition {
                SequentialAnimation {
                    PauseAnimation { duration: view.wait }
                    Anim { property: "y"; duration: Theme.anim.printTime; easing.bezierCurve: Theme.anim.feed }
                }
            }
            displaced: Transition {
                Anim { property: "y" }
            }
            remove: Theme.world.signature === "lineclear" ? lineClear : Theme.world.signature === "rain" ? rainOut : slideOut
            Transition {
                id: slideOut
                ParallelAnimation {
                    Anim { property: "opacity"; to: 0; duration: Theme.anim.fast; easing.bezierCurve: Theme.anim.exit }
                    Anim { property: "x"; to: 24; duration: Theme.anim.fast; easing.bezierCurve: Theme.anim.exit }
                }
            }
            // Green rain: the ticket drops a line like falling code and flickers out, a screen losing signal
            Transition {
                id: rainOut
                ParallelAnimation {
                    Anim { property: "fall"; to: 18; duration: Theme.anim.fast * 2; easing.bezierCurve: Theme.anim.exit }
                    SequentialAnimation {
                        PropertyAction { property: "opacity"; value: 0.35 }
                        PauseAnimation { duration: Theme.pace * 50 }
                        PropertyAction { property: "opacity"; value: 0.85 }
                        PauseAnimation { duration: Theme.pace * 50 }
                        PropertyAction { property: "opacity"; value: 0.2 }
                        PauseAnimation { duration: Theme.pace * 70 }
                        PropertyAction { property: "opacity"; value: 0 }
                    }
                }
            }
            // Falling blocks: the ticket blinks lit twice like a completed row, squashes flat in steps, gone (LineClear)
            Transition {
                id: lineClear
                SequentialAnimation {
                    PropertyAction { property: "clearing"; value: 1 }
                    PauseAnimation { duration: Theme.pace * 60 }
                    PropertyAction { property: "clearing"; value: 0.25 }
                    PauseAnimation { duration: Theme.pace * 50 }
                    PropertyAction { property: "clearing"; value: 1 }
                    PauseAnimation { duration: Theme.pace * 60 }
                    Anim { property: "squash"; to: 0; duration: Theme.anim.fast }
                }
            }
        }

        Timer {
            id: tearOff
            interval: Theme.anim.fast + 50
        }
        Timer {
            id: printing
            onTriggered: {
                rip.start();
                view.ripped();
            }
        }

        // The printer, drawn in code: a glass body, a dark slot and a serrated tear bar. Its lower
        // lip overlaps the top ticket by 6px, so the paper comes out from behind it.
        // Parked past the screen's right edge until a ticket prints.
        Item {
            id: printer
            x: parent.width + 8
            y: view.y - 16
            width: view.width + 12
            height: 22

            Anim { id: slideIn; target: printer; property: "x"; to: view.x - 6; duration: Theme.anim.printerSlide }
            Anim { id: rip; target: printer; property: "x"; to: printer.parent.width + 8; duration: Theme.anim.printerSlide; easing.bezierCurve: Theme.anim.exit }

            Glass {
                anchors.fill: parent
                strong: true
            }
            // Status light: lit while a ticket prints.
            Rectangle {
                x: 10
                y: 5
                width: 5
                height: 5
                radius: Theme.r(2.5)
                color: printing.running ? Theme.c.accent : Theme.c.inkFaint
                opacity: printing.running ? 1 : 0.5
            }
            Rectangle { // the slot is a hole: darker than the body in both palettes
                x: 4
                y: 13
                width: parent.width - 8
                height: 4
                radius: Theme.r(2)
                color: Theme.dark ? "#000000" : Theme.c.ink
            }
            Shape {
                anchors.fill: parent
                preferredRendererType: Shape.CurveRenderer
                ShapePath { // tear bar along the slot's lower lip
                    strokeWidth: -1
                    fillColor: Theme.c.inkFaint
                    PathSvg {
                        path: {
                            let p = "M6 17";
                            for (let x = 6; x + 4 <= printer.width - 6; x += 4)
                                p += `L${x + 2} 19.5L${x + 4} 17`;
                            return p + "Z";
                        }
                    }
                }
            }
        }
    }
}
