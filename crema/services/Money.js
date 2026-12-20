.pragma library

// Bean counts were QML ints until 2026-12-20 and wrapped past 2,147,483,647 (the lifetime total did, twice). A count
// is never below 0, and earned is never under the day log's sum (days holds plain numbers, which never wrapped), so
// each gets 2^32 back until it is neither, at most three turns (more wraps are not plausible). Returns the fixed
// { beans, earned, fixed }; an unreadable log (a string, NaN) only fixes negatives.
var WRAP = 4294967296;
function repair(beans, earned, days) {
    var logged = 0, k;
    for (k in days || {})
        logged += Number(days[k]) || 0;
    var b = Number(beans) || 0, e = Number(earned) || 0, fixed = false, i;
    for (i = 0; i < 3 && b < 0; i++) { b += WRAP; fixed = true; }
    for (i = 0; i < 3 && (e < 0 || (isFinite(logged) && e + 1e6 < logged)); i++) { e += WRAP; fixed = true; }
    return { beans: b, earned: e, fixed: fixed };
}
