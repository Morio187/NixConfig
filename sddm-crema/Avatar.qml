import QtQuick
import QtQuick.Effects
import QtQuick.Shapes

// Round user picture. Falls back to a drawn coffee cup when the user has no face file.
Item {
    id: av

    property string icon
    property color disc
    property color ring
    property color ink
    property color liquid

    width: 64
    height: 64

    Rectangle {
        anchors.fill: parent
        radius: width / 2
        color: av.disc
        border.width: 1
        border.color: av.ring
    }

    Image {
        id: photo
        anchors.fill: parent
        anchors.margins: 1
        visible: false
        source: av.icon === "" ? "" : (av.icon.startsWith("/") ? "file://" + av.icon : av.icon)
        fillMode: Image.PreserveAspectCrop
        sourceSize: Qt.size(128, 128)
    }
    Item {
        id: mask
        visible: false
        layer.enabled: true
        width: photo.width
        height: photo.height
        Rectangle { anchors.fill: parent; radius: width / 2 }
    }
    MultiEffect {
        anchors.fill: photo
        source: photo
        visible: photo.status === Image.Ready
        maskEnabled: true
        maskSource: mask
    }

    Shape {
        visible: photo.status !== Image.Ready
        width: 24
        height: 24
        scale: 40 / 24
        x: (av.width - 40) / 2
        y: (av.height - 40) / 2 + 1
        transformOrigin: Item.TopLeft
        preferredRendererType: Shape.CurveRenderer

        ShapePath {
            strokeColor: av.ink
            strokeWidth: 1.5
            fillColor: av.liquid
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: "M5 10h11v4A5 5 0 0 1 11 19h-1a5 5 0 0 1-5-5Z" }
        }
        ShapePath {
            strokeColor: av.ink
            strokeWidth: 1.5
            fillColor: "transparent"
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: "M16 11.5h1.2a2.2 2.2 0 0 1 0 4.4H16M3.5 21.5h15M8.5 2.8c-.9 1.1.9 2.1 0 3.4M12.5 2.8c-.9 1.1.9 2.1 0 3.4" }
        }
    }
}
