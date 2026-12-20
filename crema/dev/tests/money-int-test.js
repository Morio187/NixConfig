// Bean and XP amounts must not be QML ints: an int wraps negative past 2,147,483,647 and the save kept it that way
// (2026-12-20: the lifetime total had wrapped twice). A property or a function's parameter named after money or XP
// (bean, earn, jar, price, cost, owed, gain, xp, pay, spend, renown) may be int only with a "// int-ok: <reason>".
const fs = require("fs"), path = require("path"), a = require("assert");
const root = path.join(__dirname, "../..");
const money = /(bean|earn|jar|price|cost|owed|gain|xp|pay|spend|renown|wallet|tally)/i;
const bad = [];
for (const d of ["components", "modules", "services"])
    for (const f of fs.readdirSync(path.join(root, d), { recursive: true }))
        if (f.endsWith(".qml"))
            fs.readFileSync(path.join(root, d, f), "utf8").split("\n").forEach((l, i) => {
                if (l.includes("int-ok:")) return;
                const p = l.match(/\bproperty\s+int\s+(\w+)/);
                const fn = l.match(/\bfunction\s+(\w+)\s*\(([^)]*)\)/);
                if ((p && money.test(p[1])) || (fn && /:\s*int\b/.test(fn[2]) && (money.test(fn[1]) || fn[2].split(",").some(x => /:\s*int/.test(x) && money.test(x.split(":")[0])))))
                    bad.push(`${d}/${f}:${i + 1}: ${l.trim().slice(0, 100)}`);
            });
a.deepStrictEqual(bad, [], "money or XP held in an int (make it real, or add // int-ok: why):\n" + bad.join("\n"));
console.log("money-int ok");
