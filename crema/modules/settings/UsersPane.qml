import QtQuick
import QtQuick.Layouts
import Quickshell
import Quickshell.Io
import qs.theme
import qs.components
import qs.modules.control

// Who has an account here. Accounts themselves are made in configuration.nix; the password is changed
// with passwd in a terminal.
ColumnLayout {
    id: root

    property var users: [] // [{ name, full, me, admin }]

    spacing: Theme.gap

    Process {
        running: true
        command: ["sh", "-c", "getent passwd | awk -F: '$3 >= 1000 && $3 < 30000 && $7 !~ /nologin$/ { print $1 \":\" $5 }'; echo @; id -un; getent group wheel | cut -d: -f4"]
        stdout: StdioCollector {
            onStreamFinished: {
                const [list, tail] = text.split("@\n");
                const [me, wheel] = tail.trim().split("\n");
                const admins = (wheel ?? "").split(",");
                root.users = list.trim().split("\n").map(l => l.split(":")).map(([name, full]) => ({
                    name, full: full.split(",")[0] || name, me: name === me, admin: admins.includes(name)
                })).sort((a, b) => b.me - a.me);
            }
        }
    }

    PageHeader {
        title: "Users"
        backable: false
    }

    Repeater {
        model: root.users
        Still {
            required property var modelData
            icon: modelData.me ? "account_circle" : "person"
            current: modelData.me
            title: modelData.full
            sub: modelData.name + (modelData.me ? " · signed in" : "")
            Txt { text: modelData.admin ? "Admin" : "Standard"; color: Theme.c.inkSoft }
        }
    }
    PageRow {
        icon: "password"
        title: "Change password"
        sub: "Opens passwd in a terminal"
        onClicked: Quickshell.execDetached(["foot", "-a", "crema-passwd", "passwd"])
        MIcon { icon: "open_in_new"; size: 18; color: Theme.c.inkSoft; rightPadding: -2 } // ink, not the glyph box, on the row edge
    }
    Txt {
        Layout.fillWidth: true
        Layout.leftMargin: 6
        Layout.topMargin: 4
        wrapMode: Text.Wrap
        text: "Accounts are added in configuration.nix (users.users); add one there and rebuild."
        color: Theme.c.inkSoft
        font.pixelSize: Theme.size.small
    }
}
