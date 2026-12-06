// bean jar rule: 10% of the beans that sat all week, floored, capped at 300
const fs = require("fs");
const src = fs.readFileSync(__dirname + "/../../services/Club.js", "utf8").replace(".pragma library", "");
const C = new Function(src + "; return { jarPay, jarCap };")();
const eq = (a, b) => { if (a !== b) throw new Error(`${a} !== ${b}`); };
eq(C.jarPay(0), 0); eq(C.jarPay(9), 0); eq(C.jarPay(100), 10); eq(C.jarPay(1015), 101);
eq(C.jarPay(3000), 300); eq(C.jarPay(99999), 300); eq(C.jarPay(-50), 0);
console.log("jar ok");
