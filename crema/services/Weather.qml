pragma Singleton

import QtQuick
import Quickshell

// Berlin's weather from Open-Meteo, every 30 minutes. The owner chose this: only these
// coordinates go out, nothing about the machine or its user. Offline, `ok` is false.
Singleton {
    id: root

    readonly property string url: "https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41"
        + "&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code,is_day&forecast_hours=7"
        + "&timezone=Europe%2FBerlin"

    property bool ok: false
    property real temp: 0
    property int code: 0 // WMO weather code
    property bool day: true
    property var hours: [] // the next six hours: { hour, temp, kind, day }

    readonly property string kind: kindOf(code)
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
            let c = null, h = null;
            try {
                const j = JSON.parse(xhr.responseText);
                c = j.current;
                h = j.hourly;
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
            root.hours = (h?.time ?? []).slice(1, 7).map((t, i) => ({
                        hour: t.slice(11, 13),
                        temp: h.temperature_2m[i + 1],
                        kind: root.kindOf(h.weather_code[i + 1]),
                        day: h.is_day[i + 1] === 1
                    }));
        };
        xhr.open("GET", url);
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
