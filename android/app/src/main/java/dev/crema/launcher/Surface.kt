package dev.crema.launcher

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Canvas
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.ClipOp
import androidx.compose.ui.graphics.ImageShader
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.PaintingStyle
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.ShaderBrush
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.TileMode
import androidx.compose.ui.graphics.addOutline
import androidx.compose.ui.graphics.drawOutline
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

// A look's panel beyond its colour, as the laptop's Glass.qml: its texture tiled over the panel (Texture.qml), a second
// line inside the edge for trim "double" (Trim.qml), a lit top-left and a shaded bottom-right edge for a bevel (Bevel.qml),
// a tag's eyelet and a bamboo frame's nodes (Outline.qml, Nodes.qml), an inked panel's ink line and hard drop and a pricked
// one's dashed line, a hull plate's rivets and a taped one's tape (Outline.qml); its outline (lookShape), buttons and sliders.
// Each tile is drawn once per look, mode and density into a small bitmap and repeated by a shader: nothing per frame.
private val tiles = ConcurrentHashMap<Pair<Tile, Float>, ImageBitmap>()

private fun bitmapOf(t: Tile, density: Float): ImageBitmap = tiles.getOrPut(t to density) {
    val w = max(1, (t.w * density).roundToInt()); val h = max(1, (t.h * density).roundToInt())
    ImageBitmap(w, h).also { b ->
        val c = Canvas(b)
        c.scale(w / t.w, h / t.h)
        for (l in t.layers) {
            val path = PathParser().parsePathString(l.d).toPath().apply { fillType = if (l.evenOdd) PathFillType.EvenOdd else PathFillType.NonZero }
            c.drawPath(path, Paint().apply {
                color = l.color
                if (l.stroke > 0f) { style = PaintingStyle.Stroke; strokeWidth = l.stroke; strokeCap = StrokeCap.Round }
            })
        }
    }
}

// on a panel already filled with p's glass or raised colour (put it after background), before its border and padding
fun Modifier.lookSurface(look: Look, p: Palette, shape: Shape, texture: Boolean = true, plain: Boolean = false): Modifier {
    val w = look.world
    val dark = p === look.espresso
    val tile = if (!texture) null else if (dark) w.tileEspresso else w.tileLatte
    if (tile == null && w.trim != "double" && !w.bevel && w.outline !in listOf("tag", "bamboo", "inked", "pricked", "hull", "taped") && w.outline !in shapedOutlines) return this
    return drawWithCache {
        val clip = Path().apply { addOutline(shape.createOutline(size, layoutDirection, this@drawWithCache)) }
        val brush = tile?.let { ShaderBrush(ImageShader(bitmapOf(it, density), TileMode.Repeated, TileMode.Repeated)) }
        val edge = w.border.dp.toPx()
        val tall = size.height >= 60.dp.toPx()
        // Trim.qml's double: inset by the edge and 2, a line the edge less one (one at least), in brass (a notched
        // frame's only on a tall panel, as Outline.qml's)
        val inset = edge + 2.dp.toPx()
        val inner = if (w.trim == "double" && (tall || w.outline != "notched") && size.width > 2 * inset && size.height > 2 * inset)
            shape.createOutline(Size(size.width - 2 * inset, size.height - 2 * inset), layoutDirection, this) else null
        val line = max(1.dp.toPx(), edge - 1.dp.toPx())
        // Bevel.qml: an edge the border less one, lit white, shaded black by night and in the ink by day
        val bevel = max(1.dp.toPx(), edge - 1.dp.toPx())
        val lit = if (dark) Color(0x38FFFFFF) else Color(0xD0FFFFFF)
        val shade = if (dark) Color(0x70000000) else p.ink.copy(alpha = 0.22f)
        // Outline.qml's eyelet: a brass ring on the tag's end (a tall panel's top, a short one's left), the hole through it
        val eye = if (w.outline == "tag") (if (tall) Offset(size.width / 2, edge / 2) else Offset(edge / 2, size.height / 2)) else null
        val ring = p["brass"].copy(alpha = 1f)
        // Nodes.qml: across the edge every 44 dp or so, along the top and the foot (and the sides of a tall panel)
        val box = size // inside buildList, size is the list's
        val nodes = if (w.outline != "bamboo") emptyList() else buildList {
            val e = edge + 4.dp.toPx(); val out = -2.dp.toPx()
            val nx = max(1, (box.width / 44.dp.toPx()).roundToInt()); val sx = box.width / (nx + 1)
            for (k in 1..nx) { add(Triple(Offset(k * sx, out), true, e)); add(Triple(Offset(k * sx + sx * 0.3f, box.height - e - out), true, e)) }
            if (tall) {
                val ny = max(1, (box.height / 44.dp.toPx()).roundToInt()); val sy = box.height / (ny + 1)
                for (k in 1..ny) { add(Triple(Offset(out, k * sy), false, e)); add(Triple(Offset(box.width - e - out, k * sy + sy * 0.3f), false, e)) }
            }
        }
        // Outline.qml's inked: the edge in the ink, a hard drop 3 dp below and right, outside the panel only (black by night)
        val inked = w.outline == "inked"
        val drop = if (inked) Path().apply { addOutline(shape.createOutline(size, layoutDirection, this@drawWithCache)); translate(Offset(3.dp.toPx(), 3.dp.toPx())) } else null
        val dropColor = if (dark) Color.Black else p.ink
        // its pricked: a dashed line in the ink at 0.6, inside the edge by the edge and 3
        val prickIn = edge + 3.dp.toPx()
        val pricked = if (w.outline == "pricked" && size.width > 2 * prickIn && size.height > 2 * prickIn)
            shape.createOutline(Size(size.width - 2 * prickIn, size.height - 2 * prickIn), layoutDirection, this) else null
        val dash = Stroke(1.5.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(3.dp.toPx(), 3.dp.toPx())))
        val node = 3.dp.toPx(); val nodeLight = 1.dp.toPx()
        val nodeDark = p.ink.copy(alpha = 0.7f); val nodeLit = p["foam"].copy(alpha = 0.7f)
        // its hull: a rivet in each chamfered corner of a tall plate, in brass; its taped: the tape, over the edge
        val rivet = 8.5.dp.toPx()
        val rivets = if (w.outline == "hull" && tall) listOf(Offset(rivet, rivet), Offset(size.width - rivet, rivet),
            Offset(rivet, size.height - rivet), Offset(size.width - rivet, size.height - rivet)) else emptyList()
        val tape = if (w.outline == "taped") tapePath(size.width, size.height, this) else null
        val parts = if (w.outline in partedOutlines && !(plain && w.outline in bareTiles)) parts(if (shape === shapes[quietForm(w.outline)]) quietForm(w.outline) else w.outline, size, p, this) else null
        val marks = if (w.outline in shapedOutlines) shapedMarks(w.outline, size, tall, p, edge, this, plain) else null
        onDrawWithContent {
            marks?.invoke(this)
            parts?.let { clipPath(clip, ClipOp.Difference) { it.first(this) } }
            drop?.let { clipPath(clip, ClipOp.Difference) { drawPath(it, dropColor) } }
            pricked?.let { translate(prickIn, prickIn) { drawOutline(it, p.ink.copy(alpha = 0.6f), style = dash) } }
            clipPath(clip) {
                brush?.let { drawRect(it) }
                if (w.bevel) {
                    drawRect(lit, size = Size(size.width, bevel))
                    drawRect(lit, size = Size(bevel, size.height))
                    drawRect(shade, Offset(0f, size.height - bevel), Size(size.width, bevel))
                    drawRect(shade, Offset(size.width - bevel, 0f), Size(bevel, size.height))
                }
            }
            if (inked) drawPath(clip, p.ink, style = Stroke(edge))
            inner?.let { translate(inset, inset) { drawOutline(it, p["brass"], style = Stroke(line)) } }
            eye?.let { drawCircle(p.sunken, 4.dp.toPx(), it); drawCircle(ring, 4.dp.toPx(), it, style = Stroke(2.dp.toPx())) }
            for ((o, across, e) in nodes) {
                drawRect(nodeDark, o, if (across) Size(node, e) else Size(e, node))
                drawRect(nodeLit, if (across) o + Offset(node, 0f) else o + Offset(0f, node), if (across) Size(nodeLight, e) else Size(e, nodeLight))
            }
            for (r in rivets) drawCircle(p["brass"], 1.5.dp.toPx(), r)
            if (w.outline in fiveOutlines) parts?.second?.invoke(this)
            drawContent()
            tape?.let { drawPath(it, tapeColor(dark)) }
            if (w.outline !in fiveOutlines) parts?.second?.invoke(this)
        }
    }
}

// home's glass panels (the glance, page 1's row) and the app plates: an inked look's line and hard drop, as on the dock
// and Today's cards; a shaped look's marks (lookMarks); no texture, and nothing for the other looks
fun Modifier.lookInk(look: Look, p: Palette, shape: Shape, plain: Boolean = false): Modifier = if (look.world.outline == "inked") lookSurface(look, p, shape, texture = false) else lookMarks(look, p, shape, plain)

// a shaped look's outline and marks where the other looks keep their rounded box: home's glance and greeting, page 1's
// apps, the control centre (homeShape, lookMarks)
fun homeShape(look: Look, radius: Dp, apps: Boolean = false): Shape = if (look.world.outline in shapedOutlines) lookShape(look, radius, apps) else RoundedCornerShape(radius)
// an app tile's: no knobs, ice or iron round so small a thing, so no room kept for them
private val bareTiles = setOf("knobs", "shards", "ironwork", "airlock", "dome", "falsefront", "carton", "ledges", "ruin", "jigsaw", "noren", "sailcloth", "rooftile", "command", "hide", "hatchway", "crooked", "mat", "peeling", "timbered", "impasto", "tracery", "grate", "girder", "quoins", "turf", "habitat", "vanity", "outrigger", "collar", "clapboard", "awning", "banner", "copperpot", "raft", "rounddoor", "blastdoor", "leafroof", "elbow", "ooze", "longhouse", "lane", "hedge", "shutters", "steamer", "tendrils", "handheld", "tablet", "lattice", "greenhouse", "scrapcube", "clipboard", "prowrock", "pelt", "shelf", "cabinet", "tube", "bumper", "coral", "flaskneck", "curvedeaves", "redcurtain", "towelrail", "wings", "chromeband", "artdeco", "ropedart", "chips", "camper", "lightbar", "carrier", "clothboard", "hexcoast", "spikeplate", "sawtooth", "cleancut", "tuckedcards", "noticeboard", "paddedribs", "adobe", "coilmast", "frostcurl", "coolingtowers", "clockgable", "cablefence", "warptunnel", "quarterpipe", "cockpit", "pipe", "wallarm", "lightwall", "fireladder", "banister", "foldmap", "airduct", "kerb", "drums", "cornerflag", "papergrid", "saucer", "gingham", "sprigs", "rosette", "steelpass", "sofa", "dune")
fun tileShape(look: Look, radius: Dp): Shape = if (look.world.outline in setOf("knobs", "ironwork", "dome", "falsefront", "carton", "ruin", "jigsaw", "noren", "sailcloth", "rooftile", "command", "hide", "hatchway", "crooked", "mat", "peeling", "timbered", "impasto", "tracery", "grate", "girder", "quoins", "turf", "habitat", "vanity", "outrigger", "collar", "clapboard", "awning", "banner", "copperpot", "raft", "rounddoor", "blastdoor", "leafroof", "elbow", "ooze", "longhouse", "lane", "hedge", "shutters", "steamer", "tendrils", "handheld", "tablet", "lattice", "greenhouse", "scrapcube", "clipboard", "prowrock", "pelt", "shelf", "cabinet", "tube", "bumper", "coral", "flaskneck", "curvedeaves", "redcurtain", "towelrail", "wings", "chromeband", "artdeco", "ropedart", "chips", "camper", "lightbar", "carrier", "clothboard", "hexcoast", "spikeplate", "sawtooth", "cleancut", "tuckedcards", "noticeboard", "paddedribs", "adobe", "coilmast", "frostcurl", "coolingtowers", "clockgable", "cablefence", "warptunnel", "quarterpipe", "cockpit", "pipe", "wallarm", "lightwall", "fireladder", "banister", "foldmap", "airduct", "kerb", "drums", "cornerflag", "papergrid", "saucer", "gingham", "sprigs", "rosette", "steelpass", "sofa", "dune")) RoundedCornerShape(radius) else homeShape(look, radius, apps = look.world.outline == "bunker")
fun Modifier.lookMarks(look: Look, p: Palette, shape: Shape, plain: Boolean = false): Modifier = if (look.world.outline in shapedOutlines) lookSurface(look, p, shape, texture = false, plain = plain) else this

// Outline.qml's taped: a strip of tape across the top-right and the bottom-left corner, from 9 to 22 dp in from the
// corner along both edges (4 to 12 on a short panel); kept inside the panel here, where the laptop's runs past the edge
internal fun tapePath(w: Float, h: Float, density: Density): Path = with(density) {
    val tall = tallForm(h / density.density, density)
    val a = (if (tall) 9.dp else 4.dp).toPx(); val b = (if (tall) 22.dp else 12.dp).toPx()
    Path().apply {
        moveTo(w - a, 0f); lineTo(w - b, 0f); lineTo(w, b); lineTo(w, a); close()
        moveTo(0f, h - a); lineTo(0f, h - b); lineTo(b, h); lineTo(a, h); close()
    }
}

// the tape's colour: masking tape, a little see-through
internal fun tapeColor(dark: Boolean): Color = if (dark) Color(0.78f, 0.72f, 0.56f, 0.8f) else Color(0.88f, 0.8f, 0.54f, 0.85f)

// the shaped looks' outlines (Themes.js worlds): their silhouette in OutlineShape (a suitcase keeps the rounded box),
// their marks in shapedMarks
internal val shapedOutlines = setOf("stepped", "waterline", "suitcase", "box", "dossier", "ogee", "pillars", "cog", "pauldron", "pixel", "splat", "brushed", "block", "picket", "fan", "ticket", "knobs", "shards", "cabin", "ironwork", "airlock", "dome", "falsefront", "carton", "ledges", "bunker", "ruin", "jigsaw", "noren", "sailcloth", "rooftile", "command", "hide", "hatchway", "crooked", "mat", "peeling", "timbered", "impasto", "tracery", "grate", "girder", "quoins", "turf", "habitat", "vanity", "outrigger", "collar", "clapboard", "awning", "banner", "copperpot", "raft", "rounddoor", "blastdoor", "leafroof", "elbow", "ooze", "longhouse", "lane", "hedge", "shutters", "steamer", "tendrils", "handheld", "tablet", "lattice", "greenhouse", "scrapcube", "clipboard", "prowrock", "pelt", "shelf", "cabinet", "tube", "bumper", "coral", "flaskneck", "curvedeaves", "redcurtain", "towelrail", "wings", "chromeband", "artdeco", "ropedart", "chips", "camper", "lightbar", "carrier", "clothboard", "hexcoast", "spikeplate", "sawtooth", "cleancut", "tuckedcards", "noticeboard", "paddedribs", "adobe", "coilmast", "frostcurl", "coolingtowers", "clockgable", "cablefence", "warptunnel", "quarterpipe", "cockpit", "pipe", "wallarm", "lightwall", "fireladder", "banister", "foldmap", "airduct", "kerb", "drums", "cornerflag", "papergrid", "saucer", "gingham", "sprigs", "rosette", "steelpass", "sofa", "dune")
// groups four to nine: parts of these stand behind the panel and over its edge, outside its silhouette (partsFour, partsFive, partsSix, partsSeven, partsEight, partsNine)
internal val partedOutlines = setOf("ticket", "knobs", "shards", "cabin", "ironwork", "airlock", "dome", "falsefront", "carton", "ledges", "ruin", "jigsaw", "noren", "sailcloth", "rooftile", "command", "hide", "hatchway", "crooked", "mat", "peeling", "timbered", "impasto", "tracery", "grate", "girder", "quoins", "turf", "habitat", "vanity", "outrigger", "collar", "clapboard", "awning", "banner", "copperpot", "raft", "rounddoor", "blastdoor", "leafroof", "elbow", "ooze", "longhouse", "lane", "hedge", "shutters", "steamer", "tendrils", "handheld", "tablet", "lattice", "greenhouse", "scrapcube", "clipboard", "prowrock", "pelt", "shelf", "cabinet", "tube", "bumper", "coral", "flaskneck", "curvedeaves", "redcurtain", "towelrail", "wings", "chromeband", "artdeco", "ropedart", "chips", "camper", "lightbar", "carrier", "clothboard", "hexcoast", "spikeplate", "sawtooth", "cleancut", "tuckedcards", "noticeboard", "paddedribs", "adobe", "coilmast", "frostcurl", "coolingtowers", "clockgable", "cablefence", "warptunnel", "quarterpipe", "cockpit", "pipe", "wallarm", "lightwall", "fireladder", "banister", "foldmap", "airduct", "kerb", "drums", "cornerflag", "papergrid", "saucer", "gingham", "sprigs", "rosette", "steelpass", "sofa", "dune")
// groups five and six, drawn on the panel itself, under its words
private val fiveOutlines = setOf("airlock", "dome", "falsefront", "carton", "ledges", "ledge", "ruin", "jigsaw", "noren", "sailcloth")
private val sevenOutlines = setOf("rooftile", "command", "hide", "hatchway", "crooked")
private val eightOutlines = setOf("mat", "peeling", "timbered", "impasto", "tracery")
private val nineOutlines = setOf("grate", "girder", "quoins", "turf", "habitat")
private val olderOutlines = setOf("vanity", "outrigger", "collar", "clapboard", "awning", "banner", "copperpot", "raft", "rounddoor", "blastdoor", "leafroof", "elbow", "ooze", "longhouse", "lane", "hedge", "shutters", "steamer", "tendrils", "handheld", "tablet", "lattice", "greenhouse", "scrapcube", "clipboard", "prowrock", "pelt", "shelf", "cabinet", "tube", "bumper", "coral", "flaskneck", "curvedeaves", "redcurtain", "towelrail", "wings", "chromeband", "artdeco", "ropedart", "chips", "camper", "lightbar", "carrier", "clothboard", "hexcoast", "spikeplate", "sawtooth", "cleancut", "tuckedcards", "noticeboard", "paddedribs", "adobe", "coilmast", "frostcurl", "coolingtowers", "clockgable", "cablefence", "warptunnel", "quarterpipe", "cockpit", "pipe", "wallarm", "lightwall", "fireladder", "banister", "foldmap", "airduct", "kerb", "drums", "cornerflag", "papergrid", "saucer", "gingham", "sprigs", "rosette", "steelpass", "sofa", "dune")
// of these, a button's own that stand out past its face
private val proudButtons = setOf("falsefront", "ruin", "noren", "sailcloth")
// an outline's form round a panel of app tiles
private fun quietForm(o: String) = when (o) { "ledges" -> "ledge"; "bunker", "ruin", "jigsaw", "noren", "sailcloth", "hide", "crooked", "peeling", "grate", "girder", "quoins", "turf", "habitat", "vanity", "outrigger", "collar", "clapboard", "awning", "banner", "copperpot", "raft", "rounddoor", "blastdoor", "leafroof", "elbow", "ooze", "longhouse", "lane", "hedge", "shutters", "steamer", "tendrils", "handheld", "tablet", "lattice", "greenhouse", "scrapcube", "clipboard", "prowrock", "pelt", "shelf", "cabinet", "tube", "bumper", "coral", "flaskneck", "curvedeaves", "redcurtain", "towelrail", "wings", "chromeband", "artdeco", "ropedart", "chips", "camper", "lightbar", "carrier", "clothboard", "hexcoast", "spikeplate", "sawtooth", "cleancut", "tuckedcards", "noticeboard", "paddedribs", "adobe", "coilmast", "frostcurl", "coolingtowers", "clockgable", "cablefence", "warptunnel", "quarterpipe", "cockpit", "pipe", "wallarm", "lightwall", "fireladder", "banister", "foldmap", "airduct", "kerb", "drums", "cornerflag", "papergrid", "saucer", "gingham", "sprigs", "rosette", "steelpass", "sofa", "dune" -> "$o-apps"; else -> o }

// Outline.qml's marks of the shaped looks, under the content: the hull band under its wave (14 dp, 6 on a short panel),
// the suitcase's straps and buckles (tall) and its handle standing up above the top, the box's string and bow (tall),
// the dossier's folded corner and its staple. Made once per size; the lambda draws them.
// plain: a small toggle's or an app tile's, the silhouette only (the dossier keeps its folded corner): the detail is the
// panels', cards' and the dock's
internal fun shapedMarks(kind: String, size: Size, tall: Boolean, p: Palette, edge: Float, d: Density, plain: Boolean = false): DrawScope.() -> Unit = with(d) {
    val w = size.width; val h = size.height
    val faint = p.ink.copy(alpha = 0.16f); val strap = p.ink.copy(alpha = 0.1f); val mid = p.ink.copy(alpha = 0.5f); val dark = p.ink.copy(alpha = 0.75f)
    when (kind) {
        "waterline" -> { // the band along the leaning hull's foot, its top a wave
            if (plain) return@with {}
            val top = h - (if (tall) 14.dp else 6.dp).toPx(); val a = (if (tall) 4.dp else 2.5.dp).toPx(); val step = 16.dp.toPx()
            val k = (if (tall) 14.dp else 6.dp).toPx().coerceAtMost(h / 2); val lean = (if (tall) 8.dp else 3.dp).toPx()
            val side = lean * top / max(1f, h - k); val x0 = side; val x1 = w - side
            val band = Path().apply {
                moveTo(x0, top); var x = x0
                while (x < x1) { quadraticTo(min(x + step / 4, x1), top - a, min(x + step / 2, x1), top); quadraticTo(min(x + step * 3 / 4, x1), top + a, min(x + step, x1), top); x += step }
                lineTo(w - lean, h - k); quadraticTo(w - lean, h, w - lean - k, h); lineTo(lean + k, h); quadraticTo(lean, h, lean, h - k); close()
            }
            val line = Stroke(1.5.dp.toPx())
            return@with { drawPath(band, faint); drawPath(band, mid, style = line) }
        }
        "suitcase" -> { // the handle standing up from the top; on a tall panel the straps only where they wrap the top and the foot
            if (plain) return@with {}
            val hw = (if (tall) 30.dp else 12.dp).toPx(); val up = (if (tall) 12.dp else 6.dp).toPx(); val c = w / 2; val r = 4.dp.toPx()
            val handle = Path().apply { moveTo(c - hw, 0f); lineTo(c - hw, -up + r); quadraticTo(c - hw, -up, c - hw + r, -up)
                lineTo(c + hw - r, -up); quadraticTo(c + hw, -up, c + hw, -up + r); lineTo(c + hw, 0f) }
            val ring = Stroke(edge + 1.dp.toPx(), cap = StrokeCap.Round)
            // the handle in the ink round a brass core, so it shows on light ground and on the dimmed home behind a dialog
            val grip = Stroke(edge + 3.dp.toPx(), cap = StrokeCap.Round)
            val xs = if (tall) listOf(w / 4, w * 3 / 4) else emptyList()
            val half = 5.dp.toPx(); val b = 6.dp.toPx(); val piece = 12.dp.toPx()
            return@with {
                for (x in xs) {
                    drawRect(strap, Offset(x - half, 0f), Size(2 * half, piece)); drawRect(strap, Offset(x - half, h - piece), Size(2 * half, piece))
                    drawRect(p["brass"], Offset(x - b, 3.dp.toPx()), Size(2 * b, 8.dp.toPx()), style = ring)
                }
                drawPath(handle, dark, style = grip); drawPath(handle, p["brass"], style = ring)
            }
        }
        "box" -> { // the string only where it wraps the edges (never behind the content), the bow tied on the lid's top edge
            if (!tall || plain) return@with {}
            val lid = min(30.dp.toPx(), (h * 0.2f).roundToInt().toFloat()); val o = 6.dp.toPx(); val cx = w / 2; val my = (lid + h) / 2
            val u = 1.dp.toPx()
            val piece = 10.dp.toPx()
            val string = Path().apply { moveTo(cx, 0f); lineTo(cx, piece); moveTo(cx, h - piece); lineTo(cx, h)
                moveTo(o, my); lineTo(o + piece, my); moveTo(w - o - piece, my); lineTo(w - o, my) }
            val bow = Path().apply {
                moveTo(cx, 0f); cubicTo(cx - 10 * u, -12 * u, cx - 22 * u, -6 * u, cx - 18 * u, 0f); cubicTo(cx - 15 * u, 5 * u, cx - 6 * u, 3 * u, cx, 0f)
                cubicTo(cx + 10 * u, -12 * u, cx + 22 * u, -6 * u, cx + 18 * u, 0f); cubicTo(cx + 15 * u, 5 * u, cx + 6 * u, 3 * u, cx, 0f)
                moveTo(cx, 0f); lineTo(cx - 7 * u, 12 * u); moveTo(cx, 0f); lineTo(cx + 7 * u, 12 * u)
            }
            val line = Stroke(1.5.dp.toPx()); val tie = Stroke(2.dp.toPx(), cap = StrokeCap.Round)
            return@with { drawPath(string, strap, style = line); drawPath(bow, dark, style = tie); drawCircle(dark, 4 * u, Offset(cx, 0f)) }
        }
        "dossier" -> { // the folded corner with its shadow, the staple
            val ear = (if (tall) 32.dp else 14.dp).toPx(); val t = (if (tall) 3.dp else 2.dp).toPx()
            val fold = Path().apply { moveTo(w - ear, 0f); lineTo(w - ear, ear); lineTo(w, ear); close() }
            val shadow = Path().apply { moveTo(w - ear - t, 0f); lineTo(w - ear, 0f); lineTo(w - ear, ear); lineTo(w, ear); lineTo(w, ear + t); lineTo(w - ear - t, ear + t); close() }
            val a = (if (tall) 10.dp else 5.dp).toPx(); val b = (if (tall) 24.dp else 13.dp).toPx()
            val y0 = (if (tall) 16.dp else 9.dp).toPx(); val y1 = (if (tall) 9.dp else 5.dp).toPx()
            val staple = (if (tall) 2.5.dp else 2.dp).toPx(); val line = Stroke(edge)
            return@with {
                drawPath(shadow, p.ink.copy(alpha = 0.3f)); drawPath(fold, p.sunken); drawPath(fold, mid, style = line)
                if (!plain) drawLine(dark, Offset(a, y0), Offset(b, y1), staple, cap = StrokeCap.Round)
            }
        }
        "ogee" -> { // roots curling out of a tall panel's lower corners
            if (!tall || plain) return@with {}
            val u = 1.dp.toPx(); val line = Stroke(edge)
            val roots = Path().apply { for ((x, s) in listOf(0f to u, w to -u)) for (r in listOf(30f, 18f)) { moveTo(x, h - r * u); quadraticTo(x + 3 * s, h - r / 4 * u, x + r * s, h) } }
            return@with { drawPath(roots, mid, style = line) }
        }
        "pillars" -> { // a flute down each shaft, clear of the content
            if (!tall || plain) return@with {}
            val u = 1.dp.toPx()
            return@with { for (x in listOf(8.5f * u, w - 8.5f * u)) drawLine(faint, Offset(x, 14 * u), Offset(x, h - 14 * u), edge) }
        }
        "pauldron" -> { // the seam under each shoulder
            if (!tall || plain) return@with {}
            val u = 1.dp.toPx(); val line = Stroke(edge)
            val seam = Path().apply { moveTo(7 * u, 34 * u); lineTo(26 * u, 34 * u); lineTo(30 * u, 30 * u); moveTo(w - 7 * u, 34 * u); lineTo(w - 26 * u, 34 * u); lineTo(w - 30 * u, 30 * u) }
            return@with { drawPath(seam, mid, style = line) }
        }
        "pixel" -> { // the second rule inside the border
            if (!tall || plain) return@with {}
            val i = edge + 2.5.dp.toPx(); val line = Stroke(1.dp.toPx()); val rule = pixelPath(w, h, i, this)
            return@with { drawPath(rule, p["brass"], style = line) }
        }
        "brushed" -> { // one heavy stroke along the top and down the left, dry where it ends
            val u = 1.dp.toPx(); val stroke = dpPath(brushStroke(w / u, h / u, tall), u)
            return@with { drawPath(stroke, p.ink) }
        }
        "block" -> { // the slab's lit top and shaded right side
            val s = (if (tall) 9.dp else 5.dp).toPx()
            val top = Path().apply { moveTo(0f, s); lineTo(s, 0f); lineTo(w, 0f); lineTo(w - s, s); close() }
            val side = Path().apply { moveTo(w - s, s); lineTo(w, 0f); lineTo(w, h - s); lineTo(w - s, h); close() }
            return@with { drawPath(top, p["accentSoft"]); drawPath(side, p.accent) }
        }
        "picket" -> { // grass at the foot of a tall panel's ends
            if (!tall || plain) return@with {}
            val u = 1.dp.toPx(); val line = Stroke(edge)
            val grass = Path().apply { for ((x, s) in listOf(0f to u, w to -u)) for ((a, b, c) in listOf(Triple(4f, 1f, 14f), Triple(7f, 9f, 17f), Triple(11f, 16f, 10f))) {
                moveTo(x + a * s, h); quadraticTo(x + (a + (b - a) * 0.3f) * s, h - c * 0.65f * u, x + b * s, h - c * u) } }
            return@with { drawPath(grass, p["brass"], style = line) }
        }
        "fan" -> { // a brass shell in each upper corner, its ribs cut in; two more upright lines inside a tall panel's sides
            val u = 1.dp.toPx(); val r = shellSize(h / u, tall); val shells = dpPath(shells(w / u, r), u); val rib = Stroke((if (tall) 1.2f else 0.9f) * u)
            val ribs = Path().apply { for ((x, s) in listOf(0f to u, w to -u)) for (g in listOf(15, 30, 45, 60, 75)) { val a = Math.toRadians(g.toDouble())
                moveTo(x + r * s, r * u); lineTo(x + (r - (r - 1) * kotlin.math.cos(a).toFloat()) * s, (r - (r - 1) * kotlin.math.sin(a).toFloat()) * u) } }
            val line = p["brass"]
            return@with { drawPath(shells, line); drawPath(ribs, p.surface.copy(alpha = 1f), style = rib)
                if (tall && !plain) for (x in listOf(4 * u, 7 * u, w - 4 * u, w - 7 * u)) drawLine(line, Offset(x, (r + 1) * u), Offset(x, h), u) }
        }
        else -> return@with {}
    }
}

// group three's outlines (Outline.qml), as path strings in dp: a wet edge of paint with two round drips below its foot, a
// plain sheet for the brush stroke, a slab with its top and right side, pointed fence tips, the upper corners scalloped
// like a shell; null for every other kind
internal fun groupThree(kind: String, w: Float, h: Float, tall: Boolean, turn: Int): String? = when (kind) {
    "splat" -> paint(w, h, tall, turn)
    "brushed" -> "M0 0H${w}V${h}H0Z"
    "block" -> { val s = if (tall) 9 else 5; "M0 ${s}L$s 0H${w}V${h - s}L${w - s} ${h}H0Z" }
    "picket" -> { val rise = if (tall) 13f else 7f; val n = max(3, (w / (if (tall) 26 else 15)).roundToInt()); val c = w / n; val g = if (tall) 2.5f else 1.5f; val y = rise * 0.55f
        buildString { append("M0 ${h}V$rise")
            for (k in 0 until n) { val a = k * c + (if (k > 0) g else 0f); val b = (k + 1) * c - (if (k < n - 1) g else 0f)
                if (k > 0) append("H$a"); append("V${y}L${(a + b) / 2} 0L$b ${y}V$rise") }
            append("V${h}Z") } }
    "fan" -> { val r = shellSize(h, tall); val q = 0.3f * r
        fun x(n: Int) = r - r * kotlin.math.cos(n * Math.PI / 6).toFloat()
        fun y(n: Int) = r - r * kotlin.math.sin(n * Math.PI / 6).toFloat()
        "M0 ${h}V$r" + (1..3).joinToString("") { "A$q $q 0 0 1 ${x(it)} ${y(it)}" } + "H${w - r}" + (2 downTo 0).joinToString("") { "A$q $q 0 0 1 ${w - x(it)} ${y(it)}" } + "V${h}Z" }
    else -> null
}
// group four's outlines (Outline.qml), as path strings in dp: an order slip under a rail, its foot torn; a rounded box set in
// from the knobs round it; a sheet with two corners cut for the ice; a hut's wall between roof and floor; a plate under its
// railing. null for every other kind
internal fun groupFour(kind: String, w: Float, h: Float, tall: Boolean): String? { val o = standFour(kind, tall); return when (kind) {
    "ticket" -> { val z = if (tall) 5 else 3; val n = max(4, ((w - 2 * o) / (if (tall) 11 else 8)).roundToInt()); val s = (w - 2 * o) / n
        "M$o ${beamFour(tall) / 2}H${w - o}V${h - z}" + (n - 1 downTo 0).joinToString("") { "L${o + (it + 0.5f) * s} ${h}L${o + it * s} ${h - z}" } + "Z" }
    "knobs" -> { val q = if (tall) 12 else 7
        "M${o + q} ${o}H${w - o - q}A$q $q 0 0 1 ${w - o} ${o + q}V${h - o - q}A$q $q 0 0 1 ${w - o - q} ${h - o}H${o + q}A$q $q 0 0 1 $o ${h - o - q}V${o + q}A$q $q 0 0 1 ${o + q} ${o}Z" }
    "shards" -> { val c = if (tall) 18 else 9; "M0 0H${w - c}L$w ${c}V${h}H${c}L0 ${h - c}Z" }
    "cabin" -> "M$o ${beamFour(tall) / 2}H${w - o}V${h - legsFour(tall)}H${o}Z"
    "ironwork" -> "M0 ${riseFour(tall)}H${w}V${h}H0Z"
    else -> null
} }
private fun standFour(kind: String, tall: Boolean) = when (kind) { "knobs" -> if (tall) 7f else 3.5f; "cabin" -> if (tall) 7f else 3f; "ticket" -> if (tall) 5f else 2f; else -> 0f }
private fun beamFour(tall: Boolean) = if (tall) 8f else 4f
private fun legsFour(tall: Boolean) = if (tall) 13f else 6f
private fun riseFour(tall: Boolean) = if (tall) 9f else 8f
private fun disc(x: Float, y: Float, r: Float) = "M${x - r} ${y}a$r $r 0 1 0 ${2 * r} 0a$r $r 0 1 0 ${-2 * r} 0Z"

// what stands behind the panel (Outline.qml's behind): the knobs side by side, each side its colour; the ice's lit and shaded facets
private fun behindFour(kind: String, w: Float, h: Float, tall: Boolean, n: Int): String = when (kind) {
    "knobs" -> { val s = standFour(kind, tall); val len = if (n % 2 != 0) h else w; val m = max(2, ((len - 4 * s) / (if (tall) 38 else 23)).roundToInt())
        (0 until m).joinToString("") { k -> val at = 2 * s + (len - 4 * s) * (k + 0.5f) / m; val r = (if ((k + n) % 2 != 0) 1f else 0.7f) * (s + (if (tall) 3 else 2))
            when (n) { 0 -> disc(at, s, r); 1 -> disc(w - s, at, r); 2 -> disc(at, h - s, r); else -> disc(s, at, r) } } }
    "shards" -> if (n > 1) "" else { val u = if (tall) 1f else 0.5f
        fun ice(x: Float, y: Float, deg: Float, l: Float, b: Float): String { val a = Math.toRadians(deg.toDouble()); val c = kotlin.math.cos(a).toFloat(); val q = kotlin.math.sin(a).toFloat(); val g = if (n == 1) b else -b
            fun at(f: Float, e: Float) = "${x + c * f - q * e} ${y + q * f + c * e}"
            return "M${at(0f, 0f)}L${at(0f, g * 0.7f)}L${at(l * 0.66f, g)}L${at(l, 0f)}Z" }
        fun from(x: Float, y: Float, turn: Int) = listOf(floatArrayOf(-4f, 4f, -45f, 24f, 6f), floatArrayOf(-20f, 5f, -72f, 16f, 4.5f), floatArrayOf(-5f, 20f, -18f, 15f, 4.5f), floatArrayOf(-34f, 5f, -100f, 10f, 3f), floatArrayOf(-5f, 34f, 8f, 9f, 3f))
            .joinToString("") { (dx, dy, deg, l, b) -> ice(x + turn * dx * u, y + turn * dy * u, deg + (if (turn < 0) 180 else 0), l * u, b * u) }
        from(w, 0f, 1) + from(0f, h, -1) }
    else -> ""
}

// group four's parts, made once per size: what stands behind the panel, and what lies over its edge (the rail and its clips;
// the roof, the floor and its crossed legs; the spears, the bracket and its lantern)
internal fun partsFour(kind: String, size: Size, p: Palette, d: Density): Pair<DrawScope.() -> Unit, DrawScope.() -> Unit> {
    val u = d.density; val w = size.width / u; val h = size.height / u; val t = tallForm(h, d); val brass = p["brass"]
    val inks = if (kind == "knobs") listOf(p["liquid"], brass, p.accent, p["sage"]) else listOf(p["foam"], p["liquid"])
    val back = inks.mapIndexedNotNull { n, c -> behindFour(kind, w, h, t, n).takeIf { it.isNotEmpty() }?.let { dpPath(it, u) to c } }
    val b = beamFour(t); val s = standFour(kind, t); val y = riseFour(t)
    val x = w - (if (t) 30 else 18); val c = if (t) 8f else 5.2f; val top = y - (if (t) 16.5f else 11.5f) // the lantern
    val solid = when (kind) {
        "ticket" -> "M0 0H${w}V${b}H0Z" + listOf(0.2f, 0.8f).joinToString("") { val g = if (t) 9 else 5; "M${w * it - g} ${b}H${w * it + g}V${b + (if (t) 5 else 2)}H${w * it - g}Z" }
        "cabin" -> "M0 ${b}L${if (t) 5 else 2} 0H${w - (if (t) 5 else 2)}L$w ${b}ZM${s - 2} ${h - legsFour(t)}H${w - s + 2}V${h - legsFour(t) + (if (t) 3 else 2)}H${s - 2}Z"
        "ironwork" -> { val up = if (t) 13 else 7; val room = w - (if (t) 72 else 42); val n = max(2, (room / 34).roundToInt()); val r = if (t) 1f else 0.7f
            (0..n).joinToString("") { val a = (if (t) 5 else 3) + it * room / n; "M${a - r} ${y}V${y - up * 0.55f}L${a - 2.4f * r} ${y - up * 0.6f}L$a ${y - up}L${a + 2.4f * r} ${y - up * 0.6f}L${a + r} ${y - up * 0.55f}V${y}Z" } +
                "M$x ${top}L${x + c} ${top + c * 0.75f}H${x - c}ZM${x - c * 0.7f} ${y - (if (t) 1.5f else 0.8f)}H${x + c * 0.7f}V${y}H${x - c * 0.7f}Z" }
        else -> "" }
    val glass = if (kind != "ironwork") "" else "M${x - c * 0.8f} ${top + c * 0.75f}H${x + c * 0.8f}L${x + c * 0.5f} ${y - 1}H${x - c * 0.5f}Z"
    val lines = when (kind) {
        "cabin" -> { val o = s + 2; val f = h - legsFour(t) + 2; val n = max(2, ((w - 2 * o) / (if (t) 30 else 16)).roundToInt()); val g = (w - 2 * o) / n
            (0..n).joinToString("") { "M${o + it * g} ${f}V$h" } + (0 until n).joinToString("") { "M${o + it * g} ${f}L${o + (it + 1) * g} ${h}M${o + (it + 1) * g} ${f}L${o + it * g} $h" } }
        "ironwork" -> { val v = if (t) 1f else 0.68f; val q = w - 4 * v; val a = y - 20 * v // the bracket: a post, an arm over the lantern, its end rolled up
            "M$q ${y}V${a + 5 * v}Q$q $a ${q - 6 * v} ${a}H${x - 8 * v}q${-6 * v} 0 ${-6 * v} ${5 * v}q0 ${4 * v} ${4 * v} ${4 * v}q${3 * v} 0 ${3 * v} ${-3 * v}M$x ${a}V${y - 16.5f * v}M$q ${a + 12 * v}Q${q - 8 * v} ${a + 10 * v} ${q - 9 * v} $a" }
        else -> "" }
    val solidPath = dpPath(solid, u); val glassPath = dpPath(glass, u); val linePath = dpPath(lines, u)
    val halo = p.surface.copy(alpha = 0.55f) // the iron stands on the wallpaper: a thin light edge by day, or it is lost on a dark one
    val pane = Stroke((if (t) 1.5f else 1f) * u); val bar = if (kind == "cabin") Stroke((if (t) 2.5f else 1.5f) * u) else Stroke((if (t) 2f else 1.2f) * u, cap = StrokeCap.Round)
    return Pair({ for ((path, ink) in back) drawPath(path, ink) }, {
        if (kind == "ironwork") { drawPath(solidPath, halo, style = Stroke(1.5f * u)); drawPath(linePath, halo, style = Stroke(((if (t) 2f else 1.2f) + 1.5f) * u, cap = StrokeCap.Round)) }
        drawPath(solidPath, brass)
        if (glass.isNotEmpty()) { drawPath(glassPath, p["liquid"]); drawPath(glassPath, brass, style = pane) }
        if (lines.isNotEmpty()) drawPath(linePath, brass, style = bar)
    })
}

// group four's sliders (CremaFill.qml, drawn there on a track 28 px tall, laid here over the middle of the phone's): "belt" a
// conveyor, an onion riding it; "clump" a ball that grows as it rolls; "climb" a rope on ice pegs, a strawberry; "trail" a path in
// dashes, dots after the pin; "wick" burnt up to a flame that grows. w and x in dp
private fun DrawScope.trackFour(k: String, w: Float, x: Float, u: Float, p: Palette, lineInk: Color, liquid: Color) {
    val h = 28f; val m = h / 2; val at = if (w > 0) x / w else 0f
    fun bend(a: Float) = h * 0.66f - kotlin.math.sin(a / 11) * 2.5f
    fun each(from: Float, to: Float, step: Float, f: (Float) -> String) = buildString { var a = from; while (a < to) { append(f(a)); a += step } }
    val fill = when (k) {
        "belt" -> if (x > 0) "M4 ${h - 8}H${max(4f, x)}V${h - 1}H4A3.5 3.5 0 0 1 4 ${h - 8}Z" else ""
        "clump" -> if (x > 0) "M0 ${h - 4}H${x}V${h - 1}H0Z" else ""
        "climb" -> each(0f, x - 4.99f, 5f) { "M$it ${m + 2.5f}L${it + 3} ${m - 2.5f}H${it + 6}L${it + 3} ${m + 2.5f}Z" }
        "trail" -> each(1f, x - 5.99f, 9f) { val a = bend(it); val b = bend(it + 6); "M$it ${a - 2}L${it + 6} ${b - 2}V${b + 2}L$it ${a + 2}Z" }
        else -> if (x > 0) "M0 ${h - 5}H${x}V${h - 2}H0Z" else "" }
    val lines = when (k) {
        "belt" -> { val y = h - 4.5f; val n = max(2, ((w - 9) / 12).roundToInt())
            "M4 ${y - 3.5f}H${w - 4}A3.5 3.5 0 0 1 ${w - 4} ${y + 3.5f}H4A3.5 3.5 0 0 1 4 ${y - 3.5f}Z" + (0..n).joinToString("") { disc(4.5f + it * (w - 9) / n, y, 1f) } }
        "clump" -> "M0 ${h - 1}H$w"
        "climb" -> "M$x ${m}H$w" + each(12f, w - 4, 26f) { "M${it - 3} ${m + 3.5f}H${it + 3}L$it ${h - 0.5f}Z" }
        "trail" -> each(1 + kotlin.math.ceil(x / 9) * 9, w, 9f) { "M$it ${bend(it)}h1.5" }
        else -> "M0 ${h - 2}H$w" }
    var leaves = ""
    val thumb = when (k) {
        "belt" -> { val c = x.coerceIn(8f, w - 8); val b = h - 8 // an onion, its sprout up, two skins showing
            "M$c ${b - 10}Q${c + 0.8f} ${b - 8} ${c + 4} ${b - 7}Q${c + 7} ${b - 5} ${c + 6} ${b - 2}Q${c + 5} $b ${c + 2} ${b}H${c - 2}Q${c - 5} $b ${c - 6} ${b - 2}Q${c - 7} ${b - 5} ${c - 4} ${b - 7}Q${c - 0.8f} ${b - 8} $c ${b - 10}Z" +
                "M${c - 1} ${b - 7}Q${c - 3.5f} ${b - 4} ${c - 1.5f} ${b}M${c + 1} ${b - 7}Q${c + 3.5f} ${b - 4} ${c + 1.5f} $b" }
        "clump" -> { val r = 4.5f + (h / 2 - 7.5f) * at; val c = x.coerceIn(r + 1, w - r - 2.5f); val y = h - 2 - r; val q = r * 0.5f; val e = r * 0.2f // a stripe across it, two uneven things stuck to it once it has rolled
            disc(c, y, r) + "M${c - q - e} ${y + q - e}L${c - q + e} ${y + q + e}L${c + q + e} ${y - q + e}L${c + q - e} ${y - q - e}Z" +
                if (at < 0.15f) "" else "M${c - r * 0.78f} ${y - r * 0.62f}L${c - r * 0.6f - 1.4f} ${y - r * 0.8f - 2.6f}L${c - r * 0.3f} ${y - r * 0.95f}ZM${c + r * 0.93f} ${y - r * 0.36f}H${c + r + 1.8f}V${y + r * 0.05f}H${c + r}Z" }
        "climb" -> { val c = x.coerceIn(7f, w - 7); val t = m - 5; fun seed(a: Float, b: Float) = "M${c + a} ${t + b}L${c + a + 0.8f} ${t + b + 1}L${c + a} ${t + b + 2.2f}L${c + a - 0.8f} ${t + b + 1}Z"
            leaves = "M${c - 7} ${t - 1}L${c - 2.5f} ${t - 0.4f}L$c ${t - 3.5f}L${c + 2.5f} ${t - 0.4f}L${c + 7} ${t - 1}L${c + 3.8f} ${t + 3}L${c + 1.4f} ${t + 1.8f}L$c ${t + 4}L${c - 1.4f} ${t + 1.8f}L${c - 3.8f} ${t + 3}Z" + seed(-2.8f, 5f) + seed(2.8f, 5f) + seed(0f, 7.4f)
            "M${c - 6} ${t + 4}Q${c - 6} ${t + 1} ${c - 3} ${t + 1}H${c + 3}Q${c + 6} ${t + 1} ${c + 6} ${t + 4}Q${c + 5} ${t + 10} $c ${t + 13}Q${c - 5} ${t + 10} ${c - 6} ${t + 4}Z" }
        "trail" -> { val c = x.coerceIn(6f, w - 6); val b = min(h - 1, bend(c) + 1); val t = max(1f, b - 15)
            "M$c ${b}Q${c - 5.5f} ${t + 9} ${c - 5.5f} ${t + 5.5f}A5.5 5.5 0 0 1 ${c + 5.5f} ${t + 5.5f}Q${c + 5.5f} ${t + 9} $c ${b}Z" + disc(c, t + 5.5f, 1.5f) }
        else -> { val f = 6 + (h - 8) * at; val b = h - 2; val q = 2.2f + f * 0.2f; val c = x.coerceIn(q * 1.4f, w - q * 1.4f)
            "M$c ${b}Q${c - q * 1.8f} ${b - f * 0.15f} ${c - q} ${b - f * 0.5f}Q${c - q * 0.3f} ${b - f * 0.72f} ${c + q * 0.2f} ${b - f}Q${c + q * 1.7f} ${b - f * 0.55f} ${c + q} ${b - f * 0.2f}Q${c + q * 0.6f} $b $c ${b}Z" } }
    val ink = when (k) { "climb", "trail" -> p["cherry"]; "clump" -> p["brass"]; "wick" -> liquid; else -> p["foam"] }
    translate(0f, size.height / 2 - m * u) {
        if (fill.isNotEmpty()) drawPath(dpPath(fill, u), liquid)
        if (lines.isNotEmpty()) drawPath(dpPath(lines, u), lineInk, style = Stroke((if (k == "trail") 2f else 1.5f) * u))
        val body = dpPath(thumb, u).apply { fillType = PathFillType.EvenOdd } // the stripe and the pin's hole are cut out, as Qt fills
        drawPath(body, ink); drawPath(body, p.ink, style = Stroke(1.5f * u))
        if (leaves.isNotEmpty()) { val l = dpPath(leaves, u); drawPath(l, liquid); drawPath(l, p.ink, style = Stroke(0.6f * u)) }
    }
}

// group five's outlines (Outline.qml), in dp: a hull plate with its upper corners cut and latches in a tall one's sides; a white hull
// between its dome and its feet; a shop front, its middle raised (inside the panel's own height here); a card between flaps and floor; a
// hotel's corner, the upper right one widely round
internal fun groupFive(kind: String, w: Float, h: Float, tall: Boolean, i: Float = 0f): String? { val y = riseFive(kind, tall); return when (kind) {
    "airlock" -> { val c = if (tall) 16 else 8; val b = if (tall) 6 else 3; val m = h / 2 + 4
        fun latch(x: Float, s: Int) = if (tall && h > 130) "V${m - s * 24}L${x - s * 5} ${m - s * 18}V${m + s * 18}L$x ${m + s * 24}" else ""
        "M$c 0H${w - c}L$w ${c}${latch(w, 1)}V${h - b}L${w - b} ${h}H${b}L0 ${h - b}${latch(0f, -1)}V${c}Z" }
    "dome" -> { val q = if (tall) 12 else 8; val b = h - legsFive(kind, tall)
        "M$q ${y}H${w - q}A$q $q 0 0 1 $w ${y + q}V${b - q}A$q $q 0 0 1 ${w - q} ${b}H${q}A$q $q 0 0 1 0 ${b - q}V${y + q}A$q $q 0 0 1 $q ${y}Z" }
    "falsefront" -> { val o = if (tall) 5 else 2; val g = w * 0.27f; val top = if (tall) 3f else 1.5f
        "M$o ${y}H${w / 2 - g}V${top}H${w / 2 + g}V${y}H${w - o}V${h - legsFive(kind, tall)}H${o}Z" }
    "carton" -> "M0 ${y}H${w}V${h}H0Z"
    "ledges", "ledge" -> { val q = max(1f, bendFive(kind, h, tall) - i); "M$i ${i}H${w - i - q}A$q $q 0 0 1 ${w - i} ${i + q}V${h - i}H${i}Z" }
    else -> null
} }
private fun riseFive(kind: String, tall: Boolean) = when (kind) { "airlock", "carton" -> if (tall) 10f else 5f; "dome" -> if (tall) 12f else 6f; "falsefront" -> if (tall) 13f else 6f; else -> 0f }
private fun legsFive(kind: String, tall: Boolean) = when (kind) { "dome" -> if (tall) 10f else 5f; "falsefront" -> if (tall) 8f else 4f; else -> 0f }
// "ledge": the ledges round a panel of app tiles, its corner tighter and with one band, clear of the last tile
private fun bendFive(kind: String, h: Float, tall: Boolean) = if (tall) (if (kind == "ledge") 24f else 46f) else (h * 0.42f).roundToInt().toFloat()

private fun parts(kind: String, size: Size, p: Palette, d: Density) = if (kind.removeSuffix("-apps") in olderOutlines) partsOlder(kind, size, p, d) else if (kind.removeSuffix("-apps") in nineOutlines) partsNine(kind, size, p, d) else if (kind.removeSuffix("-apps") in eightOutlines) partsEight(kind, size, p, d) else if (kind.removeSuffix("-apps") in sevenOutlines) partsSeven(kind, size, p, d) else if (kind.removeSuffix("-apps") in setOf("ruin", "jigsaw", "noren", "sailcloth")) partsSix(kind, size, p, d) else if (kind in fiveOutlines) partsFive(kind, size, p, d) else partsFour(kind, size, p, d)

// group five's parts, as Outline.qml's five(n): behind the panel the dome's feet and glass, the carton's inside and flaps; on it the
// hazard band, the dome's collar and ribs, the shop front's cornices, boardwalk and posts, the tape and the card's flutes, the ledges
// and the double neon line
internal fun partsFive(kind: String, size: Size, p: Palette, d: Density): Pair<DrawScope.() -> Unit, DrawScope.() -> Unit> {
    val u = d.density; val w = size.width / u; val h = size.height / u; val t = tallForm(h, d); val y = riseFive(kind, t); val m = w / 2; val v = if (t) 1f else 0.5f
    val brass = p["brass"]; val foam = p["foam"]; val dark = p.surface.luminance() < 0.4f; val b = h - legsFive(kind, t)
    fun times(c: Color, k: Float) = Color((c.red * k).coerceAtMost(1f), (c.green * k).coerceAtMost(1f), (c.blue * k).coerceAtMost(1f)) // Qt's lighter and darker
    fun fill(s: String, c: Color): DrawScope.() -> Unit { val path = dpPath(s, u); return { drawPath(path, c) } }
    fun line(s: String, c: Color, k: Float): DrawScope.() -> Unit { val path = dpPath(s, u); return { drawPath(path, c, style = Stroke(k * u)) } }
    val behind = ArrayList<DrawScope.() -> Unit>(); val over = ArrayList<DrawScope.() -> Unit>()
    when (kind) {
        "airlock" -> { val c = if (t) 16f else 8f; val band = "M$c 0H${w - c}L${w - c + y} ${y}H${c - y}Z" // one stripe on every size
            over += fill(band, if (dark) p.sunken else p.ink)
            over += fill(buildString { var x = c + 5.6f; while (x + 7 < w - c) { append("M$x 0H${x + 7}L${x + 7 - y} ${y}H${x - y}Z"); x += 14 } }, foam)
            over += line(band, brass, 1f) }
        "dome" -> { val a = min(w * 0.24f, if (t) 58f else 24f); val top = if (t) -9f else -4f; val o = if (t) 6 else 3
            val glass = "M${m - a} ${y + 1}V${y - 1}A$a ${y - 1 - top} 0 0 1 ${m + a} ${y - 1}V${y + 1}Z"
            behind += fill(listOf(-1 to w * 0.14f, 1 to w * 0.86f).joinToString("") { (s, x) -> val f = x + s * 4 * v; val g = h - 2.5f * v - 0.5f
                "M${x - 3 * v} ${b - 1}H${x + 3 * v}L${f + 3 * v} ${g}H${f - 3 * v}ZM${f - 10 * v} ${g}H${f + 10 * v}V${h}H${f - 10 * v}Z" }, brass)
            behind += fill(glass, p["liquid"].copy(alpha = 0.6f)); behind += line(glass, brass, 2f)
            behind += line("M${m - a * 0.4f} ${y - 2}Q${m - a * 0.36f} ${top + 4} $m ${top + 1}Q${m + a * 0.36f} ${top + 4} ${m + a * 0.4f} ${y - 2}", if (dark) foam else p.ink, 1.4f)
            val collar = "M${m - a - o} ${y - 2 * v}H${m + a + o}V${y + (if (t) 3 else 2)}H${m - a - o}Z"
            over += fill(collar, foam); over += line(collar, brass, 1f) }
        "falsefront" -> { val g = w * 0.27f; val top = if (t) 3f else 1.5f; val o = if (t) 5f else 2f
            over += fill("M${m - g - 6 * v} ${top - 3 * v}H${m + g + 6 * v}L${m + g + 3 * v} ${top + 2 * v}H${m - g - 3 * v}ZM0 ${y - 3 * v}H${m - g}V${y + 1.5f * v}H${2 * v}ZM$w ${y - 3 * v}H${m + g}V${y + 1.5f * v}H${w - 2 * v}Z" +
                "M0 ${b}H${w}V${h}H0ZM$o ${y + 1.5f * v}H${o + 3 * v}V${b}H${o}ZM${w - o - 3 * v} ${y + 1.5f * v}H${w - o}V${b}H${w - o - 3 * v}Z" +
                if (!t) "" else { val k = max(1, ((2 * g - 13) / 13).roundToInt()); (0..k).joinToString("") { val q = m - g + 5 + it * (2 * g - 13) / k; "M$q ${top + 3.5f}H${q + 3}V${top + 7}H${q}Z" } }, brass)
            over += line(buildString { var x = if (t) 13f else 9f; var i = 0; while (x < w - 4) { append("M$x ${b + 1}V$h"); x += if (t) intArrayOf(19, 23, 16)[i++ % 3] else 13 } }, p.surface, 1f) }
        "carton" -> { val f = if (t) 17f else 9f; val o = if (t) 5f else 2f; val card = if (dark) times(p.raised, 1.6f) else p.raised
            val flaps = "M0.5 ${y + 1}L${-o} ${y - f}L${w * 0.4f} ${y - f * 0.6f}L${m - 2} ${y + 1}ZM${w - 0.5f} ${y + 1}L${w + o} ${y - f * 0.8f}L${w * 0.58f} ${y - f * 0.72f}L${m + 2} ${y + 1}Z"
            behind += fill("M${w * 0.3f} ${y}V${y - f * 0.45f}H${w * 0.7f}V${y}Z", times(brass, 1 / 1.6f)); behind += fill(flaps, card); behind += line(flaps, brass, 1f)
            val a = if (t) 13f else 7f; val z = h - (if (t) 10 else 8)
            over += fill("M${m - a} ${h}V${z}L${m - a / 2} ${z + 2.5f}L$m ${z}L${m + a / 2} ${z + 2.5f}L${m + a} ${z}V${h}Z", brass.copy(alpha = 0.6f))
            if (t) over += line(buildString { var x = 5f; while (x < w - 3) { if (abs(x - m) > 15) append("M$x ${h - 1}V${h - 4.5f}"); x += 5 } }, brass, 1f) }
        else -> { val q = bendFive(kind, h, t); val k = 1.8f
            over += fill((if (kind == "ledge") listOf(7.5f to 34) else if (t) listOf(8f to 34, 11.4f to 24, 14.8f to 14) else listOf(7f to 4)).joinToString("") { (o, c) -> val r = q - o; val s = r - k; val l = if (t) c * ((h - q - 9) / 34).coerceIn(0f, 1f) else c.toFloat() // short panels, short ends
                "M${w - q - l} ${o}H${w - q}A$r $r 0 0 1 ${w - o} ${q}V${q + l}H${w - o - k}V${q}A$s $s 0 0 0 ${w - q} ${o + k}H${w - q - l}Z" }, brass)
            over += line(groupFive(kind, w, h, t, 1f)!!, p.accent, if (t) 2f else 1.4f); over += line(groupFive(kind, w, h, t, if (t) 5f else 3.5f)!!, brass, if (t) 2f else 1.4f) }
    }
    return Pair({ for (part in behind) part() }, { for (part in over) part() })
}

// group five's sliders (CremaFill.qml), laid as trackFour's: "wires" three joined up to the value, cut ends after the spark; "depth"
// floats on a line, full or empty, a flare; "lasso" a twisted rope, its loop; "boulevard" a road, an open car; "radar" sweeps, a blip
private fun DrawScope.trackFive(k: String, w: Float, x: Float, u: Float, p: Palette, lineInk: Color, liquid: Color) {
    val h = 28f; val m = h / 2
    fun slack(a: Float) = m + kotlin.math.sin(a / 19) * 1.6f
    fun each(from: Float, to: Float, step: Float, f: (Float) -> String) = buildString { var a = from; while (a < to) { append(f(a)); a += step } }
    fun oval(c: Float, a: Float, b: Float) = "M${c - a} ${m}a$a $b 0 1 0 ${2 * a} 0a$a $b 0 1 0 ${-2 * a} 0Z"
    fun star(c: Float, y: Float, n: Int, r: (Int) -> Float) = "M" + (0 until n).joinToString("L") { val a = it * 2 * Math.PI / n; "${c + r(it) * kotlin.math.sin(a).toFloat()} ${y - r(it) * kotlin.math.cos(a).toFloat()}" } + "Z"
    val fill = when (k) {
        "wires" -> if (x > 1) listOf(-6.5f, -1.5f, 3.5f).joinToString("") { "M0 ${m + it}H${x}V${m + it + 3}H0Z" } else ""
        "depth" -> each(6f, x - 3.99f, 13f) { disc(it, m, 4f) }
        "lasso" -> if (x < 1) "" else { val at = (0..kotlin.math.ceil(x / 6).toInt()).map { min(x, it * 6f) }
            "M" + at.joinToString("L") { "$it ${slack(it) - 2.3f}" } + "L" + at.reversed().joinToString("L") { "$it ${slack(it) + 2.3f}" } + "Z" }
        "radar" -> each(1f, x - 7.99f, 11f) { "M$it 1.5Q${it + 11} $m $it ${h - 1.5f}Q${it + 4} $m $it 1.5Z" }
        else -> if (x > 0) "M0 ${h - 9}H${x}V${h - 0.5f}H0Z" + each(4f, x - 6.99f, 13f) { "M$it ${h - 5.6f}H${it + 7}V${h - 3.9f}H${it}Z" } else "" }
    val lines = when (k) {
        "wires" -> if (x > w - 14) "M${w - 1.5f} ${m - 8}V${m + 8}" else { val e = min(w - 5, x + 20); val n = min(w - 5, x + 11)
            "M$n ${m - 8.5f}Q${n + 4} ${m - 5} $e ${m - 5}H${w - 3}M${n + 3} ${m}H${w - 3}M$n ${m + 8.5f}Q${n + 4} ${m + 5} $e ${m + 5}H${w - 3}M${w - 1.5f} ${m - 8}V${m + 8}" }
        "depth" -> { var last = 0f; "M0 ${m}H2" + each(6f, w - 3.99f, 13f) { a -> (if (a + 4 > x) disc(a, m, 4f) else "") + if (a + 17 <= w) "M${a + 4} ${m}H${a + 9}" else { last = a + 4; "" } } + "M$last ${m}H$w" }
        "lasso" -> each(3f, x - 2, 5f) { "M${it - 1.8f} ${slack(it) + 2.1f}L${it + 1.8f} ${slack(it) - 2.1f}" } + each(x, w, 6f) { "${if (it == x) "M" else "L"}$it ${slack(it)}" }
        "radar" -> each(1f, w - 7.99f, 11f) { if (it + 8 > x) "M$it 1.5Q${it + 9} $m $it ${h - 1.5f}" else "" }
        else -> "M$x ${h - 8.4f}H${w}M$x ${h - 1.1f}H$w" + each(4f, w - 6.99f, 13f) { if (it + 7 > x) "M$it ${h - 4.7f}H${it + 7}" else "" } }
    val thumb = when (k) {
        "wires" -> star(x.coerceIn(10f, w - 10), m, 16) { if (it % 2 != 0) 3f else if (it % 4 != 0) 5.5f else 9.2f }
        "depth" -> { val c = x.coerceIn(9f, w - 9); "M${c - 2.6f} 12.8H${c + 2.6f}V${h}H${c - 2.6f}Z" + star(c, 8.2f, 12) { if (it % 2 != 0) 4f else 8f } }
        "lasso" -> { val c = x.coerceIn(14f, w - 12); oval(c, 11.5f, m - 0.8f) + oval(c, 8f, m - 4.2f) + "M${c - 14} ${m - 3}H${c - 9.5f}V${m + 3}H${c - 14}Z" }
        "radar" -> { val c = x.coerceIn(5f, w - 5); "M$c 0.5V${h - 0.5f}" + disc(c, m, 4.5f) }
        else -> { val c = x.coerceIn(13f, w - 13); val b = h - 5 // a low open car: long bonnet, raked windscreen, two wheels
            "M${c - 12} ${b - 1.5f}V${b - 5}Q${c - 11} ${b - 6.5f} ${c - 8} ${b - 6.5f}H${c + 1}L${c - 1} ${b - 11}L${c + 4.5f} ${b - 6.5f}Q${c + 11} ${b - 6} ${c + 12} ${b - 1.5f}Z" + disc(c - 6.9f, b - 1.5f, 2.6f) + disc(c + 6.9f, b - 1.5f, 2.6f) } }
    translate(0f, size.height / 2 - m * u) {
        if (fill.isNotEmpty()) drawPath(dpPath(fill, u).apply { fillType = PathFillType.EvenOdd }, if (k == "lasso") p["brass"] else liquid) // the road's middle line stays open
        if (lines.isNotEmpty()) drawPath(dpPath(lines, u), lineInk, style = Stroke(1.5f * u))
        val body = dpPath(thumb, u).apply { fillType = PathFillType.EvenOdd }
        drawPath(body, when (k) { "depth", "radar" -> p["cherry"]; "boulevard" -> p.accent; "lasso" -> p["brass"]; else -> p["foam"] }); drawPath(body, p.ink, style = Stroke(1.5f * u))
    }
}

// group six's outlines (Outline.qml), in dp: a pixel shelter with steps at its upper corners and an opening in its foot; a broken concrete
// edge; a card with a knob on top and a hollow in its side; a cloth under its rod, its foot slit; canvas bowed between two spars. "-apps":
// round a panel of app tiles, without what would reach into the tiles (the opening, the hollow, the slits, the deep bow)
internal fun groupSix(kind: String, w: Float, h: Float, tall: Boolean): String? { val y = riseSix(kind, tall); val m = w / 2; val quiet = kind.endsWith("-apps"); return when (kind.removeSuffix("-apps")) {
    "bunker" -> { val s = if (tall) 5 else 3; val a = min(w * 0.18f, if (tall) 46f else 18f); val g = if (tall) 15f else 8f; val b = if (tall) 4f else 2.5f
        "M${3 * s} 0" + (if (!quiet) "H${w * 0.72f - 2 * b}v${b}h${b}v${b}h${2 * b}v${-b}h${b}v${-b}" else "") + "H${w - 3 * s}V${s}H${w - 2 * s}V${2 * s}H${w - s}V${3 * s}H${w}V${h}" +
            (if (quiet) "" else "H${m + a}V${h - g / 2}H${m + a - s}V${h - g}H${m - a + s}V${h - g / 2}H${m - a}V${h}") + "H0V${3 * s}H${s}V${2 * s}H${2 * s}V${s}H${3 * s}Z" }
    "ruin" -> listOf(0f to 0.1f, 0.3f to 0f, 0.33f to 0.45f, 0.39f to 0.3f, 0.43f to 1f, 0.52f to 0.8f, 0.6f to 1.1f, 0.66f to 0.55f, 0.72f to 0.7f, 0.76f to 0.15f, 0.9f to 0.25f, 1f to 0.05f)
        .joinToString("L", "M", "V${h}H0Z") { (a, b) -> "${a * w} ${b * y}" }
    "jigsaw" -> { val r = if (tall) 9.5f else 4.8f; val n = if (tall) 5f else 2.6f; val o = if (tall) 4 else 2; val c = if (tall) 6 else 4; val k = w * 0.3f; val s = h * (if (h < 220) 0.42f else 0.86f) // the knob stands out above the panel, the hollow beside the clock
        "M$c ${y}H${k - n - o}Q${k - n} $y ${k - n} ${y - o}A$r $r 0 1 1 ${k + n} ${y - o}Q${k + n} $y ${k + n + o} ${y}H${w - c}A$c $c 0 0 1 $w ${y + c}" + (if (h > 130 && !quiet) "V${s - n - o}Q$w ${s - n} ${w - o} ${s - n}A$r $r 0 1 0 ${w - o} ${s + n}Q$w ${s + n} $w ${s + n + o}" else "") +
            "V${h - c}A$c $c 0 0 1 ${w - c} ${h}H${c}A$c $c 0 0 1 0 ${h - c}V${y + c}A$c $c 0 0 1 $c ${y}Z" }
    "noren" -> if (!tall || quiet) "M0 ${y}H${w}V${h}H0Z" else { val p = w / 3; val s = 2 * w / 3 // the last flap's foot lifted by the wind
        "M0 ${y}H${w}V${h - 11}Q${w - p * 0.3f} ${h - 12} ${w - p * 0.55f} ${h - 4}Q${w - p * 0.8f} $h ${s + 3} ${h - 3}L$s ${h - 15}L${s - 2} ${h}H${p + 2}L$p ${h - 15}L${p - 2} ${h}H0Z" }
    "sailcloth" -> { val b = if (!tall) 5f else if (quiet) 6f else min(14f, h * 0.08f); "M0 ${y}H${w}Q${w - b} ${h / 2} $w ${h - y}H0Q$b ${h / 2} 0 ${y}Z" }
    else -> null
} }
private fun riseSix(kind: String, tall: Boolean) = when (kind.removeSuffix("-apps")) { "ruin" -> if (tall) 12f else 6f; "jigsaw" -> if (tall) 9f else 5f; "noren", "sailcloth" -> if (tall) 9f else 5f; else -> 0f }
private fun leafAt(x: Float, y: Float, s: Float = 1f): String { fun p(a: Float, b: Float) = "${x + a * s} ${y + b * s}"
    return "M${p(0f, 5f)}Q${p(-2f, 2f)} ${p(-5f, 2f)}Q${p(-3.5f, 0f)} ${p(-4f, -3f)}Q${p(-1.5f, -2.5f)} ${p(0f, -5f)}Q${p(1.5f, -2.5f)} ${p(4f, -3f)}Q${p(3.5f, 0f)} ${p(5f, 2f)}Q${p(2f, 2f)} ${p(0f, 5f)}Z" }

// group six's parts, as Outline.qml's five(n): the bent bars behind the broken edge and the ivy over its corner (along the top only over app
// tiles); the cloth's loops, its rod and seam; the two spars and their lacing
private fun partsSix(kind: String, size: Size, p: Palette, d: Density): Pair<DrawScope.() -> Unit, DrawScope.() -> Unit> {
    val u = d.density; val w = size.width / u; val h = size.height / u; val t = tallForm(h, d); val y = riseSix(kind, t); val m = w / 2; val v = if (t) 1f else 0.5f; val quiet = kind.endsWith("-apps")
    val brass = p["brass"]; val dark = p.surface.luminance() < 0.4f; val green = if (dark) p["liquid"] else p.accent
    fun fill(s: String, c: Color): DrawScope.() -> Unit { val path = dpPath(s, u); return { drawPath(path, c) } }
    fun line(s: String, c: Color, k: Float): DrawScope.() -> Unit { val path = dpPath(s, u); return { drawPath(path, c, style = Stroke(k * u)) } }
    val behind = ArrayList<DrawScope.() -> Unit>(); val over = ArrayList<DrawScope.() -> Unit>()
    when (kind.removeSuffix("-apps")) {
        "ruin" -> {
            behind += fill(listOf(w * 0.5f to 1f, w * 0.57f to 0.75f).joinToString("") { (x, k) -> val s = v * k
                "M${x - 1.4f * s} ${y + 4 * v}L${x - 2.6f * s} ${y - 14 * s}L${x + 8 * s} ${y - 20 * s}L${x + 9.4f * s} ${y - 17.6f * s}L${x + 0.4f * s} ${y - 12.6f * s}L${x + 1.6f * s} ${y + 4 * v}Z" }, brass)
            val at = if (t) listOf(88 to 2, 74 to 7, 60 to 1, 46 to 6, 33 to 0, 19 to 6, 5 to 2, -1 to 15, 3 to 27, -3 to 38, 2 to 50, -2 to 61).filter { (a, b) -> a < w * 0.42f && b < h - 22 && (!quiet || b < 10) }
                else listOf(30 to 1, 20 to 5, 9 to 1, 2 to 8).filter { (a, b) -> a < w * 0.4f && b < h * 0.6f }
            if (t) over += line("M${min(94f, w * 0.42f)} 5Q${min(50f, w * 0.25f)} -1 6 5" + (if (quiet) "" else "Q-2 20 0 ${min(66f, h - 20)}"), green, 1f)
            over += fill(at.withIndex().joinToString("") { (i, c) -> leafAt(c.first.toFloat(), c.second.toFloat(), (if (t) 1.35f else 0.85f) * (if (i % 3 == 1) 0.8f else 1f)) }, green) }
        "jigsaw" -> over += line(groupSix(kind, w, h, t)!!, brass, 1.4f)
        "noren" -> { val r = if (t) 2.6f else 1.6f; val c = r + (if (t) 1.4f else 0.6f); val o = if (t) 6f else 2f; val n = max(3, (w / (if (t) 58 else 34)).roundToInt()); val b = if (t) 9 else 5
            val loops = (0 until n).joinToString("") { val x = (it + 0.5f) * w / n; "M${x - b} ${y + 1}V${c - r - 1}H${x + b}V${y + 1}Z" }; val e = r * 1.7f; val rod = "M${-o} ${c - r}H${w + o}A$e $e 0 1 1 ${w + o} ${c + r}H${-o}A$e $e 0 1 1 ${-o} ${c - r}Z"
            over += fill(rod, brass); over += fill(loops, p.raised); over += line(loops, brass, 1f)
            val i = if (t) 5 else 3; over += line("M$i ${y + (if (t) 4f else 2.5f)}H${w - i}", p.inkFaint, 1f) }
        else -> { val r = if (t) 3f else 1.8f; val a = if (t) 5f else 2f; val up = y - r - 0.5f; val dn = h - up; val e = if (t) 4f else 2.2f; val n = max(3, (w / (if (t) 20 else 15)).roundToInt())
            fun spar(c: Float) = "M${-a} ${c - r * 0.5f}Q$m ${c - r * 1.5f} ${w + a} ${c - r * 0.5f}V${c + r * 0.5f}Q$m ${c + r * 1.5f} ${-a} ${c + r * 0.5f}Z"
            over += fill(spar(up) + spar(dn), brass)
            over += line((0 until n).joinToString("") { val x = (it + 0.5f) * w / n; "M${x - 1.5f} ${up - e}L${x + 1.5f} ${up + e + 1.5f}M${x + 1.5f} ${dn - e - 1.5f}L${x - 1.5f} ${dn + e}" }, p["foam"], 1f) }
    }
    return Pair({ for (part in behind) part() }, { for (part in over) part() })
}

// group six's sliders (CremaFill.qml), laid as trackFour's: "march" critters in step, dots ahead, a cannon; "ivy" a brick wall grown over, a
// moth; "pieces" a jigsaw's strip, joined or loose; "reeds" grass bent or upright, a maple leaf; "pennants" flags on a line, a spyglass
private val critters = listOf(listOf(Triple(8, 0, "h6v2h4v2h2v4h2v6h-2v-4h-2v8h-2v-4h-4v4h-2v-4h-4v4h-2v-8h-2v4h-2v-6h2v-4h2v-2h4z"), Triple(8, 8, "v4h6v-6h-6z"), Triple(10, 8, "h2v2h-2z")), listOf(Triple(8, 0, "h6v2h4v2h2v-2h2v4h-2v6h-2v4h-2v-2h-4v4h-2v-4h-4v2h-2v-4h-2v-6h-2v-4h2v2h2v-2h4z"), Triple(8, 8, "v4h6v-6h-6z"), Triple(10, 8, "h2v2h-2z"), Triple(18, 16, "h2v2h-2z"), Triple(4, 16, "v2h-2v-2z"))) // arms down, arms up: 22 x 18
private fun DrawScope.trackSix(k: String, w: Float, x: Float, u: Float, p: Palette, lineInk: Color, liquid: Color) {
    val h = 28f; val m = h / 2; val a = m - 7; val b = m + 7
    fun each(from: Float, to: Float, step: Float, f: (Float, Int) -> String) = buildString { var q = from; var n = 0; while (q < to) { append(f(q, n++)); q += step } }
    fun knob(q: Float, a: Float, b: Float): String { val c = (a + b) / 2; return "V${c - 1.6f}A3 3 0 1 1 $q ${c + 1.6f}V$b" }
    val fill = when (k) {
        "march" -> each(1f, x - 21.99f, 27f) { q, n -> critters[n % 2].joinToString("") { (cx, cy, d) -> "M${q + cx} $cy$d" } }
        "ivy" -> each(5f, x - 4.99f, 5.5f) { q, n -> leafAt(q, h * (if (n % 2 != 0) 0.72f else 0.3f)) }
        "pieces" -> if (x > 1) "M0 ${a}H${x}V${b}H0Z" else ""
        "reeds" -> each(1f, x - 3.99f, 5f) { q, n -> "M$q ${h}Q${q + 0.5f} ${h * 0.45f} ${q + 11} ${floatArrayOf(0.3f, 0.16f, 0.38f)[n % 3] * h}Q${q + 3.4f} ${h * 0.55f} ${q + 2.6f} ${h}Z" }
        else -> each(2f, x - 8.99f, 12f) { q, _ -> "M$q 4H${q + 9}L${q + 4.5f} ${h - 5}Z" } }
    val lines = when (k) {
        "march" -> each(12f, w - 10.99f, 27f) { q, _ -> if (q + 11 > x) "M${q - 2} 9h4" else "" }
        "ivy" -> { val r = (h - 2) / 3; "M0.5 1H${w - 0.5f}V${h - 1}H0.5ZM0 ${1 + r}H${w}M0 ${1 + 2 * r}H$w" + (0 until 3).joinToString("") { n -> each(if (n % 2 != 0) 8f else 16f, w - 2, 16f) { q, _ -> if (q > x) "M$q ${1 + n * r}V${1 + (n + 1) * r}" else "" } } }
        "pieces" -> each(17f, x - 3, 17f) { q, _ -> "M$q $a${knob(q, a, b)}" } + each(kotlin.math.ceil(x / 17) * 17 + 4, w - 14.99f, 19f) { q, n -> val o = if (n % 2 != 0) 2 else -2; "M$q ${a + o}H${q + 12}${knob(q + 12, a + o, b + o)}H${q}Z" }
        "reeds" -> each(2f, w, 5f) { q, n -> if (q + 3 > x) "M$q ${h}Q${q + 0.6f} ${h * 0.5f} ${q + 1.2f} ${floatArrayOf(0.3f, 0.1f, 0.4f)[n % 3] * h}" else "" }
        else -> "M0 4H$w" + each(6.5f, w - 2, 12f) { q, _ -> if (q + 4.5f > x) disc(q, 4f, 2f) else "" } }
    val thumb = when (k) {
        "march" -> { val c = x.coerceIn(9f, w - 9); "M${c - 1.5f} ${h - 9}H${c + 1.5f}V${h - 6.5f}H${c + 4.5f}V${h - 4.5f}H${c + 8}V${h - 0.8f}H${c - 8}V${h - 4.5f}H${c - 4.5f}V${h - 6.5f}H${c - 1.5f}Z" }
        "ivy" -> { val c = x.coerceIn(11f, w - 11) // a moth, wings spread
            "M$c ${m - 3}Q${c + 4} ${m - 9.5f} ${c + 10.5f} ${m - 8}Q${c + 10.5f} ${m - 0.5f} ${c + 4} ${m + 1}Q${c + 8} ${m + 2.5f} ${c + 6.5f} ${m + 8.5f}Q${c + 2} ${m + 8} $c ${m + 3.5f}Q${c - 2} ${m + 8} ${c - 6.5f} ${m + 8.5f}Q${c - 8} ${m + 2.5f} ${c - 4} ${m + 1}Q${c - 10.5f} ${m - 0.5f} ${c - 10.5f} ${m - 8}Q${c - 4} ${m - 9.5f} $c ${m - 3}Z" }
        "pieces" -> { val c = x.coerceIn(9f, w - 12); val y = m - 6 // a knob on top and at the right, a hollow at the left
            "M${c - 8} ${y}H${c - 1.8f}A3.4 3.4 0 1 1 ${c + 1.8f} ${y}H${c + 8}V${y + 6.2f}A3.4 3.4 0 1 1 ${c + 8} ${y + 9.8f}V${y + 16}H${c - 8}V${y + 9.8f}A3.4 3.4 0 1 0 ${c - 8} ${y + 6.2f}Z" }
        "reeds" -> "M${x.coerceIn(9f, w - 9)} ${m + 3}l1.9 -0.5l1.7 0.2l2.8 -0.7l-1.6 -2.5l-0.4 -0.6l1.3 -0.9l1.3 -3.3l-3.5 -0.1l-1.4 0.7l0.1 -2.2l-2.3 -3.2l-2.3 3.2l0.1 2.2l-1.4 -0.7l-3.5 0.1l1.3 3.3l1.3 0.9l-0.4 0.6l-1.6 2.5l2.8 0.7l1.7 -0.2z"
        else -> { val c = x.coerceIn(11f, w - 11); val y = m + 1 // a spyglass pulled out, its wide end ahead
            "M${c - 11} ${y - 2.5f}H${c - 4}V${y - 4}H${c + 3}V${y - 5.5f}H${c + 11}V${y + 5.5f}H${c + 3}V${y + 4}H${c - 4}V${y + 2.5f}H${c - 11}ZM${c - 4} ${y - 2.5f}V${y + 2.5f}M${c + 3} ${y - 4}V${y + 4}" } }
    translate(0f, size.height / 2 - m * u) {
        if (fill.isNotEmpty()) drawPath(dpPath(fill, u).apply { fillType = PathFillType.EvenOdd }, liquid)
        if (lines.isNotEmpty()) drawPath(dpPath(lines, u), lineInk, style = Stroke((if (k == "ivy") 1f else 1.5f) * u))
        val body = dpPath(thumb, u)
        drawPath(body, when (k) { "reeds" -> p["cherry"]; "pennants" -> p["brass"]; "ivy" -> p["foam"]; else -> p.accent }); drawPath(body, p.ink, style = Stroke(1.5f * u))
    }
}

// group seven's outlines (Outline.qml), in dp: a wall under a row of tiles; a window with its corners cut in two facets; a hide drawn in between
// its laces; a steel plate, one corner gone; boards leaning one way. "-apps": the hide's edge almost straight, no seams between the boards and no crack
internal fun groupSeven(kind: String, w: Float, h: Float, tall: Boolean): String? { val y = riseSeven(kind, tall); return when (kind.removeSuffix("-apps")) {
    "rooftile" -> "M0 ${y}H${w}V${h}H0Z"
    "command" -> facets(w, h, 0f, if (tall) 18f else 9f, 0.36f)
    "hide" -> { val z = if (tall) 7f else 1f; val x = if (tall) 5f else 3.5f; val k = if (tall) max(2, (w / 56).roundToInt()) else 1; val m = if (tall) max(1, (h / 56).roundToInt()) else 1
        val e = if (!tall) 1.2f else if (kind.endsWith("-apps")) 1.5f else 4f; val a = (w - 2 * x) / k; val b = (h - 2 * z) / m
        "M$x $z" + (0 until k).joinToString("") { "Q${x + (it + 0.5f) * a} ${z + e} ${x + (it + 1) * a} $z" } + (0 until m).joinToString("") { "Q${w - x - e} ${z + (it + 0.5f) * b} ${w - x} ${z + (it + 1) * b}" } +
            (k downTo 1).joinToString("") { "Q${x + (it - 0.5f) * a} ${h - z - e} ${x + (it - 1) * a} ${h - z}" } + (m downTo 1).joinToString("") { "Q${x + e} ${z + (it - 0.5f) * b} $x ${z + (it - 1) * b}" } + "Z" }
    "hatchway" -> { val b = if (tall) 30 else 11; "M0 0H${w - b}L$w ${b}V${h}H0Z" }
    "crooked" -> { val l = if (tall) 3f else 1.5f; val s = if (tall) 3f else 1.2f; "M$l ${y}L$w ${y + s}L${w - l} ${h}H0Z" }
    else -> null
} }
private fun riseSeven(kind: String, tall: Boolean) = when (kind.removeSuffix("-apps")) { "rooftile" -> if (tall) 10f else 6f; "crooked" -> if (tall) 11f else 5f; else -> 0f }
// a rectangle g in from the edge, each corner cut in two facets
private fun facets(w: Float, h: Float, g: Float, c: Float, k: Float): String { val f = k * c; val r = w - g; val b = h - g
    return "M${g + c} ${g}H${r - c}L${r - f} ${g + f}L$r ${g + c}V${b - c}L${r - f} ${b - f}L${r - c} ${b}H${g + c}L${g + f} ${b - f}L$g ${b - c}V${g + c}L${g + f} ${g + f}Z" }

// group seven's parts, as Outline.qml's five(n): the tiles, their hollows and hard shadow; the cut stones and the inner line; the frame and the
// laces; the bent corner, the bolts and the stencil's marks; the beam, its nails and the boards' seams
private fun partsSeven(kind: String, size: Size, p: Palette, d: Density): Pair<DrawScope.() -> Unit, DrawScope.() -> Unit> {
    val u = d.density; val w = size.width / u; val h = size.height / u; val t = tallForm(h, d); val y = riseSeven(kind, t)
    val brass = p["brass"]; val foam = p["foam"]; val dark = p.surface.luminance() < 0.4f; val deep = if (dark) p["sunken"] else p.ink
    val over = ArrayList<DrawScope.() -> Unit>()
    fun fill(s: String, c: Color) { val path = dpPath(s, u); over += { drawPath(path, c) } }
    fun line(s: String, c: Color, k: Float = 1f) { val path = dpPath(s, u); over += { drawPath(path, c, style = Stroke(k * u)) } }
    when (kind.removeSuffix("-apps")) {
        "rooftile" -> { val o = if (t) 5f else 2f; val k = max(3, ((w + 2 * o) / (if (t) 17 else 10)).roundToInt()); val s = (w + 2 * o) / k
            fun row(a: Float, r: Float) = (0 until k).joinToString("") { val x = -o + it * s + a; "M$x ${y + 1}V${y + 1 - r * 0.3f}A${s / 2 - a} ${r * 0.7f} 0 0 1 ${x + s - 2 * a} ${y + 1 - r * 0.3f}V${y + 1}Z" }
            fill(row(0.4f, y), brass); fill(row(if (t) 4f else 2.6f, y * 0.55f), deep); line("M${-o} ${y + 2}H${w + o}", deep, if (t) 2f else 1.2f) }
        "command" -> { val c = if (t) 18f else 9f; val f = 0.36f * c; val m = c / 2
            fun at(s: ((Float, Float) -> String) -> String) = listOf(listOf(0f, 0f, 1f, 1f), listOf(w, 0f, -1f, 1f), listOf(w, h, -1f, -1f), listOf(0f, h, 1f, -1f)).joinToString("") { (x, z, a, b) -> s { q, v -> "${x + a * q} ${z + b * v}" } }
            fill(at { "M${it(0f, c)}L${it(f, f)}L${it(c, 0f)}Z" }, brass); fill(at { "M${it(0f, c)}L${it(f, f)}L${it(m, m)}Z" }, foam) // one of a stone's two faces in the light
            line(facets(w, h, if (t) 4f else 2.5f, c, 0.5f), brass) }
        "hide" -> { val r = if (t) 2.2f else 1.6f; val z = if (t) 2.5f else 1.6f; val a = z - 2; val b = if (t) 7f else 5f; val o = if (t) 5f else 0f
            fun post(x: Float) = "M${x - r} ${-o}H${x + r}V${h + o}H${x - r}Z"
            fun rod(c: Float) = "M-6 ${c - r}H${w + 6}V${c + r}H-6Z"
            if (t) { fill(rod(z), brass); fill(rod(h - z), brass) }; fill(post(a), brass); fill(post(w - a), brass)
            val n = if (t) max(2, (w / 56).roundToInt()) else 0; val m = if (t) max(1, (h / 56).roundToInt()) else 0
            val sides = if (t) (1 until m).map { it * h / m } else (1..3).map { it * h / 4 }
            line((1 until n).joinToString("") { val x = it * w / n; "M${x - 1.5f} ${z - r}L${x + 1.5f} ${b + 3}M${x + 1.5f} ${h - z + r}L${x - 1.5f} ${h - b - 3}" } +
                sides.joinToString("") { "M${a - r} ${it - 1.5f}L${b + 2} ${it + 1}M${w - a + r} ${it - 1.5f}L${w - b - 2} ${it + 1}" }, if (dark) foam else p.ink) }
        "hatchway" -> { val b = if (t) 30f else 11f; val e = 8f; val shade = if (dark) Color.Black else Color.Black.copy(alpha = 0.4f)
            val flap = "M${w - b} 0L$w ${b}Q${w + b * 0.05f} ${b * 0.3f} ${w - b * 0.22f} ${-b * 0.24f}Q${w - b * 0.6f} ${-b * 0.14f} ${w - b} 0Z"
            fill(flap, brass); fill("M${w - b} 0L$w ${b}V${b * 1.3f}L${w - b * 1.3f} 0Z", shade) // the shadow under the bent corner
            if (t) { fill((0 until 5).filter { 14 + (it + 1) * 18 < w * 0.6f }.joinToString("") { "M${14 + it * 18} 1h15v3.4h-15Z" }, p["liquid"]) // a stencil's marks, its bridges left bare
                val bolts = disc(e, h - e, 4.8f) + disc(w - e, h - e, 4.8f); fill(bolts, brass); line(bolts, deep)
                fill(listOf(e to 1f, w - e to -1f).joinToString("") { (x, s) -> "M${x - 3} ${h - e - 2 * s}L${x - 2.4f} ${h - e - 2.8f * s}L${x + 3} ${h - e + 2 * s}L${x + 2.4f} ${h - e + 2.8f * s}Z" }, shade) } }
        else -> { val l = if (t) 3f else 1.5f; val s = if (t) 3f else 1.2f; val o = if (t) 5f else 2f; val a = if (t) 9f else 4.2f; val z = y - a + 1; val c = w * 0.8f; val f = h - 3; val quiet = kind.endsWith("-apps")
            if (t && !quiet) { val k = max(2, (w / 46).roundToInt()); line((1 until k).joinToString("") { "M${it * w / k + l} ${y + s * it / k}L${it * w / k} $h" }, p.ink.copy(alpha = 0.19f)) }
            fill("M${-o} ${z - 0.5f}L${w + o} ${z + s + 0.5f}L${w + o - 1} ${z + s + a}L${-o - 1} ${z + a - 0.5f}Z", brass)
            fill(listOf(0.03f, 0.97f).joinToString("") { disc(w * it, z + s * it + a / 2, if (t) 1.3f else 0.8f) }, foam)
            if (t) { val plank = "M${c - 25} ${f - 2}L${c + 24} ${f - 7}L${c + 25} ${f + 2}L${c - 24} ${f + 7}Z"; val ink = if (dark) Color.Black else p.ink // nailed over a crack; the crack is left out over app tiles and under a low card's words
                fill(plank, brass); line(plank, deep); fill(disc(c - 19, f + 2, 1.5f) + disc(c + 19, f - 2, 1.5f) + (if (quiet || h < 160) "" else "M${c - 2} ${f - 4}L${c + 1} ${f - 11}L${c - 2.4f} ${f - 15}L${c + 0.6f} ${f - 23}L${c - 0.6f} ${f - 15.4f}L${c + 3} ${f - 11}L${c + 1.6f} ${f - 4.4f}Z"), ink) } }
    }
    return Pair({}, { for (part in over) part() })
}

// group seven's sliders (CremaFill.qml), laid as trackFour's: "leap" the way from a beam down into straw, a feather; "facetbar" slanted facets, a
// pointing glove; "spit" flames or cold logs, meat on its bone; "conduit" plugs or empty sockets, a plug; "footprints" wet steps or dry boards, a lighter
private fun DrawScope.trackSeven(k: String, w: Float, x: Float, u: Float, p: Palette, lineInk: Color, liquid: Color) {
    val h = 28f; val m = h / 2
    fun each(from: Float, to: Float, step: Float, f: (Float, Int) -> String) = buildString { var q = from; var n = 0; while (q < to) { append(f(q, n++)); q += step } }
    fun dive(q: Float) = 5 + (h - 13) * (q / w) * (q / w)
    val fill = when (k) {
        "leap" -> if (x < 1) "" else { val at = generateSequence(0f) { it + 4 }.takeWhile { it < x }.toList() + x
            "M" + at.joinToString("L") { "$it ${dive(it) - 2}" } + "L" + at.asReversed().joinToString("L") { "$it ${dive(it) + 2}" } + "Z" }
        "facetbar" -> each(1f, x - 7.99f, 12f) { q, _ -> "M${q + 5} ${m - 8}H${q + 14}L${q + 9} ${m + 8}H${q}Z" }
        "spit" -> each(1f, x - 6.99f, 8f) { q, n -> "M$q ${h}Q${q - 0.5f} ${h - 5} ${q + 3.5f} ${h - (if (n % 2 != 0) 12 else 9)}Q${q + 7.5f} ${h - 5} ${q + 7} ${h}Z" }
        "conduit" -> each(3f, x - 8.99f, 14f) { q, _ -> "M$q 9h1.6v-4h1.6v4h2.6v-4h1.6v4h1.6v9h-3.5v${h - 20}h-2v${20 - h}h-3.5Z" }
        else -> each(2f, x - 9.99f, 12f) { q, n -> val y = h * (if (n % 2 != 0) 0.27f else 0.73f)
            "M${q + 2.4f} ${y - 1.9f}V${y + 1.9f}Q$q ${y + 2} $q ${y}Q$q ${y - 2} ${q + 2.4f} ${y - 1.9f}ZM${q + 3.6f} ${y - 1.7f}Q${q + 9.6f} ${y - 4} ${q + 9.8f} ${y}Q${q + 9.6f} ${y + 3.6f} ${q + 3.6f} ${y + 1.7f}Z" } }
    val lines = when (k) {
        "leap" -> "M0 1.5H10M3 1.5V$h" + each(kotlin.math.ceil(x / 8) * 8 + 4, w - 18, 8f) { q, _ -> "M$q ${dive(q)}L${q + 4} ${dive(q + 4)}" } +
            listOf(4, 8, 7, 9, 7, 4).withIndex().joinToString("") { (n, a) -> "M${w - 15 + n * 2.6f} ${h}L${w - 17 + n * 3.4f} ${h - a}" }
        "facetbar" -> each(1f, w - 13.99f, 12f) { q, _ -> if (q + 8 > x) "M${q + 5} ${m - 7}H${q + 13}L${q + 8.4f} ${m + 7}H${q + 0.4f}Z" else "" }
        "spit" -> "M0 9H${w}M2 5L4 9L6 5M4 9V${h}M${w - 6} 5L${w - 4} 9L${w - 2} 5M${w - 4} 9V$h" + each(7f, w - 15.99f, 13f) { q, _ -> if (q > x) "M$q ${h - 1}V${h - 5}H${q + 9}V${h - 1}Z" else "" }
        "conduit" -> "M0 3H${w}M0 ${h - 1}H$w" + each(3f, w - 8.99f, 14f) { q, _ -> if (q + 9 > x) "M$q 9h9v9h-9ZM${q + 2.8f} 11.6v3.4M${q + 6.2f} 11.6v3.4" else "" }
        else -> "M0 1H${w}M0 ${h - 1}H${w}M$x ${m}H$w" + each(34f, w - 8, 52f) { q, n -> if (q > x) (if (n % 2 != 0) "M$q 1V$m" else "M$q ${m}V${h - 1}") else "" } }
    val thumb = when (k) {
        "leap" -> { val c = x.coerceIn(9f, w - 9); "M${c - 5.24f} ${dive(x) + 4.09f}l-0.32 -0.54l-0.48 -0.77l-0.39 -0.9l-0.05 -0.92l0.39 -0.95l0.69 -1.04l0.88 -1.03l0.96 -0.95l1.04 -0.88l1.16 -0.85l1.27 -0.74l1.38 -0.59l1.68 -0.38l1.92 -0.22l1.77 -0.12l1.22 -0.09l-1.73 6.42l-2.85 0.05l1.07 2.3l-1.03 0.92l-1.49 1.26l-1.64 0.83l-1.92 -0.02l-2.07 -0.44l-1.46 -0.35l-2.53 2.94l-0.7 -0.9z" }
        "facetbar" -> { val c = x.coerceIn(11f, w - 11); "M${c - 11} ${m - 5}h3.4v1.2q3.6 -2.6 8 -0.8h9q2 1.8 0 3.6h-5q1.2 1.8 -0.8 3q0.4 2 -1.8 2.6q-1 1.8 -3.8 1.4q-3.4 0 -5.6 -1.4v1.4h-3.4z" }
        "spit" -> { val c = x.coerceIn(10f, w - 10); "M${c + 4.76f} ${9 - 2.59f}l0.54 -0.08l0.72 -0.13l0.48 -0.23l-0.08 -0.4l-0.32 -0.5l-0.16 -0.47l0.17 -0.44l0.33 -0.4l0.41 -0.26l0.52 -0.06l0.58 0.08l0.48 0.24l0.33 0.46l0.22 0.63l0.09 0.59l-0.15 0.51l-0.27 0.48l-0.09 0.44l0.28 0.34l0.47 0.29l0.37 0.39l0.2 0.56l0.09 0.66l-0.06 0.56l-0.32 0.44l-0.47 0.34l-0.49 0.19l-0.48 -0.04l-0.49 -0.2l-0.35 -0.3l-0.08 -0.49l0.05 -0.6l-0.12 -0.39l-0.53 -0.05l-0.7 0.15l-0.51 0.33l-0.02 0.55l0.18 0.73l-0.08 0.76l-0.5 0.83l-0.75 0.87l-0.97 0.69l-1.27 0.47l-1.48 0.28l-1.37 0.07l-1.2 -0.23l-1.08 -0.46l-0.83 -0.49l-0.41 -0.55l-0.15 -0.6l-0.25 -0.38l-0.6 -0.03l-0.69 0.18l-0.45 0.29l0.08 0.4l0.32 0.5l0.16 0.47l-0.17 0.44l-0.33 0.4l-0.41 0.26l-0.52 0.06l-0.58 -0.08l-0.48 -0.24l-0.33 -0.46l-0.22 -0.63l-0.09 -0.59l0.15 -0.51l0.27 -0.48l0.09 -0.44l-0.28 -0.34l-0.47 -0.29l-0.37 -0.39l-0.2 -0.56l-0.09 -0.66l0.06 -0.56l0.32 -0.44l0.47 -0.34l0.49 -0.19l0.48 0.04l0.49 0.2l0.35 0.3l0.08 0.49l-0.05 0.6l0.12 0.39l0.53 0.07l0.7 -0.14l0.51 -0.36l0.02 -0.69l-0.17 -0.91l0.17 -0.9l0.76 -0.87l1.1 -0.87l1.23 -0.65l1.39 -0.37l1.53 -0.17l1.28 0.03l0.88 0.27l0.64 0.45l0.51 0.51l0.4 0.57l0.27 0.62z" }
        "conduit" -> { val c = x.coerceIn(7f, w - 7); "M${c - 3.6f} ${m - 3.4f}v-6.6h2.2v6.6h2.8v-6.6h2.2v6.6h2v7.4q0 3.4 -3.6 3.8v4.2h-4v-4.2q-3.6 -0.4 -3.6 -3.8v-7.4z" }
        else -> { val c = x.coerceIn(10f, w - 10); "M${c - 5} ${m + 1.6f}h2.2v-2.6h5.6v2.6h2.2v10.8h-10zm10 0l4.6 -4l-2.4 -3l-4.4 4zm-5.6 -14.2q3.8 3.8 2.6 7.6q-1 2.2 -2.8 2.2q-2.2 0 -3 -2.2q-0.6 -3.6 3.2 -7.6z" } }
    translate(0f, size.height / 2 - m * u) {
        if (fill.isNotEmpty()) drawPath(dpPath(fill, u), liquid)
        drawPath(dpPath(lines, u), lineInk, style = Stroke(1.5f * u))
        val body = dpPath(thumb, u)
        drawPath(body, when (k) { "leap", "facetbar" -> p["foam"]; "spit" -> p["cherry"]; else -> p.accent }); drawPath(body, p.ink, style = Stroke(1.5f * u))
    }
}

// group eight's outlines (Outline.qml), in dp: a mat and a painted wall, both plain; an opening under a beam; a block of paint cut with a knife; a wall
// under stone brackets. "peeling" on a low panel and "peeling-apps": a bare strip down one side, no curls
internal fun groupEight(kind: String, w: Float, h: Float, tall: Boolean): String? { val y = riseEight(kind, tall); return when (kind.removeSuffix("-apps")) {
    "mat", "peeling" -> "M0 0H${w}V${h}H0Z"
    "timbered", "tracery" -> "M0 ${y}H${w}V${h}H0Z"
    "impasto" -> { val k = if (tall) 1f else 0.5f; "M0 ${3 * k}L${w * 0.3f} 0L${w - 5 * k} ${2 * k}L$w ${h * 0.42f}L${w - 2 * k} ${h - 2 * k}L${w * 0.6f} ${h}L${2 * k} ${h - 3 * k}L${1.4f * k} ${h * 0.82f}Z" }
    else -> null
} }
private fun riseEight(kind: String, tall: Boolean) = when (kind) { "timbered" -> if (tall) 11f else 5f; "tracery" -> if (tall) 13f else 5f; else -> 0f }

// group eight's parts, as Outline.qml's five(n): the cloth ends, their diamonds and the weave; the bare wall, the curl's shadow and the curl; posts, beam
// and wedges; the pushed-up paint and the ridge of light; the stone brackets, their points and the sill
private fun partsEight(kind: String, size: Size, p: Palette, d: Density): Pair<DrawScope.() -> Unit, DrawScope.() -> Unit> {
    val u = d.density; val w = size.width / u; val h = size.height / u; val t = tallForm(h, d); val y = riseEight(kind, t)
    val brass = p["brass"]; val foam = p["foam"]; val dark = p.surface.luminance() < 0.4f; val deep = if (dark) p["sunken"] else p.ink; val edge = p.ink.copy(alpha = 0.5f)
    val over = ArrayList<DrawScope.() -> Unit>()
    fun fill(s: String, c: Color, holes: Boolean = false) { val path = dpPath(s, u); if (holes) path.fillType = PathFillType.EvenOdd; over += { drawPath(path, c) } }
    fun line(s: String, c: Color, k: Float = 1f) { val path = dpPath(s, u); over += { drawPath(path, c, style = Stroke(k * u)) } }
    when (kind.removeSuffix("-apps")) {
        "mat" -> { val a = if (t) -5f else -2f; val b = if (t) 8f else 3.4f; val m = (a + b) / 2
            if (t) line(generateSequence(9f) { it + 9 }.takeWhile { it < h - 3 }.joinToString("") { "M$b ${it}H${w - b}" }, p.ink.copy(alpha = 0.09f))
            fill("M$a 0H${b}V${h}H${a}ZM${w - b} 0H${w - a}V${h}H${w - b}Z", brass)
            if (t) { val k = max(1, (h / 26).roundToInt()); fill((0 until k).joinToString("") { val z = (it + 0.5f) * h / k; listOf(m, w - m).joinToString("") { x -> "M$x ${z - 4.4f}L${x + 3} ${z}L$x ${z + 4.4f}L${x - 3} ${z}Z" } }, foam) } }
        "peeling" -> if (t && (h < 240 || kind.endsWith("-apps"))) { // the quiet form: down the right side the paint is gone, a ragged border, its broken edge pale over a shadow
            val k = max(4, (h / 7).roundToInt()); val deeps = floatArrayOf(5f, 6.4f, 3.8f, 6.8f, 5.4f, 7f, 4.2f, 5.8f, 3.4f, 6.2f, 4.8f)
            val ragged = (0..k).joinToString("L", "M") { i -> val e = min(1f, min(i, k - i) / 2f); "${w - deeps[i % 11] * (0.35f + 0.65f * e)} ${h * i / k}" }
            fill("${ragged}L$w ${h}V0Z", p["liquid"]); line(ragged, Color.Black.copy(alpha = 0.45f), 2.6f); line(ragged, foam, 1.2f) }
        else if (t) { val c = w * 0.64f; val z = h * 0.62f; val l = min(34f, w * 0.12f) // u along the edge, v in from it
            fun at(s: ((Float, Float) -> String) -> String) = s { a, v -> "${c + a * l} $v" } + s { a, v -> "${w - v * 0.7f} ${z + a * 28}" }
            fill(at { "M${it(-1.15f, 0f)}L${it(-0.94f, 3f)}L${it(-1.02f, 6f)}L${it(-0.8f, 8f)}L${it(0.86f, 10f)}L${it(1.02f, 6.4f)}L${it(0.9f, 4f)}L${it(1.2f, 0f)}Z" }, p["liquid"])
            fill(at { "M${it(-0.85f, 8f)}L${it(-0.6f, 12.4f)}L${it(-0.26f, 15.6f)}L${it(-0.06f, 21.4f)}L${it(0.18f, 18f)}L${it(0.4f, 19.2f)}L${it(0.72f, 13.4f)}L${it(1.1f, 8.6f)}L${it(0.4f, 11f)}L${it(-0.2f, 9.8f)}Z" }, Color.Black.copy(alpha = 0.45f))
            val curl = at { "M${it(-0.95f, 5f)}L${it(-0.7f, 9.4f)}L${it(-0.36f, 12.6f)}L${it(-0.16f, 18.4f)}L${it(0.08f, 15f)}L${it(0.3f, 16.2f)}L${it(0.62f, 10.4f)}L${it(1f, 5.6f)}L${it(0.3f, 8f)}L${it(-0.3f, 6.8f)}Z" }
            fill(curl, foam); line(curl, deep) }
        "timbered" -> { val q = if (t) 5f else 2f; val a = if (t) -5f else -1.6f; val o = if (t) 9f else 3f; val b = y - (if (t) 1f else 0.4f); val v = b / 2; val e = if (t) 2.6f else 1.4f
            val wood = "M$a ${b - 1}H${q}V${h}H${a}ZM${w - q} ${b - 1}H${w - a}V${h}H${w - q}ZM${-o} 0H${w + o}A$e $v 0 0 1 ${w + o} ${b}H${-o}A$e $v 0 0 1 ${-o} 0Z"
            fill(wood, brass); line(wood, edge)
            fill("M${w + o + e * 0.8f} ${v}A${e * 0.8f} ${v * 0.8f} 0 1 1 ${w + o - e * 0.8f} ${v}A${e * 0.8f} ${v * 0.8f} 0 1 1 ${w + o + e * 0.8f} ${v}Z", foam) // the sawn end
            if (t) { line("M${4 - o} ${b * 0.72f}H${w * 0.4f}M${w * 0.52f} ${b * 0.72f}H${w + o - 8}M${q - 2.4f} ${b + 14}V${h - 5}M${w - a - 2.4f} ${b + 14}V${h - 5}", deep)
                val wedge = "M$q ${b}H${q + 11}L$q ${b + 13}ZM${w - q} ${b}H${w - q - 11}L${w - q} ${b + 13}Z"; fill(wedge, brass); line(wedge, deep) } }
        "impasto" -> { val k = if (t) 1f else 0.5f
            fill("M${w - 2 * k} ${h - 2 * k}L${w * 0.6f} ${h}L${2 * k} ${h - 3 * k}L${9 * k} ${h - 6 * k}L${w * 0.6f} ${h - 4 * k}L${w - 7 * k} ${h - 7 * k}L${w - 5 * k} ${h * 0.5f}L$w ${h * 0.42f}Z", brass)
            fill("M0 ${3 * k}L${w * 0.3f} 0L${w - 5 * k} ${2 * k}L${w * 0.78f} ${5.5f * k}L${w * 0.44f} ${4 * k}L${w * 0.2f} ${7 * k}L${7 * k} ${7.5f * k}L${5 * k} ${h * 0.5f}L${1.4f * k} ${h * 0.82f}Z", foam) }
        else -> { val c = if (t) min(74f, w * 0.3f) else 19f; val o = if (t) 4f else 1.6f
            fun side(x: Float, s: Float) = "M${x - s * o} ${y + 1.5f}V${if (t) 1f else 0.6f}H${x + s * (if (t) 5 else 2)}Q${x + s * c * 0.2f} ${y * 0.74f} ${x + s * c} ${y + 1.5f}Z" + (if (t) disc(x + s * 5, y - 5, 2f) + disc(x + s * 12.4f, y - 2.6f, 1.3f) else "")
            val stone = side(0f, 1f) + side(w, -1f) + (if (t) "M${-o} ${y + 1}H1.6V${h}H${-o}ZM${w - 1.6f} ${y + 1}H${w + o}V${h}H${w - 1.6f}ZM${-o - 3} ${h - 5}H${w + o + 3}V${h}H${-o - 3}Z" else "")
            fill(stone, brass, holes = true); line(stone, edge)
            if (t) fill("M${-o - 1} 1.4L0.5 -4L6 1.4ZM${w + o + 1} 1.4L${w - 0.5f} -4L${w - 6} 1.4Z", foam) }
    }
    return Pair({}, { for (part in over) part() })
}

// group eight's sliders (CremaFill.qml), laid as trackFour's: "combo" slanted hits that grow, a wrapped fist; "static" noise on a radio's scale, a pointer;
// "pitline" a rope with knots, a hook; "smear" one knife stroke that thins out, a palette knife; "coils" a whip in waves, its handle
private fun DrawScope.trackEight(k: String, w: Float, x: Float, u: Float, p: Palette, lineInk: Color, liquid: Color) {
    val h = 28f; val m = h / 2
    fun each(from: Float, to: Float, step: Float, f: (Float, Int) -> String) = buildString { var q = from; var n = 0; while (q < to) { append(f(q, n++)); q += step } }
    val fill = when (k) {
        "combo" -> each(1f, x - 7.99f, 11f) { q, _ -> val a = 5 + 8 * q / w; "M${q + 4} ${m - a}H${q + 11}L${q + 7} ${m + a}H${q}Z" }
        "static" -> each(1f, x - 2.39f, 4f) { q, n -> val a = 1.5f + 9 * kotlin.math.abs(kotlin.math.sin(n * 2.4f) * kotlin.math.cos(n * 0.7f)); "M$q ${m - a}h2.4V${m + a}h-2.4Z" }
        "pitline" -> if (x < 1) "" else "M0 ${m - 2.6f}H${x}V${m + 2.6f}H0Z" + each(16f, x - 4.99f, 30f) { q, _ -> "M${q - 4} ${m - 2.6f}V${m + 2.6f}Q$q ${m + 8} ${q + 4} ${m + 2.6f}V${m - 2.6f}Q$q ${m - 8} ${q - 4} ${m - 2.6f}Z" }
        "smear" -> if (x < 3) "" else "M0 ${m - 8}Q${x * 0.3f} ${m - 11} ${x * 0.6f} ${m - 7}T$x ${m - 2.6f}V${m + 2.6f}Q${x * 0.7f} ${m + 5} ${x * 0.42f} ${m + 7.4f}T0 ${m + 8.6f}L3 ${m + 4}L0 ${m + 1}L4 ${m - 3}Z"
        else -> if (x < 2) "" else { val at = generateSequence(0f) { it + 2 }.takeWhile { it < x }.toList() + x; fun wave(q: Float) = m - 6.5f * kotlin.math.sin(q / 4.2f)
            "M" + at.joinToString("L") { "$it ${wave(it) - 2.1f}" } + "L" + at.asReversed().joinToString("L") { "$it ${wave(it) + 2.1f}" } + "Z" } }
    val lines = when (k) {
        "combo" -> each(1f, w - 7.99f, 11f) { q, _ -> val a = 4 + 8 * q / w; if (q + 8 > x) "M${q + 3.6f} ${m - a}H${q + 10}L${q + 6.4f} ${m + a}H${q}Z" else "" }
        "static" -> "M$x ${m}H$w" + each(1f, w, 13f) { q, n -> "M$q ${h - 0.5f}V${h - (if (n % 4 != 0) 3 else 6)}" }
        "pitline" -> "M1 ${m - 8}V${m + 8}" + each(kotlin.math.ceil(x / 9) * 9 + 9, w - 4.99f, 9f) { q, _ -> "M$q ${m}h5" }
        "smear" -> "M$x ${m - 9}H${w}V${m + 9}H$x"
        else -> "M$x ${m}H${w}M${w - 0.7f} ${m - 5}V${m + 5}" }
    val thumb = when (k) {
        "combo" -> { val c = x.coerceIn(9f, w - 9); "M${c + -9.0f} ${m + -4.6f}h2.2v9.2h-2.2zm3 0h2.2v9.2h-2.2zm3 -0.6q2 -1.8 4.4 -1.2q2 -0.6 3.6 0.8q2.6 0 2.8 2.4q1.4 1.2 0.6 3q0.8 1.8 -0.8 3q-0.2 2.4 -2.8 2.4h-7.8z" }
        "static" -> { val c = x.coerceIn(5f, w - 5); "M${c + -1.4f} ${m + -9.6f}h2.8v14.8h-2.8zm-3 14.8h8.8v5.2h-8.8z" }
        "pitline" -> { val c = x.coerceIn(11f, w - 11); "M${c + -5.97f} ${m + -0.9f}l1.72 -0.03l2.48 -0.06l2.59 -0.01l2.06 0.1l1.42 0.17l1.08 0.22l0.72 0.27l0.53 0.25l0.38 0.5l0.3 0.74l0.14 0.82l-0.02 0.66l-0.25 0.7l-0.26 1.02l-0.65 0.75l-0.49 0.38l-0.49 0.05l-0.99 0.22l-0.99 -0.31l-0.83 0.17l-0.16 0.58l0.59 0.59l1.06 0.32l1.24 0.63l1.41 -0.21l1.16 -0.81l0.93 -1.08l1 -1.1l0.46 -1.36l0.07 -1.4l-0.25 -1.4l-0.54 -1.33l-0.88 -1.15l-1.08 -0.88l-1.29 -0.5l-1.42 -0.3l-1.66 -0.21l-2.24 -0.1l-2.69 0.01l-2.5 0.06l-1.72 0.03zm0.17 -1.5a3.2 3.2 0 1 1 -6.4 0a3.2 3.2 0 1 1 6.4 0zm-2 0a1.2 1.2 0 1 0 -2.4 0a1.2 1.2 0 1 0 2.4 0z" }
        "smear" -> { val c = x.coerceIn(11f, w - 11); "M${c + -11.0f} ${m + -2.2f}h7v1.2h3.4l2 -3.6h5.6q3 0 4 4.6q-1 4.6 -4 4.6h-5.6l-2 -3.6h-3.4v1.2h-7z" }
        else -> { val c = x.coerceIn(11f, w - 11); "M${c + -10.4f} ${m + -3.0f}q-2 3 0 6h2.4v-1h2.4v-4h-2.4v-1zm5.6 1h2.4v4h-2.4zm3.2 0h2.4v4h-2.4zm3.2 -0.8h2.4v1.2l6.6 0.8v1.6l-6.6 0.8v1.2h-2.4z" } }
    translate(0f, size.height / 2 - m * u) {
        if (fill.isNotEmpty()) drawPath(dpPath(fill, u).apply { fillType = PathFillType.EvenOdd }, liquid)
        drawPath(dpPath(lines, u), lineInk, style = Stroke(1.5f * u))
        val body = dpPath(thumb, u).apply { fillType = PathFillType.EvenOdd }
        drawPath(body, when (k) { "combo" -> p["foam"]; "static" -> p["cherry"]; else -> p["brass"] }); drawPath(body, p.ink, style = Stroke(1.5f * u))
    }
}

// group nine's outlines (Outline.qml), in dp: a steel plate with cut upper corners; the panel between a beam's flanges; a plain wall; a slab broken at its
// lower corners; canvas over hoops. "-apps", the quiet forms: a short slot; thin flanges; stones at the corners only; no tall blades; no zip
internal fun groupNine(kind: String, w: Float, h: Float, tall: Boolean): String? { val o = kind.removeSuffix("-apps"); val y = riseNine(o, tall); return when (o) {
    "grate" -> { val c = if (tall) 7f else 3f; "M$c 0H${w - c}L$w ${c}V${h}H0V${c}Z" }
    "girder" -> "M0 ${y - 1}H${w}V${h - (if (tall) 7 else 2)}H0Z"
    "quoins" -> "M0 0H${w}V${h}H0Z"
    "turf" -> { val c = if (tall) 12f else 5f; "M0 ${y}H${w}V${h - c * 1.3f}L${w - c * 0.4f} ${h - c * 0.6f}L${w - c * 1.4f} ${h}H${c * 1.1f}L${c * 0.7f} ${h - c * 0.5f}L0 ${h - c * 0.9f}Z" }
    "habitat" -> { val k = if (tall) 3 else 1; val b = if (tall) 5f else 2f; val z = h / k
        "M$b 0H${w - b}" + (0 until k).joinToString("") { "Q${w + b} ${(it + 0.5f) * z} ${w - b} ${(it + 1) * z}" } + "H$b" + (k downTo 1).joinToString("") { "Q${-b} ${(it - 0.5f) * z} $b ${(it - 1) * z}" } + "Z" }
    else -> null
} }
private fun riseNine(kind: String, tall: Boolean) = when (kind) { "girder" -> if (tall) 9f else 4f; "turf" -> if (tall) 9f else 5f; else -> 0f }

// group nine's parts, as Outline.qml's five(n): the fire, its lintel and bars; the flanges and the light on them; the stones; the grass and the cracks; the
// hoops' ends, the seams and the zip
private fun partsNine(kind: String, size: Size, p: Palette, d: Density): Pair<DrawScope.() -> Unit, DrawScope.() -> Unit> {
    val u = d.density; val w = size.width / u; val h = size.height / u; val t = tallForm(h, d); val o = kind.removeSuffix("-apps"); val y = riseNine(o, t); val quiet = kind != o
    val brass = p["brass"]; val foam = p["foam"]; val dark = p.surface.luminance() < 0.4f; val deep = if (dark) p["sunken"] else p.ink; val edge = p.ink.copy(alpha = 0.5f)
    val over = ArrayList<DrawScope.() -> Unit>()
    fun fill(s: String, c: Color) { val path = dpPath(s, u); over += { drawPath(path, c) } }
    fun line(s: String, c: Color, k: Float = 1f) { val path = dpPath(s, u); over += { drawPath(path, c, style = Stroke(k * u)) } }
    when (o) {
        "grate" -> { val a = if (quiet) w / 2 - 26 else if (t) 14f else 8f; val z = h - (if (t) 10f else 3.4f); val b = h - (if (t) 3f else 1f)
            fill("M$a ${z}H${w - a}V${b}H${a}Z", p["liquid"])
            val k = max(2, ((w - 2 * a) / (if (t) 8 else 6)).roundToInt()); val s = (w - 2 * a) / k; val r = if (t) 1.5f else 1f
            fill((if (t) "M${a - 2} ${z - 2}H${w - a + 2}V${z}H${a - 2}Z" else "") + (0..k).joinToString("") { "M${a + it * s - r} ${z}h${2 * r}V${b}h${-2 * r}Z" }, deep) }
        "girder" -> { val o2 = if (t) 6f else 2f; val k = if (!t) 3f else if (quiet) 4f else 7f; val f = if (t) 4f else 1.4f; val up = if (t && quiet) 3f else 0f; val z = h - (if (t) 7 else 2) + up
            val steel = "M${-o2} ${up}H${w + o2}V${up + k}H${w + f}Q$w ${up + k} $w ${up + k + f}H0Q0 ${up + k} ${-f} ${up + k}H${-o2}ZM${-o2} ${h}V${z}H${-f}Q0 $z 0 ${z - f}H${w}Q$w $z ${w + f} ${z}H${w + o2}V${h}Z"
            fill(steel, brass); line(steel, edge); fill("M${1 - o2} ${up + 1}H${w + o2 - 1}V${up + (if (t) 2.6f else 1.8f)}H${1 - o2}Z", foam) }
        "quoins" -> { val m = if (t) max(4, (h / max(20f, h / 9)).roundToInt()) else 3; val tl = floatArrayOf(1.4f, 0.8f, 1.1f, 0.7f, 1.6f, 0.9f, 0.75f); val dp = if (t) floatArrayOf(1f, 0.4f, 0.75f, 0f, 0.9f, 0.55f, 0.35f) else floatArrayOf(1f, 0f, 0.7f, 0.6f, 0f, 1f) // no two alike, and bare wall between some
            val stones = listOf(0, 3).joinToString("") { e -> val sum = (0 until m).sumOf { tl[(it + e) % 7].toDouble() }.toFloat(); var y0 = 0f
                (0 until m).joinToString("") { val s = tl[(it + e) % 7] * h / sum; val q = dp[(it + e) % dp.size]; val a = q * (if (t) 10 else 5); val b = q * (if (t) 6 else 2); val top = y0; y0 += s
                    if (q == 0f || quiet && it in 2..m - 3) "" else if (e > 0) "M${w - a} ${top}H${w + b}V${top + s}H${w - a}Z" else "M${-b} ${top}H${a}V${top + s}H${-b}Z" } }
            fill(stones, brass); line(stones, edge) }
        "turf" -> { val a = y - (if (t) 3.6f else 2f); val m = max(4, (w / (if (t) 7 else 5)).roundToInt()); val s = (w + 4) / m; val deeps = floatArrayOf(2.6f, 4.4f, 3f, 5f, 2.4f, 3.8f); val k = if (t) 1f else 0.55f
            val blades = if (quiet) emptyList() else if (t) listOf(Triple(0.05f, 9f, -2f), Triple(0.07f, 6f, 2f), Triple(0.31f, 6f, 2f), Triple(0.72f, 7f, -2f), Triple(0.93f, 6f, -2f), Triple(0.955f, 10f, 3f)) else listOf(Triple(0.12f, 4f, -1f), Triple(0.86f, 4.4f, 1f))
            fill("M-2 ${a}H${w + 2}V${y + 1}" + (m downTo 1).joinToString("") { "L${-2 + (it - 0.5f) * s} ${y + deeps[it % 6] * k}L${-2 + (it - 1) * s} ${y + 0.8f}" } + "Z" +
                blades.joinToString("") { (at, v, b) -> val x = at * w; "M${x - 1.3f} ${a + 0.4f}Q${x - 0.6f} ${a - v * 0.5f} ${x + b} ${a - v}Q${x + 1.3f} ${a - v * 0.5f} ${x + 1.3f} ${a + 0.4f}Z" }, p["sage"])
            if (t) line("M2 ${h * 0.66f}l7 3l3 7M${w - 1} ${h * 0.42f}l-7 4l-1 7", p.ink.copy(alpha = 0.45f)) }
        else -> if (t) { val seams = listOf(h / 3, h * 2 / 3)
            fill(seams.joinToString("") { z -> listOf(-1.6f, w - 5).joinToString("") { x -> "M$x ${z - 1.6f}h6.6v3.2h-6.6Z" } }, brass)
            line(seams.joinToString("") { z -> "M9 ${z}H20M${w - 9} ${z}H${w - 20}" }, p.ink.copy(alpha = 0.45f))
            if (!quiet) { fill("M${w - 6.6f} ${h * 0.4f}h3.6V${h * 0.6f}h-3.6Z", foam)
                line(generateSequence(h * 0.4f + 2) { it + 3 }.takeWhile { it < h * 0.6f }.joinToString("") { "M${w - 6.2f} ${it}h2.8" }, p.ink.copy(alpha = 0.6f)) } }
    }
    return Pair({}, { for (part in over) part() })
}

// group nine's sliders (CremaFill.qml), laid as trackFour's: "coalbed" lumps that glow, a shovel; "downpour" rain under a ledge, a pipe's mouth; "embers"
// ash with glowing dots, a sword laid flat; "updraft" small clouds, a little plane; "furrow" plants, a trowel
private fun DrawScope.trackNine(k: String, w: Float, x: Float, u: Float, p: Palette, lineInk: Color, liquid: Color) {
    val h = 28f; val m = h / 2
    fun each(from: Float, to: Float, step: Float, f: (Float, Int) -> String) = buildString { var q = from; var n = 0; while (q <= to) { append(f(q, n++)); q += step } }
    val fill = when (k) {
        "coalbed" -> each(0f, x - 10, 10.5f) { q, n -> val a = m + (if (n % 2 == 1) -2.4f else 2f); val b = 5f + n % 3; "M${q + 0.4f} ${a + 1}L${q + 2.6f} ${a - b}L${q + 7} ${a - b - 0.8f}L${q + 10} ${a - 1}L${q + 8.4f} ${a + b}L${q + 3} ${a + b + 0.6f}Z" }
        "downpour" -> (if (x < 2) "" else "M0 ${m - 11}H${x}V${m - 8.4f}H0Z") + each(5f, x - 2, 4.6f) { q, n -> (0..1).joinToString("") { i -> val a = m - 6 + (n * 5 % 7) + i * 8.4f; val b = min(a + 5.6f, m + 11); "M$q ${a}h1.9L${q + 0.4f} ${b}h-1.9Z" } }
        "embers" -> (if (x < 2) "" else "M0 ${m + 9}V${m + 5.4f}Q${x * 0.25f} ${m + 3.6f} ${x * 0.5f} ${m + 5}T$x ${m + 5.4f}V${m + 9}Z") + each(5f, x - 3, 7.6f) { q, n -> disc(q, m - 7 + (n * 5 % 8) * 1.2f, 1.5f + (n * 3 % 4) * 0.55f) }
        "updraft" -> each(0f, x - 17, 19f) { q, n -> val y = m + (if (n % 2 == 1) 1.6f else 6f); "M${q + 3} ${y}A3.6 3.6 0 0 1 ${q + 4} ${y - 7}A4.6 4.6 0 0 1 ${q + 12.6f} ${y - 7.6f}A3.9 3.9 0 0 1 ${q + 14.4f} ${y}Z" }
        else -> { val y = m + 7; (if (x < 2) "" else "M0 ${y}H${x}V${y + 3}H0Z") + each(7f, x - 6, 13f) { q, _ -> "M${q - 0.8f} ${y}V${y - 9}H${q + 0.8f}V${y}ZM$q ${y - 2}Q${q - 6} ${y - 2.6f} ${q - 6} ${y - 8.6f}Q${q - 0.6f} ${y - 8} $q ${y - 2}ZM$q ${y - 2}Q${q + 6} ${y - 2.6f} ${q + 6} ${y - 8.6f}Q${q + 0.6f} ${y - 8} $q ${y - 2}ZM$q ${y - 8}Q${q - 3.4f} ${y - 11.6f} $q ${y - 16}Q${q + 3.4f} ${y - 11.6f} $q ${y - 8}Z" } } }
    val next = { step: Float, from: Float -> kotlin.math.ceil((x - from) / step) * step + from }
    val lines = when (k) {
        "coalbed" -> each(0f, w - 10, 10.5f) { q, n -> val a = m + (if (n % 2 == 1) -2.4f else 2f); val b = 4f + n % 3; if (q + 10 > x) "M${q + 1.2f} ${a + 1}L${q + 3} ${a - b}L${q + 7} ${a - b - 0.6f}L${q + 9.4f} ${a - 1}L${q + 8} ${a + b}L${q + 3.2f} ${a + b}Z" else "" }
        "downpour" -> "M$x ${m - 9.7f}H${w}M$x ${m + 10}H$w"
        "embers" -> each(next(11f, 0f), w - 7, 11f) { q, _ -> "M$q ${m + 7.6f}q3.5 -3.4 7 0" }
        "updraft" -> each(x, w - 16, 16f) { q, _ -> "M$q ${m + 2}q4 -4.4 8 0t8 0" }
        else -> "M$x ${m + 9.4f}H$w" + each(next(13f, 7f), w - 5, 13f) { q, _ -> "M${q - 4} ${m + 9}q4 -6 8 0" } }
    val thumb = when (k) {
        "coalbed" -> { val c = x.coerceIn(11f, w - 11); "M${c + -11.0f} ${m + -3.4f}h3.4v2.2h6.6v-3.6h6.4l5.6 2.2v5.2l-5.6 2.2h-6.4v-3.6h-6.6v2.2h-3.4z" }
        "downpour" -> { val c = x.coerceIn(9f, w - 9); "M${c + -9.0f} ${m + -8.4f}h9q6 0 6 6v5h2v4h-12v-4h2v-3h-7z" }
        "embers" -> { val c = x.coerceIn(12f, w - 12); "M${c + -11.6f} ${m + -2.0f}h2.4v0.9h3.2v-3.9h2.4v3h11.2l4 2l-4 2h-11.2v3h-2.4v-3.9h-3.2v0.9h-2.4z" }
        "updraft" -> { val c = x.coerceIn(9f, w - 9); "M${c + -9.6f} ${m + -4.0f}h2l1.6 2.7h3.8l-2.2 -8.7h3l4.8 8.4h3.2v-2.4h2v8h-2v-2.4h-3.2l-4.8 8.4h-3l2.2 -8.7h-3.8l-1.6 2.7h-2z" }
        else -> { val c = x.coerceIn(12f, w - 12); "M${c + -11.6f} ${m + -2.2f}h6.2v1.2h4q2 -3.8 6 -3.6l7 4.6l-7 4.6q-4 0.2 -6 -3.6h-4v1.2h-6.2z" } }
    translate(0f, size.height / 2 - m * u) {
        if (fill.isNotEmpty()) drawPath(dpPath(fill, u), liquid)
        if (lines.isNotEmpty()) drawPath(dpPath(lines, u), lineInk, style = Stroke(1.5f * u))
        val body = dpPath(thumb, u)
        drawPath(body, when (k) { "embers" -> p["foam"]; "updraft" -> p["cherry"]; else -> p["brass"] }); drawPath(body, p.ink, style = Stroke(1.5f * u))
    }
}

// the older looks' first five outlines (Outline.qml), in dp: a mirror, its upper corners round; a hull over its float; round shoulders; boards stepping out
// down both sides; a tent wider at its foot. "-apps", the quiet forms: bulbs at the upper corners only; no beams; no cuffs; no balloons; no pegs
internal fun olderOne(kind: String, w: Float, h: Float, tall: Boolean): String? { val o = kind.removeSuffix("-apps"); val y = riseOlder(o, h, tall); return when (o) {
    "vanity" -> { val r = vanityCorner(w, h, tall); val z = h - (if (tall) 6f else 2.4f); "M0 ${z}V${r}A$r $r 0 0 1 $r 0H${w - r}A$r $r 0 0 1 $w ${r}V${z}Z" }
    "outrigger" -> { val f = h - (if (tall) 11 else 8); val c = if (tall) 6f else 4f; val a = if (tall) 30f else 12f; val b = if (tall) 52f else 24f; "M$c 0H${w - c}Q$w 0 $w ${c}V${f - a}Q$w $f ${w - b} ${f}H${b}Q0 $f 0 ${f - a}V${c}Q0 0 $c 0Z" }
    "collar" -> { val s = min(if (tall) 24f else (h - y) * 0.4f, w / 4); "M0 ${h}V${y + s}Q0 $y ${s * 1.3f} ${y}H${w - s * 1.3f}Q$w $y $w ${y + s}V${h}Z" }
    "clapboard" -> { val m = max(if (tall) 3 else 2, ((h - y) / (if (tall) 25 else 14)).roundToInt()); val s = (h - y) / m; val e = if (tall) 3.6f else 2f
        "M$e ${y}H${w - e}" + (1..m).joinToString("") { "L$w ${y + it * s}" + if (it < m) "H${w - e}" else "" } + "H0" + (m - 1 downTo 0).joinToString("") { "L$e ${y + it * s}" + if (it > 0) "H0" else "" } + "Z" }
    "awning" -> { val e = if (tall) 8f else 3f; "M$e ${y - 3}H${w - e}L$w ${h}H0Z" }
    else -> Older.outline(o, w, h, !tall)
} }
private fun riseOlder(kind: String, h: Float, tall: Boolean) = when (kind) { "collar" -> if (tall) 4f else 3f; "clapboard" -> if (h > 95 && tall) 7f else 0f; "awning" -> if (tall) 10f else 5f; else -> Older.rise(kind, h, h >= 60 && !tall) }
private fun vanityCorner(w: Float, h: Float, tall: Boolean) = min(if (tall) 30f else h * 0.45f, w / 4)

// their parts, as Outline.qml's five(n): the shelf and the bulbs; the beams, the float and the lashings; the collar and the cuffs; the balloons, their
// strings and the boards' edges; the awning's stripes, the ropes and the pegs
private fun partsOlder(kind: String, size: Size, p: Palette, d: Density): Pair<DrawScope.() -> Unit, DrawScope.() -> Unit> {
    val u = d.density; val w = size.width / u; val h = size.height / u; val t = tallForm(h, d); val o = kind.removeSuffix("-apps"); val y = riseOlder(o, h, t); val quiet = kind != o
    val brass = p["brass"]; val foam = p["foam"]; val deep = if (p.surface.luminance() < 0.4f) p["sunken"] else p.ink; val edge = p.ink.copy(alpha = 0.5f); val thin = p.ink.copy(alpha = 0.45f)
    val over = ArrayList<DrawScope.() -> Unit>()
    fun fill(s: String, c: Color) { val path = dpPath(s, u); over += { drawPath(path, c) } }
    fun line(s: String, c: Color, k: Float = 1f) { val path = dpPath(s, u); over += { drawPath(path, c, style = Stroke(k * u)) } }
    when (o) {
        in Older.outlines -> { // Outline.qml's older: the filled, the filled on top, the lines
            val night = p.surface.luminance() < 0.4f
            val (a, b, c) = when (o) { "banner" -> Triple(brass, if (p.surface.luminance() < 0.4f) p["liquid"] else p["cherry"], brass); "copperpot" -> Triple(brass, edge, edge); "raft" -> Triple(brass, foam, edge); "rounddoor" -> Triple(brass, p["sage"], edge); "leafroof" -> Triple(p["sage"], p["liquid"], p.surface)
                "elbow" -> Triple(brass, p["liquid"], edge); "ooze" -> Triple(p.accent, foam, edge)
                "longhouse" -> Triple(brass, androidx.compose.ui.graphics.lerp(brass, Color.White, 0.4f), edge); "lane" -> Triple(brass, if (night) p["sunken"] else p.ink, edge); "hedge" -> Triple(if (night) androidx.compose.ui.graphics.lerp(p["sage"], Color.Black, 0.28f) else p["sage"], p["sage"], edge)
                "shutters" -> Triple(if (night) androidx.compose.ui.graphics.lerp(p["liquid"], Color.Black, 0.28f) else p["liquid"], brass, edge); "steamer" -> Triple(brass, brass, edge)
                "tendrils" -> Triple(androidx.compose.ui.graphics.lerp(p["cherry"], Color.Black, 0.26f), p["cherry"], edge); "handheld", "clipboard" -> Triple(brass, edge, edge); "tablet", "lattice" -> Triple(brass, brass, edge)
                "greenhouse" -> Triple(foam, brass, edge); "scrapcube" -> Triple(brass, p["liquid"], edge); "prowrock" -> Triple(brass, androidx.compose.ui.graphics.lerp(brass, Color.Black, 0.26f), edge)
                "pelt" -> Triple(brass, androidx.compose.ui.graphics.lerp(brass, Color.White, if (night) 0.35f else 0.5f), edge); "cabinet" -> Triple(brass, foam, edge); "shelf" -> Triple(androidx.compose.ui.graphics.lerp(brass, Color.Black, if (night) 0.5f else 0.56f), androidx.compose.ui.graphics.lerp(brass, Color.White, 0.3f), edge); "tube" -> Triple(brass, p["liquid"], edge); "bumper" -> Triple(brass, androidx.compose.ui.graphics.lerp(brass, Color.White, 0.3f), edge)
                "coral" -> Triple(p["accent"], p["liquid"], edge); "flaskneck" -> Triple(brass, androidx.compose.ui.graphics.lerp(brass, Color.White, 0.35f), edge); "curvedeaves", "wings" -> Triple(brass, p["accent"], edge); "redcurtain" -> (if (night) Triple(Color(0xFFA3242C), brass, p["cherry"]) else Triple(p["cherry"], brass, androidx.compose.ui.graphics.lerp(p["cherry"], Color.Black, 0.33f))); "towelrail" -> Triple(brass, if (night) androidx.compose.ui.graphics.lerp(foam, Color.Black, 0.55f) else foam, p["accent"]); "chromeband" -> Triple(brass, foam, edge); "artdeco" -> Triple(brass, edge, brass)
                "ropedart" -> Triple(brass, foam, edge); "chips" -> Triple(p["accent"], if (night) p.surface else foam, edge); "camper" -> Triple(androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.52f), p["liquid"], p["liquid"]); "lightbar" -> Triple(if (night) p["liquid"] else p["accent"], p["cherry"], edge); "carrier" -> Triple(androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.52f), p["accent"], androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.52f))
                "papergrid" -> Triple(brass, foam, edge); "saucer" -> Triple(brass, brass, p["accent"]); "gingham" -> Triple(androidx.compose.ui.graphics.lerp(p.surface, p["accent"], 0.4f), p["accent"], p["accent"]); "sprigs" -> Triple(p["accent"], brass, p["sage"]); "rosette" -> Triple(brass, foam, androidx.compose.ui.graphics.lerp(brass, Color.Black, 0.33f)); "steelpass" -> Triple(androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.52f), brass, androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.75f)); "sofa" -> Triple(brass, brass, p["accent"]); "dune" -> Triple(brass, androidx.compose.ui.graphics.lerp(brass, Color.Black, 0.29f), edge)
                "cockpit" -> Triple(androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.52f), deep, edge); "pipe" -> Triple(p["sage"], androidx.compose.ui.graphics.lerp(brass, Color.Black, 0.25f), edge); "wallarm" -> Triple(androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.52f), foam, androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.75f)); "lightwall" -> Triple(p["accent"], brass, edge); "fireladder" -> Triple(androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.52f), p["liquid"], androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.75f)); "banister" -> Triple(brass, brass, androidx.compose.ui.graphics.lerp(brass, Color.Black, 0.33f))
                "frostcurl" -> Triple(androidx.compose.ui.graphics.lerp(p.surface, p["accent"], 0.38f), foam, edge); "coolingtowers" -> Triple(androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.34f), foam, androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.75f)); "clockgable" -> Triple(androidx.compose.ui.graphics.lerp(p.surface, brass, 0.6f), foam, androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.75f)); "cablefence" -> Triple(androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.52f), brass, androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.75f)); "warptunnel" -> Triple(p["accent"], p.surface, edge); "quarterpipe" -> Triple(p["liquid"], p["sage"], edge)
                "tuckedcards" -> Triple(p["foam"], if (night) Color(0xFFB03030) else p["accent"], androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.75f)); "noticeboard" -> Triple(androidx.compose.ui.graphics.lerp(p["brass"], Color.Black, 0.08f), if (night) p["foam"] else Color(0xFFFFFDF4), androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.75f)); "paddedribs" -> Triple(Color(if (night) 0xFFC9CBCD else 0xFFD4D5D4), if (night) Color(0xFFC43A20) else p["liquid"], if (night) Color(0xFF2A2C2F) else androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.75f)); "adobe" -> Triple(androidx.compose.ui.graphics.lerp(p["brass"], Color.Black, 0.3f), androidx.compose.ui.graphics.lerp(p["brass"], Color.White, 0.5f), androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.75f)); "coilmast" -> Triple(p["liquid"], if (night) p["accent"] else androidx.compose.ui.graphics.lerp(p["accent"], Color.White, 0.3f), androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.75f))
                "clothboard" -> Triple(p["foam"], if (night) Color(0xFF3C7A58) else p["accent"], androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.75f)); "hexcoast" -> Triple(androidx.compose.ui.graphics.lerp(p.surface, p["sage"], 0.72f), androidx.compose.ui.graphics.lerp(p.surface, p["cherry"], 0.6f), androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.75f)); "spikeplate" -> Triple(androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.34f), deep, androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.75f)); "sawtooth" -> Triple(androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.52f), if (night) Color(0xFFFFCF6A) else androidx.compose.ui.graphics.lerp(p.surface, p["accent"], 0.2f), androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.75f)); "cleancut" -> Triple(if (night) p["accent"] else p.ink, edge, edge)
                "foldmap" -> Triple(brass, androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.3f), edge); "airduct", "kerb" -> Triple(androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.52f), deep, deep); "drums" -> Triple(androidx.compose.ui.graphics.lerp(p.surface, brass, 0.6f), brass, edge); "cornerflag" -> Triple(if (night) foam else androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.52f), p["cherry"], brass)
                "blastdoor" -> Triple(brass, p.accent, edge); else -> Triple(brass, p["liquid"], edge) }
            val one = Older.part(o, 2, w, h, quiet, !t); if (one.isNotEmpty()) { fill(one, a); line(one, edge) }
            val two = Older.part(o, 3, w, h, quiet, !t); if (two.isNotEmpty()) fill(two, b)
            val three = Older.part(o, 4, w, h, quiet, !t); if (three.isNotEmpty()) line(three, c)
            if (o == "saucer" && night) line(olderOne(o, w, h, t)!!, androidx.compose.ui.graphics.lerp(brass, Color.White, 0.3f), 1.2f) } // its own border is lost on a dark home screen
        "vanity" -> { val e = if (t) 6f else 2f; val k = if (t) 6f else 2.4f; val r = vanityCorner(w, h, t); val b = if (t) 4.4f else 2.4f; val c = r * 0.293f
            if (!t) line(olderOne(o, w, h, false)!!, brass)
            val shelf = "M${-e} ${h - k}H${w + e}V${h}H${-e}Z"; fill(shelf, brass); line(shelf, edge)
            val at = ArrayList<Pair<Float, Float>>(); at += c to c; at += w - c to c
            if (!t) { if (!quiet) for (q in listOf(0f to h * 0.62f, w to h * 0.62f, r * 1.25f to 0f, w - r * 1.25f to 0f)) at += q }
            else if (quiet) for (q in listOf(0f to r + 4, w to r + 4, r + 4 to 0f, w - r - 4 to 0f)) at += q
            else { val side = h - k - r; val m = max(1, (side / 34).roundToInt()); for (i in 0 until m) { val z = r + (i + 0.5f) * side / m; at += 0f to z; at += w to z }
                val l = w - 2 * r; val g = max(2, (l / 34).roundToInt()); for (i in 0 until g) at += r + (i + 0.5f) * l / g to 0f }
            val bulbs = at.joinToString("") { (x, z) -> disc(x, z, b) }; fill(bulbs, foam); line(bulbs, deep) }
        "outrigger" -> { val f = h - (if (t) 11 else 8); val a = h - (if (t) 5.6f else 3.4f); val e = if (t) 4f else 3f; val b = if (t) 5f else 4f; val at = listOf(w * 0.26f, w * 0.74f)
            val wood = (if (quiet) "" else at.joinToString("") { x -> "M${x - b / 2} ${f - (if (t) 5 else 3)}H${x + b / 2}V${a}H${x - b / 2}Z" }) +
                "M${w * 0.03f} ${a - e}Q${w * 0.08f} $a ${w * 0.16f} ${a}H${w * 0.84f}Q${w * 0.92f} $a ${w * 0.97f} ${a - e}Q${w * 0.94f} $h ${w * 0.82f} ${h}H${w * 0.18f}Q${w * 0.06f} $h ${w * 0.03f} ${a - e}Z"
            fill(wood, brass); line(wood, edge)
            if (t && !quiet) line(at.joinToString("") { x -> "M${x - 4} ${f - 4}l8 4.6M${x + 4} ${f - 4}l-8 4.6" }, deep) }
        "collar" -> { val c = w / 2; val l = min(w * 0.3f, if (t && !quiet) 40f else if (t) 26f else 20f); val a = y - (if (t) 5 else 3); val e = if (t && !quiet) 23f else if (t) 14f else 9f; val cuffs = t && !quiet && h > 110
            val white = listOf(-1f, 1f).joinToString("") { s -> "M${c + s} ${a + e * 0.12f}Q${c + s * l * 0.5f} ${a - e * 0.06f} ${c + s * l} ${a}L${c + s * l * 1.04f} ${a + e * 0.3f}L${c + s * l * 0.46f} ${a + e}L${c + s} ${a + e * 0.34f}Z" } +
                if (cuffs) "M-4 ${h - 24}H5V${h - 11}H-4ZM${w - 5} ${h - 24}H${w + 4}V${h - 11}H${w - 5}Z" else ""
            fill(white, foam); line(white, deep); if (cuffs) line("M1 ${h - 17.5f}h1M${w - 2} ${h - 17.5f}h1", deep) }
        "clapboard" -> { val c = w * 0.78f; val k = 1f
            val all = listOf(floatArrayOf(-22f, 1.5f, 4.6f, 0f), floatArrayOf(-12f, 5f, 5f, 1f), floatArrayOf(-1f, 1.8f, 4.8f, 0f), floatArrayOf(9f, 5.4f, 5f, 1f), floatArrayOf(19.5f, 2f, 4.6f, 0f))
            val balloons = if (quiet || h <= 95) emptyList() else all
            fun balls(red: Float) = balloons.filter { it[3] == red }.joinToString("") { q -> val x = c + q[0] * k; val z = y - q[1] * k; val r = q[2] * k; "M${x + r} ${z}A$r ${r * 1.12f} 0 1 1 ${x - r} ${z}A$r ${r * 1.12f} 0 1 1 ${x + r} ${z}Z" }
            val blue = balls(0f); if (blue.isNotEmpty()) { fill(blue, brass); line(blue, edge) }; if (balloons.isNotEmpty()) fill(balls(1f), p["cherry"])
            var lines = balloons.joinToString("") { q -> "M${c + q[0] * k} ${y - (q[1] - q[2] * 1.12f) * k}Q${c + q[0] * k * 0.8f} ${y + 7 * k} $c ${y + 15 * k}" }
            if (t) { val m = max(3, ((h - y) / 25).roundToInt()); val s = (h - y) / m; for (i in 1 until m) lines += "M1 ${y + i * s}H${if (quiet) 7 else if (i % 2 == 1) 24 else 15}M${w - 1} ${y + i * s}H${w - (if (quiet) 7 else if (i % 2 == 1) 15 else 24)}" }
            if (lines.isNotEmpty()) line(lines, thin) }
        else -> { val e = if (t) 6f else 2f; val m = max(5, ((w + 2 * e) / (if (t) 17 else 10)).roundToInt() or 1); val s = (w + 2 * e) / m; val r = min(s / 2, if (t) 7f else 3.4f); val z = y - 1
            fun part(i: Int): String { val x = -e + i * s; return "M$x 0.5H${x + s}V${z}Q${x + s} ${z + r} ${x + s / 2} ${z + r}Q$x ${z + r} $x ${z}Z" }
            val pegs = t && !quiet; val cloth = (0 until m).joinToString("") { part(it) } + if (pegs) "M-8 ${h - 6}L-5 ${h - 7}L-3 ${h}H-6ZM${w + 8} ${h - 6}L${w + 5} ${h - 7}L${w + 3} ${h}H${w + 6}Z" else ""
            fill(cloth, brass); fill((1 until m step 2).joinToString("") { part(it) }, foam); line(cloth, edge)
            if (pegs) line("M4 ${h * 0.55f}L-6 ${h - 5}M${w - 4} ${h * 0.55f}L${w + 6} ${h - 5}", thin) }
    }
    return Pair({}, { for (part in over) part() })
}

// their sliders (CremaFill.qml), laid as trackFour's: "lipstick" a stick turned out of its case, its slanted tip; "starpath" knots on a cord, a star;
// "plait" a plait, loose hair ahead, a tied end; "bunch" balloons on a cord, one that pulls; "bobber" water, the line ahead, a float
private fun DrawScope.trackOlder(k: String, w: Float, x: Float, u: Float, p: Palette, lineInk: Color, liquid: Color) {
    val h = 28f; val m = h / 2
    fun each(from: Float, to: Float, step: Float, f: (Float, Int) -> String) = buildString { var q = from; var n = 0; while (q <= to) { append(f(q, n++)); q += step } }
    val fill = when (k) {
        in Older.sliders -> Older.done(k, w, h, x)
        "lipstick" -> if (x < 4) "" else { val c = min(x, 18f); "M0 ${m - 9.4f}H${c}V${m + 9.4f}H0Z" + (if (x > 22) "M19.6 ${m - 8}H22V${m + 8}H19.6Z" else "") + (if (x > 30) "M23.6 ${m - 6}H${x - 5}V${m + 6}H23.6Z" else "") }
        "starpath" -> (if (x < 2) "" else "M0 ${m - 1.2f}H${x}V${m + 1.2f}H0Z") + each(9f, x - 4, 16f) { q, _ -> "M${q + 3.4f} ${m}A3.4 5 0 1 1 ${q - 3.4f} ${m}A3.4 5 0 1 1 ${q + 3.4f} ${m}Z" }
        "plait" -> each(0f, x - 10, 4.8f) { q, n -> val s = if (n % 2 == 1) -1 else 1; "M$q ${m - 6.4f * s}Q${q + 3.4f} ${m - 9.6f * s} ${q + 7} ${m - 7.6f * s}L${q + 11.6f} ${m}Q${q + 8.4f} ${m + 1.2f * s} ${q + 5.6f} ${m + 0.2f * s}Z" }
        "bunch" -> (if (x < 2) "" else "M0 ${m + 9}H${x}V${m + 11}H0Z") + each(6f, x - 6, 11f) { q, n -> val y = m - (if (n % 3 == 1) 7f else if (n % 3 == 2) 4.4f else 2f)
            "M${q - 4.7f} ${y}A4.7 5 0 0 1 ${q + 4.7f} ${y}Q${q + 4.4f} ${y + 4} ${q + 0.7f} ${y + 6}L${q + 2.2f} ${y + 8}H${q + 0.5f}V${m + 9}H${q - 0.5f}V${y + 8}H${q - 2.2f}L${q - 0.7f} ${y + 6}Q${q - 4.4f} ${y + 4} ${q - 4.7f} ${y}Z" }
        else -> if (x < 2) "" else { val wave = { q: Float -> "L$q ${m + 0.6f - 2.4f * kotlin.math.abs(kotlin.math.sin(q * Math.PI.toFloat() / 14))}" }; "M0 ${m + 10}" + each(0f, x, 2f) { q, _ -> wave(q) } + wave(x) + "V${m + 10}Z" } }
    val next = { step: Float, from: Float -> max(from, kotlin.math.ceil((x - from) / step) * step + from) }
    val lines = when (k) {
        in Older.sliders -> Older.ahead(k, w, h, x)
        "lipstick" -> "M$x ${m}H$w"
        "starpath" -> { var from = x; val knots = each(9f, w - 4, 16f) { q, _ -> if (q - 3 > x) "M$from ${m}H${q - 2.6f}M${q + 2.6f} ${m}A2.6 4 0 1 1 ${q - 2.6f} ${m}A2.6 4 0 1 1 ${q + 2.6f} ${m}Z".also { from = q + 2.6f } else "" }; knots + "M$from ${m}H$w" }
        "plait" -> listOf(-4.5f, -1.5f, 1.5f, 4.5f).joinToString("") { "M$x ${m + it * 0.7f}Q${(x + w) / 2} ${m + it * 1.1f} $w ${m + it * 2}" }
        "bunch" -> "M$x ${m + 10}H$w" + each(next(22f, 6f), w - 9, 22f) { q, _ -> "M$q ${m + 10}q-1 -7 3.4 -7t4.4 5" }
        else -> "M$x ${m - 11}Q${(x + w) / 2} ${m - 5} $w ${m - 12}M$x ${m + 1}H$w" }
    val thumb = when (k) {
        in Older.sliders -> Older.thumb(k, w, h, x)
        "lipstick" -> { val c = x.coerceIn(9f, w - 9); "M${c + -5.0f} ${m + -7.0f}h5.6q8.2 1.2 9.4 14h-15z" }
        "starpath" -> { val c = x.coerceIn(11f, w - 11); "M${c + 0.0f} ${m + -12.0f}l1.49 8.4l3.88 -1.77l-1.77 3.88l8.4 1.49l-8.4 1.49l1.77 3.88l-3.88 -1.77l-1.49 8.4l-1.49 -8.4l-3.88 1.77l1.77 -3.88l-8.4 -1.49l8.4 -1.49l-1.77 -3.88l3.88 1.77z" }
        "plait" -> { val c = x.coerceIn(11f, w - 11); "M${c + -7.0f} ${m + -6.0f}h4.2v1.6q6.8 -3 15.2 2l-4.8 1.8l4.4 4q-8 3.6 -14.8 1v1.6h-4.2z" }
        "bunch" -> { val c = x.coerceIn(9f, w - 9); "M${c + 2.0f} ${m + -12.0f}q7.8 0.4 7 8.4q-1.4 6.4 -8 8.6l0.6 3.4l-5 -1.8l2 -2.2q-5.6 -3.6 -5 -9.4q1.4 -7 8.4 -7z" }
        else -> { val c = x.coerceIn(8f, w - 8); "M${c + -1.1f} ${m + -13.0f}h2.2v5.6q5.9 0.8 6.3 6.5h-14.8q0.4 -5.7 6.3 -6.5zm-6.3 14h14.8q-0.4 5.8 -6.3 6.6v4h-2.2v-4q-5.9 -0.8 -6.3 -6.6z" } }
    translate(0f, size.height / 2 - m * u) {
        if (fill.isNotEmpty()) drawPath(dpPath(fill, u), if (k == "bobber") p.accent else if (k == "chives") (if (p.surface.luminance() < 0.4f) Color(0xFF8FC878) else Color(0xFF5F9A4A)) else if (k == "gutter") (if (p.surface.luminance() < 0.4f) Color(0xFF5F8296) else Color(0xFF6F93A8)) else if (k == "lutestrings") androidx.compose.ui.graphics.lerp(p["brass"], Color.Black, if (p.surface.luminance() < 0.4f) 0f else 0.25f) else if (k == "spineship") androidx.compose.ui.graphics.lerp(p.surface, p.ink, 0.45f) else if (k == "gunbelt") p["brass"] else if (k == "racerail") (if (p.surface.luminance() < 0.4f) p["foam"] else Color(0xFF93A3B5)) else if (k == "steppingstones") Color(if (p.surface.luminance() < 0.4f) 0xFF8F8A7C else 0xFF8A8578) else if (k == "wheatrow" || k == "monorail" || k == "pelletrow") p["brass"] else if (k == "sledrun" || k == "firetracks") p.accent else if (k == "chalkline") (if (p.surface.luminance() < 0.4f) p["foam"] else Color(0xFF93A3B5)) else liquid)
        if (lines.isNotEmpty()) drawPath(dpPath(lines, u), lineInk, style = Stroke(1.5f * u))
        val body = dpPath(thumb, u); if (k in Older.sliders) body.fillType = PathFillType.EvenOdd // windows and slots stay open
        drawPath(body, when (k) { "chiptray", "gunbelt", "lutestrings", "arcrod" -> p["brass"]; "spineship" -> p["foam"]; "roadsticks", "treadtrack", "racerail", "steppingstones" -> p["brass"]; "inlay" -> p["foam"]; "sledrun" -> Color(if (p.surface.luminance() < 0.4f) 0xFFC08A52 else 0xFFA06A38); "pelletrow" -> if (p.surface.luminance() < 0.4f) p.accent else p["liquid"]; "helix" -> p["foam"]; "firetracks" -> p["brass"]; "boostpads" -> p["brass"]; "starpath", "chop", "candles", "thaw", "eggtray", "waxswirl", "launch", "chives", "starlines", "lightbridge", "gutter" -> p["foam"]; "plait", "anchorchain", "smokerings", "corridor", "stream", "delivery", "noodle", "bowdraw", "compactor", "printout", "meadhorn", "hovertraffic", "bathtag", "percolator", "condenser", "jukebox", "chain", "boards", "tape", "powder", "budstem", "teatag", "pressure", "cuprow", "wormsand", "ribbonwall", "portraits", "squares", "litfloor", "wheatrow" -> p["brass"]; "maze" -> p["sage"]; else -> p["cherry"] }); drawPath(body, p.ink, style = Stroke(1.5f * u))
    }
}

private fun dpPath(d: String, u: Float): Path = PathParser().parsePathString(d).toPath().apply { transform(androidx.compose.ui.graphics.Matrix().apply { scale(u, u) }) }
private fun shellSize(h: Float, tall: Boolean): Float = if (tall) 21f else min(15f, h * 0.32f)
private fun shells(w: Float, r: Float): String { val q = 0.3f * r
    fun half(x: (Float) -> Float, s: Int) = "M${x(r)} ${r}L${x(0f)} $r" + (1..3).joinToString("") { val a = it * Math.PI / 6; "A$q $q 0 0 $s ${x(r - r * kotlin.math.cos(a).toFloat())} ${r - r * kotlin.math.sin(a).toFloat()}" } + "Z"
    return half({ it }, 1) + half({ w - it }, 0) }
private fun paint(w: Float, h: Float, tall: Boolean, turn: Int): String {
    val depth = if (tall) listOf(0f, 6f, 2f, 7f, 1f, 5f, 3f) else listOf(0f, 3f, 1f, 3.5f, 0.5f); val step = if (tall) 30 else 15
    val p = ArrayList<Pair<Float, Float>>(); var n = 0; fun at() = depth[n++ % depth.size]
    val nx = max(3, (w / step).roundToInt()); val ny = max(2, (h / step).roundToInt())
    for (k in 0 until nx) p += w * (k + 0.5f) / nx to at()
    for (k in 0 until ny) p += w - at() to h * (k + 0.5f) / ny
    val u = turn * 0.37f % 1; val near = if (turn % 2 != 0) 1 else -1 // the long drip's place, the short one before or after it
    val drips = (if (tall) listOf(Triple(w * 0.8f, 4f, 7f), Triple(w * 0.8f - 26, 3f, 3f)) else listOf(Triple(w * (0.24f + 0.5f * u), 3.2f, 4f), Triple(w * (0.24f + 0.5f * u) + near * 17, 2.6f, 1.5f))).sortedByDescending { it.first }.toMutableList()
    for (k in nx - 1 downTo 0) { val x = w * (k + 0.5f) / nx
        while (drips.isNotEmpty() && x < drips[0].first) { val (c, r, l) = drips.removeAt(0)
            for ((dx, dy) in listOf(2.2f to -0.5f, 0.9f to 0f, 0.8f to l * 0.5f, 1.5f to l * 0.75f, 0.9f to l + r * 0.6f)) p += c + dx * r to h + dy
            for ((dx, dy) in listOf(0.9f to l + r * 0.6f, 1.5f to l * 0.75f, 0.8f to l * 0.5f, 0.9f to 0f, 2.2f to -0.5f)) p += c - dx * r to h + dy }
        p += x to h - at() }
    for (k in ny - 1 downTo 0) p += at() to h * (k + 0.5f) / ny
    fun mid(a: Pair<Float, Float>, b: Pair<Float, Float>) = "${(a.first + b.first) / 2} ${(a.second + b.second) / 2}"
    return "M${mid(p.last(), p[0])}" + p.indices.joinToString("") { "Q${p[it].first} ${p[it].second} ${mid(p[it], p[(it + 1) % p.size])}" } + "Z"
}
private fun brushStroke(w: Float, h: Float, tall: Boolean): String { val a = if (tall) 10f else 5f; val b = a * 0.75f; val e = w * (if (tall) 0.94f else 0.9f); val f = h * (if (tall) 0.86f else 0.8f); val o = if (tall) 3f else 1.5f
    return "M${-o} ${a * 0.4f}Q${-o} ${-o} $a ${-o}C${w * 0.3f} ${-o - 0.6f} ${w * 0.6f} 0.4 $e -0.4L${e - a * 2.2f} ${a * 0.16f}H${e + a}L${e - a * 1.4f} ${a * 0.42f}L${e - a * 0.4f} ${a * 0.6f}" +
        "C${w * 0.6f} ${a * 0.62f} ${w * 0.3f} ${a * 0.8f} ${b + 2} ${a - o * 0.4f}Q${b - 0.4f} $a ${b - 0.6f} ${a + 3}C${b - 0.2f} ${h * 0.35f} ${b * 0.7f} ${h * 0.6f} ${b * 0.6f} ${f - a}" +
        "L${b * 0.35f} ${f + a * 0.8f}L${b * 0.2f} ${f - a * 0.6f}L-0.4 ${f + a * 0.2f}C${-o * 0.8f} ${h * 0.6f} ${-o * 0.4f} ${h * 0.3f} ${-o} ${a * 0.4f}Z" }

// Outline.qml's pixel: the four corners cut in two square steps, the whole i px in from the edge
private fun pixelPath(w: Float, h: Float, i: Float, d: Density): Path = with(d) {
    val tall = tallForm(h / d.density, d); val a = (if (tall) 4.dp else 3.dp).toPx() + i; val b = (if (tall) 8.dp else 6.dp).toPx() + i
    Path().apply {
        moveTo(b, i); lineTo(w - b, i); lineTo(w - b, a); lineTo(w - a, a); lineTo(w - a, b); lineTo(w - i, b); lineTo(w - i, h - b); lineTo(w - a, h - b); lineTo(w - a, h - a); lineTo(w - b, h - a)
        lineTo(w - b, h - i); lineTo(b, h - i); lineTo(b, h - a); lineTo(a, h - a); lineTo(a, h - b); lineTo(i, h - b); lineTo(i, b); lineTo(a, b); lineTo(a, a); lineTo(b, a); close()
    }
}

// A café look's panel outline (Outline.qml, Glass.qml): "arch" round along the top like a window, "tag" its end's corners
// cut (a tall panel's top, a short one's left), "shield" a short panel's ends cut to a point and a tall one's foot drawn
// to a point (inside the panel here: the cards sit close, a foot below would reach the next), "gable" the top rising to a
// ridge, "skew" the sides leaning right, "hull" all four corners chamfered, "crt" the sides bowed out round corners,
// "notched" the four corners cut round into the panel. Else the rounded box ("inked", "pricked" and "taped" too:
// lookSurface draws their line or tape).
// One shape per outline, kept; its path is made when a panel's size changes, never per frame.
private val shapes = ConcurrentHashMap<String, Shape>()

fun lookShape(look: Look, radius: Dp, apps: Boolean = false): Shape = when (val o = if (apps) quietForm(look.world.outline) else look.world.outline) { // apps: the panel holds app tiles
    "arch", "tag", "shield", "gable", "skew", "hull", "crt", "notched", "stepped", "waterline", "box", "dossier", "ogee", "pillars", "cog", "pauldron", "pixel", "splat", "brushed", "block", "picket", "fan", "ticket", "knobs", "shards", "cabin", "ironwork", "airlock", "dome", "falsefront", "carton", "ledges", "ledge",
    "bunker", "ruin", "jigsaw", "noren", "sailcloth", "bunker-apps", "ruin-apps", "jigsaw-apps", "noren-apps", "sailcloth-apps",
    "rooftile", "command", "hide", "hatchway", "crooked", "mat", "peeling", "timbered", "impasto", "tracery", "grate", "girder", "quoins", "turf", "habitat", "vanity", "outrigger", "collar", "clapboard", "awning", "banner", "copperpot", "raft", "rounddoor", "blastdoor", "leafroof", "elbow", "ooze", "longhouse", "lane", "hedge", "shutters", "steamer", "tendrils", "handheld", "tablet", "lattice", "greenhouse", "scrapcube", "clipboard", "prowrock", "pelt", "shelf", "cabinet", "tube", "bumper", "coral", "flaskneck", "curvedeaves", "redcurtain", "towelrail", "wings", "chromeband", "artdeco", "ropedart", "chips", "camper", "lightbar", "carrier", "clothboard", "hexcoast", "spikeplate", "sawtooth", "cleancut", "tuckedcards", "noticeboard", "paddedribs", "adobe", "coilmast", "frostcurl", "coolingtowers", "clockgable", "cablefence", "warptunnel", "quarterpipe", "cockpit", "pipe", "wallarm", "lightwall", "fireladder", "banister", "foldmap", "airduct", "kerb", "drums", "cornerflag", "papergrid", "saucer", "gingham", "sprigs", "rosette", "steelpass", "sofa", "dune", "hide-apps", "crooked-apps", "peeling-apps", "grate-apps", "girder-apps", "quoins-apps", "turf-apps", "habitat-apps", "vanity-apps", "outrigger-apps", "collar-apps", "clapboard-apps", "awning-apps", "banner-apps", "copperpot-apps", "raft-apps", "rounddoor-apps", "blastdoor-apps", "leafroof-apps", "elbow-apps", "ooze-apps", "longhouse-apps", "lane-apps", "hedge-apps", "shutters-apps", "steamer-apps", "tendrils-apps", "handheld-apps", "tablet-apps", "lattice-apps", "greenhouse-apps", "scrapcube-apps", "clipboard-apps", "prowrock-apps", "pelt-apps", "shelf-apps", "cabinet-apps", "tube-apps", "bumper-apps", "coral-apps", "flaskneck-apps", "curvedeaves-apps", "redcurtain-apps", "towelrail-apps", "wings-apps", "chromeband-apps", "artdeco-apps", "ropedart-apps", "chips-apps", "camper-apps", "lightbar-apps", "carrier-apps", "clothboard-apps", "hexcoast-apps", "spikeplate-apps", "sawtooth-apps", "cleancut-apps", "tuckedcards-apps", "noticeboard-apps", "paddedribs-apps", "adobe-apps", "coilmast-apps", "frostcurl-apps", "coolingtowers-apps", "clockgable-apps", "cablefence-apps", "warptunnel-apps", "quarterpipe-apps", "cockpit-apps", "pipe-apps", "wallarm-apps", "lightwall-apps", "fireladder-apps", "banister-apps", "foldmap-apps", "airduct-apps", "kerb-apps", "drums-apps", "cornerflag-apps", "papergrid-apps", "saucer-apps", "gingham-apps", "sprigs-apps", "rosette-apps", "steelpass-apps", "sofa-apps", "dune-apps" -> shapes.getOrPut(o) { OutlineShape(o) }
    else -> RoundedCornerShape(radius)
}

// a skewed outline's lean at a panel's height (Outline.qml's cut): 14 dp from 60 dp up, else 0.3 of the height
internal fun skewCut(h: Float, density: Density): Float = with(density) { if (tallForm(h / density.density, density)) 14.dp.toPx() else (h * 0.3f).roundToInt().toFloat() }

// A shaped panel's content kept clear of its detail: below a stepped top's first step, above a hull's waterline, inside the
// seams under a pauldron's shoulders (put it
// after the panel's border, before its own padding)
fun Modifier.lookPad(look: Look): Modifier = when (look.world.outline) {
    "stepped" -> padding(top = 8.dp); "ogee" -> padding(top = 10.dp); "waterline" -> padding(bottom = 12.dp); "pauldron" -> padding(start = 14.dp, top = 8.dp, end = 14.dp)
    "splat" -> padding(6.dp); "brushed" -> padding(start = 6.dp, top = 8.dp); "block" -> padding(top = 9.dp, end = 9.dp); "picket" -> padding(top = 12.dp); "fan" -> padding(horizontal = 6.dp)
    "ticket" -> padding(start = 5.dp, top = 10.dp, end = 5.dp, bottom = 5.dp); "knobs" -> padding(8.dp); "cabin" -> padding(start = 7.dp, top = 8.dp, end = 7.dp, bottom = 13.dp); "ironwork" -> padding(top = 9.dp)
    "airlock", "carton" -> padding(top = 10.dp); "dome" -> padding(top = 12.dp, bottom = 10.dp); "falsefront" -> padding(start = 5.dp, top = 13.dp, end = 5.dp, bottom = 8.dp)
    "bunker" -> padding(start = 4.dp, top = 2.dp, end = 4.dp, bottom = 13.dp); "ruin" -> padding(top = 12.dp); "jigsaw" -> padding(top = 9.dp); "noren" -> padding(top = 9.dp, bottom = 7.dp); "sailcloth" -> padding(start = 6.dp, top = 9.dp, end = 6.dp, bottom = 9.dp)
    "rooftile" -> padding(top = 11.dp); "crooked" -> padding(top = 13.dp, bottom = 5.dp); "command" -> padding(3.dp); "hide" -> padding(start = 6.dp, top = 7.dp, end = 6.dp, bottom = 7.dp); "hatchway" -> padding(top = 9.dp, bottom = 6.dp)
    "mat" -> padding(horizontal = 6.dp); "peeling" -> padding(top = 8.dp, end = 6.dp); "timbered" -> padding(start = 4.dp, top = 12.dp, end = 4.dp); "impasto" -> padding(4.dp); "tracery" -> padding(top = 14.dp, bottom = 5.dp)
    "grate" -> padding(bottom = 10.dp); "girder" -> padding(top = 9.dp, bottom = 7.dp); "quoins" -> padding(horizontal = 7.dp); "turf" -> padding(top = 13.dp, bottom = 3.dp); "habitat" -> padding(horizontal = 6.dp)
    "vanity" -> padding(start = 3.dp, end = 3.dp, top = 3.dp, bottom = 6.dp); "outrigger" -> padding(bottom = 11.dp); "collar" -> padding(top = 16.dp); "clapboard" -> padding(top = 9.dp, start = 4.dp, end = 4.dp); "awning" -> padding(top = 14.dp, start = 4.dp, end = 4.dp)
    "banner" -> padding(start = 6.dp, top = 6.dp, end = 6.dp, bottom = 12.dp); "copperpot" -> padding(top = 8.dp, bottom = 3.dp); "raft" -> padding(top = 11.dp, bottom = 11.dp); "rounddoor" -> padding(8.dp)
    "blastdoor" -> padding(start = 2.dp, top = 5.dp, end = 10.dp, bottom = 9.dp); "leafroof" -> padding(top = 16.dp); "elbow" -> padding(start = 9.dp, top = 8.dp); "ooze" -> padding(top = 12.dp)
    "longhouse" -> padding(start = 4.dp, top = 12.dp, end = 4.dp); "lane" -> padding(bottom = 13.dp); "hedge" -> padding(7.dp); "shutters" -> padding(start = 7.dp, end = 7.dp, bottom = 6.dp); "steamer" -> padding(start = 6.dp, top = 9.dp, end = 6.dp, bottom = 2.dp)
    "tendrils" -> padding(4.dp); "handheld" -> padding(top = 9.dp, bottom = 4.dp); "tablet" -> padding(6.dp); "lattice" -> padding(start = 11.dp); "greenhouse" -> padding(top = 16.dp, bottom = 5.dp)
    "scrapcube" -> padding(horizontal = 8.dp, vertical = 5.dp); "clipboard" -> padding(start = 7.dp, top = 9.dp, end = 7.dp, bottom = 7.dp); "prowrock" -> padding(bottom = 18.dp)
    "pelt" -> padding(top = 20.dp); "shelf" -> padding(end = 10.dp, bottom = 3.dp); "cabinet" -> padding(top = 9.dp, bottom = 11.dp); "tube" -> padding(top = 14.dp, end = 15.dp); "bumper" -> padding(bottom = 16.dp)
    "coral" -> padding(start = 7.dp, bottom = 9.dp); "flaskneck" -> padding(start = 2.dp, top = 13.dp, end = 2.dp, bottom = 6.dp); "curvedeaves" -> padding(top = 14.dp); "redcurtain" -> padding(top = 2.dp, end = 8.dp); "towelrail" -> padding(top = 10.dp, end = 9.dp); "wings" -> padding(top = 7.dp, bottom = 3.dp); "chromeband" -> padding(start = 4.dp, top = 9.dp, end = 4.dp, bottom = 10.dp); "artdeco" -> padding(8.dp)
    "ropedart" -> padding(end = 12.dp); "chips" -> padding(start = 4.dp, end = 8.dp); "camper" -> padding(start = 18.dp, bottom = 11.dp); "lightbar" -> padding(top = 14.dp, bottom = 12.dp); "carrier" -> padding(start = 12.dp, top = 15.dp, end = 12.dp)
    "papergrid" -> padding(bottom = 8.dp); "saucer" -> padding(start = 6.dp, end = 6.dp, bottom = 15.dp); "sprigs" -> padding(start = 30.dp); "rosette" -> padding(top = 10.dp); "steelpass" -> padding(top = 8.dp); "sofa" -> padding(start = 12.dp, end = 12.dp, bottom = 36.dp); "dune" -> padding(bottom = 26.dp)
    "cockpit" -> padding(start = 6.dp, top = 10.dp, end = 6.dp); "pipe" -> padding(bottom = 29.dp); "wallarm" -> padding(top = 9.dp, end = 25.dp); "lightwall" -> padding(start = 9.dp, top = 9.dp, end = 9.dp, bottom = 16.dp); "fireladder" -> padding(end = 28.dp); "banister" -> padding(start = 5.dp, bottom = 32.dp)
    "frostcurl" -> padding(start = 4.dp, top = 24.dp); "coolingtowers" -> padding(top = 20.dp); "clockgable" -> padding(top = 19.dp); "cablefence" -> padding(start = 34.dp); "warptunnel" -> padding(7.dp); "quarterpipe" -> padding(top = 18.dp)
    "tuckedcards", "coilmast" -> padding(top = 18.dp); "paddedribs" -> padding(top = 18.dp); "noticeboard", "adobe" -> padding(top = 20.dp)
    "clothboard" -> padding(top = 14.dp); "hexcoast" -> padding(top = 20.dp); "spikeplate" -> padding(top = 20.dp, end = 8.dp); "sawtooth" -> padding(top = 18.dp); "cleancut" -> padding(start = 9.dp, end = 27.dp)
    "foldmap" -> padding(top = 7.dp, bottom = 9.dp); "airduct" -> padding(top = 16.dp); "kerb" -> padding(bottom = 14.dp); "drums" -> padding(bottom = 22.dp); "cornerflag" -> padding(start = 9.dp, top = 11.dp, bottom = 25.dp); else -> this }

// a card of text whose lines may run to its bottom right corner, clear of what sits there: the speaker's slits, the broken corner, the turned sheet, the folded one, the hollow in a side
fun Modifier.cornerRoom(look: Look): Modifier = when (look.world.outline) { "frostcurl" -> padding(start = 12.dp); "handheld" -> padding(end = 10.dp); "tablet", "clipboard" -> padding(end = 8.dp); "pelt" -> padding(end = 16.dp); "dossier", "jigsaw" -> padding(end = 5.dp); "redcurtain", "towelrail" -> padding(end = 12.dp); "coral" -> padding(end = 10.dp); "ropedart" -> padding(end = 22.dp); "papergrid" -> padding(end = 42.dp); "clothboard" -> padding(end = 46.dp); "noticeboard" -> padding(end = 56.dp); "rosette" -> padding(end = 26.dp); "gingham" -> padding(end = 46.dp); "dune" -> padding(end = 36.dp); "steelpass" -> padding(end = 84.dp); "lightwall" -> padding(end = 36.dp); "drums" -> padding(end = 48.dp); "foldmap" -> padding(end = 12.dp); else -> this }

// the glance's time beside what an outline cuts from its card's upper right corner: the card stays wide enough for both, however short its other lines are
internal fun Modifier.clockRoom(look: Look): Modifier = when (look.world.outline) { "coolingtowers" -> padding(end = 62.dp); "ledges" -> padding(end = 14.dp); "wallarm" -> padding(end = 4.dp); else -> this }

// home's side margin. Its pages are as wide as the screen and keep the margin inside: what an outline puts outside its card (a pole's knob, pegs, a bookcase) is not cut off there
internal val homeMargin = 20.dp
internal fun Modifier.fullBleed(): Modifier = layout { m, c -> val e = homeMargin.roundToPx(); val p = m.measure(c.copy(minWidth = c.maxWidth + 2 * e, maxWidth = c.maxWidth + 2 * e)); layout(c.maxWidth, p.height) { p.place(-e, 0) } }

// how far below its padding the control centre's scrolled content is cut, top and bottom (at most its own 18 dp): a rope, a seam, drips, a collar, strings
internal fun centreClip(look: Look): Pair<Dp, Dp> = when (look.world.outline) { "raft" -> 5.dp to 5.dp; "blastdoor" -> 11.dp to 7.dp; "ooze" -> 8.dp to 0.dp; "banner" -> 1.dp to 3.dp; "copperpot" -> 3.dp to 0.dp; "longhouse" -> 3.dp to 0.dp; "steamer" -> 2.dp to 0.dp; "tendrils" -> 5.dp to 4.dp; "prowrock", "bumper" -> 0.dp to 4.dp; "pelt" -> 6.dp to 0.dp; "cabinet" -> 2.dp to 3.dp; "tube" -> 4.dp to 0.dp; "flaskneck" -> 4.dp to 2.dp; "curvedeaves" -> 4.dp to 0.dp; "towelrail" -> 2.dp to 0.dp; "chromeband" -> 0.dp to 4.dp; "carrier" -> 5.dp to 0.dp; "lightbar" -> 5.dp to 0.dp; "camper" -> 0.dp to 5.dp; "rosette" -> 5.dp to 0.dp; "steelpass" -> 3.dp to 0.dp; "papergrid", "sofa" -> 0.dp to 4.dp; "cockpit", "airduct", "frostcurl", "coolingtowers", "clockgable", "quarterpipe", "hexcoast", "spikeplate", "sawtooth", "tuckedcards", "noticeboard", "paddedribs", "adobe", "coilmast" -> 5.dp to 0.dp; "clothboard" -> 3.dp to 0.dp; "wallarm", "cornerflag" -> 4.dp to 0.dp; "lightwall" -> 3.dp to 4.dp; "kerb", "pipe" -> 0.dp to 4.dp
    "vanity" -> 3.dp to 0.dp; "collar" -> 7.dp to 0.dp; "clapboard" -> 14.dp to 0.dp; "awning" -> 3.dp to 0.dp; else -> 0.dp to 0.dp }

// dp from the cat on the dock to the dock's right end: it lies where the edge is straight, left of a ramp
internal fun catEdge(look: Look): Int = when (look.world.outline) { "adobe" -> 108; "noticeboard" -> 70; "tuckedcards", "quarterpipe" -> 66; "coilmast" -> 64; "paddedribs" -> 72; "spikeplate" -> 46; "sawtooth" -> 46; "coolingtowers" -> 36; "hexcoast" -> 32; "clothboard" -> 18; else -> 12 }

// the dock's tiles, clear of an edge that stands lower than the panel's top: the broken concrete, the knob, the rod, the spars
fun Modifier.dockPad(look: Look): Modifier = when (look.world.outline) { "ruin", "jigsaw", "noren", "rooftile" -> padding(top = 9.dp); "crooked" -> padding(top = 11.dp, bottom = 3.dp); "hatchway" -> padding(top = 6.dp, bottom = 3.dp); "timbered" -> padding(top = 9.dp); "tracery" -> padding(top = 11.dp, bottom = 3.dp); "grate" -> padding(bottom = 7.dp); "girder" -> padding(top = 6.dp, bottom = 5.dp); "turf" -> padding(top = 10.dp); "vanity" -> padding(bottom = 5.dp); "outrigger" -> padding(bottom = 9.dp); "collar" -> padding(top = 7.dp); "awning" -> padding(top = 12.dp); "banner" -> padding(start = 4.dp, top = 5.dp, end = 4.dp, bottom = 9.dp); "copperpot" -> padding(top = 6.dp); "raft" -> padding(vertical = 9.dp); "rounddoor" -> padding(vertical = 5.dp); "leafroof" -> padding(top = 12.dp); "elbow" -> padding(start = 7.dp, top = 6.dp); "ooze" -> padding(top = 9.dp); "longhouse" -> padding(top = 9.dp); "lane" -> padding(bottom = 10.dp); "hedge" -> padding(vertical = 5.dp); "shutters" -> padding(start = 5.dp, end = 5.dp, bottom = 5.dp); "steamer" -> padding(start = 4.dp, top = 7.dp, end = 4.dp)
    "handheld" -> padding(top = 8.dp); "tablet" -> padding(vertical = 4.dp); "lattice" -> padding(start = 9.dp); "greenhouse" -> padding(top = 13.dp, bottom = 4.dp); "scrapcube" -> padding(horizontal = 7.dp); "clipboard" -> padding(6.dp); "prowrock" -> padding(bottom = 12.dp)
    "pelt" -> padding(top = 14.dp); "shelf" -> padding(end = 8.dp); "cabinet" -> padding(top = 7.dp, bottom = 9.dp); "tube" -> padding(top = 11.dp, end = 12.dp); "bumper" -> padding(bottom = 12.dp)
    "flaskneck" -> padding(top = 10.dp); "curvedeaves" -> padding(top = 11.dp); "redcurtain" -> padding(top = 3.dp, end = 6.dp); "towelrail" -> padding(top = 8.dp); "chromeband" -> padding(start = 4.dp, top = 4.dp, end = 4.dp, bottom = 8.dp); "artdeco" -> padding(4.dp)
    "ropedart" -> padding(end = 8.dp); "chips" -> padding(end = 5.dp); "camper" -> padding(start = 10.dp, bottom = 9.dp); "lightbar" -> padding(top = 11.dp, bottom = 9.dp); "carrier" -> padding(start = 9.dp, top = 13.dp, end = 9.dp)
    "papergrid" -> padding(bottom = 7.dp); "saucer" -> padding(bottom = 7.dp); "sprigs" -> padding(start = 24.dp); "rosette" -> padding(top = 10.dp); "steelpass" -> padding(top = 7.dp); "sofa" -> padding(start = 9.dp, end = 9.dp, bottom = 17.dp); "dune" -> padding(bottom = 9.dp)
    "cockpit" -> padding(top = 8.dp); "pipe" -> padding(bottom = 10.dp); "wallarm" -> padding(top = 8.dp, end = 22.dp); "lightwall" -> padding(start = 6.dp, top = 6.dp, end = 6.dp, bottom = 9.dp); "fireladder" -> padding(end = 24.dp); "banister" -> padding(bottom = 14.dp)
    "frostcurl" -> padding(start = 6.dp, top = 14.dp); "coolingtowers" -> padding(top = 8.dp, end = 42.dp); "clockgable" -> padding(top = 12.dp); "cablefence" -> padding(start = 27.dp); "warptunnel" -> padding(5.dp); "quarterpipe" -> padding(top = 10.dp, end = 24.dp)
    "tuckedcards", "coilmast" -> padding(top = 12.dp); "noticeboard" -> padding(top = 13.dp); "paddedribs" -> padding(top = 12.dp); "adobe" -> padding(top = 13.dp)
    "clothboard" -> padding(top = 14.dp); "hexcoast" -> padding(top = 12.dp); "spikeplate" -> padding(top = 13.dp, end = 3.dp); "sawtooth" -> padding(top = 12.dp); "cleancut" -> padding(start = 4.dp, end = 25.dp)
    "foldmap" -> padding(vertical = 6.dp); "airduct" -> padding(top = 14.dp); "kerb" -> padding(bottom = 10.dp); "drums" -> padding(bottom = 14.dp); "cornerflag" -> padding(start = 7.dp, top = 9.dp); "sailcloth", "hide" -> padding(vertical = 5.dp); else -> this }

// A skewed panel's content kept inside its lean (Glass.qml's slant): padded on both sides by the lean at the panel's
// height as laid out (the tall lean until it is). Put it after the panel's border, before its own padding.
fun Modifier.lookInset(look: Look): Modifier = if (look.world.outline != "skew") this else composed {
    var h by remember { mutableFloatStateOf(Float.MAX_VALUE) }
    val density = LocalDensity.current
    onSizeChanged { h = it.height.toFloat() }.padding(horizontal = with(density) { skewCut(h, density).toDp() })
}

// an outline has two forms: one for a panel, 60 dp high or more, and a small one. A toggle keeps the small one however high its
// words make it: this density says so to everything that draws it
private class SmallForm(d: Density) : Density by d
private fun tallForm(h: Float, d: Density) = h >= 60f && d !is SmallForm

internal class OutlineShape(private val kind: String, private val turn: Int = 0, private val small: Boolean = false) : Shape {
    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density): Outline = outline(size, if (small) SmallForm(density) else density)
    private fun outline(size: Size, density: Density): Outline {
        val w = size.width; val h = size.height
        val tall = tallForm(h / density.density, density)
        if (kind == "arch") {
            val a = CornerRadius(min(h / 2, with(density) { 40.dp.toPx() })); val b = CornerRadius(with(density) { 2.dp.toPx() })
            return Outline.Rounded(RoundRect(0f, 0f, w, h, a, a, b, b))
        }
        if (kind == "pixel") return Outline.Generic(pixelPath(w, h, 0f, density))
        (groupThree(kind, w / density.density, h / density.density, tall, turn) ?: groupFour(kind, w / density.density, h / density.density, tall) ?: groupFive(kind, w / density.density, h / density.density, tall) ?: groupSix(kind, w / density.density, h / density.density, tall) ?: groupSeven(kind, w / density.density, h / density.density, tall) ?: groupEight(kind, w / density.density, h / density.density, tall) ?: groupNine(kind, w / density.density, h / density.density, tall) ?: olderOne(kind, w / density.density, h / density.density, tall))?.let { return Outline.Generic(dpPath(it, density.density)) }
        val u = density.density
        return Outline.Generic(Path().apply {
            when {
                kind == "ogee" -> { val r = (if (tall) 12 else 6) * u; val s = min(w * 0.32f, (if (tall) 110 else 40) * u); val c = w / 2
                    moveTo(0f, r); lineTo(c - s, r); cubicTo(c - s * 0.45f, r, c - s * 0.2f, r * 0.55f, c, 0f); cubicTo(c + s * 0.2f, r * 0.55f, c + s * 0.45f, r, c + s, r)
                    lineTo(w, r); lineTo(w, h); lineTo(0f, h) }
                kind == "pillars" -> { val c = (if (tall) 10 else 3) * u; val o = (if (tall) 5 else 2) * u
                    moveTo(0f, 0f); lineTo(w, 0f); lineTo(w, c); lineTo(w - o, c); lineTo(w - o, h - c); lineTo(w, h - c); lineTo(w, h)
                    lineTo(0f, h); lineTo(0f, h - c); lineTo(o, h - c); lineTo(o, c); lineTo(0f, c) }
                kind == "cog" -> { val t = (if (tall) 5 else 3) * u; val n = if (tall) max(1, (h / (44 * u)).roundToInt()) else 1; val half = if (tall) 9 * u else h * 0.24f; val g = h / n; val b = 3 * u
                    moveTo(t, 0f); lineTo(w - t, 0f)
                    for (k in 0 until n) { val m = (k + 0.5f) * g; lineTo(w - t, m - half); lineTo(w, m - half + b); lineTo(w, m + half - b); lineTo(w - t, m + half) }
                    lineTo(w - t, h); lineTo(t, h)
                    for (k in n - 1 downTo 0) { val m = (k + 0.5f) * g; lineTo(t, m + half); lineTo(0f, m + half - b); lineTo(0f, m - half + b); lineTo(t, m - half) } }
                kind == "pauldron" -> { val s = if (tall) 34 * u else (h * 0.42f).roundToInt().toFloat(); val o = (if (tall) 7 else 3) * u; val r = if (tall) 16 * u else min(10 * u, s * 0.6f)
                    val q = if (tall) 12 * u else min(5 * u, s * 0.3f); val c = (if (tall) 12 else 5) * u; val z = r * 0.448f // a quarter circle's cubic
                    moveTo(r, 0f); lineTo(w - r, 0f); cubicTo(w - z, 0f, w, z, w, r); lineTo(w, s - q); quadraticTo(w, s, w - o, s); lineTo(w - o, h - c); lineTo(w - o - c, h)
                    lineTo(o + c, h); lineTo(o, h - c); lineTo(o, s); quadraticTo(0f, s, 0f, s - q); lineTo(0f, r); cubicTo(0f, z, z, 0f, r, 0f) }
                kind == "stepped" -> { val st = with(density) { (if (tall) 6.dp else 3.dp).toPx() }; val r = with(density) { (if (tall) 14.dp else 8.dp).toPx() }
                    moveTo(0f, 3 * st); lineTo(r, 3 * st); lineTo(r, 2 * st); lineTo(2 * r, 2 * st); lineTo(2 * r, st); lineTo(3 * r, st); lineTo(3 * r, 0f)
                    lineTo(w - 3 * r, 0f); lineTo(w - 3 * r, st); lineTo(w - 2 * r, st); lineTo(w - 2 * r, 2 * st); lineTo(w - r, 2 * st); lineTo(w - r, 3 * st)
                    lineTo(w, 3 * st); lineTo(w, h); lineTo(0f, h) }
                kind == "waterline" -> { val k = min(with(density) { (if (tall) 14.dp else 6.dp).toPx() }, h / 2); val l = with(density) { (if (tall) 8.dp else 3.dp).toPx() }
                    moveTo(0f, 0f); lineTo(w, 0f); lineTo(w - l, h - k); quadraticTo(w - l, h, w - l - k, h); lineTo(l + k, h); quadraticTo(l, h, l, h - k) }
                kind == "box" -> { val l = if (tall) min(with(density) { 30.dp.toPx() }, (h * 0.2f).roundToInt().toFloat()) else (h * 0.22f).roundToInt().toFloat()
                    val o = with(density) { (if (tall) 6.dp else 3.dp).toPx() }
                    moveTo(0f, 0f); lineTo(w, 0f); lineTo(w, l); lineTo(w - o, l); lineTo(w - o, h); lineTo(o, h); lineTo(o, l); lineTo(0f, l) }
                kind == "dossier" -> { val e = with(density) { (if (tall) 32.dp else 14.dp).toPx() }
                    moveTo(0f, 0f); lineTo(w - e, 0f); lineTo(w, e); lineTo(w, h); lineTo(0f, h) }
                kind == "gable" -> { val k = if (tall) with(density) { 16.dp.toPx() } else (h * 0.22f).roundToInt().toFloat()
                    moveTo(0f, k); lineTo(w / 2, 0f); lineTo(w, k); lineTo(w, h); lineTo(0f, h) }
                kind == "skew" -> { val c = skewCut(h, density)
                    moveTo(c, 0f); lineTo(w, 0f); lineTo(w - c, h); lineTo(0f, h) }
                kind == "hull" -> { val c = if (tall) with(density) { 10.dp.toPx() } else min(with(density) { 8.dp.toPx() }, (h * 0.22f).roundToInt().toFloat())
                    moveTo(c, 0f); lineTo(w - c, 0f); lineTo(w, c); lineTo(w, h - c); lineTo(w - c, h); lineTo(c, h); lineTo(0f, h - c); lineTo(0f, c) }
                kind == "crt" -> { val r = if (tall) with(density) { 16.dp.toPx() } else min(with(density) { 12.dp.toPx() }, (h * 0.32f).roundToInt().toFloat())
                    val b = with(density) { (if (tall) 4.dp else 2.dp).toPx() }
                    moveTo(r, b); quadraticTo(w / 2, -b, w - r, b); quadraticTo(w - b, b, w - b, r)
                    quadraticTo(w + b, h / 2, w - b, h - r); quadraticTo(w - b, h - b, w - r, h - b)
                    quadraticTo(w / 2, h + b, r, h - b); quadraticTo(b, h - b, b, h - r)
                    quadraticTo(-b, h / 2, b, r); quadraticTo(b, b, r, b) }
                kind == "notched" -> { val n = if (tall) with(density) { 10.dp.toPx() } else min(with(density) { 7.dp.toPx() }, (h * 0.2f).roundToInt().toFloat())
                    val q = 0.552f * n // a quarter circle round each corner, bulging into the panel
                    moveTo(n, 0f); lineTo(w - n, 0f); cubicTo(w - n, q, w - q, n, w, n); lineTo(w, h - n)
                    cubicTo(w - q, h - n, w - n, h - q, w - n, h); lineTo(n, h)
                    cubicTo(n, h - q, q, h - n, 0f, h - n); lineTo(0f, n); cubicTo(q, n, n, q, n, 0f) }
                kind == "tag" && tall -> { val c = with(density) { 16.dp.toPx() }
                    moveTo(c, 0f); lineTo(w - c, 0f); lineTo(w, c); lineTo(w, h); lineTo(0f, h); lineTo(0f, c) }
                kind == "tag" -> { val c = h * 0.3f
                    moveTo(c, 0f); lineTo(w, 0f); lineTo(w, h); lineTo(c, h); lineTo(0f, h - c); lineTo(0f, c) }
                tall -> { val f = with(density) { 14.dp.toPx() }
                    moveTo(0f, 0f); lineTo(w, 0f); lineTo(w, h - f)
                    cubicTo(w, h - f * 0.55f, w * 0.62f, h - f * 0.2f, w / 2, h)
                    cubicTo(w * 0.38f, h - f * 0.2f, 0f, h - f * 0.55f, 0f, h - f) }
                else -> { val c = h * 0.32f
                    moveTo(c, 0f); lineTo(w - c, 0f); lineTo(w, h / 2); lineTo(w - c, h); lineTo(c, h); lineTo(0f, h / 2) }
            }
            close()
        })
    }
}

// A look's buttons (QuickToggle.qml): soft pills, square and calm, heavy plates with a 3 dp bevel, or one of the outlines
// (a gable, skewed, pricked with a needle's dashed line, inked with a hard drop, a hull plate, a screen, taped, notched:
// Outline.qml); else the rounded box of
// `radius`. Clips and fills the button in `color`: put it where clip and background stood.
fun Modifier.lookButton(look: Look, p: Palette, color: Color, radius: Dp, turn: Int = 0): Modifier { // turn: where the paint drips (Outline.qml), a toggle gives its name's length
    val b = look.world.button
    val shape = when (b) { "pill" -> RoundedCornerShape(50); "square", "pricked" -> RectangleShape
        "gable", "skew", "hull", "crt", "notched", "stepped", "waterline", "box", "dossier", "ogee", "pillars", "cog", "pauldron", "pixel", "splat", "brushed", "block", "picket", "fan", "ticket", "knobs", "shards", "cabin", "ironwork", "airlock", "dome", "falsefront", "carton", "ledges", "bunker", "ruin", "jigsaw", "noren", "sailcloth", "rooftile", "command", "hide", "hatchway", "crooked", "mat", "peeling", "timbered", "impasto", "tracery", "grate", "girder", "quoins", "turf", "habitat", "vanity", "outrigger", "collar", "clapboard", "awning", "banner", "copperpot", "raft", "rounddoor", "blastdoor", "leafroof", "elbow", "ooze", "longhouse", "lane", "hedge", "shutters", "steamer", "tendrils", "handheld", "tablet", "lattice", "greenhouse", "scrapcube", "clipboard", "prowrock", "pelt", "shelf", "cabinet", "tube", "bumper", "coral", "flaskneck", "curvedeaves", "redcurtain", "towelrail", "wings", "chromeband", "artdeco", "ropedart", "chips", "camper", "lightbar", "carrier", "clothboard", "hexcoast", "spikeplate", "sawtooth", "cleancut", "tuckedcards", "noticeboard", "paddedribs", "adobe", "coilmast", "frostcurl", "coolingtowers", "clockgable", "cablefence", "warptunnel", "quarterpipe", "cockpit", "pipe", "wallarm", "lightwall", "fireladder", "banister", "foldmap", "airduct", "kerb", "drums", "cornerflag", "papergrid", "saucer", "gingham", "sprigs", "rosette", "steelpass", "sofa", "dune" -> shapes.getOrPut("$b$turn small") { OutlineShape(b, turn, small = true) }; else -> RoundedCornerShape(radius) }
    val dark = p.surface.luminance() < 0.4f // p may be a copy, so its own colour says the mode
    // a shaped look's button: its silhouette, then its short marks (the band, the fold and staple) over the face and the
    // suitcase's handle above it, outside the clip
    if (b in partedOutlines) return drawWithCache {
        val (behind, over) = parts(b, size, p, SmallForm(this))
        onDrawWithContent { behind(); drawContent(); if (b !in fiveOutlines || b in proudButtons) over() }
    }.clip(shape).background(color).then(if (b !in fiveOutlines || b in proudButtons) Modifier else Modifier.drawWithCache { // under the words, on the face; its lines clear on an accent face too
        val (_, over) = parts(b, size, if (b == "ledges" && color == p.accent) Palette(p.c + ("brass" to p.accentInk)) else p, SmallForm(this))
        onDrawBehind { over() }
    })
    if (b in shapedOutlines) return drawWithCache {
        val m = shapedMarks(b, size, false, p, look.world.border.dp.toPx(), this, plain = true)
        onDrawWithContent { drawContent(); if (b == "suitcase") m() }
    }.clip(shape).background(color).drawWithCache {
        val m = shapedMarks(b, size, false, p, look.world.border.dp.toPx(), this, plain = true)
        onDrawBehind { if (b != "suitcase") m() }
    }
    if (b == "inked") return drawWithCache { // the drop first, outside the clip
        val o = shape.createOutline(size, layoutDirection, this); val drop = if (dark) Color.Black else p.ink
        onDrawBehind { translate(3.dp.toPx(), 3.dp.toPx()) { drawOutline(o, drop) } }
    }.clip(shape).background(color).border(look.world.border.dp, p.ink, shape)
    if (b == "taped") return drawWithCache { // the tape over the face and its corners, outside the clip
        val t = tapePath(size.width, size.height, SmallForm(this)); val c = tapeColor(dark)
        onDrawWithContent { drawContent(); drawPath(t, c) }
    }.clip(shape).background(color)
    if (b == "pricked") return clip(shape).background(color).drawWithCache {
        val i = look.world.border.dp.toPx() + 3.dp.toPx(); val ink = p.ink.copy(alpha = 0.6f)
        val dash = Stroke(1.5.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(3.dp.toPx(), 3.dp.toPx())))
        onDrawBehind { drawRect(ink, Offset(i, i), Size(size.width - 2 * i, size.height - 2 * i), style = dash) }
    }
    val filled = clip(shape).background(color)
    if (b != "bevel") return filled
    return filled.drawWithCache {
        val e = 3.dp.toPx()
        val lit = if (dark) Color(0x38FFFFFF) else Color(0xD0FFFFFF)
        val shade = if (dark) Color(0x70000000) else p.ink.copy(alpha = 0.22f)
        onDrawBehind {
            drawRect(lit, size = Size(size.width, e))
            drawRect(lit, size = Size(e, size.height))
            drawRect(shade, Offset(0f, size.height - e), Size(size.width, e))
            drawRect(shade, Offset(size.width - e, 0f), Size(e, size.height))
        }
    }
}

// the shaped looks' sliders (CremaFill.qml), drawn on the track at the slider's value `at` (0..1) with their own thumb, so
// the Slider's own thumb stays hidden (Centre.kt): "bridge" planks between two ropes, laid dark up to the value, a
// plank standing proud; "barrel" a line, thick up to the value, a barrel float; "funicular" a rail rising to the right,
// the ground under it filled, a car on it (these three without the Slider's own track); "strap" punched holes and a
// buckle; "shutter" slats over the filled part and a pull
internal val shapedSliders = setOf("bridge", "barrel", "strap", "funicular", "shutter", "bough", "river", "dial", "tanks", "strike", "roller", "stroke", "stairs", "hose", "gauge", "belt", "clump", "climb", "trail", "wick", "wires", "depth", "lasso", "radar", "boulevard", "march", "ivy", "pieces", "reeds", "pennants", "leap", "facetbar", "spit", "conduit", "footprints", "combo", "static", "pitline", "smear", "coils", "coalbed", "downpour", "embers", "updraft", "furrow", "lipstick", "starpath", "plait", "bunch", "bobber", "candles", "chop", "anchorchain", "smokerings", "corridor", "busroute", "segments", "stream", "thaw", "rolling", "maze", "delivery", "noodle", "fairylights", "healthbar", "bowdraw", "abacus", "eggtray", "compactor", "printout", "savanna", "meadhorn", "dusttrail", "threadpins", "hovertraffic", "waxswirl", "current", "condenser", "bathtag", "percolator", "improbability", "jet", "jukebox", "chain", "sledrun", "monorail", "firetracks", "helix", "pelletrow", "boostpads", "inlay", "roadsticks", "treadtrack", "racerail", "steppingstones", "chiptray", "lutestrings", "spineship", "gunbelt", "arcrod", "starlines", "hopcoins", "lightbridge", "ribbonwall", "wetsign", "portraits", "squares", "litfloor", "gutter", "wheatrow", "chalkline", "powder", "teatag", "milkcarton", "budstem", "pressure", "chives", "cuprow", "wormsand", "boards", "deal", "blueglass", "tape", "launch")

fun Modifier.lookTrack(look: Look, p: Palette, at: () -> Float): Modifier = when (val k = look.world.slider) {
    !in shapedSliders -> lookTrack(look, p)
    else -> drawWithContent {
        val w = size.width; val h = size.height; val x = (at().coerceIn(0f, 1f) * w); val u = 1.dp.toPx()
        val lineInk = p.ink.copy(alpha = if (k == "shutter") 0.4f else 0.6f); val liquid = look.world.second.getOrNull(if (p === look.espresso) 1 else 0) ?: if (k in setOf("stroke", "stairs", "hose", "gauge", "belt", "clump", "climb", "trail", "wick", "wires", "depth", "lasso", "radar", "boulevard", "march", "ivy", "pieces", "reeds", "pennants", "leap", "facetbar", "spit", "conduit", "footprints", "combo", "static", "pitline", "smear", "coils", "coalbed", "downpour", "embers", "updraft", "furrow", "lipstick", "starpath", "plait", "bunch", "bobber", "candles", "chop", "anchorchain", "smokerings", "corridor", "busroute", "segments", "stream", "thaw", "rolling", "maze", "delivery", "noodle", "fairylights", "healthbar", "bowdraw", "abacus", "eggtray", "compactor", "printout", "savanna", "meadhorn", "dusttrail", "threadpins", "hovertraffic", "waxswirl", "current", "condenser", "bathtag", "percolator", "improbability", "jet", "jukebox", "chain", "sledrun", "monorail", "firetracks", "helix", "pelletrow", "boostpads", "inlay", "roadsticks", "treadtrack", "racerail", "steppingstones", "chiptray", "lutestrings", "spineship", "gunbelt", "arcrod", "starlines", "hopcoins", "lightbridge", "ribbonwall", "wetsign", "portraits", "squares", "litfloor", "gutter", "wheatrow", "chalkline", "powder", "teatag", "milkcarton", "budstem", "pressure", "chives", "cuprow", "wormsand", "boards", "deal", "blueglass", "tape", "launch")) p["liquid"] else p.accent
        if (k == "strap" || k == "shutter") drawContent()
        when (k) {
            "bridge" -> {
                drawLine(lineInk, Offset(0f, 1.5f * u), Offset(w, 1.5f * u), 2 * u); drawLine(lineInk, Offset(0f, h - 1.5f * u), Offset(w, h - 1.5f * u), 2 * u)
                var px = 2 * u
                while (px + 4 * u <= w) { if (px + 4 * u <= x) drawRect(liquid, Offset(px, 3 * u), Size(4 * u, h - 6 * u)) else drawLine(lineInk, Offset(px + 2 * u, 4 * u), Offset(px + 2 * u, h - 4 * u), 2 * u); px += 7 * u }
                val c = x.coerceIn(4 * u, w - 4 * u); drawRect(p.ink, Offset(c - 3 * u, -3 * u), Size(6 * u, h + 6 * u))
            }
            "barrel" -> {
                drawLine(lineInk, Offset(0f, h / 2), Offset(w, h / 2), 1.5f * u)
                if (x > 0) drawRect(liquid, Offset(0f, h / 2 - 2 * u), Size(x, 4 * u))
                val c = x.coerceIn(9 * u, w - 9 * u); val o = Offset(c - 8 * u, -3 * u); val s = Size(16 * u, h + 6 * u)
                drawRoundRect(p["foam"], o, s, CornerRadius(3 * u)); drawRoundRect(p.ink, o, s, CornerRadius(3 * u), style = Stroke(1.5f * u))
                drawLine(p.ink, Offset(c - 4 * u, -3 * u), Offset(c - 4 * u, h + 3 * u), 1.5f * u); drawLine(p.ink, Offset(c + 4 * u, -3 * u), Offset(c + 4 * u, h + 3 * u), 1.5f * u)
            }
            "bough" -> { // the branch, in leaf up to the value, bare twigs after it, a tall leaf as thumb
                val m = h / 2; val a = m + 2 * u; val lw = 1.5f * u; drawLine(lineInk, Offset(0f, m), Offset(w, m), lw)
                val leaves = Path(); var px = 2 * u; var s = 1f
                while (px + 4 * u <= w) {
                    if (px + 8 * u <= x) leaves.apply { moveTo(px, m); quadraticTo(px + u, m - s * a, px + 8 * u, m - s * a); quadraticTo(px + 8 * u, m - s * a * 0.2f, px, m); close() }
                    else drawLine(lineInk, Offset(px, m), Offset(px + 4 * u, m - s * h * 0.35f), lw)
                    px += 7 * u; s = -s
                }
                drawPath(leaves, liquid)
                val c = x.coerceIn(6 * u, w - 6 * u); val top = -4 * u; val foot = h + 4 * u; val y = h * 0.55f
                val leaf = Path().apply { moveTo(c, foot); quadraticTo(c - 9 * u, y, c, top); quadraticTo(c + 9 * u, y, c, foot); close() }
                drawPath(leaf, p["foam"]); drawPath(leaf, p.ink, style = Stroke(lw)); drawLine(p.ink, Offset(c, foot), Offset(c, h * 0.35f), lw)
            }
            "river" -> { // the water filled under its wave up to the value, a boat with its pole
                val m = h * 0.4f; val a = 3 * u; val wave = Path().apply { moveTo(0f, m); var px = 0f; var s = -a; while (px < w) { quadraticTo(px + 4 * u, m + s, px + 8 * u, m); px += 8 * u; s = -s } }
                val water = Path().apply { addPath(wave); lineTo(w + 8 * u, h); lineTo(0f, h); close() }
                clipRect(0f, -a, x, h) { drawPath(water, liquid) }; clipRect(0f, -a, w, h) { drawPath(wave, lineInk, style = Stroke(1.5f * u)) }
                val c = x.coerceIn(12 * u, w - 12 * u); val y = m
                val boat = Path().apply { moveTo(c - 11 * u, y - 5 * u); quadraticTo(c - 8 * u, y - u, c - 5 * u, y - u); lineTo(c + 5 * u, y - u); quadraticTo(c + 8 * u, y - u, c + 11 * u, y - 6 * u)
                    quadraticTo(c + 10 * u, y + 4 * u, c + 5 * u, y + 4 * u); lineTo(c - 5 * u, y + 4 * u); quadraticTo(c - 10 * u, y + 4 * u, c - 11 * u, y - 5 * u); close() }
                drawPath(boat, p["foam"]); drawPath(boat, p.ink, style = Stroke(1.5f * u)); drawLine(p.ink, Offset(c - 2 * u, y - u), Offset(c - 2 * u, y - 11 * u), 1.5f * u)
            }
            "dial" -> { // a scale, its foot filled to the value, a needle
                drawLine(lineInk, Offset(0f, h - 2 * u), Offset(w, h - 2 * u), u); if (x > 0) drawRect(liquid, Offset(0f, h - 3 * u), Size(x, 4 * u))
                var px = 0.5f * u; var i = 0
                while (px < w) { drawLine(lineInk, Offset(px, h - 3 * u), Offset(px, h - (if (i % 5 == 0) 13 else 7) * u), u); px += 6 * u; i++ }
                val c = x.coerceIn(5 * u, w - 5 * u); val y = h - 6 * u
                drawPath(Path().apply { moveTo(c - 5 * u, h - 17 * u); lineTo(c + 5 * u, h - 17 * u); lineTo(c + 1.5f * u, y); lineTo(c + 1.5f * u, h + 2 * u); lineTo(c - 1.5f * u, h + 2 * u); lineTo(c - 1.5f * u, y); close() }, p.ink)
            }
            "tanks" -> { // square cells filled one after another, the current one framed
                val gap = 3 * u; val th = h + 6 * u; val n = max(4, (w / (th + gap)).roundToInt()); val cw = (w + gap) / n - gap; val y = -3 * u
                for (k in 0 until n) { val px = k * (cw + gap)
                    drawRect(lineInk, Offset(px + 0.75f * u, y + 0.75f * u), Size(cw - 1.5f * u, th - 1.5f * u), style = Stroke(1.5f * u))
                    val f = min(cw - 5 * u, x - px - 2.5f * u); if (f > 0) drawRect(liquid, Offset(px + 2.5f * u, y + 2.5f * u), Size(f, th - 5 * u)) }
                val px = min(n - 1, (x / (cw + gap)).toInt()) * (cw + gap); drawRect(p.ink, Offset(px + 1.25f * u, y + 1.25f * u), Size(cw - 2.5f * u, th - 2.5f * u), style = Stroke(2.5f * u))
            }
            "strike" -> { // bars growing towards the middle, solid up to the value, a double bar
                var px = u
                while (px + 3 * u <= w) { val a = (h / 2 + 3 * u) * (0.35f + 0.65f * (1 - kotlin.math.abs(2 * (px + 1.5f * u) / w - 1)))
                    if (px + 3 * u <= x) drawRect(liquid, Offset(px, h / 2 - a), Size(3 * u, 2 * a)) else drawLine(lineInk, Offset(px + 1.5f * u, h / 2 - a), Offset(px + 1.5f * u, h / 2 + a), u); px += 5 * u }
                val c = x.coerceIn(5 * u, w - 5 * u); for (o in listOf(-4f, 1f)) drawRect(p.ink, Offset(c + o * u, -5 * u), Size(3 * u, h + 10 * u))
            }
            "roller" -> { // a wet track with a ragged end, a paint roller standing on it
                drawLine(lineInk, Offset(x, h / 2), Offset(w, h / 2), 1.5f * u); val t = -2 * u; val b = h + 2 * u; val q = (b - t) / 4
                if (x > 4 * u) drawPath(Path().apply { moveTo(0f, t + u); lineTo(3 * u, t); lineTo(x, t); lineTo(x, b); lineTo(4 * u, b); lineTo(0f, b - q * 0.6f); lineTo(3 * u, b - q); lineTo(0.5f * u, b - 2 * q); lineTo(2.5f * u, b - 3 * q); close() }, liquid)
                val c = x.coerceIn(6 * u, w - 6 * u); val o = Offset(c - 5 * u, -5 * u); val s = Size(10 * u, h + 10 * u)
                drawRoundRect(p["foam"], o, s, CornerRadius(2 * u)); drawRoundRect(p.ink, o, s, CornerRadius(2 * u), style = Stroke(1.5f * u)); drawLine(p.ink, Offset(c - 1.5f * u, -5 * u), Offset(c - 1.5f * u, h + 5 * u), 1.5f * u)
            }
            "stroke" -> { // one heavy brush stroke, split where it dries, a blank seal as thumb
                val m = h / 2; val a = 8 * u; drawLine(lineInk, Offset(x, m), Offset(w, m), u)
                if (x > 6 * u) { val e = min(14 * u, x * 0.4f); val s = min(8 * u, x * 0.3f)
                    drawPath(Path().apply { moveTo(0f, m - a * 0.4f); quadraticTo(u, m - a, s, m - a); quadraticTo(x * 0.5f, m - a * 0.75f, x - e, m - a * 0.7f); lineTo(x, m - a * 0.55f); lineTo(x - e * 0.7f, m - a * 0.25f); lineTo(x, m + a * 0.05f)
                        lineTo(x - e * 0.8f, m + a * 0.3f); lineTo(x - 2 * u, m + a * 0.6f); quadraticTo(x * 0.5f, m + a * 0.7f, s, m + a); quadraticTo(u, m + a, 0f, m + a * 0.4f); close() }, liquid) }
                val c = x.coerceIn(6 * u, w - 6 * u); val o = Offset(c - 6 * u, m - 6 * u); drawRect(p["cherry"], o, Size(12 * u, 12 * u)); drawRect(p.ink, o, Size(12 * u, 12 * u), style = Stroke(u))
            }
            "stairs" -> { // steps up to the value, flat ground after, a domed pillar on its step
                val foot = h + 4 * u; val top = -3 * u; val n = max(1, (w / (30 * u)).roundToInt()); val s = w / n; fun y(k: Int) = foot - 2 * u - (foot - 2 * u - top) * k / n
                drawLine(lineInk, Offset(x, foot - u), Offset(w, foot - u), 2 * u)
                if (x > 0) drawPath(Path().apply { moveTo(0f, foot); var k = 0; while (k * s < x) { lineTo(k * s, y(k + 1)); lineTo(min(x, (k + 1) * s), y(k + 1)); k++ }; lineTo(x, foot); close() }, liquid)
                val c = x.coerceIn(5 * u, w - 5 * u); val b = if (x > 0) y(kotlin.math.ceil(c / w * n).toInt()) else foot - 2 * u
                val post = Path().apply { moveTo(c - 4 * u, b + 2 * u); lineTo(c - 4 * u, b - 9 * u); quadraticTo(c - 4 * u, b - 14 * u, c, b - 14 * u); quadraticTo(c + 4 * u, b - 14 * u, c + 4 * u, b - 9 * u); lineTo(c + 4 * u, b + 2 * u); close() }
                drawPath(post, p["foam"]); drawPath(post, p.ink, style = Stroke(1.5f * u))
            }
            "hose" -> { // a garden hose, water in it up to the value, a brass nozzle
                val m = h / 2; if (x > 0) drawRect(liquid, Offset(2 * u, m - 3 * u), Size((x - 2 * u).coerceAtLeast(0f), 6 * u))
                for (y in listOf(m - 4.5f * u, m + 4.5f * u)) drawLine(lineInk, Offset(u, y), Offset(w - u, y), 1.5f * u)
                var px = 14 * u; while (px < w - 4 * u) { drawLine(lineInk, Offset(px, m - 4.5f * u), Offset(px, m + 4.5f * u), 1.5f * u); px += 24 * u }
                val c = x.coerceIn(9 * u, w - 9 * u)
                val tip = Path().apply { moveTo(c - 8 * u, m - 7 * u); lineTo(c - u, m - 7 * u); lineTo(c + 7 * u, m - 4 * u); lineTo(c + 7 * u, m + 4 * u); lineTo(c - u, m + 7 * u); lineTo(c - 8 * u, m + 7 * u); close() }
                drawPath(tip, p["brass"]); drawPath(tip, p.ink, style = Stroke(1.5f * u))
            }
            "gauge" -> { // a ringed glass pipe, bubbles in the water up to the value
                val t = -4 * u; val b = h + 4 * u; val m = h / 2
                if (x > 3 * u) { drawRect(liquid, Offset(3 * u, t + 2 * u), Size(x - 3 * u, b - t - 4 * u)); var px = 9 * u; var i = 0
                    while (px + 4 * u < x) { drawCircle(p.surface.copy(alpha = 1f), (1.2f + i % 3 * 0.6f) * u, Offset(px, m + listOf(2f, -2.5f, 0.5f)[i % 3] * u)); px += 11 * u; i++ } }
                drawRect(lineInk, Offset(u, t), Size(w - 2 * u, b - t), style = Stroke(1.5f * u)); for (q in listOf(0.25f, 0.5f, 0.75f)) drawLine(lineInk, Offset(w * q, t - 2 * u), Offset(w * q, b + 2 * u), 1.5f * u)
                val c = x.coerceIn(4 * u, w - 4 * u); drawRect(p.ink, Offset(c - 3 * u, t - 2 * u), Size(6 * u, b - t + 4 * u))
            }
            "belt", "clump", "climb", "trail", "wick" -> trackFour(k, w / u, x / u, u, p, lineInk, liquid)
            "wires", "depth", "lasso", "radar", "boulevard" -> trackFive(k, w / u, x / u, u, p, lineInk, liquid)
            "march", "ivy", "pieces", "reeds", "pennants" -> trackSix(k, w / u, x / u, u, p, lineInk, liquid)
            "leap", "facetbar", "spit", "conduit", "footprints" -> trackSeven(k, w / u, x / u, u, p, lineInk, liquid)
            "combo", "static", "pitline", "smear", "coils" -> trackEight(k, w / u, x / u, u, p, lineInk, liquid)
            "coalbed", "downpour", "embers", "updraft", "furrow" -> trackNine(k, w / u, x / u, u, p, lineInk, liquid)
            "lipstick", "starpath", "plait", "bunch", "bobber", "candles", "chop", "anchorchain", "smokerings", "corridor", "busroute", "segments", "stream", "thaw", "rolling", "maze", "delivery", "noodle", "fairylights", "healthbar", "bowdraw", "abacus", "eggtray", "compactor", "printout", "savanna", "meadhorn", "dusttrail", "threadpins", "hovertraffic", "waxswirl", "current", "condenser", "bathtag", "percolator", "improbability", "jet", "jukebox", "chain", "sledrun", "monorail", "firetracks", "helix", "pelletrow", "boostpads", "inlay", "roadsticks", "treadtrack", "racerail", "steppingstones", "chiptray", "lutestrings", "spineship", "gunbelt", "arcrod", "starlines", "hopcoins", "lightbridge", "ribbonwall", "wetsign", "portraits", "squares", "litfloor", "gutter", "wheatrow", "chalkline", "powder", "teatag", "milkcarton", "budstem", "pressure", "chives", "cuprow", "wormsand", "boards", "deal", "blueglass", "tape", "launch" -> trackOlder(k, w / u, x / u, u, p, lineInk, liquid)
            "funicular" -> {
                fun rail(t: Float) = h - 2 * u - (h - 4 * u) * t / w
                if (x > 0) drawPath(Path().apply { moveTo(0f, h); lineTo(0f, rail(0f)); lineTo(x, rail(x)); lineTo(x, h); close() }, liquid)
                drawLine(lineInk, Offset(0f, rail(0f)), Offset(w, rail(w)), 2 * u)
                val c = x.coerceIn(10 * u, w - 10 * u); val y = rail(c)
                drawPath(Path().apply { moveTo(c - 9 * u, y + u); lineTo(c + 9 * u, y - u); lineTo(c + 9 * u, y - 14 * u); lineTo(c - 9 * u, y - 14 * u); close() }, p.ink)
            }
            "strap" -> {
                var px = 8 * u
                while (px < w - 4 * u) { drawCircle(p.ink.copy(alpha = 0.45f), 2 * u, Offset(px, h / 2)); px += 12 * u }
                val c = x.coerceIn(7 * u, w - 7 * u)
                drawRect(p.ink, Offset(c - 6 * u, -2 * u), Size(12 * u, h + 4 * u), style = Stroke(2.5f * u))
                drawLine(p.ink, Offset(c - 6 * u, h / 2), Offset(c + 3 * u, h / 2), 2.5f * u)
            }
            "shutter" -> {
                var px = 5 * u
                while (px < x) { drawLine(lineInk, Offset(px, 2 * u), Offset(px, h - 2 * u), u); px += 5 * u }
                val c = x.coerceIn(3 * u, w - 3 * u)
                drawRect(p.ink, Offset(c - 2 * u, -3 * u), Size(4 * u, h + 6 * u)); drawRect(p.ink, Offset(c - 5 * u, h / 2 - 2 * u), Size(10 * u, 4 * u))
            }
        }
    }
}

// Matcha's slider a bamboo stalk (CremaFill.qml): over the track, a node across it every 36 dp or so, dark with a light
// ring beside it; Cup and saucer's a bendy straw, ink stripes slanting across it every 10 dp. Put it on a Slider's track;
// the thumb stays above it.
fun Modifier.lookTrack(look: Look, p: Palette): Modifier = if (look.world.slider == "straw") drawWithCache {
    val ink = p.ink.copy(alpha = 0.28f); val step = 10.dp.toPx(); val w = 4.dp.toPx(); val lean = size.height * 0.7f // tan 35° across the track
    val stripes = Path().apply {
        var x = -lean
        while (x < size.width) { moveTo(x, size.height); lineTo(x + w, size.height); lineTo(x + w + lean, 0f); lineTo(x + lean, 0f); close(); x += step }
    }
    onDrawWithContent { drawContent(); clipRect { drawPath(stripes, ink) } }
} else if (look.world.slider != "bamboo") this else drawWithContent {
    drawContent()
    val n = max(1, (size.width / 36.dp.toPx()).roundToInt())
    val dark = p.ink.copy(alpha = 0.45f); val lit = p["foam"].copy(alpha = 0.6f)
    for (k in 1 until n) {
        val x = k * size.width / n
        drawRect(dark, Offset(x, 0f), Size(2.dp.toPx(), size.height))
        drawRect(lit, Offset(x + 2.dp.toPx(), 0f), Size(1.dp.toPx(), size.height))
    }
}
