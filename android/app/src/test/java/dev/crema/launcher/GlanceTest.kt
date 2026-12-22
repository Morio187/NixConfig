package dev.crema.launcher

import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.ServerSocket

// the weather's fetch on a connection that never answers (the audit, 2026-12-22): it gives up, so the glance's clock,
// which waited on it once every 30 minutes, keeps ticking
class GlanceTest {
    @Test(timeout = 10_000) fun aSilentServerTimesOut() { // the old read, without timeouts, waited here for good
        ServerSocket(0).use { server -> // takes the connection, never answers
            val start = System.currentTimeMillis()
            val got = runCatching { fetch("http://127.0.0.1:${server.localPort}/", timeoutMs = 1500) }.getOrNull()
            val took = System.currentTimeMillis() - start
            assertNull(got)
            assertTrue("gave up after ${took} ms", took < 5000)
        }
    }
}
