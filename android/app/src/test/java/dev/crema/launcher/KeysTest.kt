package dev.crema.launcher

import android.view.KeyEvent
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

// home's keys: Enter, the D-pad's centre and Space open; Menu and Shift+F10 show the menu; Tab goes round the parts
class KeysTest {
    @Test fun keysOpenAndShowTheMenu() {
        for (k in listOf(KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_NUMPAD_ENTER, KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_SPACE))
            assertEquals(Keys.Act.OPEN, Keys.act(k, false))
        assertEquals(Keys.Act.MENU, Keys.act(KeyEvent.KEYCODE_MENU, false))
        assertEquals(Keys.Act.MENU, Keys.act(KeyEvent.KEYCODE_F10, true))
        assertNull(Keys.act(KeyEvent.KEYCODE_F10, false))
        assertNull(Keys.act(KeyEvent.KEYCODE_DPAD_RIGHT, false))
    }

    @Test fun tabGoesRound() {
        assertEquals(1, Keys.next(0, 3, false)); assertEquals(2, Keys.next(1, 3, false)); assertEquals(0, Keys.next(2, 3, false))
        assertEquals(2, Keys.next(0, 3, true)); assertEquals(1, Keys.next(0, 2, true))
    }
}
