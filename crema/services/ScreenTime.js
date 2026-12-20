.pragma library

// Screen time's sums (ScreenTime.qml keeps the state), kept apart so they can be tested.
// days: { "YYYY-MM-DD": { app class: seconds } }, local dates.

function key(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// secs may be negative (idle time taken back); an app never goes under 0.
function add(days, d, app, secs) {
    const k = key(d);
    const day = days[k] ?? (days[k] = {});
    day[app] = Math.max(0, Math.round(((day[app] ?? 0) + secs) * 10) / 10);
    return days;
}

// What the file held, kept only where it has the shape above: a hand-edited or odd file can't stop the counting.
function clean(d) {
    const out = {};
    if (d && typeof d === "object" && !Array.isArray(d))
        for (const [k, day] of Object.entries(d))
            if (/^\d{4}-\d\d-\d\d$/.test(k) && day && typeof day === "object" && !Array.isArray(day))
                for (const [app, s] of Object.entries(day))
                    if (Number.isFinite(s) && s >= 0)
                        (out[k] = out[k] ?? {})[app] = s;
    return out;
}

// Today and the keep - 1 days before it stay.
function prune(days, today, keep) {
    const from = key(new Date(today.getFullYear(), today.getMonth(), today.getDate() - keep + 1));
    for (const k of Object.keys(days))
        if (k < from)
            delete days[k];
    return days;
}

function total(day) {
    return Object.values(day ?? {}).reduce((a, b) => a + b, 0);
}

// The last seven days, oldest first, today last.
function week(days, today) {
    const out = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
        out.push({ d, secs: total(days[key(d)]) });
    }
    return out;
}

// The apps of one day or of several, longest first: [{ app, secs }].
function top(list, n) {
    const sum = {};
    for (const day of list)
        for (const [app, s] of Object.entries(day ?? {}))
            sum[app] = (sum[app] ?? 0) + s;
    return Object.entries(sum).filter(e => e[1] >= 60).sort((a, b) => b[1] - a[1]).slice(0, n).map(([app, secs]) => ({ app, secs }));
}

// "3 h 05", "42 min", "under a minute"
function span(secs) {
    const m = Math.floor(secs / 60);
    return m < 1 ? "under a minute" : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}
