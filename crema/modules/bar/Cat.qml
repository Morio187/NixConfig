import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type

// The café cat: a caramel cat curled up asleep on top of the right island. It stretches when you come
// back from the lock screen and bats at each new ticket. Drawn in code, cel-shaded; its colours stay
// the same day and night, like the order board's.
Item {
    id: root

    readonly property color fur: "#c08550"
    readonly property color shade: "#94603a"
    readonly property color inner: "#e8b48c"
    readonly property color dark: "#3a271a"
    property bool awake: false

    width: 30
    height: 16

    function stretch(): void {
        if (!stretchAnim.running)
            stretchAnim.restart();
    }
    function bat(): void {
        if (!stretchAnim.running)
            batAnim.restart();
    }

    Connections {
        target: Svc.State
        function onLockedChanged(): void {
            if (!Svc.State.locked)
                comeBack.restart();
        }
    }
    // after the shutter has risen, so the stretch is seen
    Timer {
        id: comeBack
        interval: Theme.anim.shutter + 200
        onTriggered: root.stretch()
    }
    property int tickets: Notifs.list.length
    onTicketsChanged: {
        if (tickets > seen)
            bat();
        seen = tickets;
    }
    property int seen: tickets

    // a soft shadow where it lies on the glass
    Rectangle {
        x: 5
        y: 14
        width: 23
        height: 3
        radius: 1.5
        color: Theme.c.shadow
        opacity: 0.5
    }

    // the tail, curled round the front
    Shape {
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: root.shade
            strokeWidth: 2.6
            fillColor: "transparent"
            capStyle: ShapePath.RoundCap
            PathSvg { path: "M26.5 11.5C29.5 15 25 15.6 19 15.6H11.5" }
        }
    }

    // the body: the back half stretches out long and low when it wakes
    Item {
        id: body
        anchors.fill: parent
        transform: Scale {
            id: bodyScale
            origin.x: 27
            origin.y: 16
        }
        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeWidth: -1
                fillColor: root.fur
                PathSvg { path: "M5.5 15.8C5 11 8.5 6.4 15.5 6C22.5 5.6 27.6 9 27.6 13.3C27.6 15 26.6 15.8 25 15.8Z" }
            }
            // the cel shade on its back and haunch
            ShapePath {
                strokeWidth: -1
                fillColor: root.shade
                PathSvg { path: "M18.5 15.8C22 14.6 24.6 12 26.1 8.9C27.2 10.2 27.6 11.8 27.6 13.3C27.6 15 26.6 15.8 25 15.8Z" }
            }
            // a stripe or two
            ShapePath {
                strokeColor: root.shade
                strokeWidth: 1.2
                fillColor: "transparent"
                capStyle: ShapePath.RoundCap
                PathSvg { path: "M15.5 6.4Q16.2 8.2 15.4 9.6M19.4 6.6Q19.9 8.4 19 9.8" }
            }
        }
    }

    // front paws: hidden under the chin while it sleeps, reached out in the stretch
    Rectangle {
        id: paws
        x: 4
        y: 13.4
        width: 6
        height: 2.6
        radius: 1.3
        color: root.inner
    }

    // the head, resting on its paws
    Item {
        id: head
        width: 13
        height: 13
        x: 1
        y: 3.5

        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            // ears
            ShapePath {
                strokeWidth: -1
                fillColor: root.fur
                PathSvg { path: "M2.6 5.2L2.4 0.6L6 3.4ZM7.4 3.2L10.4 0.8L10.6 5Z" }
            }
            ShapePath {
                strokeWidth: -1
                fillColor: root.inner
                PathSvg { path: "M3.2 4.2L3.1 2L4.9 3.4ZM8.4 3.2L9.8 2.1L9.9 4Z" }
            }
            ShapePath {
                strokeWidth: -1
                fillColor: root.fur
                PathAngleArc { centerX: 6.5; centerY: 7.3; radiusX: 4.9; radiusY: 4.5; startAngle: 0; sweepAngle: 360 }
            }
            // its muzzle and nose
            ShapePath {
                strokeWidth: -1
                fillColor: root.inner
                PathAngleArc { centerX: 3.6; centerY: 9.4; radiusX: 2.2; radiusY: 1.7; startAngle: 0; sweepAngle: 360 }
            }
            ShapePath {
                strokeWidth: -1
                fillColor: root.dark
                PathAngleArc { centerX: 2.2; centerY: 8.7; radiusX: 0.8; radiusY: 0.6; startAngle: 0; sweepAngle: 360 }
            }
            // eyes: shut lines asleep, dots awake
            ShapePath {
                strokeColor: root.awake ? "transparent" : root.dark
                strokeWidth: 1
                fillColor: "transparent"
                capStyle: ShapePath.RoundCap
                PathSvg { path: "M3.4 6.6Q4.3 7.5 5.2 6.6M7.2 6.6Q8.1 7.5 9 6.6" }
            }
            ShapePath {
                strokeWidth: -1
                fillColor: root.awake ? root.dark : "transparent"
                PathAngleArc { centerX: 4.3; centerY: 6.6; radiusX: 0.9; radiusY: 1; startAngle: 0; sweepAngle: 360 }
                PathAngleArc { centerX: 8.1; centerY: 6.6; radiusX: 0.9; radiusY: 1; startAngle: 0; sweepAngle: 360 }
            }
        }
    }

    // the paw that bats at a ticket: it hangs from the shoulder and swipes down at the printer below
    Rectangle {
        id: batPaw
        x: 4
        y: 11
        width: 3.2
        height: 8
        radius: 1.6
        color: root.inner
        border.width: 0.7
        border.color: root.dark
        antialiasing: true
        opacity: 0
        rotation: 70
        transformOrigin: Item.Top
    }

    // Wake, stretch long and low with the paws reached out, hold it, curl up again.
    SequentialAnimation {
        id: stretchAnim
        PropertyAction { target: root; property: "awake"; value: true }
        ParallelAnimation {
            Anim { target: bodyScale; property: "xScale"; to: 1.18; duration: Theme.anim.slow }
            Anim { target: bodyScale; property: "yScale"; to: 0.8; duration: Theme.anim.slow }
            Anim { target: head; property: "y"; to: 1.5; duration: Theme.anim.slow }
            Anim { target: head; property: "x"; to: -2; duration: Theme.anim.slow }
            Anim { target: paws; property: "x"; to: -3; duration: Theme.anim.slow }
        }
        PauseAnimation { duration: 1100 }
        ParallelAnimation {
            Anim { target: bodyScale; property: "xScale"; to: 1; duration: Theme.anim.slow }
            Anim { target: bodyScale; property: "yScale"; to: 1; duration: Theme.anim.slow }
            Anim { target: head; property: "y"; to: 3.5; duration: Theme.anim.slow }
            Anim { target: head; property: "x"; to: 1; duration: Theme.anim.slow }
            Anim { target: paws; property: "x"; to: 4; duration: Theme.anim.slow }
        }
        PauseAnimation { duration: 500 }
        PropertyAction { target: root; property: "awake"; value: false }
    }
    // Lift the head, bat twice at the ticket, settle back down.
    SequentialAnimation {
        id: batAnim
        PropertyAction { target: root; property: "awake"; value: true }
        Anim { target: head; property: "y"; to: 2; duration: Theme.anim.fast }
        PropertyAction { target: batPaw; property: "opacity"; value: 1 }
        Anim { target: batPaw; property: "rotation"; to: 0; duration: Theme.anim.fast }
        Anim { target: batPaw; property: "rotation"; to: 45; duration: Theme.anim.tap }
        Anim { target: batPaw; property: "rotation"; to: -8; duration: Theme.anim.tap }
        Anim { target: batPaw; property: "rotation"; to: 70; duration: Theme.anim.fast }
        PropertyAction { target: batPaw; property: "opacity"; value: 0 }
        PauseAnimation { duration: 700 }
        Anim { target: head; property: "y"; to: 3.5; duration: Theme.anim.normal }
        PropertyAction { target: root; property: "awake"; value: false }
    }
}
