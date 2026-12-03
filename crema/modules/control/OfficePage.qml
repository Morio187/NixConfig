import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services

// The back office: opening hours (when latte turns to espresso), how long the counter waits before
// locking, the café's motions, and which chips the bar shows. Saved at once (Prefs.qml).
ColumnLayout {
    id: root

    signal back

    readonly property var minutes: [1, 2, 3, 5, 10, 15, 20, 30, 45, 60]

    // the next value in the list from the current one, either way, held inside the list
    function step(list: var, now: int, dir: int): int {
        const i = dir > 0 ? list.findIndex(v => v > now) : list.findLastIndex(v => v < now);
        return i < 0 ? now : list[i];
    }

    spacing: Theme.gap

    PageHeader {
        title: "Back office"
        onBack: root.back()
    }

    component Stepper: Row {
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
    component Heading: Txt {
        Layout.topMargin: 6
        Layout.leftMargin: 6
        text: ""
        color: Theme.c.inkSoft
        font.pixelSize: Theme.size.small
        font.weight: Font.DemiBold
        font.letterSpacing: 0.6
    }
    component Toggle: PageRow {
        id: tg
        property bool on
        signal flip(bool on)
        onClicked: flip(!on)
        BeanSwitch {
            on: tg.on
            onClicked: tg.flip(!tg.on)
        }
    }
    component Still: PageRow {
        tint: false
        cursorShape: Qt.ArrowCursor
    }

    Heading { text: "OPENING HOURS" }
    Toggle {
        icon: "wb_twilight"
        title: "Follow the sun"
        sub: `Latte at ${Theme.clockOf(Theme.sun[0])}, espresso at ${Theme.clockOf(Theme.sun[1])}`
        on: Prefs.sun
        onFlip: v => Prefs.set("sun", v)
    }
    Still {
        visible: !Prefs.sun
        icon: "light_mode"
        title: "Latte from"
        Stepper {
            text: String(Prefs.dayFrom).padStart(2, "0") + ":00"
            canDown: Prefs.dayFrom > 0
            canUp: Prefs.dayFrom < Prefs.nightFrom - 1
            onDown: Prefs.set("dayFrom", Prefs.dayFrom - 1)
            onUp: Prefs.set("dayFrom", Prefs.dayFrom + 1)
        }
    }
    Still {
        visible: !Prefs.sun
        icon: "dark_mode"
        title: "Espresso from"
        Stepper {
            text: String(Prefs.nightFrom).padStart(2, "0") + ":00"
            canDown: Prefs.nightFrom > Prefs.dayFrom + 1
            canUp: Prefs.nightFrom < 23
            onDown: Prefs.set("nightFrom", Prefs.nightFrom - 1)
            onUp: Prefs.set("nightFrom", Prefs.nightFrom + 1)
        }
    }

    Heading { text: "AWAY FROM THE COUNTER" }
    Still {
        icon: "lock"
        title: "Lock after"
        Stepper {
            readonly property int m: Math.round(Prefs.lockAfter / 60)
            text: m + " min"
            canDown: m > root.minutes[0]
            canUp: m < root.minutes[root.minutes.length - 1]
            onDown: Prefs.set("lockAfter", root.step(root.minutes, m, -1) * 60)
            onUp: {
                const v = root.step(root.minutes, m, 1) * 60;
                Prefs.set("lockAfter", v);
                if (Prefs.offAfter < v) // the screen never goes dark before the lock
                    Prefs.set("offAfter", v);
            }
        }
    }
    Still {
        icon: "monitor"
        title: "Screen off after"
        Stepper {
            readonly property int m: Math.round(Prefs.offAfter / 60)
            text: m + " min"
            canDown: m > Math.round(Prefs.lockAfter / 60)
            canUp: m < root.minutes[root.minutes.length - 1]
            onDown: Prefs.set("offAfter", root.step(root.minutes, m, -1) * 60)
            onUp: Prefs.set("offAfter", root.step(root.minutes, m, 1) * 60)
        }
    }

    Heading { text: "ON THE COUNTER" }
    Toggle {
        icon: "water_drop"
        title: "Pour new windows"
        on: Prefs.pour
        onFlip: v => Prefs.set("pour", v)
    }
    Toggle {
        icon: "vertical_align_bottom"
        title: "Drain closed windows"
        on: Prefs.drain
        onFlip: v => Prefs.set("drain", v)
    }
    Toggle {
        icon: "receipt_long"
        title: "Print new tickets"
        on: Prefs.tickets
        onFlip: v => Prefs.set("tickets", v)
    }

    Heading { text: "ON THE BAR" }
    Repeater {
        model: [
            { chip: "stale", icon: "eco", title: "Stale beans" },
            { chip: "music", icon: "music_note", title: "Now playing" },
            { chip: "pressure", icon: "speed", title: "Pressure gauge" },
            { chip: "net", icon: "swap_vert", title: "Pour rate" },
            { chip: "keyboard", icon: "keyboard", title: "Keyboard tag" }
        ]
        Toggle {
            required property var modelData
            icon: modelData.icon
            title: modelData.title
            on: !Prefs.hidden.includes(modelData.chip)
            onFlip: v => Prefs.showChip(modelData.chip, v)
        }
    }
}
