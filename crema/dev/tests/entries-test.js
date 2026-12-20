// A property bound to DesktopEntries.byId()/heuristicLookup() must also read DesktopEntries.applications: the lookups
// do not notify, so after the desktop files reload the binding keeps destroyed entries (no name, no icon).
const fs = require("fs"), path = require("path"), a = require("assert");
const root = path.join(__dirname, "../..");
const bad = [];
for (const d of ["components", "modules", "services"])
    for (const f of fs.readdirSync(path.join(root, d), { recursive: true }))
        if (f.endsWith(".qml"))
            fs.readFileSync(path.join(root, d, f), "utf8").split("\n").forEach((l, i) => {
                if (/^\s*(readonly\s+)?property\s+\S+\s+\w+\s*:.*DesktopEntries\.(byId|heuristicLookup)\(/.test(l) && !/DesktopEntries\.applications/.test(l))
                    bad.push(`${d}/${f}:${i + 1}`);
            });
a.deepStrictEqual(bad, [], "bound desktop-entry lookups that miss a reload:\n" + bad.join("\n"));
console.log("entries ok");
