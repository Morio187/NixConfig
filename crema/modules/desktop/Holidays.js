.pragma library

// Public holidays in Berlin and Brandenburg, the T-Display hub's table (tdisplay_hub/logic.h).
// shortcut: one-off holidays (Berlin 8 May 2020/2025) are not in the table, add them by hand
const rows = [ // month 0: Easter + `easter` days
    [1, 1, 0, true, true, "Neujahr"], [3, 8, 0, true, false, "Frauentag"],
    [0, 0, -2, true, true, "Karfreitag"], [0, 0, 0, false, true, "Ostersonntag"],
    [0, 0, 1, true, true, "Ostermontag"], [5, 1, 0, true, true, "Tag der Arbeit"],
    [0, 0, 39, true, true, "Himmelfahrt"], [0, 0, 49, false, true, "Pfingstsonntag"],
    [0, 0, 50, true, true, "Pfingstmontag"], [10, 3, 0, true, true, "Dt. Einheit"],
    [10, 31, 0, false, true, "Reformation"], [12, 25, 0, true, true, "1. Weihnachten"],
    [12, 26, 0, true, true, "2. Weihnachten"]
];

// Easter Sunday (anonymous Gregorian computus) as a local Date.
function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const n = h + l - 7 * m + 114;
    return new Date(y, Math.floor(n / 31) - 1, n % 31 + 1);
}

// The next `count` holidays from `today` on: [{ date, name, berlin, bb }], one entry per day.
function next(today, count) {
    const from = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const out = [];
    for (const y of [from.getFullYear(), from.getFullYear() + 1])
        for (const [mo, d, off, berlin, bb, name] of rows) {
            const date = mo ? new Date(y, mo - 1, d) : new Date(easter(y).getTime());
            if (!mo)
                date.setDate(date.getDate() + off);
            if (date >= from)
                out.push({ date, name, berlin, bb });
        }
    return out.sort((a, b) => a.date - b.date).slice(0, count);
}
