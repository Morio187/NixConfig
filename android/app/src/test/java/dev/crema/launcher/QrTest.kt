package dev.crema.launcher

import com.google.zxing.BarcodeFormat
import com.google.zxing.qrcode.QRCodeWriter
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

// the pairing scanner's decode: a QR code in a camera-like frame (padded rows, grey surround) reads back exactly
class QrTest {
    private val code = """{"u":"https://crema-sync.example","s":"AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8="}"""

    private fun frame(text: String?, w: Int, h: Int, stride: Int): ByteArray {
        val y = ByteArray(stride * h) { 0x80.toByte() }
        if (text != null) {
            val m = QRCodeWriter().encode(text, BarcodeFormat.QR_CODE, 300, 300)
            val ox = (w - 300) / 2; val oy = (h - 300) / 2
            for (r in 0 until 300) for (c in 0 until 300) y[(oy + r) * stride + ox + c] = if (m[c, r]) 20 else 235.toByte()
        }
        return y
    }

    @Test fun readsTheLaptopsCode() = assertEquals(code, Qr.decode(frame(code, 640, 480, 704), 640, 480, 704))
    @Test fun nothingInAnEmptyFrame() = assertNull(Qr.decode(frame(null, 640, 480, 640), 640, 480, 640))
}
