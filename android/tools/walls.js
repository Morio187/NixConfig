// Each look's phone wallpaper: its first laptop wallpaper (~/.config/crema/theme-walls.json) as a portrait still, the
// sharp picture across the middle over a blurred, dimmed fill of itself, then washed toward the look's accent with
// the laptop's own grade (crema/modules/desktop/Grade.js), once for latte and once for espresso. A video gives a
// full-size frame two seconds in; a scene or web wallpaper its preview (a gif a third of the way in, past a fade).
// Writes ~/.cache/crema/phone-walls/stills/<look>-<mode>.webp: the user's own downloads, never in the repo or the APK;
// tools/shots.sh (later the sync) puts them in the app's files folder on the phone.
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const crema = path.join(__dirname, "../../crema");
const WS = path.join(os.homedir(), ".local/share/Steam/steamapps/workshop/content/431960");
const env = Object.assign({}, process.env); delete env.LD_LIBRARY_PATH;
const run = (cmd, args) => execFileSync(cmd, args, { env, stdio: ["ignore", "pipe", "ignore"] }).toString();
const G = new Function(fs.readFileSync(path.join(crema, "modules/desktop/Grade.js"), "utf8").replace(/^\.pragma.*$/m, "") + ";return {alphaFor, steer, oklch, hueGap}")();
// a picture the user picked themselves (manifest kind "user") keeps its own colours: a wash in the accent itself, never
// steered to a new hue, at most 8 % and no more than 4° of hue on its mean, so the look's mood stays only faintly
function gentle(mean, tint) {
    const w = G.oklch(mean);
    for (let a = Math.min(0.08, G.alphaFor(mean, tint, 0.75)); a > 0.0001; a -= 0.005)
        if (w[1] < 0.02 || G.hueGap(G.oklch(mean.map((c, i) => c * (1 - a) + tint[i] * a))[2], w[2]) <= 4)
            return { alpha: Math.round(a * 1000) / 1000, wash: tint };
    return { alpha: 0, wash: tint };
}

module.exports = function walls(looks) {
    const map = JSON.parse(fs.readFileSync(path.join(os.homedir(), ".config/crema/theme-walls.json"), "utf8"));
    const out = path.join(os.homedir(), ".cache/crema/phone-walls/stills");
    fs.mkdirSync(out, { recursive: true });
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "crema-walls-"));
    const manifest = JSON.parse(fs.readFileSync(path.join(os.homedir(), ".cache/crema/phone-walls/manifest.json"), "utf8")); // phone-walls.py's
    let made = 0;
    for (const l of looks) {
        const key = l.id || "house";
        const cache = path.join(os.homedir(), ".cache/crema/phone-walls");
        const sharp = path.join(cache, `${key}.jpg`), loop = path.join(cache, `${key}.mp4`); // android/tools/phone-walls.py's
        const id = (map[key] ?? [])[0];
        const dir = id && path.join(WS, id);
        if (fs.existsSync(sharp)) { grade(l, key, sharp, fs.existsSync(loop) ? loop : null); made++; continue; }
        if (!dir || !fs.existsSync(dir)) continue;
        const project = JSON.parse(fs.readFileSync(path.join(dir, "project.json"), "utf8"));
        const src = path.join(tmp, "src.png");
        const video = (project.type ?? "").toLowerCase() === "video" && project.file && path.join(dir, project.file);
        if (video && fs.existsSync(video))
            run("ffmpeg", ["-y", "-loglevel", "error", "-ss", "2", "-i", video, "-frames:v", "1", src]);
        else {
            const p = fs.readdirSync(dir).find(f => f.startsWith("preview."));
            if (!p) continue;
            const frames = p.endsWith(".gif") ? Number(run("magick", ["identify", "-format", "%n\\n", path.join(dir, p)]).split("\n")[0]) : 1;
            run("magick", [`${path.join(dir, p)}[${Math.floor(frames / 3)}]`, "-background", "black", "-alpha", "remove", src]); // a transparent preview sits on black, not white
        }
        const base = path.join(tmp, "base.png");
        // the blurred fill, the sharp picture across the middle (a little above, where a phone's eye rests)
        run("magick", [src, "-resize", "1080x2400^", "-gravity", "center", "-extent", "1080x2400", "-blur", "0x40", "-modulate", "70",
            "(", src, "-resize", "1080x1400^", "-gravity", "center", "-extent", "1080x1400", ")", "-gravity", "center", "-geometry", "+0-140", "-composite", base]);
        grade(l, key, base, null);
        made++;
    }
    fs.rmSync(tmp, { recursive: true, force: true });
    return made;

    // the laptop's wash (Grade.js) for latte and espresso, baked into a still and, for a moving look, its loop
    function grade(l, key, still, video) {
        const mean = run("magick", [still, "-resize", "1x1!", "-format", "%[fx:r] %[fx:g] %[fx:b]", "info:"]).split(" ").map(Number);
        for (const mode of ["latte", "espresso"]) {
            const a = l[mode].accent.replace("#", "").slice(-6);
            const tint = [0, 2, 4].map(i => parseInt(a.slice(i, i + 2), 16) / 255);
            const { alpha, wash } = manifest[key]?.kind === "user" ? gentle(mean, tint) : { alpha: G.alphaFor(mean, tint, 0.75), wash: G.steer(mean, tint) };
            const hex = wash.map(c => Math.round(c * 255).toString(16).padStart(2, "0")).join("");
            run("magick", [still, "-fill", "#" + hex, "-colorize", `${(alpha * 100).toFixed(1)}%`, "-quality", "82", path.join(out, `${key}-${mode}.webp`)]);
            const dst = path.join(out, `${key}-${mode}.mp4`);
            if (video && (!fs.existsSync(dst) || fs.statSync(dst).mtimeMs < fs.statSync(video).mtimeMs))
                run("ffmpeg", ["-y", "-loglevel", "error", "-i", video, "-vf", `drawbox=c=0x${hex}@${alpha.toFixed(3)}:t=fill`,
                    "-c:v", "libx264", "-profile:v", "high", "-crf", "25", "-preset", "medium", "-an", "-movflags", "+faststart", dst]);
        }
    }
};
module.exports.gentle = gentle;
