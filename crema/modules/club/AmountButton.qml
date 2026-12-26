import QtQuick
import qs.theme
import qs.components

// A tin card's Open or Buy as a split button: the left part does one, the chevron drops a picker for any amount
// from 1 to max (a number field with − and +, quick picks 1, 10 and Max) and a button that does that many.
// Keys in the field: Up/Down step, Enter does it, Esc shuts the picker. The picker sits over the whole window;
// a click outside shuts it. Shut, it hands the keyboard back to the chevron: a hidden field keeps its focus in Qt,
// and Enter would buy or open again with nothing on screen.
Item {
    id: root

    property string verb: "Open"
    property string text: verb // the left part's label
    property real max: 0 // how many can be done now: tins owned, or tins the beans pay for
    property real price: 0 // beans each, shown on the picker's button; 0 for none
    property bool menu: false
    property real amount: 1 // real: a count past 2,147,483,647 (an int wraps negative)
    signal chose(real count)

    implicitWidth: row.implicitWidth
    implicitHeight: 32

    function fmt(n: real): string {
        return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }
    function set(n: real): void {
        amount = Math.max(1, Math.min(n, max));
        field.text = String(amount);
    }
    function toggle(): void {
        if (menu)
            return close();
        const p = root.mapToItem(pop.parent, 0, root.height + 4);
        pop.x = Math.min(p.x, pop.parent.width - pop.width - 8);
        pop.y = p.y;
        set(amount);
        field.forceActiveFocus();
        field.selectAll();
        menu = true;
    }
    function close(): void {
        menu = false;
        let a = root.Window.activeFocusItem;
        while (a && a !== pop)
            a = a.parent;
        if (a)
            chevron.forceActiveFocus();
    }
    function go(): void {
        if (!menu || amount > max)
            return;
        close();
        root.chose(amount);
    }
    onMaxChanged: if (amount > max) set(max)

    Row {
        id: row
        spacing: 2
        ClubButton {
            text: root.text
            primary: true
            enabled: root.max > 0
            onClicked: root.chose(1)
        }
        ClubButton {
            id: chevron
            primary: true
            enabled: root.max >= 2
            implicitWidth: 30
            onClicked: root.toggle()
            MIcon {
                anchors.centerIn: parent
                icon: root.menu ? "expand_less" : "expand_more"
                color: Theme.c.accentInk
            }
        }
    }

    MouseArea { // outside the picker: shut it
        parent: root.Window.contentItem
        anchors.fill: parent
        z: 109
        visible: root.menu
        onClicked: root.close()
        onWheel: root.close()
    }
    Rectangle {
        id: pop
        parent: root.Window.contentItem
        z: 110
        width: 200
        height: col.implicitHeight + 16
        radius: Theme.radius
        color: Theme.c.raised
        border.width: 1
        border.color: Theme.c.inkFaint
        visible: opacity > 0
        opacity: root.menu ? 1 : 0
        Behavior on opacity { Anim { duration: Theme.anim.fast } }
        Keys.onEscapePressed: root.close() // here, not on the field: also from a Tab stop in the picker

        MouseArea { anchors.fill: parent } // a click on the picker keeps it

        Column {
            id: col
            x: 8
            y: 8
            width: parent.width - 16
            spacing: Theme.gap
            Row { // − [n] +
                spacing: 4
                anchors.horizontalCenter: parent.horizontalCenter
                ClubButton {
                    implicitWidth: 32
                    text: "−"
                    enabled: root.amount > 1
                    onClicked: root.set(root.amount - 1)
                }
                Rectangle {
                    width: 96
                    height: 32
                    radius: Theme.radius
                    color: Theme.c.sunken
                    border.width: Theme.border
                    border.color: field.activeFocus ? Theme.c.accent : Theme.c.brass
                    TextInput {
                        id: field
                        anchors.fill: parent
                        anchors.leftMargin: Theme.gap
                        anchors.rightMargin: Theme.gap
                        horizontalAlignment: TextInput.AlignHCenter
                        verticalAlignment: TextInput.AlignVCenter
                        clip: true
                        maximumLength: 13
                        validator: RegularExpressionValidator { regularExpression: /[0-9]{0,13}/ }
                        color: Theme.c.ink
                        selectionColor: Theme.c.accentSoft
                        selectedTextColor: Theme.c.ink
                        font.family: Theme.ui
                        font.weight: Font.Medium
                        font.features: { "tnum": 1 }
                        onTextEdited: root.amount = Math.max(1, Math.min(parseInt(text) || 1, root.max))
                        onEditingFinished: root.set(root.amount)
                        Keys.onUpPressed: root.set(root.amount + 1)
                        Keys.onDownPressed: root.set(root.amount - 1)
                        Keys.onReturnPressed: root.go()
                        Keys.onEnterPressed: root.go()
                    }
                }
                ClubButton {
                    implicitWidth: 32
                    text: "+"
                    enabled: root.amount < root.max
                    onClicked: root.set(root.amount + 1)
                }
            }
            Row { // quick picks
                spacing: 6
                anchors.horizontalCenter: parent.horizontalCenter
                Repeater {
                    model: [1, 10, 0] // 0: as many as can be done
                    Chip {
                        required property int modelData
                        readonly property real count: modelData || root.max
                        text: modelData ? String(modelData) : `Max · ${root.fmt(root.max)}`
                        on: root.amount === count
                        enabled: root.max >= count
                        onClicked: root.set(count)
                    }
                }
            }
            ClubButton {
                width: parent.width
                primary: true
                text: `${root.verb} ${root.fmt(root.amount)}` + (root.price ? ` · ${root.fmt(root.amount * root.price)} ${Theme.moneyMany}` : "")
                enabled: root.amount <= root.max
                onClicked: root.go()
            }
        }
    }
}
