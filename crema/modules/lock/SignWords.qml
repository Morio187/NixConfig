import QtQuick
import qs.theme
import qs.components

// Two chalk lines on the door sign: a small lead-in and the big word.
Column {
    required property string lead
    required property string word
    required property color chalk

    anchors.centerIn: parent
    Txt {
        anchors.horizontalCenter: parent.horizontalCenter
        text: parent.lead
        color: Qt.alpha(parent.chalk, 0.75)
        font.pixelSize: Theme.size.small
    }
    Txt {
        anchors.horizontalCenter: parent.horizontalCenter
        display: true
        text: parent.word
        color: parent.chalk
        font.pixelSize: Theme.size.large
        font.weight: Font.DemiBold
    }
}
