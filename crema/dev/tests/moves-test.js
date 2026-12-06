const fs = require("fs");
const M = new Function(fs.readFileSync(__dirname + "/../../modules/bar/CatMoves.js", "utf8").replace(".pragma library", "") + ";return {check,extra,props,rest,moves,big,propLayers}")();
const S = new Function(fs.readFileSync(__dirname + "/../../modules/bar/Skins.js", "utf8").replace(".pragma library", "") + ";return {list,look}")();
const bad = M.check();
console.log("check:", bad.length ? bad : "ok", "| extra", Object.keys(M.extra).length, "| props", Object.keys(M.props).length);
const missing = new Set();
S.list.forEach(s => S.look(s.id).moves.forEach(n => { if (!M.extra[n]) missing.add(n); }));
S.list.forEach(s => { const k = S.look(s.id).fx.spark; if (k && !M.props[k]) missing.add("spark " + k); });
console.log("missing:", [...missing]);
const unused = Object.keys(M.extra).filter(n => !S.list.some(s => (s.moves ?? []).includes(n)));
console.log("unused extra:", unused);
// props stay on screen: y >= 1 (screen top) after scale
let high = [];
for (const m of Object.values(M.extra)) {
  const steps = typeof m.s === "function" ? m.s(300, {}) : m.s;
  steps.forEach(s => { for (const p of ["p1", "p2"]) if (s[p + "y"] !== undefined && s[p + "y"] < 2) high.push(m.n + " " + p + "y " + s[p + "y"]); if (s.by < -3.1) high.push(m.n + " by " + s.by); });
}
console.log("too high:", high);
