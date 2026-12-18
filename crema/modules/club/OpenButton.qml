import QtQuick
import qs.theme
import qs.components

// A tin card's Open as a split button: the left part opens one, the chevron drops a menu to open 5, 20 or all
// at once (an entry fades while there are fewer tins). The menu sits over the whole window; a click outside shuts it.
Item {
    id: root

    property int n: 0 // tins of this kind
    property bool menu: false
    signal opened(int count)

    implicitWidth: row.implicitWidth
    implicitHeight: 32

    function toggle(): void {
        if (!menu) {
            const p = root.mapToItem(pop.parent, 0, root.height + 4);
            pop.x = p.x;
            pop.y = p.y;
        }
        menu = !menu;
    }

    Row {
        id: row
        spacing: 2
        ClubButton {
            text: "Open"
            primary: true
            enabled: root.n > 0
            onClicked: root.opened(1)
        }
        ClubButton {
            primary: true
            enabled: root.n >= 2
            implicitWidth: 30
            onClicked: root.toggle()
            MIcon {
                anchors.centerIn: parent
                icon: root.menu ? "expand_less" : "expand_more"
                color: Theme.c.accentInk
            }
        }
    }

    MouseArea { // outside the menu: shut it
        parent: root.Window.contentItem
        anchors.fill: parent
        z: 109
        visible: root.menu
        onClicked: root.menu = false
        onWheel: root.menu = false
    }
    Rectangle {
        id: pop
        parent: root.Window.contentItem
        z: 110
        width: 156
        height: col.implicitHeight + 8
        radius: Theme.radius
        color: Theme.c.raised
        border.width: 1
        border.color: Theme.c.inkFaint
        visible: opacity > 0
        opacity: root.menu ? 1 : 0
        Behavior on opacity { Anim { duration: Theme.anim.fast } }

        Column {
            id: col
            x: 4
            y: 4
            width: parent.width - 8
            Repeater {
                model: [5, 20, 0] // 0: all of them
                Tap {
                    required property int modelData
                    readonly property int count: modelData || root.n
                    width: col.width
                    height: 32
                    enabled: root.n >= count
                    onClicked: {
                        root.menu = false;
                        root.opened(count);
                    }
                    Txt {
                        anchors.verticalCenter: parent.verticalCenter
                        x: 10
                        text: parent.modelData ? `Open ${parent.modelData}` : `Open all · ${root.n.toLocaleString(Qt.locale(), "f", 0)}`
                        font.weight: Font.Medium
                        font.features: { "tnum": 1 }
                    }
                }
            }
        }
    }
}
