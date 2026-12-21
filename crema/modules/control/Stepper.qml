import QtQuick
import qs.components

// A value between − and +, in tabular Besley: the back office's minutes and hours, Settings' rates.
Row {
    id: st

    property string text
    property bool canDown: true
    property bool canUp: true
    signal down
    signal up

    spacing: 2

    Tap {
        width: 28
        height: 28
        enabled: st.canDown
        opacity: enabled ? 1 : 0.35
        onClicked: st.down()
        MIcon { anchors.centerIn: parent; icon: "remove"; size: 18 }
    }
    Txt {
        anchors.verticalCenter: parent.verticalCenter
        width: 58
        horizontalAlignment: Text.AlignHCenter
        display: true
        text: st.text
        // a wide world face (the pixel ones, caps) shrinks to fit rather than cut "15 MIN" short
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 8
        elide: Text.ElideNone
        font.weight: Font.Medium
        font.features: { "tnum": 1 }
    }
    Tap {
        width: 28
        height: 28
        enabled: st.canUp
        opacity: enabled ? 1 : 0.35
        onClicked: st.up()
        // the plus's ink, not the tap's padding, ends on the row's edge with the switches and values
        MIcon { anchors.right: parent.right; anchors.rightMargin: -4; anchors.verticalCenter: parent.verticalCenter; icon: "add"; size: 18 }
    }
}
