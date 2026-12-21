//@ pragma UseQApplication
//@ pragma DefaultEnv QSG_RENDER_LOOP=threaded
//@ pragma DefaultEnv QS_NO_RELOAD_POPUP=1

import QtQuick
import Quickshell
import qs.services
import qs.modules.bar
import qs.modules.launcher
import qs.modules.session
import qs.modules.notifs
import qs.modules.osd
import qs.modules.lock
import qs.modules.control
import qs.modules.desktop
import qs.modules.pour
import qs.modules.capture
import qs.modules.rail
import qs.modules.tables
import qs.modules.barista
import qs.modules.settings
import qs.modules.club
import qs.modules.guide
import qs.modules.catplace
import qs.modules.counter
import qs.modules.selector
import qs.dev

// crema: a coffee-house shell. CREMA_ONLY=bar,osd loads just those parts (for testing).
ShellRoot {
    id: root

    readonly property var only: (Quickshell.env("CREMA_ONLY") ?? "").split(",").filter(s => s)

    settings.watchFiles: true

    Component.onCompleted: {
        Notifs;
        Players;
        Brightness;
        NightLight;
        Wall;
        Sounds;
        ScreenTime;
    }

    component Part: LazyLoader {
        required property string key
        active: root.only.length === 0 ? key !== "swatch" : root.only.includes(key)
    }

    Shortcuts {}

    Part { key: "bar"; Variants { model: Quickshell.screens; Bar {} } }
    Part { key: "notifs"; Notifications {} }
    Part { key: "osd"; Osd {} }
    Part { key: "onair"; OnAir {} }
    Part { key: "control"; ControlCentre {} }
    Part { key: "launcher"; Launcher {} }
    Part { key: "session"; Session {} }
    Part { key: "cheat"; CheatCard {} }
    Part { key: "lock"; Lock {} }
    Part { key: "opening"; Opening {} }
    Part { key: "pour"; Pour {} }
    Part { key: "drain"; Drain {} }
    Part { key: "pins"; Pins {} }
    Part { key: "demitasse"; Demitasse {} }
    Part { key: "corners"; Corners {} }
    Part { key: "dash"; Dashboard {} }
    Part { key: "settings"; Settings {} }
Part { key: "club"; CafeClub {} }
    Part { key: "guide"; HouseGuide {} }
    Part { key: "catplace"; CatPlace {} }
    Part { key: "counter"; CounterPlace {} }
    Part { key: "edges"; Edges {} }
    Part { key: "tint"; WallTint {} }
    Part { key: "grade"; WallGrade {} }
    Part { key: "pad"; OrderPad {} }
    Part { key: "clicks"; Clicks {} }
    Part { key: "findmouse"; FindMouse {} }
    Part { key: "capture"; Prints {} }
    Part { key: "scrollframe"; ScrollFrame {} }
    Part { key: "rail"; Rail {} }
    Part { key: "selector"; ThemeSelector {} }
    Part { key: "tables"; Tables {} }
    Part { key: "ruler"; Ruler {} }
    Part { key: "captions"; Captions {} }
    Part { key: "swatch"; Swatch {} }
    Part { key: "barista"; AskPanel {} }
    Part { key: "house"; HousePanel {} }
}
