pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Services.Mpris

Singleton {
    id: root

    readonly property list<MprisPlayer> list: Mpris.players.values
    // The player that last started playing stays active after it pauses.
    property MprisPlayer last: null
    readonly property MprisPlayer active: (list.includes(last) ? last : null) ?? list.find(p => p.isPlaying) ?? list[0] ?? null

    function toggle(): void {
        if (active?.canTogglePlaying)
            active.togglePlaying();
    }
    function next(): void {
        if (active?.canGoNext)
            active.next();
    }
    function previous(): void {
        if (active?.canGoPrevious)
            active.previous();
    }
    function stop(): void {
        active?.stop();
    }

    Instantiator {
        model: Mpris.players
        delegate: Connections {
            required property MprisPlayer modelData
            target: modelData
            function onIsPlayingChanged(): void {
                if (modelData.isPlaying)
                    root.last = modelData;
            }
        }
    }
}
