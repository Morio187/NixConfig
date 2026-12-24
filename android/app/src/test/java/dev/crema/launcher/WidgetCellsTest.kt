package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Test

// a widget's place on its page (Widgets.merged): kept apart from its entry, read back by id; anything else unplaced
class WidgetCellsTest {
    @Test fun placesJoinTheirWidgets() = assertEquals(
        listOf(Widgets.Spec(7, 1, 4, 2, 0, 3), Widgets.Spec(9, 0, 2, 2)),
        Widgets.merged("7@1:4:2,9@0:2:2", "7@0:3"))

    @Test fun anOldLayoutIsUnplacedAndKeepsItsSize() = assertEquals(
        listOf(Widgets.Spec(7, 1, 4, 2), Widgets.Spec(9)), Widgets.merged("7@1:4:2,9", ""))

    @Test fun aBadPlaceIsIgnoredNotTheWidget() = assertEquals(
        listOf(Widgets.Spec(7, 1, 4, 2), Widgets.Spec(9, 0, 2, 2, 1, 1)),
        Widgets.merged("7@1:4:2,9@0:2:2", "7@-1:2,7@x:1,8@0:0,9@1:1,junk"))

    @Test fun anEntryAndItsPlaceGoTogether() {
        val s = Widgets.Spec(12, 2, 3, 1, 2, 4)
        assertEquals(listOf(s), Widgets.merged(s.entry(), s.cellEntry()))
    }
}
