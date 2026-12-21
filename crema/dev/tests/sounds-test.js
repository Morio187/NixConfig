// Every theme world has a sound family, and every family has its file for each sound it takes over.
const fs = require("fs"), path = require("path"), a = require("assert");
const root = path.join(__dirname, "../..");
const T = new Function(fs.readFileSync(path.join(root, "theme/Themes.js"), "utf8").replace(/^\.(pragma|import).*$/gm, "") + "; return { worlds, worldOf, soundFamilies, familySounds };")();
const all = Object.values(T.soundFamilies).flat();
a.strictEqual(new Set(all).size, all.length, "a world in two families");
for (const id of Object.keys(T.worlds))
    a.ok(T.worldOf(id).sound, `${id}: no sound family`);
a.strictEqual(T.worldOf("").sound, "", "the house plays its own");
for (const f of Object.keys(T.soundFamilies))
    for (const n of T.familySounds)
        a.ok(fs.existsSync(path.join(root, `assets/sounds/${f}/${n}.wav`)), `${f}/${n}.wav missing`);
for (const n of [...T.familySounds, "purr", "meow", "chirp", "login", "goodbye"])
    a.ok(fs.existsSync(path.join(root, `assets/sounds/${n}.wav`)), `${n}.wav missing`);
console.log("sounds ok:", Object.keys(T.soundFamilies).length, "families,", all.length, "worlds");
