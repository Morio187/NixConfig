package dev.crema.launcher

import android.content.Context
import android.graphics.Typeface
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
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
    val display: FontFamily,
    val ui: FontFamily,
    val words: Map<String, Any>?,
    val sound: String,
    val props: Boolean, // a theme world (its own things, icons and words), not the house or a café palette
) {
    fun word(key: String, plain: String): String = words?.get(key) as? String ?: plain
}

class Look(val id: String, val name: String, val about: String, val latte: Palette, val espresso: Palette, val world: World) {
    fun palette(dark: Boolean) = if (dark) espresso else latte
}

object Looks {
    @Volatile private var cache: List<Look>? = null

    fun all(ctx: Context): List<Look> = cache ?: synchronized(this) { cache ?: load(ctx).also { cache = it } }
    fun byId(ctx: Context, id: String): Look = all(ctx).firstOrNull { it.id == id } ?: all(ctx).first()

    // #rrggbb or #aarrggbb, as Qt writes them
    private fun color(hex: String): Color {
        val v = hex.removePrefix("#").toLong(16)
        return if (hex.length == 9) Color(v.toInt()) else Color((0xFF000000 or v).toInt())
    }

    private fun load(ctx: Context): List<Look> {
        val root = JSONObject(ctx.assets.open("looks.json").bufferedReader().use { it.readText() })
        val fontFiles = root.getJSONObject("fonts")
        val families = HashMap<String, FontFamily>()
        fun family(name: String): FontFamily = families.getOrPut(name) {
            if (!fontFiles.has(name)) FontFamily.Serif
            else FontFamily(Typeface.createFromAsset(ctx.assets, fontFiles.getString(name)))
        }
        fun palette(o: JSONObject) = Palette(o.keys().asSequence().associateWith { color(o.getString(it)) })
        val looks = root.getJSONArray("looks")
        return (0 until looks.length()).map { i ->
            val l = looks.getJSONObject(i)
            val w = l.getJSONObject("world")
            val words = w.optJSONObject("words")?.let { o -> o.keys().asSequence().associateWith { o.get(it) } }
            Look(
                id = l.getString("id"),
                name = l.getString("name"),
                about = l.optString("about"),
                latte = palette(l.getJSONObject("latte")),
                espresso = palette(l.getJSONObject("espresso")),
                world = World(
                    round = w.optDouble("round", 1.0).toFloat(),
                    border = w.optDouble("border", 1.0).toFloat(),
                    caps = w.optBoolean("caps"),
                    track = w.optDouble("track", 0.0).toFloat(),
                    display = family(w.getString("display")),
                    ui = family(w.getString("ui")),
                    words = words,
                    sound = w.optString("sound"),
                    props = !w.isNull("props"),
                ),
            )
        }
    }
}
