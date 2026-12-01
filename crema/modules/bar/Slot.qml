import QtQuick
import qs.theme
import qs.components

// A pressable item inside an island: hover tint, press dip, content centred in a padded row.
Tap {
    default property alias content: row.data

    implicitWidth: row.implicitWidth + 12
    implicitHeight: Theme.barHeight - 8

    Row {
        id: row
        anchors.centerIn: parent
        spacing: 6
    }
}
