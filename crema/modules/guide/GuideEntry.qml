import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.modules.desktop

// One feature, set like a dish on the menu: its name, a dotted leader and its keys where the price would be,
// then what it does. `where` names its section in search results.
ColumnLayout {
    id: root
    required property var modelData
    property string where: ""
    spacing: 4

    RowLayout {
        Layout.fillWidth: true
        spacing: 8
        Txt {
            Layout.minimumWidth: implicitWidth // the name never shortens; the leader gives way
            display: true
            text: root.modelData.t
            font.pixelSize: Theme.size.label
            font.weight: Font.Medium
        }
        Txt {
            visible: root.where !== ""
            text: "in " + root.where
            color: Theme.c.inkFaint
            font.pixelSize: Theme.size.small
            font.italic: true
        }
        MenuLeader {
            Layout.fillWidth: true
            Layout.alignment: Qt.AlignBottom
            Layout.bottomMargin: 4
            visible: root.modelData.k !== ""
        }
        Row { // the keys, alternatives after "or"
            visible: root.modelData.k !== ""
            spacing: 4
            Repeater {
                model: root.modelData.k ? root.modelData.k.split(" / ") : []
                Row {
                    id: combo
                    required property string modelData
                    required property int index
                    spacing: 3
                    Txt {
                        visible: combo.index > 0
                        anchors.verticalCenter: parent.verticalCenter
                        rightPadding: 1
                        text: "or"
                        color: Theme.c.inkFaint
                        font.pixelSize: Theme.size.small
                        font.italic: true
                    }
                    Repeater {
                        model: combo.modelData.split("+")
                        KeyCap {}
                    }
                }
            }
        }
    }
    Txt {
        Layout.fillWidth: true
        text: root.modelData.d
        color: Theme.c.inkSoft
        wrapMode: Text.Wrap
        elide: Text.ElideNone
        lineHeight: 1.3
    }
}
