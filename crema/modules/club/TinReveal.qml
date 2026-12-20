import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.bar
import "../bar/Skins.js" as S

// What came out of a tin, over the whole window: first the reel runs onto it (TinReel, a click or Escape
// skips), then the skin, its tier's stamp, new or again (and the beans for a duplicate), shiny or not.
// A click anywhere puts it away; "Open another" opens the same kind again.
Item {
    id: root

    property var got: null // the wardrobe's draw: { id, tier, kind, pool, isNew, shiny, beans, xp, pity }
    property bool rolled: false // the reel has stopped and the card is up
    readonly property var t: got ? S.tierOf[got.tier] : S.tiers[0]
    readonly property var skin: got ? S.byId[got.id] : S.byId.house

    anchors.fill: parent
    visible: backdrop.opacity > 0
    z: 100
    Keys.onEscapePressed: reel.spinning ? reel.skip() : hide()

    // Keys: it sits on the window, outside the club's Escape, so it takes Escape itself; put away, it hands
    // the keyboard back to whatever opened it (a hidden Tab stop keeps its focus in Qt).
    property Item back: null
    function inside(): bool {
        let a = root.Window.activeFocusItem;
        while (a && a !== root)
            a = a.parent;
        return !!a;
    }
    function show(r: var): void {
        if (!r)
            return;
        if (!inside())
            back = root.Window.activeFocusItem;
        got = r;
        rolled = false;
        card.scale = 0.86;
        cat.y = 20;
        dim.restart();
        reel.spin();
    }
    function hide(): void {
        out.restart();
    }

    Rectangle {
        id: backdrop
        anchors.fill: parent
        color: Theme.c.surface
        opacity: 0
    }
    MouseArea {
        anchors.fill: parent
        onClicked: reel.spinning ? reel.skip() : root.hide()
    }

    TinReel {
        id: reel
        anchors.centerIn: parent
        width: Math.min(parent.width - 48, 560)
        visible: !root.rolled
        opacity: backdrop.opacity
        got: root.got
        onLanded: settle.restart()
    }

    Rectangle {
        id: card
        anchors.centerIn: parent
        width: 360
        height: 420
        radius: Theme.radius * 2
        color: Theme.c.raised
        visible: root.rolled
        opacity: backdrop.opacity
        border.width: 2
        border.color: root.t.c

        MouseArea { anchors.fill: parent } // a click on the card keeps it

        Rectangle { // the tier's glow behind the cat
            anchors.horizontalCenter: parent.horizontalCenter
            y: 40
            width: 200
            height: 200
            radius: Theme.r(100)
            color: root.t.c
            opacity: 0.14 + 0.08 * root.t.rank
        }
        CafeCat {
            id: cat
            x: (card.width - 30 * scale) / 2
            y: 60
            scale: 5
            transformOrigin: Item.TopLeft
            alive: false
            room: 40
            skinId: root.got?.id ?? "house"
            shiny: root.got?.shiny ?? false
        }

        ColumnLayout {
            anchors.horizontalCenter: parent.horizontalCenter
            y: 236
            width: parent.width - 48
            spacing: 4

            Rectangle { // the stamp
                Layout.alignment: Qt.AlignHCenter
                implicitWidth: stamp.implicitWidth + 22
                implicitHeight: 26
                radius: Theme.r(4)
                rotation: -4
                color: "transparent"
                border.width: 2
                border.color: root.t.c
                Txt {
                    id: stamp
                    anchors.centerIn: parent
                    text: (root.got?.shiny ? "SHINY " : "") + root.t.name.toUpperCase()
                    color: root.t.c
                    font.pixelSize: Theme.size.small
                    font.weight: Font.Bold
                    font.letterSpacing: 1.2
                }
            }
            Txt {
                Layout.alignment: Qt.AlignHCenter
                display: true
                text: root.skin.name
                font.pixelSize: Theme.size.large
                font.weight: Font.Medium
            }
            Txt {
                Layout.alignment: Qt.AlignHCenter
                text: !root.got ? "" : (root.got.isNew ? "New for the collection" : `Again · +${root.got.beans} ${Theme.moneyMany}`) + ` · +${root.got.xp} XP` + (root.got.pity ? " · after a dry spell" : "") + (root.got.trade ? " · traded in" : "") + (root.got.wished ? " · a wish come true" : "") + (root.got.pool?.startsWith("wx-") ? " · " + S.weathers.find(w => w.id === root.got.pool).at : "")
                color: Theme.c.inkSoft
                font.features: { "tnum": 1 }
            }
            Txt {
                Layout.alignment: Qt.AlignHCenter
                text: root.got ? S.odds(root.got.id) : ""
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
            }
            Row {
                Layout.alignment: Qt.AlignHCenter
                Layout.topMargin: 8
                spacing: 6
                ClubButton {
                    text: "Wear it"
                    onClicked: {
                        Svc.Wardrobe.equip(root.got.id, root.got.shiny);
                        root.hide();
                    }
                }
                ClubButton {
                    readonly property int more: root.got && !root.got.trade ? Svc.Wardrobe.tinsOf(root.got.kind) : 0 // a trade-in has no tin to open after it
                    text: more ? `Open another · ${more}` : "Done"
                    primary: true
                    onClicked: more ? root.show(Svc.Wardrobe.open(root.got.kind)) : root.hide()
                }
            }
        }
    }

    NumberAnimation { id: dim; target: backdrop; property: "opacity"; to: 0.94; duration: Theme.anim.normal }
    SequentialAnimation { // a beat on the winner under the marker, then its card
        id: settle
        PauseAnimation { duration: 400 }
        ScriptAction { script: root.rolled = true }
        ScriptAction { script: inn.restart() }
    }
    ParallelAnimation {
        id: inn
        NumberAnimation { target: card; property: "scale"; to: 1; duration: Theme.anim.slow; easing.type: Easing.OutBack; easing.overshoot: root.t.rank >= 3 ? 2.4 : 1.2 }
        NumberAnimation { target: cat; property: "y"; to: 60; duration: Theme.anim.slow; easing.type: Easing.OutBack }
    }
    NumberAnimation {
        id: out
        target: backdrop
        property: "opacity"
        to: 0
        duration: Theme.anim.fast
        onStarted: if (root.inside()) root.back?.forceActiveFocus()
    }
}
