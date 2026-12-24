.pragma library

// What the launcher hands to qalc, and what it shows of the answer. qalc runs with German numbers, where "19.90" would
// read as 1990: a lone point is a decimal point here, and only "1.234"-style groups are thousands (as on the phone).
function number(s) {
    const m = /^[1-9]\d{0,2}([.,])\d{3}(?:\1\d{3})*(?:(?!\1)[.,]\d*)?$/.exec(s);
    const seps = s.replace(/\d/g, "").length;
    if (/^0\d/.test(s) || (!m && seps > 1))
        return null; // a phone number or a date
    return (m && (seps > 1 || m[1] === ".") ? s.split(m[1]).join("") : s).replace(".", ",");
}

// The expression for qalc, or "" when the text is neither a sum nor "<number> <unit> to|in <unit>".
function ask(term) {
    let s = term.trim();
    if (/^-?\d[\d.,]*\s*[^\s\d].*\s(to|in)\s+\S/i.test(s))
        s = s.replace(/\s+in\s+(\S+)$/i, " to $1");
    else {
        s = s.replace(/\s*=$/, "").replace(/%\s*of\s+/gi, "%*").replace(/[x×·]/gi, "*").replace(/÷/g, "/").replace(/−/g, "-");
        const sum = /^[\d.,\s()+\-*\/^%]+$/.test(s) && /[\d)%]\s*[+\-*\/^]\s*[\d(\-]/.test(s) && /[\d)%]$/.test(s);
        if (!sum || /\d\s+\d|[\d)%]\s*\(|[)%]\s*\d/.test(s))
            return "";
    }
    let ok = true;
    s = s.replace(/\d[\d.,]*/g, n => { const v = number(n); ok = ok && v !== null; return v; });
    return ok ? s : "";
}

// qalc's answer as a row's text, or "" when it is not a clean "number unit" (it could not read the question).
function answer(out) {
    const s = out.trim().replace(/_/g, " ").replace(/^−/, "-");
    return /^-?[\d.,\s]+\s?[^\s\d+×·]*$/.test(s) && !/^-?0,0+$/.test(s) ? s : "";
}
