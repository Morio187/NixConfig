pragma Singleton

import QtQuick
import Quickshell

// Berlin's weather from Open-Meteo, and DWD warnings from Bright Sky, every 30 minutes. The owner chose
// this: only these coordinates go out, nothing about the machine or its user. Offline, `ok` is false.
Singleton {
    id: root

    readonly property string url: "https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41"
        + "&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code,is_day&forecast_hours=13"
        + "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&forecast_days=6&timezone=Europe%2FBerlin"

    property bool ok: false
    property real temp: 0
    property int code: 0 // WMO weather code
    property bool day: true
    property var hours: [] // the next six hours: { hour, temp, kind, day }
    property var twelve: [] // the same for the next twelve
    property var days: []   // the next five days: { day ("Sat"), hi, lo, kind }
    property real hi: 0
    property real lo: 0
    property string sunrise: "" // "07:58"
    property string sunset: ""
    property string rain: ""    // "Rain from 16:00", "Snow soon", or "" when dry for 12 h or already wet

    // the worst DWD warning in force or coming: "Frost", level 1 (minor) to 4 (extreme); 0 = none
    property string alert: ""
    property int alertLevel: 0
    property date alertFrom
    property date alertUntil

    readonly property string kind: kindOf(code)
    // when it last read wet: the cat's place hangs a rainbow in its window for an hour after
    property real wetAt: 0
    onKindChanged: if (["drizzle", "rain", "storm"].includes(kind)) wetAt = Date.now()
    function kindOf(code: int): string {
        return code === 0 ? "clear"
            : code <= 2 ? "partly"
            : code === 3 ? "cloudy"
            : code <= 48 ? "fog"
            : code <= 57 ? "drizzle"
            : code <= 67 || (code >= 80 && code <= 82) ? "rain"
            : code <= 86 ? "snow"
            : "storm";
    }
    readonly property string label: ({
            0: "Clear", 1: "Mostly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Fog",
            51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 56: "Freezing drizzle", 57: "Freezing drizzle",
            61: "Light rain", 63: "Rain", 65: "Heavy rain", 66: "Freezing rain", 67: "Freezing rain",
            71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains",
            80: "Showers", 81: "Showers", 82: "Heavy showers", 85: "Snow showers", 86: "Snow showers",
            95: "Thunderstorm", 96: "Thunderstorm, hail", 99: "Thunderstorm, hail"
        })[code] ?? "Weather"

    function fetch(): void {
        const xhr = new XMLHttpRequest();
        xhr.onreadystatechange = () => {
            if (xhr.readyState !== XMLHttpRequest.DONE)
                return;
            let c = null, h = null, d = null;
            try {
                const j = JSON.parse(xhr.responseText);
                c = j.current;
                h = j.hourly;
                d = j.daily;
            } catch (e) {} // offline or a broken reply: not ok, retry below
            root.ok = typeof c?.temperature_2m === "number" && typeof c?.weather_code === "number";
            if (!root.ok) {
                retry.start();
                return;
            }
            root.temp = c.temperature_2m;
            root.code = c.weather_code;
            root.day = c.is_day === 1;
            // the first hourly row is the hour already under way
            root.twelve = (h?.time ?? []).slice(1, 13).map((t, i) => ({
                        hour: t.slice(11, 13),
                        temp: h.temperature_2m[i + 1],
                        code: h.weather_code[i + 1],
                        kind: root.kindOf(h.weather_code[i + 1]),
                        day: h.is_day[i + 1] === 1
                    }));
            root.hours = root.twelve.slice(0, 6);
            const wet = root.twelve.find(x => x.code >= 51);
            const what = wet && ((wet.code >= 71 && wet.code <= 77) || wet.code === 85 || wet.code === 86) ? "Snow" : "Rain";
            root.rain = c.weather_code >= 51 || !wet ? "" : wet === root.twelve[0] ? what + " soon" : `${what} from ${wet.hour}:00`;
            root.hi = d?.temperature_2m_max?.[0] ?? c.temperature_2m;
            root.lo = d?.temperature_2m_min?.[0] ?? c.temperature_2m;
            root.sunrise = d?.sunrise?.[0]?.slice(11, 16) ?? "";
            root.sunset = d?.sunset?.[0]?.slice(11, 16) ?? "";
            root.days = (d?.time ?? []).slice(1, 6).map((t, i) => ({
                        day: Qt.formatDate(new Date(t + "T12:00"), "ddd"),
                        hi: d.temperature_2m_max[i + 1],
                        lo: d.temperature_2m_min[i + 1],
                        kind: root.kindOf(d.weather_code[i + 1])
                    }));
        };
        xhr.open("GET", url);
        xhr.send();
        fetchAlerts();
    }

    function fetchAlerts(): void {
        const xhr = new XMLHttpRequest();
        xhr.onreadystatechange = () => {
            if (xhr.readyState !== XMLHttpRequest.DONE)
                return;
            let list = null;
            try {
                list = JSON.parse(xhr.responseText).alerts;
            } catch (e) {} // a failure just leaves the warning as it was
            if (!Array.isArray(list))
                return;
            const rank = s => ["minor", "moderate", "severe", "extreme"].indexOf(s) + 1;
            const worst = list.reduce((w, a) => rank(a.severity) > rank(w?.severity) ? a : w, null); // a tie keeps the first
            root.alertLevel = worst ? rank(worst.severity) : 0;
            root.alert = worst ? worst.event_en.charAt(0).toUpperCase() + worst.event_en.slice(1) : "";
            if (worst) {
                root.alertFrom = new Date(worst.onset);
                root.alertUntil = new Date(worst.expires);
            }
        };
        xhr.open("GET", "https://api.brightsky.dev/alerts?lat=52.52&lon=13.41");
        xhr.send();
    }

    Timer {
        interval: 30 * 60 * 1000
        running: true
        repeat: true
        triggeredOnStart: true
        onTriggered: root.fetch()
    }
    // Offline at login or a failed call: try again sooner than the half hour.
    Timer {
        id: retry
        interval: 5 * 60 * 1000
        onTriggered: root.fetch()
    }
}
