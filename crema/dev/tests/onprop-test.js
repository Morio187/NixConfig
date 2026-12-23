// No QML property may be named on + a capital (onBlock, onFace): beside a property of the plain name (block, face)
// QML takes it for that property's handler and it reads as its default, silently (AppFrame's ink was black in every
// world because of it). Without such a sibling it works, but one added later would break it, so none at all.
const fs = require("fs"), path = require("path"), a = require("assert");
const root = path.join(__dirname, "../..");
const bad = [];
for (const d of ["components", "modules", "services", "theme"])
    for (const f of fs.readdirSync(path.join(root, d), { recursive: true }))
        if (f.endsWith(".qml"))
            fs.readFileSync(path.join(root, d, f), "utf8").split("\n").forEach((l, i) => {
                if (/\bproperty\s+[\w<>.]+\s+on[A-Z]\w*\s*:?/.test(l)) bad.push(`${d}/${f}:${i + 1}: ${l.trim()}`);
            });
a.deepStrictEqual(bad, [], "properties named on + capital:\n" + bad.join("\n"));
console.log("onprop ok");

// Every member a QML file uses of a JS file it imports (`import "x.js" as X` … X.name) must be defined in that file:
// a missing one is a TypeError at run time in every place that draws it (Glyphs.ruleOf was called before it existed)
const missing = [];
const defs = new Map();
function defined(file) {
    if (!defs.has(file)) {
        const src = fs.readFileSync(file, "utf8");
        const names = new Set();
        for (const m of src.matchAll(/^(?:function\s+(\w+)|(?:var|const|let)\s+(.*))/gm))
            if (m[1]) names.add(m[1]); else for (const n of m[2].matchAll(/(?:^|,)\s*(\w+)\s*=/g)) names.add(n[1]); // const A = 1, B = 2
        defs.set(file, names);
    }
    return defs.get(file);
}
for (const d of ["components", "modules", "services", "theme"])
    for (const f of fs.readdirSync(path.join(root, d), { recursive: true })) {
        if (!f.endsWith(".qml")) continue;
        const file = path.join(root, d, f), src = fs.readFileSync(file, "utf8");
        const body = src.replace(/^import\s.*$/gm, ""); // the import lines name the file itself (Glyphs.js)
        for (const [, rel, alias] of src.matchAll(/^import\s+"([^"]+\.js)"\s+as\s+(\w+)/gm)) {
            const js = path.resolve(path.dirname(file), rel);
            if (!fs.existsSync(js)) { missing.push(`${d}/${f}: imports ${rel}, which isn't there`); continue; }
            const have = defined(js);
            for (const [, name] of body.matchAll(new RegExp(`\\b${alias}\\.(\\w+)`, "g")))
                if (name !== "js" && !have.has(name)) missing.push(`${d}/${f}: ${alias}.${name} is not defined in ${rel}`);
        }
    }
a.deepStrictEqual([...new Set(missing)], [], "JS members used but not defined:\n" + [...new Set(missing)].join("\n"));
console.log("js members ok");
