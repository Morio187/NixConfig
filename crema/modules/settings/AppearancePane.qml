import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.modules.control

// Latte or espresso now, then the back office's hours, motions and bar chips.
ColumnLayout {
    spacing: Theme.gap

    PageHeader {
        title: "Appearance"
        backable: false
    }

    Heading { text: Theme.world.props ? "LOOK" : "THE ROOM" }
    Toggle {
        icon: Theme.dark ? "dark_mode" : "light_mode"
        title: Theme.world.props ? "Dark mode" : "Espresso"
        sub: Theme.world.props ? (Theme.dark ? "Dark until the hours below say light" : "Light until the hours below say dark") : Theme.dark ? "Dark until the hours below say latte" : "Light until the hours below say espresso"
        on: Theme.dark
        onFlip: Theme.toggle()
    }

    OfficePage {
        Layout.fillWidth: true
        embedded: true
    }
}
