import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services
import qs.modules.control

// Tickets: hold them all, how they arrive, and clearing the spike.
ColumnLayout {
    spacing: Theme.gap

    PageHeader {
        title: "Notifications"
        backable: false
    }

    Toggle {
        icon: "do_not_disturb_on"
        title: "Do not disturb"
        sub: Notifs.dnd ? (Theme.world.props ? "Notifications wait until you look" : "Tickets wait on the spike") : "Tickets show as they come"
        on: Notifs.dnd
        onFlip: v => Notifs.dnd = v
    }
    Toggle {
        icon: "receipt_long"
        title: Theme.world.props ? "Print new notifications" : "Print new tickets"
        on: Prefs.tickets
        onFlip: v => Prefs.set("tickets", v)
    }
    PageRow {
        icon: "clear_all"
        title: "Clear all"
        enabled: Notifs.list.length > 0
        onClicked: Notifs.clear()
        Txt {
            text: Notifs.list.length === 0 ? "None" : Notifs.list.length + (Theme.world.props ? " notification" : " ticket") + (Notifs.list.length === 1 ? "" : "s")
            color: Theme.c.inkSoft
        }
    }
}
