import QtQuick
import QtQuick.Shapes
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services

// Order tickets from a receipt printer under the right bar island: the printer slides in, the new
// ticket feeds out of its slot and pushes the older ones down, then the printer slides back out and
// tears it off. Newest on top.
Scope {
    id: root

    property var orders: Notifs.list
    // Orders kept on screen while the pointer rests on them (Order's own timer cannot be paused).
    property var held: []
    // Newest first. A fifth ticket waits until one above it leaves.
    readonly property var shown: orders.filter(o => o.popup || held.includes(o)).slice(0, 4)

    function hold(order: var, on: bool): void {
        held = held.filter(h => h && h !== order);
        if (on)
            held = [...held, order];
    }

    PanelWindow {
        WlrLayershell.namespace: "crema-notifs"
        anchors { top: true; right: true; bottom: true }
        implicitWidth: 400
        exclusionMode: ExclusionMode.Ignore
        color: "transparent"
        mask: Region { item: view }

        ListView {
            id: view
            anchors {
                top: parent.top
                right: parent.right
                topMargin: 10 + Theme.barHeight + Theme.gap + 16 // the slot, 16px into the printer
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
                onHoldingChanged: root.hold(order, holding)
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
            remove: Transition {
                ParallelAnimation {
                    Anim { property: "opacity"; to: 0; duration: Theme.anim.fast; easing.bezierCurve: Theme.anim.exit }
                    Anim { property: "x"; to: 24; duration: Theme.anim.fast; easing.bezierCurve: Theme.anim.exit }
                }
            }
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
                radius: 2.5
                color: printing.running ? Theme.c.accent : Theme.c.inkFaint
                opacity: printing.running ? 1 : 0.5
            }
            Rectangle { // the slot is a hole: darker than the body in both palettes
                x: 4
                y: 13
                width: parent.width - 8
                height: 4
                radius: 2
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
