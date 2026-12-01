import QtQuick
import QtQuick.Effects
import QtQuick.Layouts

// crema login: the bonfire behind a glass card. Latte 07-19, espresso otherwise.
Rectangle {
    id: root

    width: 1280
    height: 800
    color: "#140e0a"

    // ---- day / night (theme.conf `mode` forces latte or espresso) ----
    readonly property string mode: config.mode || "auto"
    property var now: new Date()
    readonly property bool dark: mode === "espresso" || (mode !== "latte" && (now.getHours() < 7 || now.getHours() >= 19))
    readonly property QtObject c: dark ? espresso : latte

    // Hex values copied from crema/theme/Theme.qml (card is a touch more opaque for legibility).
    readonly property QtObject latte: QtObject {
        readonly property color card: "#dcf2e8da"
        readonly property color raised: "#e6d8c4"
        readonly property color sunken: "#d8c7af"
        readonly property color ink: "#3a271a"
        readonly property color inkSoft: "#5e4632"
        readonly property color accent: "#784620"
        readonly property color liquid: "#9a6433"
        readonly property color brass: "#9cb08a55"
        readonly property color cherry: "#a1221a"
        readonly property color veil: "#593a271a"
    }
    readonly property QtObject espresso: QtObject {
        readonly property color card: "#cc1c1410"
        readonly property color raised: "#30231b"
        readonly property color sunken: "#140e0a"
        readonly property color ink: "#ebdfcc"
        readonly property color inkSoft: "#cdb9a0"
        readonly property color accent: "#d9a877"
        readonly property color liquid: "#7a4a24"
        readonly property color brass: "#73c9a26b"
        readonly property color cherry: "#e8796b"
        readonly property color veil: "#8c140e0a"
    }

    readonly property string display: "Besley"
    readonly property string ui: "Literata"
    readonly property real u: Math.max(0.75, Math.min(1.25, Math.min(width / 1536, height / 960)))  // 1.25 on the 1920x1200 panel
    readonly property var curve: [0.23, 1, 0.32, 1, 1, 1]  // easeOutQuint, as in the shell

    // ---- login state ----
    readonly property int slots: 12
    readonly property int len: pw.text.length
    property string userName: ""
    property string userIcon: ""
    property int userIndex: userModel.lastIndex
    property int sessionIndex: Math.max(0, sessionModel.lastIndex || 0)
    property string sessionName: ""
    property bool busy: false    // waiting for the PAM answer or finishing the shake
    property bool failed: false  // beans are cherry while shaking
    property bool wrong: false   // message under the field
    property bool menuOpen: false

    function submit(): void {
        if (busy || userName === "")
            return;
        busy = true;
        sddm.login(userName, pw.text, sessionIndex);
    }

    Timer {
        interval: 1000
        running: true
        repeat: true
        onTriggered: root.now = new Date()
    }

    Connections {
        target: sddm
        function onLoginFailed() {
            root.failed = true;
            root.wrong = true;
            shake.restart();
        }
        function onLoginSucceeded() {
            fadeOut.start();
        }
    }

    // ---- backdrop: bonfire, blurred at a third of the resolution, then dimmed ----
    Item {
        id: bgSource
        visible: false
        width: root.width / 3
        height: root.height / 3
        AnimatedImage {
            anchors.fill: parent
            source: "file:///var/lib/sddm-crema/bonfire.gif"
            fillMode: Image.PreserveAspectCrop
            smooth: true
        }
    }
    MultiEffect {
        anchors.fill: parent
        source: bgSource
        blurEnabled: true
        smooth: true
        blur: 1
        blurMax: 48
        autoPaddingEnabled: false
    }
    Rectangle {
        anchors.fill: parent
        color: root.c.veil
    }
    MouseArea {
        anchors.fill: parent
        onClicked: {
            root.menuOpen = false;
            pw.forceActiveFocus();
        }
    }

    // ---- glass card ----
    Item {
        id: card

        anchors.centerIn: parent
        width: Math.min(480, root.width - 32)
        height: content.implicitHeight + 60
        opacity: 0.4
        scale: root.u
        transform: Translate { id: rise; y: 28 }

        // soft shadow: stacked translucent slabs, dropped 10px
        Repeater {
            model: 4
            Rectangle {
                required property int index
                readonly property int m: (index + 1) * 5
                x: -m
                y: 10 - m
                width: card.width + 2 * m
                height: card.height + 2 * m
                radius: 6 + m
                color: Qt.rgba(0, 0, 0, root.dark ? 0.12 : 0.06)
            }
        }
        Rectangle {
            anchors.fill: parent
            radius: 6
            color: root.c.card
            border.width: 1
            border.color: root.c.brass
        }
        MouseArea {
            anchors.fill: parent
            onClicked: {
                root.menuOpen = false;
                pw.forceActiveFocus();
            }
        }

        ColumnLayout {
            id: content
            x: 32
            y: 30
            width: card.width - 64
            spacing: 0

            Text {
                Layout.fillWidth: true
                Layout.preferredHeight: 104
                text: Qt.formatTime(root.now, "HH:mm")
                color: root.c.ink
                font.family: root.display
                font.pixelSize: 112
                font.weight: Font.Medium
                font.features: ({ "lnum": 1, "tnum": 1 })
                fontSizeMode: Text.HorizontalFit
                minimumPixelSize: 48
                horizontalAlignment: Text.AlignHCenter
                verticalAlignment: Text.AlignVCenter
                renderType: Text.QtRendering
            }
            Text {
                Layout.topMargin: 6
                Layout.fillWidth: true
                text: Qt.formatDate(root.now, "dddd, d MMMM")
                color: root.c.inkSoft
                font.family: root.ui
                font.pixelSize: 17
                horizontalAlignment: Text.AlignHCenter
                elide: Text.ElideRight
                renderType: Text.QtRendering
            }

            Avatar {
                Layout.topMargin: 26
                Layout.alignment: Qt.AlignHCenter
                icon: root.userIcon
                disc: root.c.raised
                ring: root.c.brass
                ink: root.c.accent
                liquid: root.c.brass
            }

            // One name, or a row of names when the machine has several users.
            Row {
                Layout.topMargin: 6
                Layout.alignment: Qt.AlignHCenter
                spacing: 6
                Repeater {
                    model: userModel
                    Btn {
                        id: chip
                        required property int index
                        required property string name
                        required property string realName
                        required property string icon
                        readonly property bool cur: index === root.userIndex
                        anchors.verticalCenter: parent.verticalCenter
                        text: realName || name
                        family: root.display
                        px: cur ? 24 : 15
                        fg: cur ? root.c.ink : root.c.inkSoft
                        tint: root.c.sunken
                        ring: root.c.accent
                        onCurChanged: if (cur) { root.userName = name; root.userIcon = icon; }
                        Component.onCompleted: if (cur) { root.userName = name; root.userIcon = icon; }
                        onClicked: {
                            root.userIndex = index;
                            pw.forceActiveFocus();
                        }
                    }
                }
            }

            // Password: each typed character lights a bean.
            Rectangle {
                id: field
                Layout.topMargin: 22
                Layout.fillWidth: true
                Layout.preferredHeight: 52
                radius: 6
                color: root.c.sunken
                border.width: 1
                border.color: root.failed ? root.c.cherry : (pw.activeFocus ? root.c.accent : root.c.brass)
                opacity: root.busy && !root.failed ? 0.6 : 1
                Behavior on border.color { ColorAnimation { duration: 120 } }
                Behavior on opacity { NumberAnimation { duration: 120 } }

                Text {
                    anchors.left: parent.left
                    anchors.leftMargin: 16
                    anchors.verticalCenter: parent.verticalCenter
                    text: "Password"
                    color: root.c.inkSoft
                    font.family: root.ui
                    font.pixelSize: 14
                    renderType: Text.QtRendering
                }

                Row {
                    id: beanRow
                    anchors.right: parent.right
                    anchors.rightMargin: 16
                    anchors.verticalCenter: parent.verticalCenter
                    spacing: 4
                    transform: Translate { id: shift }
                    Repeater {
                        id: beans
                        model: root.slots
                        Bean {
                            required property int index
                            rotation: index % 2 ? 14 : -14
                            lit: index < root.len
                            failed: root.failed
                            litColor: root.c.accent
                            failColor: root.c.cherry
                            unlitColor: root.c.brass
                            cutColor: root.c.sunken
                        }
                    }
                }

                // Real input lives here, invisible: it owns focus, editing and Enter.
                TextInput {
                    id: pw
                    width: 1
                    height: 1
                    opacity: 0
                    focus: true
                    echoMode: TextInput.Password
                    inputMethodHints: Qt.ImhSensitiveData | Qt.ImhNoPredictiveText
                    readOnly: root.busy
                    onAccepted: root.submit()
                    onTextEdited: root.wrong = false
                    onTextChanged: if (text.length > root.slots) beans.itemAt(root.slots - 1).pop()
                    Keys.onEscapePressed: {
                        if (root.menuOpen)
                            root.menuOpen = false;
                        else
                            text = "";
                    }
                }
            }

            Text {
                Layout.topMargin: 8
                Layout.fillWidth: true
                Layout.preferredHeight: 20
                readonly property bool caps: typeof keyboard !== "undefined" && keyboard.capsLock
                text: root.wrong ? "Wrong password. Try again." : (caps ? "Caps Lock is on." : "")
                color: root.wrong ? root.c.cherry : root.c.inkSoft
                font.family: root.ui
                font.pixelSize: 13
                horizontalAlignment: Text.AlignHCenter
                renderType: Text.QtRendering
            }

            Item {
                id: footer
                Layout.topMargin: 14
                Layout.fillWidth: true
                Layout.preferredHeight: 30

                Btn {
                    id: sessionBtn
                    visible: root.sessionName !== ""
                    anchors.left: parent.left
                    anchors.leftMargin: -8
                    text: root.sessionName
                    iconPath: "M6 14.5l6-6 6 6"
                    fg: root.c.inkSoft
                    tint: root.c.sunken
                    ring: root.c.accent
                    onClicked: root.menuOpen = !root.menuOpen
                }

                Row {
                    anchors.right: parent.right
                    anchors.rightMargin: -8
                    spacing: 2
                    Btn {
                        visible: sddm.canReboot
                        text: "Restart"
                        iconPath: "M20 12a8 8 0 1 1-2.34-5.66L20 8.5M20 3.5v5h-5"
                        fg: root.c.inkSoft
                        tint: root.c.sunken
                        ring: root.c.accent
                        onClicked: sddm.reboot()
                    }
                    Btn {
                        visible: sddm.canPowerOff
                        text: "Shut down"
                        iconPath: "M17.66 6.84A8 8 0 1 1 6.34 6.84M12 3v8"
                        fg: root.c.inkSoft
                        tint: root.c.sunken
                        ring: root.c.accent
                        onClicked: sddm.powerOff()
                    }
                }

                // session list opens upward from the session button
                Rectangle {
                    id: menu
                    anchors.left: sessionBtn.left
                    anchors.bottom: sessionBtn.top
                    anchors.bottomMargin: 6
                    width: menuCol.implicitWidth + 12
                    height: menuCol.implicitHeight + 12
                    radius: 6
                    z: 10
                    color: root.c.raised
                    border.width: 1
                    border.color: root.c.brass
                    opacity: root.menuOpen ? 1 : 0
                    visible: opacity > 0
                    transform: Translate { y: root.menuOpen ? 0 : 6; Behavior on y { NumberAnimation { duration: 120; easing.type: Easing.Bezier; easing.bezierCurve: root.curve } } }
                    Behavior on opacity { NumberAnimation { duration: 120 } }

                    ColumnLayout {
                        id: menuCol
                        x: 6
                        y: 6
                        width: menu.width - 12
                        spacing: 0
                        Repeater {
                            model: sessionModel
                            Btn {
                                required property int index
                                required property string name
                                readonly property bool cur: index === root.sessionIndex
                                Layout.fillWidth: true
                                text: name
                                alignLeft: true
                                fg: cur ? root.c.ink : root.c.inkSoft
                                tint: root.c.sunken
                                ring: root.c.accent
                                onCurChanged: if (cur) root.sessionName = name
                                Component.onCompleted: if (cur) root.sessionName = name
                                onClicked: {
                                    root.sessionIndex = index;
                                    root.menuOpen = false;
                                    pw.forceActiveFocus();
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    // ---- motion (all 280 ms or less) ----
    ParallelAnimation {
        id: enter
        NumberAnimation { target: card; property: "opacity"; to: 1; duration: 280; easing.type: Easing.Bezier; easing.bezierCurve: root.curve }
        NumberAnimation { target: rise; property: "y"; to: 0; duration: 280; easing.type: Easing.Bezier; easing.bezierCurve: root.curve }
    }
    NumberAnimation {
        id: fadeOut
        target: card
        property: "opacity"
        to: 0
        duration: 200
        easing.type: Easing.Bezier
        easing.bezierCurve: [0.5, 0, 0.75, 0, 1, 1]
    }
    // wrong password: beans shake in cherry (240 ms), then the field clears
    SequentialAnimation {
        id: shake
        NumberAnimation { target: shift; property: "x"; to: -10; duration: 40; easing.type: Easing.OutQuad }
        NumberAnimation { target: shift; property: "x"; to: 10; duration: 40; easing.type: Easing.OutQuad }
        NumberAnimation { target: shift; property: "x"; to: -7; duration: 40; easing.type: Easing.OutQuad }
        NumberAnimation { target: shift; property: "x"; to: 7; duration: 40; easing.type: Easing.OutQuad }
        NumberAnimation { target: shift; property: "x"; to: -3; duration: 40; easing.type: Easing.OutQuad }
        NumberAnimation { target: shift; property: "x"; to: 0; duration: 40; easing.type: Easing.OutQuad }
        ScriptAction {
            script: {
                pw.text = "";
                root.failed = false;
                root.busy = false;
            }
        }
    }

    Component.onCompleted: {
        enter.start();
        pw.forceActiveFocus();
    }
}
