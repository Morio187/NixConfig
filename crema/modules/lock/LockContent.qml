import QtQuick
import QtQuick.Effects
import QtQuick.Layouts
import QtQuick.Shapes
import Quickshell.Wayland
import Quickshell.Widgets
import Quickshell.Services.Notifications
import qs.theme
import qs.components
import qs.services
import qs.modules.control

// Everything on the lock surface: frozen blurred desktop, clock, password beans, media, notifications.
// Used inside the real WlSessionLockSurface and inside the preview window.
Item {
    id: root

    required property var auth        // Auth
    property var screen: null         // ShellScreen to snapshot
    property bool unlocking: false
    property int notes: 0             // napkins already pinned for the owner (Lock.qml keeps them)
    property bool writing: false      // the napkin is out: keys go to it, not to the password

    signal noteLeft(string text)

    // Lock-in progress: the snapshot shrinks and blurs while this runs 0 -> 1.
    property real shown: 0
    property real roll: 0                    // the shutter: 0 up, 1 down
    property real fore: unlocking ? 0 : 1    // clock and cards leave first on unlock
    readonly property int maxNotifs: 4
    readonly property var notifs: Notifs.list.slice(0, maxNotifs)
    readonly property string status: auth.state === "checking" ? "Checking password"
        : auth.message !== "" ? auth.message
        : auth.capsLock ? "Caps Lock is on"
        : "Type your password, then press Enter"
    readonly property bool statusBad: auth.state === "failed" && auth.message !== ""

    focus: true

    Component.onCompleted: forceActiveFocus()
    Keys.onPressed: event => {
        if (!root.writing)
            auth.handleKey(event);
        else if (event.key === Qt.Key_Escape) // the napkin lost focus to a click: Esc still puts it away
            root.closeNapkin();
        else
            napkinText.forceActiveFocus();
        event.accepted = true;
    }

    Behavior on fore {
        Anim {
            duration: Theme.anim.fast
            easing.bezierCurve: Theme.anim.exit
        }
    }

    Anim {
        id: lockIn
        running: true
        target: root
        property: "shown"
        to: 1
        duration: Theme.anim.slow
    }
    Anim {
        id: rollDown
        running: true
        target: root
        property: "roll"
        to: 1
        duration: Theme.anim.shutter
    }

    // Unlock: the sign flips, then the shutter rolls up and the desktop comes back sharp under it.
    onUnlockingChanged: {
        if (!unlocking)
            return;
        lockIn.stop();
        rollDown.stop();
        rollUp.start();
    }
    ParallelAnimation {
        id: rollUp
        NumberAnimation { target: root; property: "roll"; to: 0; duration: Theme.anim.shutter; easing.type: Easing.InOutCubic } // not Anim: its bezierCurve overrides the type
        Anim { target: root; property: "shown"; to: 0; duration: Theme.anim.shutter }
    }

    // If the snapshot never arrives the palette colour stands in; until then the desktop shows through.
    Timer {
        id: patience
        running: true
        interval: 500
    }
    Rectangle {
        anchors.fill: parent
        color: Theme.c.sunken
        opacity: snapshot.hasContent || !patience.running ? 1 : 0
    }

    ScreencopyView {
        id: snapshot

        anchors.fill: parent
        captureSource: root.screen
        live: false
        scale: 1 - 0.03 * root.shown

        layer.enabled: true
        layer.effect: MultiEffect {
            autoPaddingEnabled: false
            blurEnabled: true
            blur: root.shown
            blurMax: 64
        }
    }

    // Pulls the snapshot toward the palette so both modes keep the text readable.
    Rectangle {
        anchors.fill: parent
        color: Theme.c.surface
        opacity: (Theme.dark ? 0.62 : 0.74) * root.shown
    }

    // The shutter comes down over the frozen desktop and is the backdrop while locked.
    Shutter {
        anchors.fill: parent
        down: root.roll
    }

    // The door sign, hung on a nail in the shutter: "Closed" while locked, it spins round to "Open" as the
    // password is taken, then goes up with the shutter.
    Item {
        id: hanger

        anchors.horizontalCenter: parent.horizontalCenter
        y: 28 + (root.roll - 1) * root.height // it hangs on the shutter and rides with it
        width: 180
        height: 104
        transformOrigin: Item.Top

        Anim on rotation { from: 5; to: 0; duration: Theme.anim.slow; easing.bezierCurve: Theme.anim.overshoot }

        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer

            ShapePath {
                strokeColor: Theme.c.inkSoft
                strokeWidth: 1.4
                fillColor: "transparent"
                joinStyle: ShapePath.RoundJoin
                PathSvg { path: "M30 44L90 4L150 44" }
            }
            ShapePath {
                strokeColor: "transparent"
                fillColor: Theme.c.ink
                PathAngleArc { centerX: 90; centerY: 4; radiusX: 3.5; radiusY: 3.5; startAngle: 0; sweepAngle: 360 }
            }
        }

        Flipable {
            id: sign

            y: 40
            width: parent.width
            height: 64

            front: Slate {
                anchors.fill: parent
                SignWords { lead: Theme.word("lockLead", Theme.world.props ? "This screen is" : "Sorry, we're"); word: Theme.word("lockWord", Theme.world.props ? "Locked" : "Closed"); chalk: parent.chalk } // a world: its own words, no shop
            }
            back: Slate {
                anchors.fill: parent
                SignWords { lead: Theme.word("unlockLead", Theme.world.props ? "Welcome" : "Come in, we're"); word: Theme.word("unlockWord", Theme.world.props ? "back" : "Open"); chalk: parent.chalk }
            }
            transform: Rotation {
                origin.x: sign.width / 2
                axis { x: 0; y: 1; z: 0 }
                angle: root.unlocking ? 180 : 0
                Behavior on angle { Anim { duration: Theme.anim.fast } }
            }
        }
    }

    ColumnLayout {
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.verticalCenter: parent.verticalCenter
        anchors.verticalCenterOffset: -110
        spacing: 0
        opacity: root.shown * root.fore

        Txt {
            id: clock
            Layout.alignment: Qt.AlignHCenter
            display: true
            text: Time.format("HH:mm")
            font.pixelSize: Theme.size.clock
            TextMetrics { id: digits; font: clock.font; text: "0123456789:" }
        }
        Txt {
            Layout.alignment: Qt.AlignHCenter
            // some faces draw their digits below their own line: the date starts under the ink
            Layout.topMargin: Math.max(0, clock.baselineOffset + digits.tightBoundingRect.y + digits.tightBoundingRect.height + 2 - clock.height)
            text: Time.format("dddd, d MMMM")
            font.pixelSize: Theme.size.large
        }

        Glass {
            Layout.alignment: Qt.AlignHCenter
            Layout.topMargin: 36
            strong: true
            implicitWidth: beans.implicitWidth + 2 * ({ fireladder: 44, frostcurl: 52, coolingtowers: 62, cablefence: 48, quarterpipe: 54, clothboard: 52, spikeplate: 36, noticeboard: 72 }[Theme.world.outline] ?? 28) // what stands inside a side edge
            readonly property real under: ({ clockgable: 13, hexcoast: 19, sawtooth: 8, adobe: 6 })[Theme.world.outline] ?? 0 // the gable, the coast's middle tile and the roof's wall hang into the card
            implicitHeight: col.implicitHeight + 2 * Theme.pad + under

            ColumnLayout {
                id: col
                anchors.fill: parent
                anchors.margins: Theme.pad
                anchors.topMargin: Theme.pad + parent.under
                spacing: 4

                Beans {
                    id: beans
                    Layout.alignment: Qt.AlignHCenter
                    count: root.auth.count
                    failed: root.auth.state === "failed"
                    checking: root.auth.state === "checking"

                    Connections {
                        target: root.auth
                        function onFailSerialChanged(): void {
                            beans.shake();
                        }
                    }
                }
                Txt {
                    Layout.fillWidth: true
                    Layout.preferredHeight: 2 * font.pixelSize * 1.35
                    horizontalAlignment: Text.AlignHCenter
                    verticalAlignment: Text.AlignVCenter
                    wrapMode: Text.WordWrap
                    maximumLineCount: 2
                    font.pixelSize: Theme.size.label
                    text: root.status
                    color: root.statusBad ? Theme.c.cherry : Theme.c.inkSoft
                }
            }
        }
    }

    RowLayout {
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottom: parent.bottom
        anchors.bottomMargin: 96
        spacing: 16
        opacity: root.shown * root.fore * (root.writing ? 0 : 1)
        Behavior on opacity { Anim { duration: Theme.anim.fast } }

        // Media: only when a player exists.
        Glass {
            id: media
            readonly property var player: Players.active

            Layout.alignment: Qt.AlignTop
            visible: player !== null
            strong: true
            implicitWidth: 400
            implicitHeight: mediaRow.implicitHeight + 2 * Theme.pad

            RowLayout {
                id: mediaRow
                anchors.fill: parent
                anchors.margins: Theme.pad
                spacing: 12

                ClippingRectangle {
                    Layout.preferredWidth: 72
                    Layout.preferredHeight: 72
                    radius: Theme.radius
                    color: Theme.c.sunken

                    Image {
                        id: art
                        anchors.fill: parent
                        source: media.player?.trackArtUrl ?? ""
                        asynchronous: true
                        fillMode: Image.PreserveAspectCrop
                        sourceSize: Qt.size(144, 144)
                        opacity: status === Image.Ready ? 1 : 0

                        Behavior on opacity { Anim { duration: Theme.anim.fast } }
                    }
                    CoffeeIcon {
                        anchors.centerIn: parent
                        name: "cupHot"
                        size: 32
                        color: Theme.c.inkFaint
                        visible: art.status !== Image.Ready
                    }
                }

                ColumnLayout {
                    Layout.fillWidth: true
                    spacing: 2

                    Txt {
                        Layout.fillWidth: true
                        display: true
                        text: media.player?.trackTitle || "Unknown track"
                        font.pixelSize: Theme.size.label
                        font.weight: Font.DemiBold
                    }
                    Txt {
                        Layout.fillWidth: true
                        visible: text !== ""
                        text: media.player?.trackArtist ?? ""
                        color: Theme.c.inkSoft
                    }
                    RowLayout {
                        Layout.topMargin: 4
                        spacing: 4

                        Tap {
                            Layout.preferredWidth: 40
                            Layout.preferredHeight: 36
                            enabled: media.player?.canGoPrevious ?? false
                            onClicked: Players.previous()
                            MIcon { anchors.centerIn: parent; icon: "skip_previous"; size: 22; fill: 1 }
                        }
                        Tap {
                            Layout.preferredWidth: 48
                            Layout.preferredHeight: 36
                            enabled: media.player?.canTogglePlaying ?? false
                            onClicked: Players.toggle()
                            MIcon {
                                anchors.centerIn: parent
                                icon: media.player?.isPlaying ? "pause" : "play_arrow"
                                size: 24
                                fill: 1
                            }
                        }
                        Tap {
                            Layout.preferredWidth: 40
                            Layout.preferredHeight: 36
                            enabled: media.player?.canGoNext ?? false
                            onClicked: Players.next()
                            MIcon { anchors.centerIn: parent; icon: "skip_next"; size: 22; fill: 1 }
                        }
                    }
                }
            }
        }

        // Notifications: the latest few, app and summary only.
        Glass {
            Layout.alignment: Qt.AlignTop
            visible: Notifs.list.length > 0
            strong: true
            implicitWidth: 360
            implicitHeight: notifCol.implicitHeight + 2 * Theme.pad

            ColumnLayout {
                id: notifCol
                anchors.fill: parent
                anchors.margins: Theme.pad
                spacing: 8

                Repeater {
                    model: root.notifs

                    RowLayout {
                        id: row

                        required property var modelData

                        Layout.fillWidth: true
                        spacing: 10

                        CoffeeIcon {
                            name: "ticket"
                            size: 20
                            color: row.modelData.urgency === NotificationUrgency.Critical ? Theme.c.cherry : Theme.c.accent
                        }
                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 0

                            Txt {
                                Layout.fillWidth: true
                                text: row.modelData.appName
                                visible: text !== ""
                                font.pixelSize: Theme.size.small
                                color: Theme.c.inkSoft
                            }
                            Txt {
                                Layout.fillWidth: true
                                text: row.modelData.summary
                            }
                        }
                    }
                }
                Txt {
                    visible: Notifs.list.length > root.maxNotifs
                    text: "+" + (Notifs.list.length - root.maxNotifs) + " more"
                    color: Theme.c.inkSoft
                    font.pixelSize: Theme.size.small
                }
            }
        }
    }

    // Leave a note: anyone at the counter can write on a napkin for the owner. Each one is a ticket
    // after unlock. Nothing on the napkin can be pasted in, so the clipboard never shows here.
    function closeNapkin(): void {
        writing = false;
        napkinText.text = "";
        root.forceActiveFocus();
    }

    Tap {
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottom: parent.bottom
        anchors.bottomMargin: 36
        width: noteRow.implicitWidth + 28
        height: 36
        opacity: root.shown * root.fore * (root.writing ? 0 : 1)
        visible: opacity > 0
        onClicked: {
            root.writing = true;
            napkinText.forceActiveFocus();
        }
        Behavior on opacity { Anim { duration: Theme.anim.fast } }

        Row {
            id: noteRow
            anchors.centerIn: parent
            spacing: 6
            MIcon { anchors.verticalCenter: parent.verticalCenter; icon: "edit_note"; size: 20; color: Theme.c.inkSoft }
            Txt {
                anchors.verticalCenter: parent.verticalCenter
                text: root.notes === 0 ? "Leave a note" : root.notes === 1 ? "Leave another note · 1 pinned" : `Leave another note · ${root.notes} pinned`
                color: Theme.c.inkSoft
            }
        }
    }

    Paper {
        id: napkin

        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottom: parent.bottom
        anchors.bottomMargin: 96 - 30 * (1 - opacity)
        width: 360
        height: 200
        fold: true
        rotation: -1.5
        opacity: root.writing ? 1 : 0
        visible: opacity > 0
        Behavior on opacity { Anim {} }

        Column {
            x: 22
            y: 18
            width: parent.width - 44
            spacing: 8

            Txt {
                display: true
                text: "Leave a note"
                font.pixelSize: Theme.size.title
                font.weight: Font.DemiBold
            }
            Item {
                width: parent.width
                height: 96

                TextEdit {
                    id: napkinText

                    anchors.fill: parent
                    wrapMode: TextEdit.Wrap
                    color: Theme.c.ink
                    font.family: Theme.display
                    font.pixelSize: Theme.size.label + 1
                    selectionColor: Theme.c.accent
                    onTextChanged: if (length > 280) remove(280, length)
                    Keys.onPressed: event => {
                        if (event.key === Qt.Key_Escape) {
                            root.closeNapkin();
                            event.accepted = true;
                        } else if ((event.key === Qt.Key_Return || event.key === Qt.Key_Enter) && !(event.modifiers & Qt.ShiftModifier)) {
                            if (text.trim() !== "")
                                root.noteLeft(text.trim());
                            root.closeNapkin();
                            event.accepted = true;
                        } else if (event.matches(StandardKey.Paste) || (event.key === Qt.Key_Insert && event.modifiers & Qt.ShiftModifier))
                            event.accepted = true; // no pasting: the clipboard stays private
                    }
                    MouseArea { // and no middle-click paste either
                        anchors.fill: parent
                        acceptedButtons: Qt.MiddleButton
                    }
                }
                Txt {
                    visible: napkinText.length === 0
                    text: "Who was here, and what for?"
                    display: true
                    color: Theme.c.inkFaint
                    font.pixelSize: Theme.size.label + 1
                }
            }
            Txt {
                text: "Enter pins it · Shift+Enter for a new line · Esc puts it away"
                color: Theme.c.inkFaint
                font.pixelSize: Theme.size.small
            }
        }
    }
}
