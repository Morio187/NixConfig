import QtQuick
import Quickshell
import qs.services

// Cup-rim corners: every screen's four corners rounded. Gone in game mode, where a fullscreen game
// keeps the screen to itself. Three are hot corners (the top left one is the bar's: the café floor):
// top right the control centre, bottom right the barista, bottom left the menu card (keyboard shortcuts).
Variants {
    model: Live.mode === "game" ? [] : Quickshell.screens

    Scope {
        id: s
        required property ShellScreen modelData
        Corner { screen: s.modelData; at: 0 }
        Corner { screen: s.modelData; at: 1; hot: "control" }
        Corner { screen: s.modelData; at: 2; hot: "barista" }
        Corner { screen: s.modelData; at: 3; hot: "cheat" }
    }
}
