import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.bar
import "../bar/Skins.js" as S

// What came out of a tin, over the whole window: the tin falls in and its lid goes (TinPop), the reel runs out of it
// onto the find (TinReel; a click or Escape skips straight there), then the skin in its tier's light, its seal, new or
// again (and the beans for a duplicate), shiny or not.
// A click anywhere puts it away; "Open another" opens the same kind again.
Item {
    id: root

    property var got: null // the wardrobe's draw: { id, tier, kind, pool, isNew, shiny, beans, xp, pity }
    property bool rolled: false // the reel has stopped and the card is up
    readonly property var t: got ? S.tierOf[got.tier] : S.tiers[0]
    readonly property bool playing: !rolled && !settle.running // the tin or the reel is still going
    readonly property var skin: got ? S.byId[got.id] : S.byId.house

    anchors.fill: parent
    visible: backdrop.opacity > 0
    z: 100
    Keys.onEscapePressed: playing ? skip() : hide()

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
        const again = visible && rolled && !r.trade;
        got = r;
        settle.stop();
        inn.stop();
        rolled = false;
        out.stop();
        card.scale = 0.86;
        cat.y = 20;
        dim.restart();
        reel.forceActiveFocus(); // Escape skips from the first frame on
        if (r.trade) { // nothing to open: straight to the reel
            pop.end();
            if (!reel.spinning)
                reel.spin();
        } else
            pop.start(again);
    }
    function skip(): void {
        pop.end(); // the lid off starts the reel
        reel.skip();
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
        onClicked: root.playing ? root.skip() : root.hide()
    }

    TinReel {
        id: reel
        readonly property real up: Math.max(0, Math.min(1, (pop.v - 90) / 300)) // it comes up out of the mouth
        anchors.horizontalCenter: parent.horizontalCenter
        y: parent.height / 2 - 122 + 90 * (1 - up) * (1 - up)
        scale: 0.55 + 0.45 * (1 - (1 - up) * (1 - up))
        width: Math.min(parent.width - 48, 560)
        visible: !root.rolled
        opacity: backdrop.opacity * up
        got: root.got
        onLanded: settle.restart()
    }
    TinPop {
        id: pop
        anchors.horizontalCenter: parent.horizontalCenter
        y: parent.height / 2 + 26
        width: 132
        visible: !root.rolled && !root.got?.trade
        opacity: backdrop.opacity
        kind: root.got?.pool?.startsWith("wx-") ? root.got.pool : root.got?.kind ?? "main" // a weather draw opens its weather's tin
        rank: root.t.rank
        light: settle.running ? root.t.c : "#ffdf9a" // the reel has stopped: the tin glows in the find's colour
        Behavior on light { ColorAnimation { duration: Theme.anim.normal } }
        onPopped: reel.spin()
    }

    Rectangle {
        id: card
        anchors.centerIn: parent
        width: 360
        height: Math.max(420, words.y + words.height + 24) // a long name on two lines makes it taller, never wider
        radius: Theme.radius * 2
        color: Theme.c.raised
        visible: root.rolled
        opacity: backdrop.opacity
        border.width: 2
        border.color: root.t.c

        MouseArea { anchors.fill: parent } // a click on the card keeps it

        TierBurst {
            id: burst
            x: card.width / 2
            y: 118
            tier: root.t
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

        Rectangle { // the light stops above the words: they sit on the card itself
            x: card.border.width
            y: 190
            width: card.width - 2 * x
            height: card.height - y - x
            radius: card.radius - x
            gradient: Gradient {
                GradientStop { position: 0; color: Qt.alpha(Theme.c.raised, 0) }
                GradientStop { position: 0.22; color: Theme.c.raised }
            }
        }
        TierSeal { // struck onto the card under the cat
            id: seal
            anchors.horizontalCenter: parent.horizontalCenter
            y: 160
            width: 64
            t: root.t
        }

        ColumnLayout {
            id: words
            anchors.horizontalCenter: parent.horizontalCenter
            y: 246
            width: parent.width - 48
            spacing: 4

            Txt {
                Layout.alignment: Qt.AlignHCenter
                text: (root.got?.shiny ? "Shiny " : "") + root.t.name
                font.weight: Font.Bold
            }
            Txt {
                Layout.alignment: Qt.AlignHCenter
                Layout.maximumWidth: words.width // a long name wraps (a wide look's caps reach the frame otherwise)
                horizontalAlignment: Text.AlignHCenter
                wrapMode: Text.WordWrap
                maximumLineCount: 3 // the card is narrow: the longest name in the widest caps takes three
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
        ScriptAction { script: { seal.opacity = 0; words.opacity = 0; burst.start(); } }
        NumberAnimation { target: card; property: "scale"; to: 1; duration: Theme.anim.slow; easing.type: Easing.OutBack; easing.overshoot: root.t.rank >= 3 ? 2.4 : 1.2 }
        NumberAnimation { target: cat; property: "y"; to: 60; duration: Theme.anim.slow; easing.type: Easing.OutBack }
        SequentialAnimation { // the seal comes down hard, and a rare one knocks the card
            PauseAnimation { duration: Theme.anim.normal }
            ParallelAnimation {
                NumberAnimation { target: seal; property: "opacity"; to: 1; duration: Theme.anim.tap }
                NumberAnimation { target: seal; property: "scale"; from: 2.2; to: 0.88; duration: Theme.pace * 150; easing.type: Easing.InCubic }
                NumberAnimation { target: seal; property: "rotation"; from: 24; to: -5; duration: Theme.pace * 150; easing.type: Easing.InCubic }
            }
            ParallelAnimation {
                NumberAnimation { target: seal; property: "scale"; to: 1; duration: Theme.anim.slow; easing.type: Easing.OutBack; easing.overshoot: 3 }
                NumberAnimation { target: seal; property: "rotation"; to: 0; duration: Theme.anim.slow; easing.type: Easing.OutBack; easing.overshoot: 3 }
                NumberAnimation { target: words; property: "opacity"; to: 1; duration: Theme.anim.normal } // after the seal, so it never lands on them
                SequentialAnimation {
                    NumberAnimation { target: card; property: "anchors.verticalCenterOffset"; to: 2 + 1.6 * root.t.rank; duration: Theme.pace * 40; easing.type: Easing.OutQuad }
                    NumberAnimation { target: card; property: "anchors.verticalCenterOffset"; to: 0; duration: Theme.anim.slow; easing.type: Easing.OutBack; easing.overshoot: 3 }
                }
            }
        }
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
