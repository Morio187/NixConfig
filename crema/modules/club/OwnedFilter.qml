import QtQuick
import qs.theme
import qs.services as Svc // bare State would be QtQuick's State type

// All / Owned / Not owned over a club list. The pick is kept per tab in State.clubOwned, for the session only.
// Tab reaches it, ← and → move the pick.
Row {
    id: root

    required property string tab
    property var labels: ["All", "Owned", "Not owned"]
    property string start: "" // the pick before one is made: "", "own" or "not"
    readonly property var keys: ["", "own", "not"]
    readonly property string value: Svc.State.clubOwned[tab] ?? start

    function matches(owned: bool): bool {
        return !value || (value === "own") === owned;
    }
    function pick(i: int): void {
        Svc.State.clubOwned = Object.assign({}, Svc.State.clubOwned, { [tab]: keys[(i + 3) % 3] });
    }

    spacing: 4
    activeFocusOnTab: true
    Keys.onLeftPressed: pick(keys.indexOf(value) - 1)
    Keys.onRightPressed: pick(keys.indexOf(value) + 1)

    Repeater {
        model: 3
        Chip {
            required property int index
            activeFocusOnTab: false // the row is the stop; Left and Right pick
            text: root.labels[index]
            dot: ""
            count: ""
            on: root.value === root.keys[index]
            onClicked: root.pick(index)
            Rectangle { // the keyboard's place
                anchors.fill: parent
                anchors.margins: -3
                z: -3
                visible: root.activeFocus && parent.on
                radius: Theme.r(height / 2)
                color: "transparent"
                border.width: 2
                border.color: Theme.c.accent
            }
        }
    }
}
