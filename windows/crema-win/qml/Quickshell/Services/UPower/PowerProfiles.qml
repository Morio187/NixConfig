pragma Singleton

import QtQuick
import CremaWin

// Stand-in for Quickshell's PowerProfiles on Windows' power mode (Settings > Power): the roast level
// sets it, and a change made in Settings shows here.
QtObject {
    id: root

    property int profile: Hw.power
    readonly property bool hasPerformanceProfile: true

    onProfileChanged: if (profile !== Hw.power) Hw.setPower(profile)

    readonly property Connections sync: Connections {
        target: Hw
        function onChanged(): void { root.profile = Hw.power }
    }
}
