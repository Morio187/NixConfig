// The cat and club code the phone runs (assets/cat.js), as one string: export.js writes it, tins-test.mjs runs it.
// The cat's moves and skins run on the phone as they are: CatMoves.js and Skins.js, each wrapped in its own scope
// that hands back its top-level names (M and S, as CafeCat.qml sees them), plus the bridge the app calls.
const fs = require("fs"), path = require("path");
const crema = path.join(__dirname, "../../crema");
function wrap(file, name) {
    const src = fs.readFileSync(path.join(crema, file), "utf8").replace(/^\.pragma.*$/m, "");
    const names = [...src.matchAll(/^(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]);
    return `var ${name} = (function () {\n${src}\nreturn { ${names.join(", ")} };\n})();\n`;
}
// a holiday tin's price stands only in Club.qml: read there, so the phone can't ask another one
const holidayTin = /holidayPrice: (\d+) - boost\.holiday/.exec(fs.readFileSync(path.join(crema, "services/Club.qml"), "utf8"));
if (!holidayTin) throw new Error("services/Club.qml: holidayPrice reads differently now, see android/tools/bundle.js");
// the café themes for sale (theme/Themes.js list): only what a purchase needs, not the worlds' drawings
const looks = new Function(fs.readFileSync(path.join(crema, "theme/Themes.js"), "utf8").replace(/^\.(pragma|import).*$/gm, "") + "; return list;")()
    .map(t => ({ id: t.id, name: t.name, about: t.about ?? "", price: t.price, renown: t.renown ?? 0 }));
// the café club's rules (services/Club.js, as C), the counter's (services/Counter.js, as K), the cat's gifts (services/Gifts.js, as G) and the sync's merge
// (crema/sync/merge.js, the laptop's own), as Merge
// the toys' full drawings and their moves (modules/bar/ToyArt.js), as A
module.exports = wrap("modules/bar/CatMoves.js", "M") + wrap("modules/bar/Skins.js", "S") + wrap("modules/bar/ToyArt.js", "A") + wrap("services/Club.js", "C") + wrap("services/Gifts.js", "G") + wrap("services/Counter.js", "K")
    + wrap("sync/merge.js", "Merge") + `var HOLIDAY_TIN = ${holidayTin[1]};\nvar LOOKS = ${JSON.stringify(looks)};\n` + fs.readFileSync(path.join(__dirname, "cat-bridge.js"), "utf8");
