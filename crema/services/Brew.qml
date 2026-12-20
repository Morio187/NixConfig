pragma Singleton

import QtQuick
import Quickshell

// Brew timer: a countdown started from the bar cup. The cup drains while it runs; a ticket prints when it ends.
// Pomodoro: 25 minutes on, 5 off, round and round until stopped; each end prints a ticket.
Singleton {
    id: root

    property int minutes: 0
    property real end: 0     // ms since epoch
    property int left: 0     // seconds remaining
    readonly property bool running: left > 0
    readonly property real level: minutes > 0 ? left / (minutes * 60) : 0
    property bool pomodoro: false
    property bool resting: false // in a pomodoro's 5-minute break

    function start(min: int): void {
        minutes = min;
        end = Date.now() + min * 60000;
        tick();
    }
    function slept(): bool { // ended over a minute ago: the 1 s tick was asleep
        return end < Date.now() - 60000;
    }
    function stop(): void {
        pomodoro = false;
        resting = false;
        left = 0;
        minutes = 0;
    }
    function tick(): void {
        left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        if (left === 0) {
            Sounds.play("timer");
            if (pomodoro && slept()) { // a round that ended while the laptop slept: no break after hours away
                Notifs.fake("Pomodoro stopped", "The laptop slept through the end of a round, so the pomodoro stopped there.", "Pomodoro");
                stop();
                return;
            }
            if (pomodoro) {
                Notifs.fake(resting ? "Back to work" : "Time for a break", resting ? "The break is over. Another 25 minutes are brewing." : `25 minutes done, take 5. Stamp ${Live.cardStamps} of 10 on the loyalty card.`, "Pomodoro");
                resting = !resting;
                start(resting ? 5 : 25);
                return;
            }
            Notifs.fake("Your brew is ready", `The ${minutes}-minute timer is done. Stamp ${Live.cardStamps} of 10 on the loyalty card.`, "Brew timer");
            minutes = 0;
        }
    }

    Timer {
        running: root.running
        interval: 1000
        repeat: true
        onTriggered: root.tick()
    }
}
