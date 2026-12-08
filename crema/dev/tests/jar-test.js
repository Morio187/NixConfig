// bean jar rule: 1% a day of the beans that sat since yesterday, floored, capped at 30
const fs = require("fs");
const src = fs.readFileSync(__dirname + "/../../services/Club.js", "utf8").replace(".pragma library", "");
const C = new Function(src + "; return { jarPay, jarCap };")();
const eq = (a, b) => { if (a !== b) throw new Error(`${a} !== ${b}`); };
eq(C.jarPay(0), 0); eq(C.jarPay(99), 0); eq(C.jarPay(100), 1); eq(C.jarPay(1015), 10);
eq(C.jarPay(3000), 30); eq(C.jarPay(99999), 30); eq(C.jarPay(-50), 0);
console.log("jar ok");
