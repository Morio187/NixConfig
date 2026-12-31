import QtQuick
import QtQuick.Layouts
import QtQuick.Shapes
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services
import qs.services as Svc

// Control centre: date and latte/espresso switch, quick toggles, volume and brightness,
// now playing and notification history. Drops from under the top-right bar island.
// Pages (Wi-Fi, Bluetooth, sound, calendar, orders, grounds) push in from the right over the main column.
PanelWindow {
    id: win

    readonly property bool shown: Svc.State.open === "control"
    // Opening waits for the first presented frame so the compositor does not show it mid-animation.
    property bool presented: false
    readonly property bool opening: shown && presented
    property real t: opening ? 1 : 0   // 0..1 open progress, drives the drop and fade

    Behavior on t {
        Anim {
            duration: win.opening ? Theme.anim.normal : Theme.anim.fast
            easing.bezierCurve: win.opening ? Theme.anim.curve : Theme.anim.exit
        }
    }

    // Page push: the main column slides left and fades while the page slides in from the right.
    // Instant while the panel is closed, so opening straight onto a page does not play the push.
    readonly property string page: Svc.State.page
    property string sub: ""   // last page shown, kept through the slide back
    // sibling toggles share one title size: the smallest any of them needs to fit (then they elide)
    readonly property real netFit: Math.min(wifiTile.fit, btTile.fit)
    readonly property real gridFit: Math.min(dndTile.fit, micTile.fit, awakeTile.fit, roastTile.fit)
    property string tip: ""   // the header button under the pointer (Calendar, Wardrobe…), named under the row
    property real pg: page !== "main" ? 1 : 0
    onPageChanged: if (page !== "main") sub = page

    Behavior on pg {
        enabled: win.t > 0
        Anim {}
    }

    visible: shown || t > 0
    onVisibleChanged: {
        if (!visible) {
            presented = false;
            Svc.State.page = "main";
            catcher.forceActiveFocus(); // a pen left in the napkin would swallow the next Escape
        }
    }
    Connections {
        target: catcher.Window.window
        function onFrameSwapped(): void {
            if (win.visible)
                win.presented = true;
        }
    }
    Timer {
        running: win.shown && !win.presented
        interval: 80
        onTriggered: win.presented = true
    }
    color: "transparent"
    anchors { top: true; bottom: true; left: true; right: true }
    exclusionMode: ExclusionMode.Ignore
    WlrLayershell.namespace: "crema-control"
    WlrLayershell.layer: WlrLayer.Overlay
    WlrLayershell.keyboardFocus: shown ? WlrKeyboardFocus.Exclusive : WlrKeyboardFocus.None
    // While it fades out, clicks already belong to whatever is underneath.
    mask: Region { item: win.shown ? catcher : null }

    Item {
        id: catcher
        anchors.fill: parent
        focus: true
        Keys.onEscapePressed: win.page !== "main" ? Svc.State.page = "main" : Svc.State.close()

        MouseArea {
            anchors.fill: parent
            onPressed: Svc.State.close()
        }

        Glass {
            id: panel
            strong: true
            width: 400 + 2 * slant // a skewed panel wider by its lean, so the content keeps its width inside the slant
            height: stage.height + 2 * Theme.pad
            x: parent.width - width - 10
            y: Theme.barTop + Theme.barHeight + 6 - (1 - win.t) * 10
            opacity: win.t
            transform: Arrive { p: win.t; w: panel.width; h: panel.height }

            // Clicks on the panel body must not fall through to the catcher.
            MouseArea { anchors.fill: parent }

            Item {
                id: stage
                x: Theme.pad + panel.slant
                y: Theme.pad
                width: parent.width - 2 * Theme.pad - 2 * panel.slant
                readonly property real subHeight: pageLoader.item ? pageLoader.item.implicitHeight : col.implicitHeight
                height: col.implicitHeight + (subHeight - col.implicitHeight) * win.pg
                clip: win.pg > 0 && win.pg < 1

                Behavior on height {
                    enabled: win.pg === 0 || win.pg === 1 // page content growing, not the push itself
                    Anim { duration: Theme.anim.fast }
                }

                ColumnLayout {
                    id: col
                    width: parent.width
                    x: -48 * win.pg
                    opacity: 1 - win.pg
                    visible: win.pg < 1
                    spacing: 16

                    Section {
                        order: 0
                        open: win.opening

                        RowLayout {
                            Layout.fillWidth: true

                            // the date opens the month's stamp card
                            // a wide world face may not fit beside the five buttons: then the date shrinks, not the panel
                            Tap {
                                Layout.leftMargin: -6
                                Layout.fillWidth: true
                                Layout.minimumWidth: 80
                                Layout.maximumWidth: implicitWidth
                                implicitWidth: date.implicitWidth + 12
                                implicitHeight: date.implicitHeight + 4
                                onClicked: Svc.State.page = "calendar"

                                ColumnLayout {
                                    id: date
                                    x: 6
                                    y: 2
                                    width: parent.width - 12
                                    spacing: Theme.world.titleGap ?? 0 // a brush face hangs its tails into the date

                                    Txt {
                                        display: true
                                        text: Time.format("dddd")
                                        Layout.fillWidth: true
                                        fontSizeMode: Text.HorizontalFit
                                        minimumPixelSize: 10
                                        font.pixelSize: Theme.size.large
                                        font.weight: Font.Medium
                                    }
                                    Txt {
                                        display: true
                                        text: Time.format("d MMMM yyyy")
                                        Layout.fillWidth: true
                                        fontSizeMode: Text.HorizontalFit
                                        minimumPixelSize: 9
                                        font.pixelSize: Theme.size.label
                                        color: Theme.c.inkSoft
                                    }
                                }
                            }
                            Item { Layout.fillWidth: true }
                            Tap { // the date does the same; this says so
                                implicitWidth: 34
                                implicitHeight: 34
                                onClicked: Svc.State.page = "calendar"
                                onContainsMouseChanged: win.tip = containsMouse ? "Calendar" : ""
                                MIcon { anchors.centerIn: parent; icon: "calendar_month"; size: 20; color: Theme.c.inkSoft }
                            }
                            Tap { // the cat's wardrobe: its skins and the tins
                                implicitWidth: 34
                                implicitHeight: 34
                                onClicked: Svc.State.page = "wardrobe"
                                onContainsMouseChanged: win.tip = containsMouse ? "Wardrobe" : ""
                                MIcon { anchors.centerIn: parent; icon: "checkroom"; size: 20; color: Theme.c.inkSoft }
                            }
                            Tap { // the back office: crema's own settings
                                implicitWidth: 34
                                implicitHeight: 34
                                onClicked: Svc.State.page = "office"
                                onContainsMouseChanged: win.tip = containsMouse ? (Theme.world.props ? "Preferences" : "Back office") : ""
                                MIcon { anchors.centerIn: parent; icon: "tune"; size: 20; color: Theme.c.inkSoft }
                            }
                            Tap { // Settings: the whole machine, in its own window
                                implicitWidth: 34
                                implicitHeight: 34
                                onClicked: Svc.State.showSettings("")
                                onContainsMouseChanged: win.tip = containsMouse ? "Settings" : ""
                                MIcon { anchors.centerIn: parent; icon: "settings"; size: 20; color: Theme.c.inkSoft }
                            }
                            DayNightSwitch {
                                Layout.rightMargin: Theme.world.outline === "ledges" ? 24 : 0 // clear of the ledges round the corner
                                onContainsMouseChanged: win.tip = !containsMouse ? "" : Theme.world.props ? (Theme.dark ? "Switch to day" : "Switch to night") : Theme.dark ? "Switch to latte (light)" : "Switch to espresso (dark)"
                            }
                        }
                        // the hovered button's name, in the gap under the row: the icons carry no words of their own
                        Item {
                            Layout.fillWidth: true
                            Layout.preferredHeight: 0
                            Txt {
                                anchors.right: parent.right
                                y: -4
                                text: win.tip || shown
                                property string shown: ""
                                onTextChanged: if (win.tip) shown = win.tip
                                opacity: win.tip ? 1 : 0
                                color: Theme.c.inkSoft
                                font.pixelSize: Theme.size.small
                                Behavior on opacity { Anim { duration: Theme.anim.fast } }
                            }
                        }
                    }

                    Section {
                        order: 1
                        open: win.opening

                        RowLayout {
                            id: netRow
                            Layout.fillWidth: true
                            spacing: Theme.gap

                            QuickToggle {
                                Layout.preferredWidth: (netRow.width - netRow.spacing) * 0.58
                                icon: Net.wifiOn ? "wifi" : "wifi_off"
                                id: wifiTile
                                titleScale: win.netFit
                                title: "Wi-Fi"
                                sub: !Net.wifiOn ? "Off" : Net.name !== "" ? Net.name : "Not connected"
                                on: Net.wifiOn
                                more: true
                                onIconClicked: Net.toggleWifi()
                                onClicked: Svc.State.page = "wifi"
                            }
                            QuickToggle {
                                Layout.fillWidth: true
                                icon: Bt.on ? "bluetooth" : "bluetooth_disabled"
                                id: btTile
                                titleScale: win.netFit
                                title: "Bluetooth"
                                sub: !Bt.on ? "Off" : Bt.connected.length > 0 ? Bt.connected.length + " connected" : "On"
                                on: Bt.on
                                enabled: Bt.adapter !== null
                                more: true
                                onIconClicked: Bt.toggle()
                                onClicked: Svc.State.page = "bt"
                            }
                        }
                        RowLayout {
                            Layout.fillWidth: true
                            spacing: Theme.gap

                            QuickToggle {
                                Layout.fillWidth: true
                                compact: true
                                icon: Notifs.dnd ? "notifications_off" : "notifications"
                                id: dndTile
                                titleScale: win.gridFit
                                title: "Do not disturb"
                                sub: Notifs.dnd ? "On" : "Off"
                                on: Notifs.dnd
                                onClicked: Notifs.dnd = !Notifs.dnd
                            }
                            QuickToggle {
                                Layout.fillWidth: true
                                compact: true
                                icon: Audio.micMuted ? "mic_off" : "mic"
                                id: micTile
                                titleScale: win.gridFit
                                title: "Microphone"
                                sub: Audio.micMuted ? "Muted" : "On"
                                on: !Audio.micMuted
                                enabled: Audio.source !== null
                                onClicked: Audio.toggleMic()
                            }
                        }
                        RowLayout {
                            Layout.fillWidth: true
                            spacing: Theme.gap

                            QuickToggle {
                                Layout.fillWidth: true
                                Layout.preferredWidth: 1
                                compact: true
                                icon: Theme.world.props ? Theme.word("awakeIcon", "bolt") : "coffee"
                                id: awakeTile
                                titleScale: win.gridFit
                                title: Theme.world.props ? Theme.word("awake", "Keep awake") : "Double shot" // a theme world drops the café words
                                sub: Svc.State.caffeine ? "Awake" : "Off"
                                on: Svc.State.caffeine
                                onClicked: Svc.State.caffeine = !Svc.State.caffeine
                            }
                            RoastLevel {
                                id: roastTile
                                titleScale: win.gridFit
                                Layout.fillWidth: true
                                Layout.preferredWidth: 1
                            }
                        }
                    }

                    Section {
                        order: 2
                        open: win.opening

                        // the output picker sits after the volume; brightness keeps the same gap so the tracks line up
                        RowLayout {
                            Layout.fillWidth: true
                            spacing: 2

                            LevelSlider {
                                icon: Audio.muted || Audio.volume <= 0 ? "volume_off" : Audio.volume < 0.34 ? "volume_mute" : Audio.volume < 0.67 ? "volume_down" : "volume_up"
                                value: Audio.volume
                                dimmed: Audio.muted
                                second: true
                                iconActive: true
                                enabled: Audio.ready
                                opacity: enabled ? 1 : 0.5
                                onMoved: v => Audio.setVolume(v)
                                onIconClicked: Audio.toggleMute()
                            }
                            Tap {
                                Layout.preferredWidth: 34
                                Layout.preferredHeight: 34
                                Layout.rightMargin: -6 // the chevron's ink, not the tap, ends on the tiles' edge
                                onClicked: Svc.State.page = "sound"

                                MIcon {
                                    anchors.centerIn: parent
                                    icon: Audio.outputGlyph
                                    size: 20
                                }
                                MIcon {
                                    anchors.right: parent.right
                                    anchors.bottom: parent.bottom
                                    anchors.margins: 1
                                    icon: "chevron_right"
                                    size: 14
                                    color: Theme.c.inkSoft
                                }
                            }
                        }
                        RowLayout {
                            Layout.fillWidth: true
                            spacing: 2

                            LevelSlider {
                                icon: Brightness.value < 0.34 ? "brightness_low" : Brightness.value < 0.67 ? "brightness_medium" : "brightness_high"
                                value: Brightness.value
                                enabled: Brightness.available
                                opacity: enabled ? 1 : 0.5
                                onMoved: v => Brightness.set(v)
                            }
                            // the keyboard backlight has only a few steps, so a click turns it to the next one
                            Tap {
                                Layout.preferredWidth: 34
                                Layout.preferredHeight: 34
                                Layout.rightMargin: -6 // same shift as the output picker, so the tracks still match
                                visible: Brightness.kbdMax > 0
                                onClicked: Brightness.cycleKbd()

                                MIcon {
                                    anchors.centerIn: parent
                                    anchors.verticalCenterOffset: -3
                                    anchors.horizontalCenterOffset: 3 // its ink ends on the tiles' edge too
                                    icon: "keyboard"
                                    size: 20
                                    fill: Brightness.kbd > 0 ? 1 : 0
                                    color: Brightness.kbd > 0 ? Theme.c.accent : Theme.c.ink
                                }
                                Row {
                                    anchors.horizontalCenter: parent.horizontalCenter
                                    anchors.horizontalCenterOffset: 3
                                    anchors.bottom: parent.bottom
                                    anchors.bottomMargin: 4
                                    spacing: 3
                                    Repeater {
                                        model: Brightness.kbdMax
                                        Rectangle {
                                            required property int index
                                            width: 4
                                            height: 4
                                            radius: Theme.r(2)
                                            color: index < Brightness.kbd ? Theme.c.accent : Theme.c.inkFaint
                                        }
                                    }
                                }
                            }
                            Item {
                                Layout.preferredWidth: 34
                                Layout.rightMargin: -6
                                visible: Brightness.kbdMax === 0
                            }
                        }
                    }

                    Section {
                        order: 3
                        open: win.opening

                        Gauges {
                            running: win.shown && win.pg < 1
                            onOpen: pg => Svc.State.page = pg
                        }
                    }

                    Section {
                        order: 4
                        open: win.opening
                        visible: Players.active !== null

                        MediaCard {
                            player: Players.active
                            open: win.opening
                        }
                    }

                    Section {
                        order: 5
                        open: win.opening

                        Napkin {}
                    }

                    Section {
                        order: 6
                        open: win.opening

                        RowLayout {
                            Layout.fillWidth: true

                            Txt {
                                display: true
                                text: "Notifications"
                                font.pixelSize: Theme.size.title
                                font.weight: Font.Medium
                            }
                            Item { Layout.fillWidth: true }
                            Tap {
                                visible: Notifs.list.length > 0
                                Layout.rightMargin: -8 // the word, not its padding, lines up with the tiles
                                implicitWidth: clear.implicitWidth + 16
                                implicitHeight: 28
                                onClicked: clearAll.start()

                                Txt {
                                    id: clear
                                    anchors.centerIn: parent
                                    text: "Clear all"
                                    color: Theme.c.accent
                                    font.weight: Font.Medium
                                }
                            }
                        }

                        // Empty state
                        Item {
                            Layout.fillWidth: true
                            implicitHeight: empty.implicitHeight + 8
                            visible: Notifs.list.length === 0

                            ColumnLayout {
                                id: empty
                                anchors.horizontalCenter: parent.horizontalCenter
                                y: 4
                                spacing: 4

                                CoffeeIcon {
                                    Layout.alignment: Qt.AlignHCenter
                                    name: "cup"
                                    size: 28
                                    color: Theme.c.inkFaint
                                }
                                Txt {
                                    Layout.alignment: Qt.AlignHCenter
                                    text: "No notifications"
                                    font.weight: Font.Medium
                                }
                                Txt {
                                    Layout.alignment: Qt.AlignHCenter
                                    text: Theme.world.props ? "Nothing waiting." : "Nothing on the spike."
                                    color: Theme.c.inkSoft
                                }
                            }
                        }

                        ListView {
                            id: history
                            Layout.fillWidth: true
                            Layout.preferredHeight: Math.min(contentHeight, 248)
                            visible: Notifs.list.length > 0
                            clip: true
                            boundsBehavior: Flickable.StopAtBounds
                            model: ScriptModel { values: Notifs.list.slice() }
                            delegate: NotifRow {}
                            displaced: Transition { Anim { property: "y"; duration: Theme.anim.fast } }

                            // The order spike: slips sit on a brass rod with a point on top and a round foot.
                            readonly property color rod: Qt.rgba(Theme.c.brass.r, Theme.c.brass.g, Theme.c.brass.b, 1)
                            property real lift: 0 // Clear all pulls every slip off at once

                            header: Shape {
                                width: 24
                                height: 14
                                preferredRendererType: Shape.CurveRenderer
                                ShapePath {
                                    strokeWidth: -1
                                    fillColor: history.rod
                                    PathSvg { path: "M11 14L12 0L13 14Z" }
                                }
                            }
                            footer: Item {
                                width: 24
                                height: 8
                                Rectangle {
                                    x: 2
                                    width: 20
                                    height: 6
                                    radius: Theme.r(3)
                                    color: history.rod
                                    border.width: 1
                                    border.color: Theme.c.shadow
                                }
                            }

                            SequentialAnimation {
                                id: clearAll
                                Anim { target: history; property: "lift"; to: 1; duration: Theme.anim.normal; easing.bezierCurve: Theme.anim.exit }
                                ScriptAction {
                                    script: {
                                        Notifs.clear();
                                        history.lift = 0;
                                    }
                                }
                            }

                            // Scroll position, drawn from the palette.
                            Rectangle {
                                visible: history.visibleArea.heightRatio < 1
                                x: parent.width - width
                                y: history.visibleArea.yPosition * history.height
                                width: 3
                                height: history.visibleArea.heightRatio * history.height
                                radius: Theme.r(1.5)
                                color: Theme.c.inkFaint
                                opacity: 0.6
                            }
                        }
                    }
                }

                Loader {
                    id: pageLoader
                    width: parent.width
                    x: 48 * (1 - win.pg)
                    opacity: win.pg
                    visible: win.pg > 0
                    active: win.page !== "main" || win.pg > 0
                    sourceComponent: ({ wifi: wifiPage, bt: btPage, sound: soundPage, calendar: calendarPage, orders: ordersPage, grounds: groundsPage, battery: batteryPage, office: officePage, wardrobe: wardrobePage, vantage: vantagePage, screentime: screenTimePage, report: reportPage, downloads: downloadsPage })[win.sub] ?? null
                }
            }
        }
    }

    Component {
        id: wifiPage
        WifiPage {
            onBack: Svc.State.page = "main"
        }
    }
    Component {
        id: soundPage
        SoundPage {
            onBack: Svc.State.page = "main"
        }
    }
    Component {
        id: calendarPage
        CalendarPage {
            onBack: Svc.State.page = "main"
        }
    }
    Component {
        id: btPage
        BtPage {
            onBack: Svc.State.page = "main"
        }
    }
    Component {
        id: ordersPage
        OrdersPage {
            onBack: Svc.State.page = "main"
        }
    }
    Component {
        id: officePage
        OfficePage {
            onBack: Svc.State.page = "main"
            onScreenTime: Svc.State.page = "screentime"
        }
    }
    Component {
        id: screenTimePage
        ScreenTimePage {
            onBack: Svc.State.page = "office"
        }
    }
    Component {
        id: wardrobePage
        WardrobePage {
            onBack: Svc.State.page = "main"
        }
    }
    Component {
        id: groundsPage
        GroundsPage {
            onBack: Svc.State.page = "main"
        }
    }
    Component {
        id: vantagePage
        VantagePage {
            onBack: Svc.State.page = "main"
        }
    }
    Component {
        id: batteryPage
        BatteryPage {
            onBack: Svc.State.page = "main"
            onRoom: Svc.State.page = "vantage"
            onReport: Svc.State.page = "report"
        }
    }
    Component {
        id: downloadsPage
        DownloadsPage {
            onBack: Svc.State.page = "main"
        }
    }
    Component {
        id: reportPage
        BatteryReportPage {
            onBack: Svc.State.page = "battery"
        }
    }
}
