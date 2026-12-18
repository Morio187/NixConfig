import QtQuick

// The tram stop at the kerb (Counter "tram"): its pole and round sign, and the timetable, a line on it for each
// level (more trams, more people off).
Item {
    id: root

    property int level: 1
    property real light: 1
    property bool snowy: false

    readonly property color steel: Qt.rgba(0.11 + 0.13 * light, 0.11 + 0.13 * light, 0.13 + 0.14 * light, 1)

    width: 28
    height: 96

    Rectangle { // the pole
        x: 12
        y: 20
        width: 4
        height: parent.height - 20
        color: root.steel
    }
    Rectangle { // the sign: a green ring, a yellow face
        width: 28
        height: 28
        radius: 14
        color: Qt.rgba(0.62 + 0.3 * root.light, 0.52 + 0.3 * root.light, 0.1 + 0.08 * root.light, 1)
        border.width: 3
        border.color: Qt.rgba(0.08 + 0.12 * root.light, 0.3 + 0.25 * root.light, 0.16 + 0.14 * root.light, 1)
        Rectangle { // a tram on it, near enough
            anchors.centerIn: parent
            width: 12
            height: 8
            radius: 2
            color: Qt.rgba(0.08 + 0.12 * root.light, 0.3 + 0.25 * root.light, 0.16 + 0.14 * root.light, 1)
        }
        Rectangle { // snow on top
            visible: root.snowy
            x: 4
            y: -2
            width: 20
            height: 5
            radius: 2.5
            color: "#eef2f4"
        }
    }
    Rectangle { // the timetable
        x: 4
        y: 36
        width: 20
        height: 8 + 4 * root.level
        radius: 2
        color: Qt.rgba(0.6 + 0.35 * root.light, 0.6 + 0.35 * root.light, 0.58 + 0.34 * root.light, 1)
        Column {
            x: 3
            y: 4
            spacing: 2
            Repeater {
                model: root.level
                Rectangle {
                    required property int index
                    width: 14 - (index % 3) * 3
                    height: 2
                    color: root.steel
                }
            }
        }
    }
}
