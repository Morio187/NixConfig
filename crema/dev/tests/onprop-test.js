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
