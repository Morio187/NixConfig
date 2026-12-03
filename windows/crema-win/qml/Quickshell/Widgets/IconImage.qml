import QtQuick

// Stand-in for Quickshell's IconImage: a square image. An Item, since Image's implicit size is read-only.
Item {
    property real implicitSize: 0
    property alias source: img.source
    property alias status: img.status
    implicitWidth: implicitSize
    implicitHeight: implicitSize

    Image {
        id: img
        anchors.fill: parent
        sourceSize: Qt.size(parent.implicitSize, parent.implicitSize)
        fillMode: Image.PreserveAspectFit
    }
}
