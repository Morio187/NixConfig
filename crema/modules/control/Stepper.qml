import QtQuick
import qs.theme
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
        font.weight: Font.Medium
        font.features: { "tnum": 1 }
    }
    Tap {
        width: 28
        height: 28
        enabled: st.canUp
        opacity: enabled ? 1 : 0.35
        onClicked: st.up()
        MIcon { anchors.centerIn: parent; icon: "add"; size: 18 }
    }
}
