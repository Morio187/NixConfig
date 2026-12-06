import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control
import qs.modules.bar
import "../bar/Skins.js" as S

// Accessories: worn over whatever skin the cat has on, one each on the head, face and neck. Each is bought
// once with beans; the coloured ones come in all five colours.
ColumnLayout {
    id: root

    readonly property var on: S.slots.map(s => Svc.Wardrobe.wearing[s.id]).filter(w => w && S.accById[w.id])

    spacing: Theme.gap

    PageHeader {
        title: "Accessories"
        backable: false
        Txt {
            anchors.verticalCenter: parent.verticalCenter
            text: `${Svc.Wardrobe.accs.length} / ${S.accessories.length} owned`
            color: Theme.c.inkSoft
            font.features: { "tnum": 1 }
        }
    }

    // ---- the cat, dressed ----
    Rectangle {
        Layout.fillWidth: true
        implicitHeight: 120
        radius: Theme.radius
        color: Theme.c.raised
        CafeCat {
            x: 20
            y: 120 - 16 * scale - 14
            scale: 3
            transformOrigin: Item.TopLeft
            alive: false
            room: 30
        }
        ColumnLayout {
            x: 140
            anchors.verticalCenter: parent.verticalCenter
            width: parent.width - x - 16
            spacing: 4
            Txt {
                text: S.byId[Svc.Wardrobe.equipped].name
                display: true
                font.pixelSize: Theme.size.title
                font.weight: Font.Medium
            }
            Txt {
                Layout.fillWidth: true
                text: root.on.length ? "Wearing " + root.on.map(w => S.accById[w.id].name.toLowerCase()).join(", ") : "Nothing on yet. They go over any skin."
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
                wrapMode: Text.WordWrap
            }
        }
    }

    Repeater {
        model: S.slots
        ColumnLayout {
            id: slot
            required property var modelData
            readonly property var worn: Svc.Wardrobe.wearing[modelData.id]
            readonly property var wornAcc: worn ? S.accById[worn.id] : null
            Layout.fillWidth: true
            Layout.topMargin: 6
            spacing: 8

            RowLayout {
                Layout.fillWidth: true
                spacing: 10
                Txt {
                    Layout.fillWidth: true
                    text: slot.modelData.name
                    font.weight: Font.Medium
                }
                // the colour of what this slot has on
                Repeater {
                    model: slot.wornAcc && slot.wornAcc.coloured ? S.gearColours : []
                    Tap {
                        id: dot
                        required property string modelData
                        readonly property bool picked: slot.worn.c === modelData
                        implicitWidth: 22
                        implicitHeight: 22
                        radius: 11
                        tint: false
                        onClicked: Svc.Wardrobe.wear(slot.modelData.id, slot.worn.id, modelData)
                        Rectangle {
                            anchors.fill: parent
                            radius: 11
                            color: "transparent"
                            border.width: dot.picked ? 1.5 : 0
                            border.color: Theme.c.ink
                        }
                        Rectangle {
                            anchors.centerIn: parent
                            width: 16
                            height: 16
                            radius: 8
                            color: dot.modelData
                        }
                    }
                }
            }

            Flow {
                id: shelf
                Layout.fillWidth: true
                spacing: 8
                Repeater {
                    model: S.accessories.filter(x => x.slot === slot.modelData.id)
                    Rectangle {
                        id: tile
                        required property var modelData
                        readonly property bool owned: Svc.Wardrobe.accs.includes(modelData.id)
                        readonly property bool wearing: !!slot.worn && slot.worn.id === modelData.id
                        readonly property string c: slot.worn ? slot.worn.c : S.gearColours[0]
                        width: Math.floor((shelf.width - 3 * shelf.spacing) / 4)
                        height: 170
                        radius: Theme.radius
                        color: Theme.c.raised
                        border.width: tile.wearing ? 1.5 : 0
                        border.color: Theme.c.accent

                        CafeCat {
                            x: (tile.width - 30 * scale) / 2
                            y: 100 - 16 * scale
                            scale: 3
                            transformOrigin: Item.TopLeft
                            alive: false
                            fx: false
                            room: 30
                            // the cat as it is, with this one on instead
                            acc: Object.assign({}, Svc.Wardrobe.wearing, { [slot.modelData.id]: { id: tile.modelData.id, c: tile.c } })
                        }
                        Txt {
                            y: 106
                            width: parent.width
                            horizontalAlignment: Text.AlignHCenter
                            text: tile.modelData.name
                            font.pixelSize: Theme.size.small
                            elide: Text.ElideRight
                        }
                        ClubButton {
                            anchors.horizontalCenter: parent.horizontalCenter
                            y: 128
                            text: tile.wearing ? "Take off" : tile.owned ? "Wear" : `Buy · ${tile.modelData.price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`
                            primary: tile.owned && !tile.wearing
                            enabled: tile.owned || Svc.Wardrobe.beans >= tile.modelData.price
                            onClicked: tile.wearing ? Svc.Wardrobe.wear(slot.modelData.id, "", "") : tile.owned ? Svc.Wardrobe.wear(slot.modelData.id, tile.modelData.id, tile.c) : Svc.Wardrobe.buyAcc(tile.modelData.id)
                        }
                    }
                }
            }
        }
    }
}
