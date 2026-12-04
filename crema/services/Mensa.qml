pragma Singleton

import QtQuick
import Quickshell
import qs.services as Svc // bare State would be QtQuick's State type

// The Mensa Griebnitzsee menu from openmensa.org (canteen 62), which the owner chose: today's until 15:00,
// then the next open day's. Angebot 1 to 4 at the student price, as on the T-Display hub. Fetched when the
// dashboard opens, at most once an hour.
Singleton {
    id: root

    readonly property string base: "https://openmensa.org/api/v2/canteens/62/days"

    property bool ok: false
    property string date: ""  // ISO day of the menu shown, "" when none is open
    property var meals: []    // [{ name, price: "2,15" }]
    property real fetchedAt: 0

    function dayOf(d: date): string {
        return Qt.formatDate(d, "yyyy-MM-dd");
    }
    function get(u: string, done: var): void {
        const xhr = new XMLHttpRequest();
        xhr.onreadystatechange = () => {
            if (xhr.readyState !== XMLHttpRequest.DONE)
                return;
            let j = null;
            try {
                j = JSON.parse(xhr.responseText);
            } catch (e) {}
            done(Array.isArray(j) ? j : null);
        };
        xhr.open("GET", u);
        xhr.send();
    }

    function fetch(): void {
        const now = new Date(), today = dayOf(now);
        get(base, days => {
            if (!days) {
                root.ok = false;
                return;
            }
            const day = days.find(d => !d.closed && (d.date > today || (d.date === today && now.getHours() < 15)))?.date ?? "";
            if (!day) {
                root.ok = true;
                root.date = "";
                root.meals = [];
                root.fetchedAt = Date.now();
                return;
            }
            get(`${base}/${day}/meals`, list => {
                root.ok = list !== null;
                if (!list)
                    return;
                root.date = day;
                root.meals = ["Angebot 1", "Angebot 2", "Angebot 3", "Angebot 4"]
                    .map(cat => list.find(m => m.category === cat))
                    .filter(m => m)
                    .map(m => ({
                            name: m.name.split(",")[0].replace(/\s+/g, " ").trim(), // "Currywurst mit Sauce, Pommes": the dish, not its sides
                            price: typeof m.prices?.students === "number" ? m.prices.students.toFixed(2).replace(".", ",") : "–"
                        }));
                root.fetchedAt = Date.now();
            });
        });
    }

    readonly property bool wanted: Svc.State.open === "dash" && Net.online
    onWantedChanged: {
        // stale after an hour, or once 15:00 or midnight has moved the day to show
        const shown = new Date(fetchedAt);
        if (wanted && (!ok || Date.now() - fetchedAt > 3600 * 1000 || dayOf(shown) !== dayOf(new Date()) || (shown.getHours() < 15) !== (new Date().getHours() < 15)))
            fetch();
    }
}
