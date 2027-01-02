package dev.crema.launcher

import android.content.Context
import android.graphics.Typeface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import kotlin.math.roundToInt
import org.json.JSONObject

// The laptop shell's looks (assets/looks.json, exported from crema/theme by android/tools/export.js): the house,
// the café themes and the 44 worlds, each with a latte (light) and an espresso (dark) palette and its world tokens.
class Palette(val c: Map<String, Color>) {
    operator fun get(key: String): Color = c[key] ?: Color.Magenta // a missing key shows, it never hides
    val surface get() = this["surface"]
    val raised get() = this["raised"]
    val sunken get() = this["sunken"]
    val ink get() = this["ink"]
    val inkSoft get() = this["inkSoft"]
    val inkFaint get() = this["inkFaint"]
    val accent get() = this["accent"]
    val accentInk get() = this["accentInk"]
    val accentSoft get() = this["accentSoft"]
    val glass get() = this["glass"]
}

class World(
    val round: Float, // corner radius scale: 1 is the house's, 0 square
    val border: Float,
    val caps: Boolean,
    val track: Float,
    displayOf: () -> FontFamily,
    uiOf: () -> FontFamily,
    val words: Map<String, Any>?,
    val sound: String,
    val props: Boolean, // a theme world (its own things, icons and words), not the house or a café palette
    val pip: String, // the page markers, as the bar's workspaces: "bean", "piece", "prop" or a shaped look's drawn kind (Pages.kt, Shaped.kt)
    val sign: String, // a café look's own sign in the cup's place on page 1's marker, "" for the cup (Shaped.kt)
    val pieces: List<androidx.compose.ui.graphics.Color>,
    val pips: List<List<Layer>>,
    val counter: List<Layer>, // page 1's marker: the world's counter prop
    val house: Boolean = false, // draws the house's own icons (HouseGlyphs.kt): the house and its café recolours
    val pen: String = "", // its icon pen in pens.json (Pens.kt): "house", "nib", "circuit", or a set the phone has no pen for
    val icons: Map<String, String> = emptyMap(), // the Material names a café theme swaps (Theme.icons)
    val pipNames: List<String> = emptyList(), // its props' names (Themes.js props.pip, props.counter): a pen draws them by name (Pages.kt)
    val counterName: String = "",
    val bevel: Boolean = false, // a lit top-left and a shaded bottom-right edge (Surface.kt)
    val trim: String = "", // "double": a second line inside a panel's edge (Surface.kt); the laptop's other trims the phone doesn't draw
    val tileLatte: Tile? = null, // its texture by day and by night (Surface.kt), null for none
    val tileEspresso: Tile? = null,
    val outline: String = "", // a look's panel outline: "arch", "tag", "shield", "bamboo", "inked", "pricked", "gable", "skew", "hull", "crt", "taped" or "notched" (Surface.kt lookShape, lookSurface)
    val button: String = "", // its buttons: "pill", "square", "bevel", "inked", "pricked", "gable", "skew", "hull", "crt", "taped" or "notched" (Surface.kt lookButton)
    val slider: String = "", // its sliders: "bamboo", "straw", or a shaped look's "bridge", "barrel", "strap", "funicular", "shutter", "bough", "river", "dial", "tanks", "strike", "roller", "stroke", "stairs", "hose", "gauge", "belt", "clump", "climb", "trail", "wick", "wires", "depth", "lasso", "radar", "boulevard", "march", "ivy", "pieces", "reeds", "pennants", "leap", "facetbar", "spit", "conduit", "footprints", "combo", "static", "pitline", "smear", "coils", "coalbed", "downpour", "embers", "updraft", "furrow", "lipstick", "starpath", "plait", "bunch", "bobber", "candles", "chop", "anchorchain", "smokerings", "corridor", "busroute", "segments", "stream", "thaw", "rolling", "maze", "delivery", "noodle", "fairylights", "healthbar", "bowdraw", "abacus", "eggtray", "compactor", "printout", "savanna", "meadhorn", "dusttrail", "threadpins", "hovertraffic", "waxswirl", "current", "condenser", "bathtag", "percolator", "improbability", "jet", "jukebox", "chain", "sledrun", "monorail", "firetracks", "helix", "pelletrow", "boostpads", "inlay", "roadsticks", "treadtrack", "racerail", "steppingstones", "chiptray", "lutestrings", "spineship", "gunbelt", "arcrod", "starlines", "hopcoins", "lightbridge", "ribbonwall", "wetsign", "portraits", "squares", "litfloor", "gutter", "wheatrow", "chalkline", "powder", "teatag", "milkcarton", "budstem", "pressure", "chives", "cuprow", "wormsand", "boards", "deal", "blueglass", "tape", "launch" (Surface.kt lookTrack)
    val switch: String = "", // a shaped look's toggle state as a shape: "plate", "float", "lid", "bell", "stamps", "bud", "coin", "vault", "door", "choice", "ink", "ring", "path", "gate", "valve", "hob", "ball", "crystal", "beacon", "lantern", "vent", "flare", "saloon", "lurk", "palm", "critter", "rollup", "tophat", "chime", "chest", "hood", "potion", "tentflap", "breaker", "ajar", "headband", "radio", "torch", "necktie", "chandelier", "furnace", "sluice", "woodpile", "windmill", "solarwing", "compact", "clawsail", "umbrella", "balloon", "fossil", "spellbook", "shaker", "chart", "kettle", "hilt", "spintop", "replicator", "trap", "throwaxe", "ninepin", "hotelkey", "breadoven", "lidbowl", "mirrorhouse", "cartslot", "claypot", "flowertile", "mailbox", "bootsprout", "shredder", "lionhead", "stein", "wristwatch", "desklamp", "cryotube", "bonsai", "clam", "cauldron", "bucket", "pie", "button", "helmet", "milkshake", "foldfan", "kingpiece", "housetown", "spraycan", "tumbler", "bamboospout", "holecard", "coinpurse", "redlens", "fieldgun", "knifeswitch", "snowman", "saxophone", "amp", "goggles", "balltop", "springpad", "hyperlever", "pblock", "pedestal", "discport", "sodabox", "bellpull", "spellscroll", "sprinkler", "manhole", "drawgate", "biscuitbox", "caddy", "sugarbowl", "icelolly", "lavshutter", "portafilter", "orderticket", "aptdoor", "waterflask", "gong", "slotlever", "scales", "handcuffs", "aviators" (Shaped.kt SwitchMark)
    val text: Float = 1f, // its body face's size factor, where that face's x-height is small (Themes.js text; LookText)
    figuresOf: () -> FontFamily = displayOf, // the flap clock's figures (FlapDigit.qml: Cinzel's looks keep the house's Besley)
    digitsOf: () -> FontFamily = displayOf, // its other numbers: a look whose display face is for titles only (Themes.js figures: "all") shows them in its ui face, bold
    headOf: () -> FontFamily = displayOf, // its titles under 20 sp, where the display face is hard to read small (Themes.js displayFrom)
    val second: List<Color> = emptyList(), // a second ink for the volume, by day and by night
) {
    // a look's faces load when it is first drawn, not all 56 at start (they cost a frame each on the main thread)
    val display: FontFamily by lazy(displayOf)
    val ui: FontFamily by lazy(uiOf)
    val figures: FontFamily by lazy(figuresOf)
    val digits: FontFamily by lazy(digitsOf)
    val head: FontFamily by lazy(headOf)
    fun word(key: String, plain: String): String = words?.get(key) as? String ?: plain
}

// a look whose body face has a small x-height (World.text) sets every sp that much larger (display sizes opt out: .base), through the system's own
// font scale, so its text matches the house's; never past what the largest system scale (2.0) gives the house. Home's
// root wears it, and each popup and dialog again, as they start over from the system's density; a second wrap keeps one
@Composable
fun LookText(look: Look, content: @Composable () -> Unit) {
    val d = LocalDensity.current
    CompositionLocalProvider(LocalDensity provides remember(d, look.world.text) { textScaled(d, look.world.text) }, content = content)
}

// a display size (look.world.display, the figures) LookText leaves alone: only the body face grows, as on the laptop
val TextUnit.base: TextUnit @Composable get() = (LocalDensity.current as? TextScaled)?.let { this / it.k } ?: this

private fun textScaled(d: Density, text: Float): Density {
    if (d is TextScaled) return d
    val k = minOf(text, 2f / d.fontScale).coerceAtLeast(1f)
    return if (k == 1f) d else TextScaled(d, k)
}

private class TextScaled(val base: Density, val k: Float) : Density by base {
    override val fontScale: Float get() = base.fontScale * k
    override fun TextUnit.toDp(): Dp = with(this@TextScaled.base) { (this@toDp * k).toDp() }
    override fun TextUnit.toPx(): Float = toDp().toPx()
    override fun TextUnit.roundToPx(): Int = toPx().roundToInt()
    override fun Dp.toSp(): TextUnit = with(this@TextScaled.base) { this@toSp.toSp() } / k
}

// a look's texture tile (crema/theme/textures, exported by tools/export.js): a w × h px grid of paths, each filled, or
// stroked when stroke is its width, in a colour that carries its own opacity
class TileLayer(val d: String, val color: Color, val stroke: Float, val evenOdd: Boolean)
class Tile(val w: Float, val h: Float, val layers: List<TileLayer>) {
    companion object {
        fun of(o: JSONObject?): Tile? = o?.let {
            val a = it.getJSONArray("layers")
            Tile(it.getDouble("w").toFloat(), it.getDouble("h").toFloat(), (0 until a.length()).map { i -> a.getJSONObject(i) }.map { l ->
                TileLayer(l.getString("d"), Looks.color(l.getString("color")), l.optDouble("stroke", 0.0).toFloat(), l.optBoolean("evenOdd")) })
        }
    }
}

class Look(val id: String, val name: String, val about: String, val latte: Palette, val espresso: Palette, val world: World,
           val seed: String = "", val style: String = "", val price: Long = 0, val aboutDe: String = "") { // price: beans in the club, 0 = not sold there // seed and style: the phone's own colours (SystemColors)
    fun palette(dark: Boolean) = if (dark) espresso else latte
    // the about line in the app's own language (Settings → Apps → crema → Language), German from the laptop's Themes.js
    fun about(ctx: Context) = if (aboutDe.isNotEmpty() && ctx.resources.configuration.locales[0].language == "de") aboutDe else about
}

object Looks {
    @Volatile internal var cache: List<Look>? = null // internal: a test starts it over

    // the app's context: the looks live for the process, and their fonts load lazily with what load() captured
    fun all(ctx: Context): List<Look> = cache ?: synchronized(this) { cache ?: load(ctx.applicationContext).also { cache = it } }
    fun byId(ctx: Context, id: String): Look = all(ctx).firstOrNull { it.id == id } ?: all(ctx).first()
    // the house look is always open; `owned` is Sync.looks
    fun locked(owned: Set<String>?, id: String) = owned != null && id.isNotEmpty() && id !in owned

    // #rrggbb or #aarrggbb, as Qt writes them
    internal fun color(hex: String): Color {
        val v = hex.removePrefix("#").toLong(16)
        return if (hex.length == 9) Color(v.toInt()) else Color((0xFF000000 or v).toInt())
    }

    private fun load(ctx: Context): List<Look> {
        val root = JSONObject(ctx.assets.open("looks.json").bufferedReader().use { it.readText() })
        val fontFiles = root.getJSONObject("fonts")
        val families = java.util.concurrent.ConcurrentHashMap<String, FontFamily>()
        var warned = false
        // files that hold every weight and start at a thin one (Nunito at 200, Shantell Sans at 300): asked for by number, as the laptop's font matching does
        val thin = setOf("Nunito", "Shantell Sans")
        fun face(name: String, weight: Int): Typeface = fontFiles.getString(name).let { file ->
            if (name in thin) Typeface.Builder(ctx.assets, file).setFontVariationSettings("'wght' $weight").build() ?: throw RuntimeException("not a font: $file")
            else Typeface.createFromAsset(ctx.assets, file).let { if (weight == 700) Typeface.create(it, Typeface.BOLD) else it }
        }
        // a font file missing from the APK (assets/fonts is generated, not committed) must never stop home: Serif, logged once
        fun family(name: String): FontFamily = families.getOrPut(name) {
            if (!fontFiles.has(name)) FontFamily.Serif
            else try { FontFamily(face(name, 400)) } catch (e: RuntimeException) {
                if (!warned) { warned = true; android.util.Log.e("crema", "font missing from the APK, Serif instead: ${fontFiles.getString(name)}", e) }
                FontFamily.Serif
            }
        }
        fun bold(name: String): FontFamily = families.getOrPut("$name bold") {
            if (!fontFiles.has(name)) FontFamily.Serif
            else try { FontFamily(face(name, 700)) } catch (e: RuntimeException) { FontFamily.Serif }
        }
        fun palette(o: JSONObject) = Palette(o.keys().asSequence().associateWith { color(o.getString(it)) })
        Markers.load(root.getJSONObject("markers"))
        val looks = root.getJSONArray("looks")
        return (0 until looks.length()).map { i ->
            val l = looks.getJSONObject(i)
            val w = l.getJSONObject("world")
            val ui = w.getString("ui"); val titles = w.optString("figures") == "all"
            val words = w.optJSONObject("words")?.let { o -> o.keys().asSequence().associateWith { o.get(it) } }
            Look(
                id = l.getString("id"),
                name = l.getString("name"),
                about = l.optString("about"),
                aboutDe = l.optString("aboutDe"),
                price = l.optLong("price"),
                latte = palette(l.getJSONObject("latte")),
                espresso = palette(l.getJSONObject("espresso")),
                seed = l.optJSONObject("system")?.optString("seed").orEmpty(),
                style = l.optJSONObject("system")?.optString("style").orEmpty(),
                world = World(
                    round = w.optDouble("round", 1.0).toFloat(),
                    border = w.optDouble("border", 1.0).toFloat().let { if (it == 0f) -1f else it }, // no edge at all: a border of 0 dp would still draw a hairline
                    caps = w.optBoolean("caps"),
                    track = w.optDouble("track", 0.0).toFloat(),
                    displayOf = w.getString("display").let { n -> { family(n) } },
                    uiOf = w.getString("ui").let { n -> { family(n) } },
                    words = words,
                    sound = w.optString("sound"),
                    props = !w.isNull("props"),
                    pip = w.optString("pip", "bean"),
                    sign = w.optString("sign"),
                    pieces = w.optJSONArray("pieces")?.let { a -> (0 until a.length()).map { color(a.getString(it)) } } ?: emptyList(),
                    pips = w.optJSONArray("pips")?.let { a -> (0 until a.length()).map { layers(a.getJSONArray(it)) } } ?: emptyList(),
                    counter = layers(w.optJSONArray("counter")),
                    house = w.optBoolean("house"),
                    pen = w.optString("pen"),
                    icons = w.optJSONObject("icons")?.let { o -> o.keys().asSequence().associateWith { o.getString(it) } } ?: emptyMap(),
                    pipNames = w.optJSONObject("props")?.optJSONArray("pip")?.let { a -> List(a.length()) { a.getString(it) } } ?: emptyList(),
                    counterName = w.optJSONObject("props")?.optString("counter").orEmpty(),
                    bevel = w.optBoolean("bevel"),
                    trim = w.optString("trim"),
                    tileLatte = Tile.of(w.optJSONObject("texture")?.optJSONObject("latte")),
                    tileEspresso = Tile.of(w.optJSONObject("texture")?.optJSONObject("espresso")),
                    outline = w.optString("outline"),
                    button = w.optString("button"),
                    slider = w.optString("slider"),
                    switch = w.optString("switch"),
                    text = w.optDouble("text", 1.0).toFloat(),
                    figuresOf = w.getString("display").let { n -> { if (titles) bold(ui) else family(if (n == "Cinzel") "Besley" else n) } },
                    digitsOf = { if (titles) bold(ui) else family(w.getString("display")) },
                    headOf = { if (w.optInt("displayFrom") > 0) bold(ui) else family(w.getString("display")) },
                    second = w.optJSONArray("second")?.let { a -> (0 until a.length()).map { color(a.getString(it)) } }.orEmpty(),
                ),
            )
        }
    }
}
