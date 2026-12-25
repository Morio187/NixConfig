// The phone's grade of a picture the user picked themselves (walls.js gentle): faint, and the picture keeps its hue.
// Run: node android/tools/walls-test.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { gentle } = createRequire(import.meta.url)("./walls.js");
const hex = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// OKLab hue of an sRGB 0..1 colour, as Grade.js works it out
const lin = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
function hue([r, g, b]) {
    [r, g, b] = [r, g, b].map(lin);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
        s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return (Math.atan2(0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s) * 180 / Math.PI + 360) % 360;
}
const gap = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const pictures = { desert: hex("d89c60"), sea: hex("2f6f9a"), forest: hex("3c6a35"), night: hex("1c1830"), neon: hex("c03ab0") };
const accents = ["e0457b", "3a6fd8", "4caf50", "f2b134", "8a5cc4", "202020", "ffffff"].map(hex);
for (const [name, mean] of Object.entries(pictures))
    for (const tint of accents) {
        const { alpha, wash } = gentle(mean, tint);
        assert.ok(alpha >= 0 && alpha <= 0.08, `${name}: ${alpha} is more than a faint wash`);
        assert.deepEqual(wash, tint, "the wash is the accent itself, never steered to a new hue");
        const mix = mean.map((c, i) => c * (1 - alpha) + wash[i] * alpha);
        assert.ok(gap(hue(mix), hue(mean)) <= 4, `${name} under ${tint}: its hue moves ${gap(hue(mix), hue(mean)).toFixed(1)}°`);
    }
assert.ok(gentle(pictures.desert, hex("e0457b")).alpha > 0, "a clashing accent still leaves a trace of the look's mood");
console.log("walls-test: ok");
