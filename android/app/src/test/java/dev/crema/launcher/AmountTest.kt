package dev.crema.launcher

import org.junit.Assert.assertEquals
import org.junit.Test

// The amount typed for tins and sales (AmountField): digits only, never past what a Long holds, and a sale's beans priced
// as cat-bridge.js tradeView's steps say (the commonest tier first)
class AmountTest {
    @Test fun onlyDigitsAreKept() {
        assertEquals("12", digits("12"))
        assertEquals("1000", digits("1,000"))
        assertEquals("5", digits("-5"))
        assertEquals("25", digits(" 2.5 "))
        assertEquals("", digits(""))
        assertEquals("", digits("abc"))
        assertEquals("", digits("١٢")) // other scripts' digits: not ours to read
        assertEquals("0", digits("0"))
        assertEquals("0", digits("000"))
        assertEquals("7", digits("007"))
        assertEquals("1600000000", digits("1600000000"))
        assertEquals("9999999999", digits("99999999999999999999999")) // a long paste: ten digits at most
    }

    @Test fun anAmountReads() {
        assertEquals(0L, amountOf("")) // empty: nothing, not 1
        assertEquals(0L, amountOf("0"))
        assertEquals(1L, amountOf("1"))
        assertEquals(1_600_000_000L, amountOf("1600000000"))
        assertEquals(9_999_999_999L, amountOf(digits("9".repeat(40))))
    }

    @Test fun aPriceNeverOverflows() {
        assertEquals(50L, times(25, 2))
        assertEquals(0L, times(25, 0))
        assertEquals(25L * 1_600_000_000L, times(25, 1_600_000_000L))
        assertEquals(Long.MAX_VALUE, times(Int.MAX_VALUE.toLong(), 9_999_999_999L))
    }

    @Test fun aSaleIsPricedCommonestFirst() {
        val steps = listOf(4L to 1L, 3L to 2L, 1L to 5L) // 4 commons, 3 uncommons, 1 rare
        assertEquals(0L, beansFor(steps, 0))
        assertEquals(1L, beansFor(steps, 1))
        assertEquals(4L, beansFor(steps, 4))
        assertEquals(6L, beansFor(steps, 5))
        assertEquals(4L + 6 + 5, beansFor(steps, 8)) // the exact maximum
        assertEquals(4L + 6 + 5, beansFor(steps, 9)) // above it: no more than there is
        assertEquals(0L, beansFor(emptyList(), 3))
        // shinies, ten times; and past 32 bits
        assertEquals(30L, beansFor(listOf(5L to 10L), 3))
        val big = listOf(3_000_000_122L to 1L, 1_600_000_000L to 2L)
        assertEquals(3_000_000_122L + 2 * 100_000_000L, beansFor(big, 3_100_000_122L))
        assertEquals(Long.MAX_VALUE, beansFor(listOf(Long.MAX_VALUE / 2 to 5000L), Long.MAX_VALUE))
    }
}
