import QtQuick
import qs.theme
import qs.components
import "Skins.js" as S

// A tin opened as a reel: a strip of skin cards from the tin's pool runs past a brass marker and slows to a
// stop on the skin already drawn (`got`, from Wardrobe.open). The draw is decided first; the reel is built
// round it. 5 s, the one motion past the 280 ms ceiling besides the pour and the print; a click or Escape
// stops it on the winner at once.
FocusScope {
    id: root

    property var got: null
    readonly property bool spinning: run.running
    readonly property int cardW: 76
    readonly property int step: cardW + 6
    readonly property int winAt: 44 // the winner's card; the rest are fillers rolled from the same pool

    property bool done: false // stopped on the winner: the others step back

    signal landed

    onLanded: done = true
    implicitHeight: 96
    clip: true

    function spin(): void {
        if (!got)
            return;
        const ids = [];
        for (let i = 0; i < winAt + 4; i++)
            ids.push(i === winAt ? got.id : S.roll(got.kind, Math.random, 0));
        strip.model = ids;
        strip.contentX = 0;
        done = false;
        // stop somewhere inside the winner's card, never dead centre every time
        run.to = winAt * step + cardW / 2 - width / 2 + (Math.random() - 0.5) * cardW * 0.7;
        forceActiveFocus();
        run.restart();
    }
    function skip(): void {
        if (!run.running)
            return;
        run.stop();
        strip.contentX = run.to;
        landed();
    }

    Keys.onEscapePressed: ev => {
        if (root.spinning)
            root.skip();
        else
            ev.accepted = false; // on up to the panel, which closes
    }

    ListView {
        id: strip
        anchors.fill: parent
        orientation: ListView.Horizontal
        spacing: root.step - root.cardW
        interactive: false
        cacheBuffer: 2 * root.step
        layer.enabled: true // drawn into its own texture, cut at its edges: the clip alone let cats run on past the ends

        delegate: Rectangle {
            id: card
            required property string modelData
            required property int index
            readonly property var t: S.tierOf[S.byId[modelData].tier]
            width: root.cardW
            height: strip.height
            radius: Theme.radius
            color: Qt.tint(Theme.c.raised, "#1f" + t.c.slice(1)) // 12% of the tier
            border.width: root.done && index === root.winAt ? 2 : 1
            border.color: root.done && index === root.winAt ? t.c : Theme.c.inkFaint
            opacity: root.done && index !== root.winAt ? 0.4 : 1
            Behavior on opacity { NumberAnimation { duration: Theme.anim.fast } }

            TierSeal {
                x: 5
                y: 5
                width: 20
                t: card.t
            }

            CafeCat {
                x: (card.width - 30 * scale) / 2
                y: card.height - 16 * scale - 16
                scale: 2.1
                transformOrigin: Item.TopLeft
                alive: false
                fx: false
                skinId: card.modelData
                shiny: card.index === root.winAt && (root.got?.shiny ?? false)
            }
            Rectangle { // the tier's band along the foot
                anchors.bottom: parent.bottom
                anchors.bottomMargin: 6
                anchors.horizontalCenter: parent.horizontalCenter
                width: parent.width - 12
                height: 4
                radius: Theme.r(2)
                color: card.t.c
            }
        }
    }

    // both ends fade into the page, so cards come and go instead of being cut off
    Rectangle {
        width: 48
        height: parent.height
        gradient: Gradient {
            orientation: Gradient.Horizontal
            GradientStop { position: 0; color: Theme.c.surface }
            GradientStop { position: 1; color: "transparent" }
        }
    }
    Rectangle {
        anchors.right: parent.right
        width: 48
        height: parent.height
        gradient: Gradient {
            orientation: Gradient.Horizontal
            GradientStop { position: 0; color: "transparent" }
            GradientStop { position: 1; color: Theme.c.surface }
        }
    }

    // the marker: a brass line with a notch at each end
    Rectangle {
        anchors.horizontalCenter: parent.horizontalCenter
        width: 2
        height: parent.height
        color: Theme.c.brass
    }
    Repeater {
        model: [0, 1]
        Rectangle {
            required property int modelData
            anchors.horizontalCenter: parent.horizontalCenter
            y: modelData ? root.height - 5 : -5
            width: 10
            height: 10
            rotation: 45
            color: Theme.c.brass
        }
    }

    MouseArea {
        anchors.fill: parent
        enabled: root.spinning
        onClicked: root.skip()
    }

    NumberAnimation {
        id: run
        target: strip
        property: "contentX"
        duration: Theme.pace * 5000
        easing.type: Easing.OutQuint // fast at first, then a long crawl past the last few cards
        onFinished: root.landed()
    }
}
