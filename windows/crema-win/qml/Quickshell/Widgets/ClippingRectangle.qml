import QtQuick
import QtQuick.Effects

// Stand-in for Quickshell's ClippingRectangle: a rounded rectangle whose children are cut to its corners.
Rectangle {
    id: root

    default property alias content: inner.data

    Item {
        id: inner
        anchors.fill: parent
        layer.enabled: true
        layer.effect: MultiEffect {
            maskEnabled: true
            maskSource: mask
            maskThresholdMin: 0.5
            maskSpreadAtMin: 1
        }
    }
    Rectangle {
        id: mask
        anchors.fill: parent
        radius: root.radius
        visible: false
        layer.enabled: true
    }
}
