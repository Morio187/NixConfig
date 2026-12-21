import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components

// Top of a control-centre page: back to the main page, the title, then any controls put inside it.
RowLayout {
    id: root

    property string title
    property bool backable: true // false on a page shown in Settings, where there is nowhere to go back to
    default property alias trailing: end.data
    property alias inset: end.rightPadding // 8 on a page of rows, so a header switch ends with the rows' ink
    signal back

    Layout.fillWidth: true
    spacing: 2

    Tap {
        visible: root.backable
        Layout.preferredWidth: 32
        Layout.preferredHeight: 32
        onClicked: root.back()

        MIcon {
            anchors.centerIn: parent
            icon: "chevron_left"
            size: 26
        }
    }
    Txt {
        Layout.fillWidth: true
        Layout.minimumWidth: 0 // the title gives way, not the page: with it as wide as its text the row ran past the window
        elide: Text.ElideRight
        display: true
        text: root.title
        font.pixelSize: Theme.size.large
        font.weight: Font.Medium
    }
    Row {
        id: end
        Layout.alignment: Qt.AlignVCenter
        spacing: 4
    }
}
