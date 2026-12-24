package dev.crema.launcher

// TalkBack's way to move what a finger would carry (the Pixel offers "Move to page" the same way): an entry's custom
// accessibility actions, each a drop target for home's own drop (DragState.onDrop), so a move by TalkBack lands exactly
// as a carry there would. `source` is where the entry sits ("grid:i" on page 1, "cell:p:i" on app page p), `pages` the
// app pages, `places(p)` how many places page p shows, `dockRoom` the dock's first free slot (null: full, or no app).
// The names in the phone's language (Words) given `ctx`, else in English
object Moves {
    fun of(source: String, pages: Int, places: (Int) -> Int, dockRoom: Int?, pinsCount: Int, ctx: android.content.Context? = null): List<Pair<String, String>> {
        val here = if (source.startsWith("cell:")) source.split(":")[1].toInt() else -1 // -1: page 1
        return buildList {
            if (here >= 0) add(Words.of(ctx, "Move to page %1\$d", 1) to "grid:$pinsCount")
            for (p in 0 until pages) if (p != here) add(Words.of(ctx, "Move to page %1\$d", p + 2) to "cell:$p:${places(p)}")
            add(Words.of(ctx, "Move to a new page") to "cell:$pages:0")
            dockRoom?.let { add(Words.of(ctx, "Add to the dock") to "dock:$it") }
        }
    }
    // a widget: to another app page (last among its widgets), never page 1, which holds none
    // a widget to another page: into the first free block there (`spot`, named by its row and column, "spot:<page>:<cell>"),
    // else the page itself (it goes on to a later one there, which home says)
    fun ofWidget(page: Int, pages: Int, ctx: android.content.Context? = null, columns: Int = 4, spot: (Int) -> Int? = { null }): List<Pair<String, String>> =
        (0 until pages).filter { it != page }.map { p -> val s = spot(p)
            if (s == null) Words.of(ctx, "Move to page %1\$d", p + 2) to "page:$p"
            else "${Words.of(ctx, "Move to page %1\$d", p + 2)}, ${Words.of(ctx, "row %1\$d", s / columns + 1)}, ${Words.of(ctx, "column %1\$d", s % columns + 1)}" to "spot:$p:$s" }
}
