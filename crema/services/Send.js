.pragma library
// Text sent between the laptop and the phone, inside the sealed sync state (send.json, crema/sync/laptop.mjs). Four fields,
// each written by one side only, so two writes at once never lose a text:
//   fromLaptop, fromPhone   what a side has sent and the other has not taken yet: [{ t: <ms, always rising>, text }]
//   gotPhone, gotLaptop     the t of the newest text that side has taken; its sender then drops all up to it
// The phone's twin is SendText.kt.
var LONGEST = 4000, MOST = 10;

// what is still to be taken: well-formed, newer than `got`, oldest first (a list from QML is no Array)
function waiting(list, got) {
    return Array.from(list ?? []).filter(x => x && typeof x.text === "string" && typeof x.t === "number" && x.t > (got || 0))
        .sort((a, b) => a.t - b.t);
}
// the list with one more text, or why not: "empty", "long", "full"
function add(list, got, text, now) {
    const w = waiting(list, got);
    if (text.trim() === "") return "empty";
    if (text.length > LONGEST) return "long";
    if (w.length >= MOST) return "full";
    return [...w, { t: Math.max(now, (got || 0) + 1, w.length ? w[w.length - 1].t + 1 : 0), text }];
}
// the first web address in a text, http and https only, without the sentence's own full stop; "" for none
function link(text) {
    return (/\bhttps?:\/\/[^\s<>"]+/i.exec(text)?.[0] ?? "").replace(/[.,;:!?)\]}']+$/, "");
}
// as itself in a ticket, which reads markup
function plain(text) {
    return text.slice(0, LONGEST).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
}
