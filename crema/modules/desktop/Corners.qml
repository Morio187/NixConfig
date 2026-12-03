import QtQuick
import Quickshell
import qs.services

// Cup-rim corners: every screen's four corners rounded. Gone in game mode, where a fullscreen game
// keeps the screen to itself.
Variants {
    model: Live.mode === "game" ? [] : Quickshell.screens

    Scope {
        id: s
        required property ShellScreen modelData
        Corner { screen: s.modelData; at: 0 }
        Corner { screen: s.modelData; at: 1 }
        Corner { screen: s.modelData; at: 2 }
        Corner { screen: s.modelData; at: 3 }
    }
}
