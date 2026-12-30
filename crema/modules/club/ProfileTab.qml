import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.bar
import qs.modules.control

// The account and the cat: levels, the title, the cat's mood and tricks, the bean jar, the streak, the
// birthday (for its tin) and last week's receipt.
ColumnLayout {
    id: root

    readonly property var months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    readonly property int bm: Svc.Club.birthday ? parseInt(Svc.Club.birthday.slice(0, 2)) : 0
    readonly property int bd: Svc.Club.birthday ? parseInt(Svc.Club.birthday.slice(3)) : 0
    function fmt(n: real): string {
        return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }
    function setBirthday(m: int, d: int): void {
        const days = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
        m = (m + 11) % 12 + 1;
        d = Math.max(1, Math.min(days[m - 1], d));
        Svc.Club.setBirthday(String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0"));
    }

    spacing: Theme.gap
    Component.onCompleted: if (Svc.Club.receipt) Svc.Club.readReceipt()

    PageHeader {
        title: "Profile"
        backable: false
    }

    // ---- the account ----
    Rectangle {
        Layout.fillWidth: true
        implicitHeight: acct.implicitHeight + 28
        radius: Theme.radius
        color: Theme.c.raised
        ColumnLayout {
            id: acct
            x: 16
            y: 14
            width: parent.width - 32
            spacing: 4
            RowLayout {
                Layout.fillWidth: true
                Txt {
                    Layout.fillWidth: true
                    display: true
                    text: Svc.Club.title
                    font.pixelSize: Theme.size.large
                    font.weight: Font.Medium
                }
                Txt {
                    display: true
                    text: `Level ${Svc.Club.level}`
                    font.pixelSize: Theme.size.title
                    font.features: { "tnum": 1 }
                }
            }
            Meter { Layout.fillWidth: true; frac: Svc.Club.levelFrac }
            Txt {
                text: `${root.fmt(Svc.Club.xp)} XP · ${root.fmt(Svc.Club.toNext)} to level ${Svc.Club.level + 1} · every level pays ${Theme.moneyMany}, every fifth a tin`
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
                font.features: { "tnum": 1 }
            }
        }
    }

    // ---- the cat ----
    Rectangle {
        Layout.fillWidth: true
        implicitHeight: Math.max(120, cat.implicitHeight + 28)
        radius: Theme.radius
        color: Theme.c.raised
        CafeCat {
            x: 18
            y: 120 - 16 * scale - 16
            scale: 3
            transformOrigin: Item.TopLeft
            alive: false
            room: 30
            skinId: Svc.Wardrobe.equipped
        }
        ColumnLayout {
            id: cat
            x: 140
            y: 14
            width: parent.width - x - 16
            spacing: 4
            RowLayout {
                Layout.fillWidth: true
                Txt {
                    Layout.fillWidth: true
                    display: true
                    text: `${Svc.Club.catName || "The cat"} is ${Svc.Club.moodName}`
                    font.pixelSize: Theme.size.title
                    font.weight: Font.Medium
                }
                Txt {
                    display: true
                    text: `Level ${Svc.Club.catLevel}`
                    font.pixelSize: Theme.size.title
                    font.features: { "tnum": 1 }
                }
            }
            Meter { Layout.fillWidth: true; frac: Svc.Club.catFrac }
            Txt {
                Layout.fillWidth: true
                text: (Svc.Club.nextMove ? `Learns "${Svc.Club.nextMove.n}" at level ${Svc.Club.nextMove.lv}` : "Knows every trick") + " · a tin every fifth level"
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
            }
            Rectangle { // its name, saved on Enter or leaving the field (the Wi-Fi password field, smaller)
                Layout.preferredWidth: 200
                Layout.topMargin: 2
                implicitHeight: 30
                radius: Theme.radius
                color: Theme.c.sunken
                border.width: Theme.border
                border.color: name.activeFocus ? Theme.c.accent : Theme.c.brass
                MouseArea {
                    anchors.fill: parent
                    cursorShape: Qt.IBeamCursor
                    onClicked: name.forceActiveFocus()
                }
                TextInput {
                    activeFocusOnTab: true
                    id: name
                    anchors.fill: parent
                    anchors.leftMargin: 10
                    anchors.rightMargin: 10
                    verticalAlignment: TextInput.AlignVCenter
                    clip: true
                    text: Svc.Club.catName
                    maximumLength: 16
                    color: Theme.c.ink
                    selectionColor: Theme.c.accentSoft
                    selectedTextColor: Theme.c.ink
                    font.family: Theme.ui
                    font.pixelSize: Theme.size.label
                    onEditingFinished: Svc.Club.nameCat(text)
                    Txt {
                        anchors.verticalCenter: parent.verticalCenter
                        visible: !name.text && !name.activeFocus
                        text: "Name the cat…"
                        color: Theme.c.inkFaint
                    }
                }
            }
            RowLayout {
                Layout.fillWidth: true
                Layout.topMargin: 4
                spacing: 8
                Txt {
                    text: "Mood"
                    color: Theme.c.inkSoft
                    font.pixelSize: Theme.size.small
                }
                Meter {
                    Layout.fillWidth: true
                    frac: Svc.Club.mood / 100
                    fill: Svc.Club.mood >= 65 ? Theme.c.sage : Svc.Club.mood < 40 ? Theme.c.cherry : Theme.c.accent
                }
            }
            Txt {
                Layout.fillWidth: true
                text: Svc.Club.mood >= 65 ? "Happy cats learn half as fast again. Keep stroking." : "Stroke it, greet its visitors, open tins: it notices. Left alone it sulks."
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
                wrapMode: Text.WordWrap
            }
            Flow {
                Layout.fillWidth: true
                Layout.topMargin: 4
                visible: Svc.Club.learnt.length > 0
                spacing: 4
                Repeater {
                    model: Svc.Club.learnt
                    Chip {
                        required property string modelData
                        text: modelData
                        dot: ""
                        count: ""
                        tint: false // read-only: not dimmed like enabled: false
                        acceptedButtons: Qt.NoButton
                        cursorShape: Qt.ArrowCursor
                    }
                }
            }
        }
    }

    // ---- the bean jar ----
    Heading { text: "BEAN JAR"; Layout.topMargin: 12 }
    Rectangle {
        Layout.fillWidth: true
        implicitHeight: Math.max(104, jar.implicitHeight + 28)
        radius: Theme.radius
        color: Theme.c.raised
        JarIcon {
            x: 24
            anchors.verticalCenter: parent.verticalCenter
            frac: Svc.Club.jar / 3000 // full where the 30-bean cap starts
        }
        ColumnLayout {
            id: jar
            x: 100
            y: 14
            width: parent.width - x - 16
            spacing: 4
            RowLayout {
                Layout.fillWidth: true
                Txt {
                    Layout.fillWidth: true
                    display: true
                    text: Svc.Club.jar ? `${root.fmt(Svc.Club.jar)} ${Theme.moneyMany} in the jar` : "The jar is empty"
                    font.pixelSize: Theme.size.title
                    font.weight: Font.Medium
                    font.features: { "tnum": 1 }
                }
                Txt {
                    visible: Svc.Club.jarNext > 0
                    text: `+${Svc.Club.jarNext} tomorrow`
                    color: Theme.c.accent
                    font.weight: Font.Medium
                    font.features: { "tnum": 1 }
                }
            }
            Txt {
                Layout.fillWidth: true
                text: `Each day the ${Theme.moneyMany} that sat in it since yesterday grow 1%, up to 30. Take them out whenever you like.`
                    + (Svc.Club.jarFresh ? ` The ${root.fmt(Svc.Club.jarFresh)} put in today start growing tomorrow.` : "")
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
                font.features: { "tnum": 1 }
                wrapMode: Text.WordWrap
            }
            Row {
                Layout.topMargin: 6
                spacing: 8
                ClubButton {
                    text: "Put in 100"
                    primary: true
                    enabled: Svc.Wardrobe.beans >= 100
                    onClicked: Svc.Club.jarPut(100)
                }
                ClubButton {
                    text: "Put in all"
                    enabled: Svc.Wardrobe.beans > 0
                    onClicked: Svc.Club.jarPut(Svc.Wardrobe.beans)
                }
                ClubButton {
                    text: "Take out"
                    enabled: Svc.Club.jar > 0
                    onClicked: Svc.Club.jarTake()
                }
            }
        }
    }

    // ---- beans earned each day of the last 30 (Wardrobe.days, from 2026-12-07 on), a date under every 7th ----
    Diary {
        id: beanDays
        readonly property int total: rows.reduce((t, r) => t + r.n, 0)
        Layout.fillWidth: true
        Layout.topMargin: 6
        Layout.leftMargin: 6
        title: `BEANS, LAST 30 DAYS · ${root.fmt(total)}`
        counts: false
        rows: {
            const now = new Date(), out = [];
            for (let i = 29; i >= 0; i--) {
                const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
                out.push({ label: i % 7 ? "" : Qt.formatDate(d, "d MMM"), n: Svc.Wardrobe.days[Qt.formatDate(d, "yyyy-MM-dd")] ?? 0 });
            }
            return out;
        }
    }

    // ---- the cat's gifts: what they add up to, for good ----
    Heading { text: "THE CAT'S GIFTS" }
    Txt {
        Layout.fillWidth: true
        Layout.leftMargin: 6
        text: `${root.fmt(Svc.Club.giftKinds)} of ${root.fmt(Svc.Club.giftAll)} kinds found. The cat leaves up to five a day by the bar cat and in its place; one not taken by midnight is gone.`
        color: Theme.c.inkSoft
        font.pixelSize: Theme.size.small
        font.features: { "tnum": 1 }
        wrapMode: Text.WordWrap
    }
    Repeater {
        model: Svc.Club.giftOrder
        PageRow {
            required property string modelData
            readonly property var e: Svc.Club.giftEffects[modelData]
            icon: e.icon
            title: e.name
            sub: `${e.sub} · from the ${Svc.Club.giftThings[modelData].join(", the ")}`
            subLines: 2
            tint: false // read-only: not dimmed like enabled: false
            acceptedButtons: Qt.NoButton
            cursorShape: Qt.ArrowCursor
            Txt {
                text: `${Svc.Club.boost[modelData]} of ${e.cap}${e.unit}`
                font.features: { "tnum": 1 }
            }
        }
    }

    // ---- the streak and the birthday ----
    Heading { text: "DAYS" }
    PageRow {
        icon: "local_fire_department"
        title: "Streak"
        sub: Svc.Club.streakSteps.find(m => m.day > Svc.Live.streak) ? `Streak tins on days ${Svc.Club.streakSteps.map(m => m.day).join(", ")}` : "Every milestone reached"
        tint: false // read-only: not dimmed like enabled: false
        acceptedButtons: Qt.NoButton
        cursorShape: Qt.ArrowCursor
        Txt {
            text: `${Svc.Live.streak} ${Svc.Live.streak === 1 ? "day" : "days"} · best ${Svc.Live.best}`
            font.features: { "tnum": 1 }
        }
    }
    PageRow {
        icon: "cake"
        title: "Birthday"
        sub: Svc.Club.birthday ? "Its tin comes in the week around it" : "For the birthday tin, a week of it each year"
        Stepper {
            rightPadding: 12 // the plus's ink overhangs its tap; keep it off the day's minus
            text: root.bm ? root.months[root.bm - 1] : "Month"
            onDown: root.setBirthday((root.bm || 1) - 1, root.bd || 1)
            onUp: root.setBirthday((root.bm || 12) + 1, root.bd || 1)
        }
        Stepper {
            text: root.bd ? root.bd : "Day"
            onDown: root.setBirthday(root.bm || 1, (root.bd || 2) - 1)
            onUp: root.setBirthday(root.bm || 1, (root.bd || 0) + 1)
        }
    }

    // ---- last week's receipt ----
    Heading { text: "LAST WEEK"; Layout.topMargin: 12 }
    Txt {
        visible: !Svc.Club.receipt
        Layout.leftMargin: 6
        text: "The first receipt prints next Monday."
        color: Theme.c.inkSoft
    }
    Repeater {
        model: Svc.Club.receipt ? [["Tins opened", "opened"], ["New skins", "count"], ["Shiny skins", "shinies"], ["Pets", "pets"], ["Visitors greeted", "visitors"],
            ["Beans earned", "earned"], ["Bean jar interest", "interest"], ["Hours at the counter", "deskHours"], ["Levels", "level"], ["Cat levels", "catLevel"], ["Achievements", "ach"], ["Sets completed", "sets"]] : []
        PageRow {
            required property var modelData
            icon: ""
            title: modelData[0]
            tint: false // read-only: not dimmed like enabled: false
            acceptedButtons: Qt.NoButton
            cursorShape: Qt.ArrowCursor
            Txt {
                display: true
                text: root.fmt(Svc.Club.receipt[modelData[1]] ?? 0)
                font.features: { "tnum": 1 }
            }
        }
    }
    Txt {
        visible: !!Svc.Club.receipt
        Layout.leftMargin: 6
        text: Svc.Club.receipt ? `${Svc.Club.receipt.from} to ${Svc.Club.receipt.to} · thank you for your custom` : ""
        color: Theme.c.inkSoft
        font.pixelSize: Theme.size.small
    }
}
