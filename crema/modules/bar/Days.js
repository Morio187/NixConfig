.pragma library

// The clock's hover line (Bar.qml): the ISO week (Monday first; week 1 holds the year's first Thursday) and the
// day of the year, of a local date.
function weekOf(d) {
    const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3 - (d.getDay() + 6) % 7); // that week's Thursday
    return Math.floor((dayOfYear(t) - 1) / 7) + 1;
}
function dayOfYear(d) {
    return Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(d.getFullYear(), 0, 1)) / 864e5) + 1;
}
// a battery's time left (seconds) the short way: "45 min", "2 h 10"; "" while it is not known, or over a day
// (UPower guesses days when barely anything draws)
function timeLeft(s) {
    const m = Math.round(s / 60);
    return !(m > 0) || m > 1440 ? "" : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}
