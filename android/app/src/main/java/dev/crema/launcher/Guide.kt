package dev.crema.launcher

import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

// The house guide, as crema/modules/guide/Guide.js on the laptop: every feature by its name and what it does, in English
// and German (the phone's or crema's own language, as Glance's words). A new feature on the phone gets its line here;
// GuideTextsTest checks both languages and that every Home settings section and page is named.
// Left out on purpose: "Phone colours follow the look" (its permission is granted by hand from the laptop, never asked).
internal class Tip(val name: String, val text: String, val nameDe: String, val textDe: String)
internal class Area(val name: String, val nameDe: String, val tips: List<Tip>)

internal val guide: List<Area> = listOf(
    Area("Getting around", "Zurechtfinden", listOf(
        Tip("Pages", "Swipe left or right. The first page has the clock and the cat, the others hold your apps.",
            "Seiten", "Wische nach links oder rechts. Auf der ersten Seite sind Uhr und Katze, auf den anderen deine Apps."),
        Tip("All apps", "Swipe up anywhere on home. Swipe down on the list, or go back, to close it.",
            "Alle Apps", "Wische irgendwo auf dem Startbildschirm nach oben. Zum Schließen auf der Liste nach unten wischen oder zurück gehen."),
        Tip("Swipe down", "Opens your notifications, or the search; with two fingers, quick settings. Pick which in Home settings → Gestures.",
            "Nach unten wischen", "Öffnet deine Mitteilungen oder die Suche, mit zwei Fingern die Schnelleinstellungen. Was davon, wählst du in Startbildschirm-Einstellungen → Gesten."),
        Tip("Home's menu", "Hold an empty spot on home. Looks, wallpaper, widgets, the cat's place and Home settings are in there, and the café club once the laptop's has synced. Under More: All apps, Today, Napkin, Order pad, To-dos, House guide and Control centre.",
            "Das Menü", "Halte eine leere Stelle des Startbildschirms gedrückt. Darin sind Looks, Hintergrund, Widgets, das Plätzchen der Katze und die Startbildschirm-Einstellungen, der Café-Club, sobald der des Laptops synchronisiert ist. Unter Mehr: Alle Apps, Heute, Serviette, Bestellblock, To-dos, Hausführer und Kontrollzentrum."),
        Tip("Today", "Pull right past the first page, or hold home → More → Today: what's coming up, open to-dos, the napkin, today's screen time and your latest apps.",
            "Heute", "Zieh über die erste Seite hinaus nach rechts, oder halte den Startbildschirm → Mehr → Heute: was ansteht, offene To-dos, die Serviette, die Bildschirmzeit von heute und deine letzten Apps."),
        Tip("Double tap to sleep", "Home settings → Gestures → Double tap to sleep locks the phone from an empty spot. The row asks for crema's accessibility service; fingerprint unlock keeps working.",
            "Doppeltippen zum Sperren", "Startbildschirm-Einstellungen → Gesten → Doppeltippen zum Sperren sperrt das Handy von einer leeren Stelle aus. Die Zeile fragt nach cremas Bedienungshilfe; das Entsperren per Fingerabdruck bleibt."),
        Tip("Turn sideways", "Home settings → Layout → Allow home screen rotation lets home turn with the phone.",
            "Quer drehen", "Startbildschirm-Einstellungen → Layout → Drehen des Startbildschirms zulassen lässt ihn sich mit dem Handy drehen."),
    )),
    Area("Arranging home", "Startbildschirm einrichten", listOf(
        Tip("Move an app", "Hold it and carry it. Faint dots show the free places, and it snaps to the one that lights up.",
            "App verschieben", "Halte sie gedrückt und trag sie. Blasse Punkte zeigen die freien Plätze, sie rastet auf dem ein, der aufleuchtet."),
        Tip("Move several at once", "Carry one app and tap the others with a second finger.",
            "Mehrere auf einmal", "Trag eine App und tippe die anderen mit einem zweiten Finger an."),
        Tip("Remove or uninstall", "Carry an app to the top of the screen. Removing can be undone for about five seconds.",
            "Entfernen oder deinstallieren", "Trag eine App an den oberen Rand. Das Entfernen lässt sich etwa fünf Sekunden lang rückgängig machen."),
        Tip("Folders", "Let an app go on another app's middle. Tap the folder's name to change it. Hold an app inside for Take out.",
            "Ordner", "Lass eine App auf der Mitte einer anderen los. Tippe auf den Namen des Ordners, um ihn zu ändern. Halte eine App darin für Herausnehmen."),
        Tip("App pages", "Home settings → Layout → App pages: add, delete and reorder them.",
            "App-Seiten", "Startbildschirm-Einstellungen → Layout → App-Seiten: hinzufügen, löschen und umordnen."),
        Tip("App grid", "Home settings → Layout → App grid: two to five apps across.",
            "App-Raster", "Startbildschirm-Einstellungen → Layout → App-Raster: zwei bis fünf Apps nebeneinander."),
        Tip("New apps on home", "Home settings → Layout → Add new apps to home puts a new install on the last app page.",
            "Neue Apps auf den Startbildschirm", "Startbildschirm-Einstellungen → Layout → Neue Apps zum Startbildschirm hinzufügen legt eine neue App auf die letzte App-Seite."),
        Tip("Lock the layout", "Home settings → Layout → Lock home screen layout keeps everything in its place.",
            "Layout sperren", "Startbildschirm-Einstellungen → Layout → Layout des Startbildschirms sperren hält alles an seinem Platz."),
        Tip("Icons", "Home settings → Icons: their size, their shape, names under them and one or two lines for long names.",
            "Symbole", "Startbildschirm-Einstellungen → Symbole: Größe, Form, Namen darunter und eine oder zwei Zeilen für lange Namen."),
        Tip("App shortcuts", "Hold an app for its shortcuts. Hold a shortcut to pin it to home.",
            "App-Verknüpfungen", "Halte eine App für ihre Verknüpfungen gedrückt. Halte eine Verknüpfung, um sie auf den Startbildschirm zu heften."),
        Tip("Notification dots", "A dot marks an app, or a folder, with something new. Home settings → Apps → Notification dots asks for notification access.",
            "App-Benachrichtigungspunkte", "Ein Punkt markiert eine App oder einen Ordner mit etwas Neuem. Startbildschirm-Einstellungen → Apps → App-Benachrichtigungspunkte fragt nach dem Benachrichtigungszugriff."),
        Tip("Backup", "Home settings → Backup saves home's layout to a file, brings it back, or resets home to how it began.",
            "Sicherung", "Startbildschirm-Einstellungen → Sicherung speichert das Layout in einer Datei, holt es zurück oder setzt den Startbildschirm auf den Anfang zurück."),
        Tip("Licences", "The last row of Home settings lists the open-source parts crema is made with, the text recognition and the looks' fonts, each with its licence.",
            "Lizenzen", "Die letzte Zeile der Startbildschirm-Einstellungen listet die Open-Source-Teile, aus denen crema gemacht ist, die Texterkennung und die Schriften der Looks, jedes mit seiner Lizenz."),
    )),
    Area("The top of home", "Oben auf dem Startbildschirm", listOf(
        Tip("Clock, date and alarm", "Tap the clock for the clock app, the date for the calendar, the alarm for your alarms.",
            "Uhr, Datum und Wecker", "Tippe auf die Uhr für die Uhr-App, aufs Datum für den Kalender, auf den Wecker für deine Wecker."),
        Tip("Weather", "The weather now, with rain on its way and sunrise or sunset when they are close. The first tap on the glance asks for your rough location and the calendar.",
            "Wetter", "Das Wetter jetzt, mit nahendem Regen und Sonnenauf- oder -untergang, wenn sie bald sind. Das erste Tippen auf den Blick fragt nach deinem ungefähren Standort und dem Kalender."),
        Tip("Warnings and bad air", "Official weather warnings (Germany only), and a line when the air is bad.",
            "Warnungen und schlechte Luft", "Amtliche Wetterwarnungen (nur in Deutschland) und eine Zeile, wenn die Luft schlecht ist."),
        Tip("Next event", "What is next in your calendar. Tap it to open it.",
            "Nächster Termin", "Was als Nächstes in deinem Kalender steht. Tippe darauf, um ihn zu öffnen."),
        Tip("Battery, flashlight and timer", "Charging, a light left on (tap to turn it off) and a running timer. The timer needs notification access.",
            "Akku, Taschenlampe und Timer", "Laden, eine angelassene Lampe (Tippen schaltet sie aus) und ein laufender Timer. Der Timer braucht den Benachrichtigungszugriff."),
        Tip("Now playing and birthdays", "The song that plays (needs notification access), and whose birthday is today or tomorrow once the search may read contacts.",
            "Läuft gerade und Geburtstage", "Das Lied, das läuft (braucht den Benachrichtigungszugriff), und wer heute oder morgen Geburtstag hat, sobald die Suche Kontakte lesen darf."),
        Tip("Choose the lines", "Home settings → At a glance has a switch for each one, and Weather on the glass for rain, frost and fog over it.",
            "Zeilen wählen", "Startbildschirm-Einstellungen → Auf einen Blick hat einen Schalter für jede, und Wetter auf dem Glas für Regen, Reif und Nebel darüber."),
        Tip("Morning menu", "Your first look at home from five in the morning shows the day on one card.",
            "Morgenkarte", "Dein erster Blick auf den Startbildschirm ab fünf Uhr morgens zeigt den Tag auf einer Karte."),
    )),
    Area("Finding things", "Suchen und finden", listOf(
        Tip("Search", "Type in the app list. The search key opens the first app. Small typos are fine.",
            "Suche", "Tippe in der App-Liste. Die Suchtaste öffnet die erste App. Kleine Tippfehler sind egal."),
        Tip("Search bar and keyboard", "Home settings → Layout → Search bar on home puts one under the dock; Home settings → App drawer → Keyboard with the drawer brings the keyboard up at once.",
            "Suchleiste und Tastatur", "Startbildschirm-Einstellungen → Layout → Suchleiste auf dem Startbildschirm setzt eine unter das Dock; Startbildschirm-Einstellungen → App-Übersicht → Tastatur mit der App-Übersicht holt die Tastatur gleich dazu."),
        Tip("Jump to a letter", "Hold the right edge of the app list and slide.",
            "Zu einem Buchstaben springen", "Halte den rechten Rand der App-Liste und gleite."),
        Tip("Sort and suggestions", "Home settings → App drawer: sort by name, newest, use or kind (a named shelf each), and your latest apps above the list or in the dock's free places. Sorting by use asks for usage access.",
            "Sortierung und Vorschläge", "Startbildschirm-Einstellungen → App-Übersicht: nach Name, neuesten, Nutzung oder Art sortieren (je ein benanntes Regal), und deine letzten Apps über der Liste oder auf freien Plätzen im Dock. Nach Nutzung fragt nach dem Nutzungszugriff."),
        Tip("Don't suggest an app", "Hold it in the suggestions → Don't suggest this app. Home settings → App drawer → Suggest all apps again undoes it.",
            "Eine App nicht vorschlagen", "Halte sie in den Vorschlägen → Diese App nicht vorschlagen. Startbildschirm-Einstellungen → App-Übersicht → Wieder alle Apps vorschlagen nimmt es zurück."),
        Tip("Your shelf", "Hold an app in the list and pick \"Keep on the shelf\". Up to five stay above the list.",
            "Dein Regal", "Halte eine App in der Liste und wähle „Keep on the shelf“. Bis zu fünf bleiben über der Liste."),
        Tip("Kinds of apps", "Type a kind, such as \"games\", \"music\" or \"photos\".",
            "Arten von Apps", "Tippe eine Art, etwa „games“, „music“ oder „photos“."),
        Tip("Contacts, calendar, files and settings", "Search finds people to call or message (it asks to read contacts first), events, files by name with All files access, a picture with its thumbnail, and Android's settings pages.",
            "Kontakte, Kalender, Dateien und Einstellungen", "Die Suche findet Leute zum Anrufen oder Schreiben (sie fragt zuerst, ob sie Kontakte lesen darf), Termine, Dateien nach Namen mit Zugriff auf alle Dateien, ein Bild mit seiner Vorschau, und Androids Einstellungsseiten."),
        Tip("Taste spoon", "The spoon at the end of a file or photo in the search shows it on a paper first: the picture, a PDF's first page or a text's first lines, its details, Open and Share, and a photo's words once photo text search has read them.",
            "Probierlöffel", "Der Löffel am Ende einer Datei oder eines Fotos in der Suche zeigt es erst auf einem Zettel: das Bild, die erste Seite eines PDFs oder die ersten Zeilen eines Texts, seine Angaben, Öffnen und Teilen, und die Wörter eines Fotos, sobald Text in Fotos suchen sie gelesen hat."),
        Tip("crema's own pages", "Type \"club\", \"cat\", \"wallpaper\", \"clean up\" or \"sync\" to open them from the search.",
            "cremas eigene Seiten", "Tippe „club“, „cat“, „wallpaper“, „aufräumen“ oder „synchronisieren“, um sie aus der Suche zu öffnen."),
        Tip("Sums, units and time zones", "Type a sum, a conversion or a time somewhere else. The search key copies the answer.",
            "Rechnen, Einheiten und Zeitzonen", "Tippe eine Rechnung, eine Umrechnung oder eine Uhrzeit anderswo. Die Suchtaste kopiert die Antwort."),
        Tip("Emoji", "Type \"emoji\" and a name, such as \"emoji cat\". Tap one to copy it.",
            "Emoji", "Tippe „emoji“ und einen Namen, etwa „emoji cat“. Tippe eins an, um es zu kopieren."),
        Tip("Notifications", "Type @ and a word to search the ones still waiting. A tap opens one. Needs notification access. For cleared ones, type \"history\".",
            "Mitteilungen", "Tippe @ und ein Wort, um die noch wartenden zu durchsuchen. Ein Tippen öffnet eine. Braucht den Benachrichtigungszugriff. Für gelöschte tippe „history“."),
        Tip("Voice and Lens", "The two buttons in the empty search field.",
            "Sprache und Lens", "Die beiden Knöpfe im leeren Suchfeld."),
        Tip("Work apps", "They have their own tab, where you can pause them.",
            "Arbeits-Apps", "Sie haben einen eigenen Tab, in dem du sie pausieren kannst."),
        Tip("Hide an app", "Home settings → Apps → Hidden apps takes it out of the app list and its search.",
            "App ausblenden", "Startbildschirm-Einstellungen → Apps → Ausgeblendete Apps nimmt sie aus der App-Liste und ihrer Suche."),
    )),
    Area("Looks and wallpaper", "Looks und Hintergrund", listOf(
        Tip("Looks", "Hold home → Looks. Star the ones you like, or tap Surprise me. On a paired phone the laptop unlocks them.",
            "Looks", "Halte den Startbildschirm → Looks. Markiere deine liebsten mit einem Stern oder tippe auf Überrasch mich. Auf einem gekoppelten Handy schaltet der Laptop sie frei."),
        Tip("Another look at night", "Home settings → Look → Another look at night: one look for light, one for dark.",
            "Nachts ein anderer Look", "Startbildschirm-Einstellungen → Look → Nachts ein anderer Look: einer für hell, einer für dunkel."),
        Tip("Less motion", "Home settings → Look → Less motion. Panels snap into place and the cat rests.",
            "Weniger Bewegung", "Startbildschirm-Einstellungen → Look → Weniger Bewegung. Fenster springen an ihren Platz und die Katze ruht."),
        Tip("High contrast", "Home settings → Look → High contrast: full ink, solid glass, names on a plate.",
            "Hoher Kontrast", "Startbildschirm-Einstellungen → Look → Hoher Kontrast: volle Schrift, festes Glas, Namen auf einem Schild."),
        Tip("Wallpaper", "Hold home → Wallpaper. Take the look's, or your own photo for home, the lock screen or both, and dim it.",
            "Hintergrund", "Halte den Startbildschirm → Hintergrund. Nimm den des Looks oder dein eigenes Foto für Startbildschirm, Sperrbildschirm oder beide, und dunkle ihn ab."),
        Tip("Wallpaper follows the look", "The first switch in Looks. Off, your own photo stays when you pick a look.",
            "Hintergrund folgt dem Look", "Der erste Schalter unter Looks. Aus, bleibt dein eigenes Foto, wenn du einen Look wählst."),
        Tip("Wallpaper follows the day", "A switch in Hold home → Wallpaper: rose at dawn, amber at dusk and darker at night.",
            "Hintergrund folgt dem Tag", "Ein Schalter unter Startbildschirm halten → Hintergrund: rosa im Morgengrauen, bernsteinfarben in der Dämmerung, nachts dunkler."),
        Tip("Moving wallpaper", "Pick crema among Android's live wallpapers. It plays the look's loop and holds still on battery saver.",
            "Bewegter Hintergrund", "Wähle crema unter Androids Live-Hintergründen. Er spielt die Schleife des Looks und steht still im Energiesparmodus."),
        Tip("Cat on the wallpaper", "Home settings → Look → Cat on the wallpaper. Your cat sleeps on the lock screen, on crema's moving wallpaper.",
            "Katze auf dem Hintergrund", "Startbildschirm-Einstellungen → Look → Katze auf dem Hintergrund. Deine Katze schläft auf dem Sperrbildschirm, auf cremas bewegtem Hintergrund."),
        Tip("House colours from the wallpaper", "A switch in Looks: the house look takes its hue from your wallpaper.",
            "Hausfarben aus dem Hintergrund", "Ein Schalter unter Looks: der Haus-Look nimmt seinen Farbton aus deinem Hintergrund."),
        Tip("Night light", "Home settings → Screen → Night light opens Android's own warm screen, on phones that have it.",
            "Nachtlicht", "Startbildschirm-Einstellungen → Bildschirm → Nachtlicht öffnet Androids eigenen warmen Bildschirm, wo das Handy ihn hat."),
    )),
    Area("The cat", "Die Katze", listOf(
        Tip("The cat on home", "Stroke it and it purrs; a tap boops it.",
            "Die Katze auf dem Startbildschirm", "Streichle sie und sie schnurrt; ein Tippen stupst sie an."),
        Tip("The cat's place", "Hold home → The cat's place, or type \"cat\" in the search. Tap or fling its toys, tap the basket to put them away, tap Treat to feed it.",
            "Das Plätzchen der Katze", "Halte den Startbildschirm → Das Plätzchen der Katze, oder tippe „cat“ in die Suche. Tippe oder wirf ihr Spielzeug, tippe den Korb zum Aufräumen, tippe auf Treat zum Füttern."),
        Tip("Play", "Hold the floor and move your finger for the wand. Tap the post, the basket or the lamp.",
            "Spielen", "Halte den Boden und bewege den Finger für die Angel. Tippe auf den Kratzbaum, den Korb oder die Lampe."),
        Tip("Holidays", "On a holiday a garland hangs over the cat's window.",
            "Feiertage", "An einem Feiertag hängt eine Girlande über dem Fenster der Katze."),
    )),
    Area("Café club and the laptop", "Café-Club und Laptop", listOf(
        Tip("Pair with the laptop", "Home settings → Laptop → Pair with the laptop, then scan the code crema shows on the laptop. The club, its beans and its unlocked looks then come along.",
            "Mit dem Laptop koppeln", "Startbildschirm-Einstellungen → Laptop → Mit dem Laptop koppeln, dann den Code scannen, den crema auf dem Laptop zeigt. Der Club, seine Bohnen und seine freigeschalteten Looks kommen dann mit."),
        Tip("Sync with the laptop", "Once paired, Home settings → Laptop opens Sync with the laptop: when it last synced, changes waiting, pair again, or unpair with a second tap.",
            "Synchronisierung mit dem Laptop", "Gekoppelt öffnet Startbildschirm-Einstellungen → Laptop die Synchronisierung mit dem Laptop: wann zuletzt synchronisiert wurde, wartende Änderungen, neu koppeln oder mit einem zweiten Tippen entkoppeln."),
        Tip("Text to the laptop", "Turn on Send text and links on the sync page. Then share a text to crema from any app, or type \"send\" and the words in the search. What the laptop sends waits on the sync page, to copy, open or remove.",
            "Text an den Laptop", "Schalte auf der Seite zur Synchronisierung Text und Links senden ein. Dann teile aus einer App einen Text mit crema, oder tippe \"sende\" und die Worte in die Suche. Was der Laptop schickt, wartet auf dieser Seite: kopieren, öffnen oder entfernen."),
        Tip("Profile", "Hold home → Café club, once the laptop's club has synced. Your level, the bean jar, the cat's name, your days, and the laptop's loyalty card with its badges.",
            "Profil", "Halte den Startbildschirm → Café-Club, sobald der Club des Laptops synchronisiert ist. Dein Level, das Bohnenglas, der Name der Katze, deine Tage und die Treuekarte des Laptops mit ihren Abzeichen."),
        Tip("The counter", "Café club → Profile → Serve at the counter, or search \"counter\". The laptop's coffee game by hand: hold to grind, tamp and pull, foam or heat the milk, one tap fills the cup to its line. The café earns by itself on the laptop.",
            "Die Theke", "Café-Club → Profil → An der Theke bedienen, oder such nach \"Theke\". Das Kaffeespiel des Laptops von Hand: halten zum Mahlen, Tampen und Ziehen, Milch aufschäumen oder erhitzen, ein Tippen füllt die Tasse bis zur Linie. Von selbst verdient das Café auf dem Laptop."),
        Tip("Collection", "Every skin and its odds. Hold one to wear or roast it or sell its spare shinies for ten times the beans, and wish for up to three you miss.",
            "Sammlung", "Jedes Fell und seine Chancen. Halte eines zum Tragen, zum Rösten oder um überzählige glänzende für zehnmal so viele Bohnen zu verkaufen, und wünsch dir bis zu drei, die dir fehlen."),
        Tip("Tins", "Order and open tins, trade spares in, and read the tin diary.",
            "Dosen", "Dosen bestellen und öffnen, Doppelte eintauschen und das Dosen-Tagebuch lesen."),
        Tip("Gear and sets", "Buy, dye and wear accessories. A complete set teaches the cat a trick.",
            "Ausrüstung und Sets", "Zubehör kaufen, färben und tragen. Ein volles Set bringt der Katze einen Trick bei."),
        Tip("Achievements, quests and post", "Medals, today's order and the week's three, and the courier's letters.",
            "Erfolge, Aufgaben und Post", "Medaillen, die Bestellung des Tages und die drei der Woche, und die Briefe des Kuriers."),
        Tip("Back room", "Fishing once an hour, and furniture for the cat.",
            "Hinterzimmer", "Angeln einmal pro Stunde und Möbel für die Katze."),
    )),
    Area("Papers", "Zettel", listOf(
        Tip("Napkin", "Hold home → More → Napkin. One note that is always there. It saves as you type.",
            "Serviette", "Halte den Startbildschirm → Mehr → Serviette. Eine Notiz, die immer da ist. Sie speichert beim Tippen."),
        Tip("Order pad", "Hold home → More → Order pad. Draw with a finger or a pen. Keep saves the drawing to Pictures/Napkins.",
            "Bestellblock", "Halte den Startbildschirm → Mehr → Bestellblock. Zeichne mit dem Finger oder einem Stift. Keep speichert die Zeichnung unter Pictures/Napkins."),
        Tip("To-dos", "Hold home → More → To-dos. Write one in the field; tap one when it's done, tap it again to take that back.",
            "To-dos", "Halte den Startbildschirm → Mehr → To-dos. Schreib eins ins Feld; tippe es an, wenn es erledigt ist, und noch einmal, um das zurückzunehmen."),
    )),
    Area("Control centre", "Kontrollzentrum", listOf(
        Tip("Open it", "Hold home → More → Control centre, or tap the live cup under the glance while a brew runs.",
            "Öffnen", "Halte den Startbildschirm → Mehr → Kontrollzentrum, oder tippe auf die Tasse unter dem Blick, während ein Aufguss läuft."),
        Tip("Clock, forecast and battery", "The split-flap clock, the next six hours on a slate, and the mug: tap it for the coffee level and the battery's report.",
            "Uhr, Vorhersage und Akku", "Die Klappuhr, die nächsten sechs Stunden auf einer Tafel und der Becher: tippe ihn an für den Kaffeestand und den Akkubericht."),
        Tip("Gauges and brew timer", "Memory, heat and storage in jars, and a brew or pomodoro timer.",
            "Anzeigen und Brühtimer", "RAM, Wärme und Speicher in Gläsern, und ein Aufguss- oder Pomodoro-Timer."),
        Tip("Specials board, volume and toggles", "The music playing (needs notification access), the volume sliders, the torch and vibrate; the other toggles open Android's own.",
            "Tageskarte, Lautstärke und Schalter", "Die laufende Musik (braucht den Benachrichtigungszugriff), die Lautstärkeregler, Taschenlampe und Vibration; die übrigen Schalter öffnen Androids eigene."),
        Tip("Order tickets", "Your notifications as slips on a spike: tap to open, swipe or × to clear, tap a stub for its action. Needs notification access.",
            "Bestellzettel", "Deine Mitteilungen als Zettel auf einem Spieß: Tippen öffnet, Wischen oder × löscht, ein Abschnitt löst seine Aktion aus. Braucht den Benachrichtigungszugriff."),
    )),
    Area("Widgets and extras", "Widgets und mehr", listOf(
        Tip("Widgets", "Hold home → Widgets, then carry one onto a page. Hold it there to resize it.",
            "Widgets", "Halte den Startbildschirm → Widgets und trag eins auf eine Seite. Halte es dort, um die Größe zu ändern."),
        Tip("crema's own widgets", "The cat, the clock, the weather and the glance, in your look.",
            "cremas eigene Widgets", "Die Katze, die Uhr, das Wetter und der Blick, in deinem Look."),
        Tip("Screensaver", "The sleeping cat and the time. Choose it in Android's screensaver settings.",
            "Bildschirmschoner", "Die schlafende Katze und die Uhrzeit. Wähle ihn in Androids Bildschirmschoner-Einstellungen."),
        Tip("Quick settings tile", "Add crema's tile in Android's quick settings: the looks, one pull and a tap away.",
            "Schnelleinstellungs-Kachel", "Füge cremas Kachel in Androids Schnelleinstellungen hinzu: die Looks, einmal ziehen und tippen entfernt."),
        Tip("Sounds", "Home settings → Sounds: the volume, and the cat, the club and the panels one by one. Quiet on silent and in Do not disturb.",
            "Töne", "Startbildschirm-Einstellungen → Töne: die Lautstärke, und Katze, Club und Fenster einzeln. Still bei lautlos und Bitte nicht stören."),
        Tip("Screen time", "Home settings → Apps → Screen time shows today and the last seven days. It asks for usage access.",
            "Bildschirmzeit", "Startbildschirm-Einstellungen → Apps → Bildschirmzeit zeigt heute und die letzten sieben Tage. Sie fragt nach dem Nutzungszugriff."),
        Tip("Uninstall several apps", "Home settings → Apps → Uninstall apps lists yours, newest first, with their sizes.",
            "Mehrere Apps deinstallieren", "Startbildschirm-Einstellungen → Apps → Apps deinstallieren listet deine, die neuesten zuerst, mit ihrer Größe."),
        Tip("Clean up", "Home settings → Apps → Clean up, or type \"clean up\" in the search: sort files into their folders, find unused folders, empty the trash. Nothing happens until you tick and confirm. It asks for All files access.",
            "Aufräumen", "Startbildschirm-Einstellungen → Apps → Aufräumen, oder „aufräumen“ in die Suche tippen: Dateien in ihre Ordner sortieren, ungenutzte Ordner finden, den Papierkorb leeren. Nichts passiert, bis du ankreuzt und bestätigst. Es fragt nach dem Zugriff auf alle Dateien."),
        Tip("Safe home", "If home crashes twice within a minute, a plain list of your apps stands in, with a way back to the full home.",
            "Sicherer Startbildschirm", "Stürzt der Startbildschirm zweimal in einer Minute ab, springt eine schlichte Liste deiner Apps ein, mit einem Weg zurück."),
    )),
)

// the guide in one language: each area's name and its features' names and texts
internal fun guideIn(de: Boolean) = guide.map { a -> (if (de) a.nameDe else a.name) to a.tips.map { if (de) it.nameDe to it.textDe else it.name to it.text } }

// every word typed has to be in the feature's name, its text or its area, in the language shown
internal fun guideFind(q: String, de: Boolean = false) = q.trim().split(Regex("\\s+")).let { words ->
    guideIn(de).map { (area, items) -> area to items.filter { (name, text) -> words.all { "$area $name $text".contains(it, true) } } }.filter { it.second.isNotEmpty() }
}

@Composable
fun Guide(look: Look, p: Palette, close: () -> Unit) {
    var q by rememberSaveable { mutableStateOf("") }
    val de = remember { java.util.Locale.getDefault().language == "de" } // as Glance's words
    val shown = remember { guideIn(de) }
    val found = remember(q) { guideFind(q, de) }
    val list = rememberLazyListState()
    val scope = rememberCoroutineScope()
    val areas = rememberScrollState()
    LaunchedEffect(q) { if (q.isNotEmpty()) list.scrollToItem(0) }
    androidx.activity.compose.BackHandler(onBack = close)
    // a page of its own, as the Café club: the same ground, margins and list end
    Box(Modifier.fillMaxSize().testTag("guide").background(p.surface)) {
        Column(Modifier.fillMaxSize().pageInsets().padding(horizontal = 16.dp)) {
            Text(Words.of(look.world.word("guide", "House guide")), Modifier.padding(start = 6.dp, top = 16.dp, bottom = 4.dp).semantics { heading() }, color = p.ink, fontFamily = look.world.display, fontSize = 28.sp.base)
            BasicTextField(
                q, { q = it }, Modifier.fillMaxWidth().padding(top = 8.dp).background(p.sunken, RoundedCornerShape((8 * look.world.round).dp)).padding(horizontal = 14.dp)
                    .testTag("guide-search").semantics { contentDescription = if (de) "Funktion finden" else "Find a feature" }, singleLine = true,
                textStyle = TextStyle(color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp), cursorBrush = SolidColor(p.accent),
                decorationBox = { field -> Box(Modifier.heightIn(min = 48.dp), Alignment.CenterStart) { if (q.isEmpty()) Text(if (de) "Funktion finden…" else "Find a feature…", color = p.inkSoft, fontFamily = look.world.ui, fontSize = 16.sp); field() } },
            )
            // the areas, to jump to: each is its heading and its features in the list
            if (q.isBlank()) Row(Modifier.padding(top = 8.dp).drawWithContent {
                drawContent()
                // more areas to the side: the row fades out at that end instead of stopping dead
                if (areas.canScrollForward) drawRect(Brush.horizontalGradient(listOf(p.surface.copy(alpha = 0f), p.surface), size.width - 40.dp.toPx(), size.width))
                if (areas.canScrollBackward) drawRect(Brush.horizontalGradient(listOf(p.surface, p.surface.copy(alpha = 0f)), 0f, 40.dp.toPx()))
            }.horizontalScroll(areas), Arrangement.spacedBy(8.dp)) {
                shown.forEachIndexed { i, (area, _) -> Press(area, look, p, fill = false) { scope.launch { list.scrollToItem(shown.take(i).sumOf { it.second.size + 1 }) } } }
            }
            if (found.isEmpty()) Text(if (de) "Nichts im Hausführer passt dazu" else "Nothing in the guide matches", Modifier.padding(top = 20.dp), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 16.sp)
            LazyColumn(Modifier.fillMaxWidth().weight(1f).padding(top = 8.dp).testTag("guide-list"), list, contentPadding = pageEnd()) {
                found.forEach { (area, items) ->
                    item { Text(area, Modifier.padding(top = 16.dp, bottom = 4.dp).semantics { heading() }, color = p.accent, fontFamily = look.world.head, fontSize = 17.sp.base) }
                    items(items.size) { i ->
                        Column(Modifier.fillMaxWidth().padding(vertical = 8.dp).semantics(mergeDescendants = true) {}) {
                            Text(items[i].first, color = p.ink, fontFamily = look.world.ui, fontSize = 16.sp)
                            Text(items[i].second, Modifier.padding(top = 2.dp), color = p.inkSoft, fontFamily = look.world.ui, fontSize = 14.sp)
                        }
                    }
                }
            }
        }
    }
}
