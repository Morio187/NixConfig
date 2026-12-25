// The phone's geometry fixtures (android/app/src/test/resources/geometry.json, which CatGeometry.kt's unit test reads)
// must be what android/tools/export.js would write now: a JS change without a re-export fails here, before Gradle.
// Run: node crema/dev/tests/geometry-test.js
const fs = require("fs"), path = require("path");
const tools = path.join(__dirname, "../../../android/tools");
const now = JSON.stringify(require(path.join(tools, "geometry.js"))(require(path.join(tools, "bundle.js"))));
const kept = fs.readFileSync(path.join(tools, "../app/src/test/resources/geometry.json"), "utf8");
if (now !== kept) {
    const a = JSON.parse(kept), b = JSON.parse(now), keys = Object.keys(b).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
    console.error(`FAIL geometry.json is stale (${keys.join(", ")} differ): cd android; nix develop path:. -c node tools/export.js`);
    process.exit(1);
}
console.log("geometry-test: geometry.json matches export.js");
