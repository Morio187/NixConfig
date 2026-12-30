import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.services
import qs.components

// The back office: opening hours (when latte turns to espresso), how long the counter waits before
// locking, the café's motions, and which chips the bar shows. Saved at once (Prefs.qml).
ColumnLayout {
    id: root

    signal back
    signal screenTime
    property bool embedded: false // in Settings' Appearance pane: no header, and no lock rows
    readonly property bool world: !!Theme.world.props // a theme world gets plain words, not the café's

    spacing: Theme.gap

    PageHeader {
        visible: !root.embedded
        title: root.world ? "Preferences" : "Back office"
        onBack: root.back()
    }

    Heading { text: root.world ? "DAY AND NIGHT" : "OPENING HOURS" }
    Toggle {
        icon: "wb_twilight"
        title: "Follow the sun"
        // a world says it in its own light and dark words: "Day well from 08:14, night well from 15:53"
        sub: root.world ? `${Theme.word("lightFrom", "Light from")} ${Theme.clockOf(Theme.sun[0])}, ${Theme.word("darkFrom", "Dark from").replace(/^./, c => c.toLowerCase())} ${Theme.clockOf(Theme.sun[1])}` : `Latte at ${Theme.clockOf(Theme.sun[0])}, espresso at ${Theme.clockOf(Theme.sun[1])}`
        on: Prefs.sun
        onFlip: v => Prefs.set("sun", v)
    }
    Still {
        visible: !Prefs.sun
        icon: "light_mode"
        title: root.world ? Theme.word("lightFrom", "Light from") : "Latte from"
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
        title: root.world ? Theme.word("darkFrom", "Dark from") : "Espresso from"
        Stepper {
            text: String(Prefs.nightFrom).padStart(2, "0") + ":00"
            canDown: Prefs.nightFrom > Prefs.dayFrom + 1
            canUp: Prefs.nightFrom < 23
            onDown: Prefs.set("nightFrom", Prefs.nightFrom - 1)
            onUp: Prefs.set("nightFrom", Prefs.nightFrom + 1)
        }
    }
    Toggle {
        icon: "nightlight"
        title: "Night light"
        sub: "A warmer screen from 21:00 to 07:00"
        on: Prefs.nightLight
        onFlip: v => NightLight.set(v)
    }
    Toggle {
        icon: "wallpaper"
        title: "Wallpaper follows the day"
        sub: "Rose at dawn, amber at dusk, darker at night"
        on: Prefs.wallTint
        onFlip: v => Prefs.set("wallTint", v)
    }
    Toggle {
        icon: "palette"
        title: "Wallpaper fits the theme"
        sub: "A light grade toward the theme's colours, more for a wallpaper far from them"
        on: Prefs.wallGrade
        onFlip: v => Prefs.set("wallGrade", v)
    }
    LevelSlider {
        visible: Prefs.wallGrade
        Layout.fillWidth: true
        Layout.rightMargin: 8
        icon: "tune"
        value: (Prefs.wallGradeStrength - 0.5) / 1.0
        onMoved: v => Prefs.set("wallGradeStrength", Math.round((0.5 + v) * 20) / 20)
    }

    Heading {
        visible: !root.embedded
        text: Theme.word("away", "AWAY FROM THE COUNTER")
    }
    LockRows { visible: !root.embedded } // Settings shows these under Battery & power

    Heading { text: root.world ? "MOTION AND SOUND" : "ON THE COUNTER" }
    Toggle {
        icon: "water_drop"
        title: root.world ? "Animate new windows" : "Pour new windows"
        on: Prefs.pour
        onFlip: v => Prefs.set("pour", v)
    }
    Toggle {
        icon: "vertical_align_bottom"
        title: root.world ? "Animate closing windows" : "Drain closed windows"
        on: Prefs.drain
        onFlip: v => Prefs.set("drain", v)
    }
    Toggle {
        icon: "receipt_long"
        title: root.world ? "Print new notifications" : "Print new tickets"
        on: Prefs.tickets
        onFlip: v => Prefs.set("tickets", v)
    }
    Toggle {
        icon: Prefs.sounds ? "volume_up" : "volume_off"
        title: "Sounds"
        sub: Theme.word("soundsSub", "Lock, tickets, timer, charger, panels, workspaces, the cat")
        on: Prefs.sounds
        onFlip: v => Prefs.set("sounds", v)
    }
    Toggle {
        icon: "motion_photos_off"
        title: "Less motion"
        sub: Theme.word("stillSub", "Panels and tickets snap into place; the bar's loops rest")
        on: Prefs.still
        onFlip: v => Prefs.set("still", v)
    }
    Toggle {
        icon: "battery_saver"
        title: "Rest the wallpaper on battery"
        sub: "It holds still until the charger is back"
        on: Prefs.wallRest
        onFlip: v => Prefs.set("wallRest", v)
    }
    Toggle {
        icon: "point_scan"
        title: "Find the pointer"
        sub: "Tap Ctrl twice for a ring around it"
        on: Prefs.findMouse
        onFlip: v => Prefs.set("findMouse", v)
    }
    Toggle {
        icon: "smartphone"
        title: "Send text and links"
        sub: "To and from the paired phone, sealed in the sync"
        on: Prefs.sendText
        onFlip: v => Prefs.set("sendText", v)
    }
    PageRow {
        visible: !root.embedded
        icon: "hourglass_empty"
        title: "Screen time"
        sub: Prefs.screenTime ? "Each app's time today and this week" : "Not counting"
        onClicked: root.screenTime()
        MIcon { anchors.verticalCenter: parent.verticalCenter; icon: "chevron_right"; size: 20; color: Theme.c.inkSoft }
    }

    Heading { text: "ON THE BAR" }
    Repeater {
        model: [
            { chip: "stale", icon: "eco", title: Theme.world.props ? "Out of date" : "Stale beans" },
            { chip: "music", icon: "music_note", title: "Now playing" },
            { chip: "pressure", icon: "speed", title: root.world ? "CPU gauge" : "Pressure gauge" },
            { chip: "net", icon: "swap_vert", title: root.world ? "Network rate" : "Pour rate" },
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
