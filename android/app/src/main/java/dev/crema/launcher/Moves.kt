package dev.crema.launcher

// TalkBack's way to move what a finger would carry (the Pixel offers "Move to page" the same way): an entry's custom
// accessibility actions, each a drop target for home's own drop (DragState.onDrop), so a move by TalkBack lands exactly
// as a carry there would. `source` is where the entry sits ("grid:i" on page 1, "cell:p:i" on app page p), `pages` the
// app pages, `places(p)` how many places page p shows, `dockRoom` the dock's first free slot (null: full, or no app)
object Moves {
    fun of(source: String, pages: Int, places: (Int) -> Int, dockRoom: Int?, pinsCount: Int): List<Pair<String, String>> {
        val here = if (source.startsWith("cell:")) source.split(":")[1].toInt() else -1 // -1: page 1
        return buildList {
            if (here >= 0) add("Move to page 1" to "grid:$pinsCount")
            for (p in 0 until pages) if (p != here) add("Move to page ${p + 2}" to "cell:$p:${places(p)}")
            add("Move to a new page" to "cell:$pages:0")
            dockRoom?.let { add("Add to the dock" to "dock:$it") }
        }
    }
    // a widget: to another app page (last among its widgets), never page 1, which holds none
    fun ofWidget(page: Int, pages: Int): List<Pair<String, String>> = (0 until pages).filter { it != page }.map { "Move to page ${it + 2}" to "page:$it" }
}
