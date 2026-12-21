.pragma library

// The Alt+Tab rail's window tags in a theme world's own form (Themes.js props.rail), as SVG paths in a w × h box that
// hangs under the rail; the icon and title sit in its top-left, clear of every edge. The house hangs a café order
// ticket with a torn zigzag foot.
//   ticket    the café's order ticket, torn zigzag foot (the house)
//   cartridge a game cartridge: chamfered shoulders, the connector narrower at its foot
//   panel     a HUD panel with two opposite corners cut
//   card      a case file: a folder tab on its top edge
//   scroll    a scroll, rolled top and bottom
//   polaroid  a square-cornered instant photo
//   plank     a driftwood plank with wavy sides
//   tag       a luggage tag: clipped top corners and an eyelet
//   arch      an arched top: a tombstone, a door
function f(n) { return Math.round(n * 10) / 10; }
function path(kind, w, h) {
    switch (kind) {
    case "cartridge":
        return `M1 9 L9 1 H${f(w - 9)} L${f(w - 1)} 9 V${f(h - 14)} H${f(w - 12)} V${f(h - 1)} H12 V${f(h - 14)} H1 Z`;
    case "panel":
        return `M12 1 H${f(w - 1)} V${f(h - 12)} L${f(w - 12)} ${f(h - 1)} H1 V12 Z`;
    case "card": {
        const a = f(w * 0.08), b = f(w * 0.42);
        return `M1 11 H${a} L${f(a + 8)} 1 H${b} L${f(b + 8)} 11 H${f(w - 1)} V${f(h - 1)} H1 Z`;
    }
    case "scroll":
        return `M1 12 Q1 1 12 1 H${f(w - 12)} Q${f(w - 1)} 1 ${f(w - 1)} 12 V${f(h - 12)} Q${f(w - 1)} ${f(h - 1)} ${f(w - 12)} ${f(h - 1)} H12 Q1 ${f(h - 1)} 1 ${f(h - 12)} Z`;
    case "polaroid":
        return `M1 1 H${f(w - 1)} V${f(h - 1)} H1 Z`;
    case "plank":
        return `M5 1 H${f(w - 5)} Q${f(w - 1)} ${f(h * 0.25)} ${f(w - 4)} ${f(h * 0.5)} Q${f(w - 7)} ${f(h * 0.75)} ${f(w - 4)} ${f(h - 1)} H4 Q7 ${f(h * 0.75)} 4 ${f(h * 0.5)} Q1 ${f(h * 0.25)} 5 1 Z`;
    case "tag": {
        const c = f(w / 2);
        return `M10 1 H${f(w - 10)} L${f(w - 1)} 10 V${f(h - 1)} H1 V10 Z M${f(c + 3)} 7 A3 3 0 1 0 ${f(c - 3)} 7 A3 3 0 1 0 ${f(c + 3)} 7 Z`;
    }
    case "arch":
        return `M1 ${f(h - 1)} V30 A${f(w / 2 - 1)} 29 0 0 1 ${f(w - 1)} 30 V${f(h - 1)} Z`;
    default: { // the café's order ticket
        const n = Math.round(w / 12), t = (w - 2) / n;
        let p = `M1 0 H${f(w - 1)} V${f(h - 5)}`;
        for (let i = 1; i <= n; i++)
            p += ` L${f(w - 1 - (i - 0.5) * t)} ${f(h - 1)} L${f(w - 1 - i * t)} ${f(h - 5)}`;
        return p + " Z";
    }
    }
}
