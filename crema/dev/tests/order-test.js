const fs = require("fs"), vm = require("vm");
const src = fs.readFileSync(__dirname + "/../../services/Club.js", "utf8").replace(/^\.pragma.*$/m, "").replace(/^\.import.*$/mg, "");
const ctx = {}; vm.createContext(ctx); vm.runInContext(src + "\nthis.orders=orders;this.orderOf=orderOf;", ctx);
const { orders, orderOf } = ctx, assert = require("assert");
assert.strictEqual(orders.length, 7);
let last = "", seen = {};
for (let d = new Date("2026-01-01T12:00"); d < new Date("2028-01-01"); d.setDate(d.getDate() + 1)) {
  const day = d.toISOString().slice(0, 10), o = orderOf(day, last);
  assert(o && o.id !== last, day); assert(!o.desc.includes("#")); seen[o.id] = (seen[o.id] || 0) + 1; last = o.id;
}
assert.strictEqual(Object.keys(seen).length, 7);
console.log("order ok", JSON.stringify(seen));
