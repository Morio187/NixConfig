import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Services.UPower
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control // Paper
import "Holidays.js" as Holidays

// The dashboard: a sheet of paper that slides down out of the screen's top edge, in the gap between the
// bar's islands. Rest the pointer on the top middle for 120 ms (or press Super + I); it goes back up once the
// pointer has been on it and leaves. Gone in game mode, like the hot corners.
// What the T-Display hub on the desk shows, as a menu card: the weather and DWD warnings, the holidays, the
// S-Bahn commute (services/Commute.qml), the Mensa and Claude's usage limits (from the hub's status-line push).
Variants {
    model: Live.mode === "game" ? [] : Quickshell.screens

    PanelWindow {
        id: win

        required property ShellScreen modelData
        screen: modelData

        readonly property bool open: Svc.State.open === "dash"
        readonly property int colW: 330
        readonly property int gap: 40
        readonly property int inset: 32 // the sheet's margin round the columns
        readonly property int sheetW: 2 * colW + gap + 2 * inset
        readonly property int pad: 16 // room for the sheet's shadow
        property bool seen: false     // the pointer has been on the sheet since it opened

        // 0 = up out of sight, 1 = down
        property real t: open ? 1 : 0
        Behavior on t {
            Anim {
                duration: win.open ? Theme.anim.normal : Theme.anim.fast
                easing.bezierCurve: win.open ? Theme.anim.curve : Theme.anim.exit
            }
        }
        onOpenChanged: seen = false
        readonly property string day: iso(Time.now) // changes at midnight, not every second

        // ---- helpers for the sheet ----
        function iso(d: date): string {
            return Qt.formatDate(d, "yyyy-MM-dd");
        }
        function sameDay(a: date, b: date): bool {
            return iso(a) === iso(b);
        }
        // "19:00" today, "Sat 12:00" on another day
        function at(d: date): string {
            return Qt.formatDateTime(d, sameDay(d, Time.now) ? "HH:mm" : "ddd HH:mm");
        }
        function span(from: date, until: date): string {
            return (from > Time.now ? `from ${at(from)} ` : "") + `until ${at(until)}`;
        }
        // a reset time from the status line: unix seconds or an ISO date
        function when(v: string): string {
            const d = /^\d+(\.\d+)?$/.test(v) ? new Date(Number(v) * 1000) : new Date(v);
            return isNaN(d) ? "?" : at(d);
        }
        function glyph(kind: string, day: bool): string {
            return ({
                    clear: day ? "sunny" : "clear_night",
                    partly: day ? "partly_cloudy_day" : "partly_cloudy_night",
                    cloudy: "cloud",
                    fog: "foggy",
                    drizzle: "rainy",
                    rain: "rainy",
                    snow: "weather_snowy",
                    storm: "thunderstorm"
                })[kind] ?? "cloud";
        }

        // Claude's 5-hour and 7-day limits, as the status line pushes them to the hub: h5=34&h5r=<reset>&d7=…
        property var usage: null
        FileView {
            path: (Quickshell.env("XDG_CACHE_HOME") || Quickshell.env("HOME") + "/.cache") + "/tdisplay-claude"
            printErrors: false
            watchChanges: true
            onFileChanged: reload()
            onLoadFailed: win.usage = null
            onLoaded: {
                const q = {};
                for (const kv of text().trim().split("&")) {
                    const i = kv.indexOf("=");
                    if (i > 0)
                        q[kv.slice(0, i)] = kv.slice(i + 1);
                }
                const num = v => v === undefined || v === "" || isNaN(Number(v)) ? null : Number(v);
                win.usage = "h5" in q || "d7" in q ? { h5: num(q.h5), h5r: q.h5r ?? "", d7: num(q.d7), d7r: q.d7r ?? "" } : null;
            }
        }

        anchors.top: true
        implicitWidth: sheetW + 2 * pad
        implicitHeight: sheet.height + pad
        exclusionMode: ExclusionMode.Ignore // sits on the screen's top edge, not under the bar
        WlrLayershell.namespace: "crema-dash"
        WlrLayershell.layer: Svc.State.overPlace ? WlrLayer.Overlay : WlrLayer.Top // over the cat's place while it shows
        color: "transparent"
        mask: Region { item: win.open ? sheet : tip }

        // the trigger: a strip along the top edge, the sheet's width
        MouseArea {
            id: tip
            x: win.pad
            width: win.sheetW
            height: 2
            hoverEnabled: true
            onContainsMouseChanged: containsMouse ? dwell.restart() : dwell.stop()
            Timer {
                id: dwell
                interval: 120 // passing by on the way to a window's title does not count
                onTriggered: if (!win.open) Svc.State.toggle("dash")
            }
        }

        HoverHandler {
            target: sheet
            onHoveredChanged: {
                if (hovered) {
                    win.seen = true;
                    grace.stop();
                } else if (win.seen) {
                    grace.restart();
                }
            }
        }
        Timer {
            id: grace
            interval: 250
            onTriggered: if (win.open) Svc.State.close()
        }

        Paper {
            id: sheet

            x: win.pad
            // its top corners stay above the screen edge, so it comes out of the edge rather than floating
            y: -Theme.radius - (1 - win.t) * (height + win.pad)
            width: win.sheetW
            height: foot.y + foot.height + 24
            visible: win.t > 0

            Column {
                id: head
                anchors.horizontalCenter: parent.horizontalCenter
                y: Theme.radius + Theme.pad + 8
                spacing: 2

                Txt {
                    anchors.horizontalCenter: parent.horizontalCenter
                    display: true
                    text: Qt.formatDate(Time.now, "dddd")
                    font.pixelSize: 30
                    font.weight: Font.Medium
                    font.letterSpacing: 1
                }
                // the rule under a menu's title, a bean at its middle (as on the menu card)
                Row {
                    anchors.horizontalCenter: parent.horizontalCenter
                    spacing: 8
                    Rectangle { anchors.verticalCenter: parent.verticalCenter; width: 64; height: 1; color: Theme.c.inkFaint }
                    CoffeeIcon { name: "bean"; size: 14; filled: true; color: Theme.c.accent; cutColor: Theme.c.surface; rotation: -24 }
                    Rectangle { anchors.verticalCenter: parent.verticalCenter; width: 64; height: 1; color: Theme.c.inkFaint }
                }
                Txt {
                    anchors.horizontalCenter: parent.horizontalCenter
                    topPadding: 2
                    text: Qt.formatDate(Time.now, "d MMMM yyyy")
                    color: Theme.c.inkSoft
                    font.italic: true
                }
            }

            Row {
                id: cols
                x: win.inset
                y: head.y + head.height + 22
                spacing: win.gap

                // ---- left: the weather and the holidays ----
                Column {
                    width: win.colW
                    spacing: 18

                    Column {
                        width: win.colW
                        spacing: 8

                        MenuHeading { text: "Weather" }
                        Txt {
                            visible: !Weather.ok
                            text: "No forecast while offline."
                            color: Theme.c.inkFaint
                            font.italic: true
                        }
                        Row {
                            visible: Weather.ok
                            spacing: 14
                            Txt {
                                anchors.verticalCenter: parent.verticalCenter
                                display: true
                                text: Math.round(Weather.temp) + "°"
                                font.pixelSize: Theme.size.huge
                                font.weight: Font.Medium
                            }
                            Column {
                                anchors.verticalCenter: parent.verticalCenter
                                spacing: 2
                                Txt { text: Weather.label; font.pixelSize: Theme.size.label; font.weight: Font.Medium }
                                Txt {
                                    text: `High ${Math.round(Weather.hi)}°, low ${Math.round(Weather.lo)}°`
                                    color: Theme.c.inkSoft
                                }
                                Txt {
                                    text: (Weather.rain || "Dry for the next 12 hours") + (Weather.sunrise ? ` · sun ${Weather.sunrise}–${Weather.sunset}` : "")
                                    color: Weather.rain ? Theme.c.accent : Theme.c.inkSoft
                                    font.pixelSize: Theme.size.small
                                }
                            }
                        }
                        // the DWD warning, in the weather's own voice: one line in cherry
                        Row {
                            visible: Weather.ok && Weather.alertLevel > 0
                            spacing: 6
                            MIcon { anchors.verticalCenter: parent.verticalCenter; icon: "warning"; size: 16; fill: 1; color: Theme.c.cherry }
                            Txt {
                                anchors.verticalCenter: parent.verticalCenter
                                width: win.colW - 22
                                text: `${Weather.alert} warning, level ${Weather.alertLevel} · ${win.span(Weather.alertFrom, Weather.alertUntil)}`
                                color: Theme.c.cherry
                            }
                        }
                        // the next twelve hours
                        Row {
                            visible: Weather.ok
                            topPadding: 4
                            Repeater {
                                model: Weather.twelve
                                Column {
                                    required property var modelData
                                    width: win.colW / 12
                                    spacing: 1
                                    Txt {
                                        anchors.horizontalCenter: parent.horizontalCenter
                                        text: modelData.hour
                                        color: Theme.c.inkFaint
                                        font.pixelSize: Theme.size.small - 1
                                        font.features: { "tnum": 1 }
                                    }
                                    MIcon { anchors.horizontalCenter: parent.horizontalCenter; icon: win.glyph(modelData.kind, modelData.day); size: 16; color: Theme.c.inkSoft }
                                    Txt {
                                        anchors.horizontalCenter: parent.horizontalCenter
                                        display: true
                                        text: Math.round(modelData.temp) + "°"
                                        font.pixelSize: Theme.size.small
                                    }
                                }
                            }
                        }
                        Rectangle { visible: Weather.ok; width: win.colW; height: 1; color: Qt.alpha(Theme.c.inkFaint, 0.35) }
                        // the next five days, centred under the first and last of the hours so both rows end on the same edges
                        Item {
                            visible: Weather.ok
                            width: win.colW
                            height: childrenRect.height
                            Repeater {
                                model: Weather.days
                                Column {
                                    required property var modelData
                                    required property int index
                                    width: win.colW / 6
                                    x: win.colW / 24 + index * win.colW * 11 / 48 - width / 2
                                    spacing: 1
                                    Txt { anchors.horizontalCenter: parent.horizontalCenter; text: modelData.day; color: Theme.c.inkSoft; font.pixelSize: Theme.size.small }
                                    MIcon { anchors.horizontalCenter: parent.horizontalCenter; icon: win.glyph(modelData.kind, true); size: 18; color: Theme.c.inkSoft }
                                    Txt {
                                        anchors.horizontalCenter: parent.horizontalCenter
                                        display: true
                                        text: `${Math.round(modelData.hi)}° <font color="${Theme.c.inkFaint}">${Math.round(modelData.lo)}°</font>`
                                        textFormat: Text.StyledText
                                        font.pixelSize: Theme.size.small
                                    }
                                }
                            }
                        }
                    }

                    Column {
                        width: win.colW
                        MenuHeading { text: "Holidays"; bottomPadding: 6 }
                        Repeater {
                            model: Holidays.next(new Date(win.day + "T12:00"), 3)
                            MenuLine {
                                required property var modelData
                                label: Qt.formatDate(modelData.date, "ddd d MMM")
                                value: modelData.name + (modelData.berlin && modelData.bb ? "" : modelData.bb ? "  (BB)" : "  (Berlin)")
                                valueColor: win.sameDay(modelData.date, Time.now) ? Theme.c.accent : Theme.c.ink
                            }
                        }
                    }
                }

                // ---- right: the commute, the Mensa and Claude ----
                Column {
                    width: win.colW
                    spacing: 18

                    Column {
                        visible: Commute.ready
                        width: win.colW
                        MenuHeading { text: Commute.toWork ? "S-Bahn to work" : "S-Bahn home"; bottomPadding: 6 }
                        // the next trip from the planner: when to leave the door, then the bus, the train and the arrival
                        Column {
                            id: trip
                            readonly property var t: Commute.tripsToWork === Commute.toWork ? Commute.upcoming[0] ?? null : null
                            readonly property int mins: t ? Math.round((t.leave - Time.now.getTime() / 1000) / 60) : 0
                            function at(s: real): string {
                                return Qt.formatTime(new Date(s * 1000), "hh:mm");
                            }
                            visible: t !== null
                            width: win.colW
                            bottomPadding: 8
                            MenuLine {
                                label: trip.mins < 1 ? "Leave now" : trip.mins < 60 ? `Leave in ${trip.mins} min` : "Leave at"
                                value: trip.t ? trip.at(trip.t.leave) : ""
                                valueColor: trip.mins < 6 ? Theme.c.accent : Theme.c.ink
                            }
                            Txt {
                                width: win.colW
                                text: !trip.t ? "" : (Commute.toWork ? [trip.t.bus, trip.t.train, trip.t.arrive] : [trip.t.train, trip.t.arrive, trip.t.bus]).filter(s => s).join("  ·  ")
                                color: Theme.c.inkSoft
                                font.pixelSize: Theme.size.small
                                elide: Text.ElideRight
                            }
                            Txt { // offline, the trips saved before
                                visible: !Net.online && Commute.upcoming.length > 0
                                text: `Saved at ${trip.at(Commute.savedAt)}, ${Commute.upcoming.length - 1} more until ${trip.at(Commute.upcoming[Commute.upcoming.length - 1]?.leave ?? 0)}`
                                color: Theme.c.inkFaint
                                font.italic: true
                                font.pixelSize: Theme.size.small
                            }
                        }
                        Txt {
                            visible: !Commute.ok && !trip.visible
                            text: Net.online ? "Asking BVG …" : "No trains while offline."
                            color: Theme.c.inkFaint
                            font.italic: true
                        }
                        Repeater {
                            model: Commute.ok ? Commute.route?.legs ?? [] : []
                            MenuLine {
                                required property var modelData
                                required property int index
                                readonly property var late: Commute.late[index] ?? []
                                label: modelData.name
                                value: late.length ? late.slice(0, 2).join(", ") + (late.length > 2 ? ` +${late.length - 2}` : "") : "on time"
                                valueColor: late.length ? Theme.c.cherry : Theme.c.sage
                            }
                        }
                        MenuLine {
                            visible: Commute.ok && Commute.bus !== ""
                            label: Commute.bus.split(" ").slice(0, 2).join(" ")
                            value: Commute.bus.split(" ").slice(2).join(" ")
                            valueColor: /cancelled|\+/.test(Commute.bus) ? Theme.c.cherry : Theme.c.inkSoft
                        }
                        Txt {
                            visible: Commute.ok && Commute.warning !== ""
                            width: win.colW
                            topPadding: 4
                            text: Commute.warning
                            color: Theme.c.inkSoft
                            font.italic: true
                            font.pixelSize: Theme.size.small
                            wrapMode: Text.WordWrap
                            maximumLineCount: 3
                        }
                    }

                    Column {
                        width: win.colW
                        MenuHeading {
                            bottomPadding: 6
                            text: "Mensa " + (Mensa.date === "" ? "" : Mensa.date === win.iso(Time.now) ? "today" : Mensa.date === win.iso(new Date(Time.now.getTime() + 86400000)) ? "tomorrow" : Qt.formatDate(new Date(Mensa.date + "T12:00"), "dddd"))
                        }
                        Txt {
                            visible: Mensa.meals.length === 0
                            text: !Mensa.ok && Mensa.fetchedAt === 0 ? (Net.online ? "Reading the menu …" : "No menu while offline.") : "Closed for the next days."
                            color: Theme.c.inkFaint
                            font.italic: true
                        }
                        Repeater {
                            model: Mensa.meals
                            Item {
                                id: meal
                                required property var modelData
                                width: win.colW
                                height: dish.height + 5

                                Txt {
                                    id: dish
                                    width: win.colW - price.width - 14
                                    text: meal.modelData.name
                                    wrapMode: Text.WordWrap
                                    maximumLineCount: 2
                                    lineHeight: 1.05
                                }
                                MenuLeader {
                                    visible: dish.lineCount === 1
                                    x: dish.contentWidth + 6
                                    y: dish.height - 6
                                    width: Math.max(0, price.x - 6 - x)
                                }
                                Txt {
                                    id: price
                                    anchors.right: parent.right
                                    y: dish.height - height
                                    display: true
                                    text: meal.modelData.price + " €"
                                    color: Theme.c.inkSoft
                                }
                            }
                        }
                    }

                    Column {
                        visible: win.usage !== null
                        width: win.colW
                        spacing: 4
                        MenuHeading { text: "Claude"; bottomPadding: 2 }
                        Repeater {
                            model: win.usage ? [["5 hours", win.usage.h5, win.usage.h5r], ["7 days", win.usage.d7, win.usage.d7r]] : []
                            Column {
                                required property var modelData
                                width: win.colW
                                spacing: 3
                                MenuLine {
                                    label: modelData[0]
                                    value: modelData[1] === null ? "–" : Math.round(modelData[1]) + " %" + (modelData[2] ? " · resets " + win.when(modelData[2]) : "")
                                    valueColor: (modelData[1] ?? 0) >= 90 ? Theme.c.cherry : Theme.c.inkSoft
                                }
                                Rectangle {
                                    width: win.colW
                                    height: 4
                                    radius: Theme.r(2)
                                    color: Theme.c.raised
                                    Rectangle {
                                        width: parent.width * Math.min(1, (modelData[1] ?? 0) / 100)
                                        height: parent.height
                                        radius: Theme.r(2)
                                        color: (modelData[1] ?? 0) >= 90 ? Theme.c.cherry : Theme.c.accent
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // the counter's own state, small at the foot: the network and the battery
            Txt {
                id: foot
                anchors.horizontalCenter: parent.horizontalCenter
                y: cols.y + cols.height + 20
                text: [
                    Net.online ? `${Net.name}${Net.wired ? "" : ", signal " + Math.round(Net.strength * 100) + " %"}` : "Offline",
                    UPower.displayDevice.isPresent ? `battery ${Math.round(UPower.displayDevice.percentage * 100)} %${UPower.displayDevice.state === UPowerDeviceState.Charging ? ", charging" : ""}` : ""
                ].filter(s => s).join("  ·  ")
                color: Theme.c.inkFaint
                font.italic: true
                font.pixelSize: Theme.size.small
            }
        }
    }
}
