package dev.crema.launcher

import android.content.ClipDescription
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.speech.RecognizerIntent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.unit.dp

// Text handed to another app, and text taken from one: a question to the Claude app, words to a translator, speech from
// Android's own dialog, the clipboard. All of it only on a tap, none of it with a permission; crema sends nothing itself
object HandOff {
    // ---- ask the barista ----
    internal var claude = "com.anthropic.claude" // the tests put a fake here
    private val askWords = Regex("^(ask|frag|frage)(\\s+(the|den)\\s+barista)?\\s*[:,]?\\s+(.+)$", RegexOption.IGNORE_CASE)
    // the question in a search: what follows "ask", or a line that ends in a question mark; null for anything else
    internal fun question(q: String): String? { val t = q.trim(); return askWords.find(t)?.groupValues?.get(4) ?: t.takeIf { it.length > 3 && it.endsWith("?") } }
    // a line that is, or starts to be, one of the two commands
    internal fun isCommand(t: String) = Regex("^(ask|frag|frage|translate|übersetzen?|uebersetzen?)\\b.*", RegexOption.IGNORE_CASE).matches(t.trim())
    private fun send(text: String) = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)
    fun hasClaude(ctx: Context) = ctx.packageManager.resolveActivity(send("").setPackage(claude), 0) != null
    fun ask(ctx: Context, text: String) = tryOpen(ctx) {
        ctx.startActivity((if (hasClaude(ctx)) send(text).setPackage(claude) else Intent.createChooser(send(text), null)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    // ---- translate ----
    private val translateWords = Regex("^(translate|übersetzen?|uebersetzen?)\\s*:?\\s+(.+)$", RegexOption.IGNORE_CASE)
    internal fun toTranslate(q: String): String? = translateWords.find(q.trim())?.groupValues?.get(2)
    class Translator(val name: String, val intent: (String) -> Intent)
    // an app that says it translates; else a translator among those that take selected text; null: no row
    fun translator(ctx: Context): Translator? {
        val pm = ctx.packageManager
        fun of(i: Intent, only: (String) -> Boolean) = pm.queryIntentActivities(i, 0).map { it.activityInfo }.firstOrNull { it.exported && only(it.packageName) }
        of(Intent(Intent.ACTION_TRANSLATE)) { true }?.let { a -> return Translator(a.applicationInfo.loadLabel(pm).toString()) { Intent(Intent.ACTION_TRANSLATE).setClassName(a.packageName, a.name).putExtra(Intent.EXTRA_TEXT, it) } }
        return of(Intent(Intent.ACTION_PROCESS_TEXT).setType("text/plain")) { "translat" in it }?.let { a -> Translator(a.applicationInfo.loadLabel(pm).toString()) {
            Intent(Intent.ACTION_PROCESS_TEXT).setType("text/plain").setClassName(a.packageName, a.name).putExtra(Intent.EXTRA_PROCESS_TEXT, it).putExtra(Intent.EXTRA_PROCESS_TEXT_READONLY, true) } }
    }

    // ---- the clipboard ----
    // whether there is text to paste, from the clip's description alone: no content is read, so Android shows no note. A
    // clip its app marked sensitive (a password) is left alone
    internal fun pastes(d: ClipDescription?) = d != null && d.hasMimeType("text/*") && d.extras?.getBoolean(ClipDescription.EXTRA_IS_SENSITIVE) != true
    fun clip(ctx: Context): String = ctx.getSystemService(ClipboardManager::class.java).primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.text?.toString()?.replace('\n', ' ')?.trim().orEmpty()

    // ---- dictation ----
    // what was said, put in at the cursor (over a selection), a space before it where a word stands there
    internal fun said(v: TextFieldValue, s: String): TextFieldValue {
        val before = v.text.take(v.selection.min)
        val put = if (before.isEmpty() || before.last().isWhitespace()) s else " $s"
        return TextFieldValue(before + put + v.text.drop(v.selection.max), TextRange(before.length + put.length))
    }
}

// whether the clipboard has text to paste, while `on` (the search field has the focus): Android tells only the app in front
@Composable
fun canPaste(on: Boolean): Boolean {
    // the app's, not the Activity's: adding and even removing a listener hands the system a reference to this manager, and it
    // kept every closed home until the system next cleaned up (heap dump, 2026-12-30)
    val cm = LocalContext.current.applicationContext.getSystemService(ClipboardManager::class.java)
    var can by remember { mutableStateOf(false) }
    DisposableEffect(on) {
        if (!on) return@DisposableEffect onDispose {}
        val look = ClipboardManager.OnPrimaryClipChangedListener { can = HandOff.pastes(cm.primaryClipDescription) }
        look.onPrimaryClipChanged(); cm.addPrimaryClipChangedListener(look)
        onDispose { cm.removePrimaryClipChangedListener(look) }
    }
    return on && can
}

// a mic that opens Android's own speech dialog and hands back the words; no mic where no app does it. That app listens, never crema
@Composable
fun Dictate(p: Palette, said: (String) -> Unit) {
    val ctx = LocalContext.current
    val listen = remember { Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM) }
    val back = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        r.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()?.trim()?.takeIf { it.isNotEmpty() }?.let(said)
    }
    if (remember { ctx.packageManager.resolveActivity(listen, 0) } == null) return
    Box(Modifier.size(48.dp).testTag("dictate").clip(CircleShape).clickable(role = Role.Button) { tryOpen(ctx) { back.launch(listen) } }
        .semantics { contentDescription = Words.of(ctx, "Dictate") }, contentAlignment = Alignment.Center) { MicMark(p.inkSoft) }
}
