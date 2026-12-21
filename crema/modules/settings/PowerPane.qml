import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control

// The coffee level page, then the roast, staying awake and the lock times.
ColumnLayout {
    spacing: Theme.gap

    BatteryPage {
        Layout.fillWidth: true
        embedded: true
    }

    VantagePage {
        Layout.fillWidth: true
        embedded: true
    }

    Heading { text: "POWER" }
    RoastLevel { Layout.fillWidth: true }
    Toggle {
        icon: Theme.world.props ? Theme.word("awakeIcon", "bolt") : "coffee" // a theme world drops the café words
        title: Theme.world.props ? Theme.word("awake", "Keep awake") : "Double shot"
        sub: Svc.State.caffeine ? "Stays awake" : "Locks and sleeps as set below"
        on: Svc.State.caffeine
        onFlip: v => Svc.State.caffeine = v
    }

    Heading { text: Theme.world.props ? "WHEN YOU STEP AWAY" : "AWAY FROM THE COUNTER" }
    LockRows {}
}
