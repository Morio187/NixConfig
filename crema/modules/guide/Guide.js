.pragma library

// The house guide's pages: every crema feature in a few sentences, by area. `k` is the key ("Super+G";
// " / " between alternatives), `d` what it is and how to use it. Keep it in step with DESIGN.md.
var sections = [
    { key: "start", icon: "home", title: "Start here", intro: "Crema is the shell around your windows, set out like a café counter. These are the ways in.", items: [
        { t: "House guide", k: "Super+G", d: "This window. Pick an area on the left or type in the search field to find a feature by name or by what it does. Escape closes it." },
        { t: "Launcher (menu board)", k: "Super", d: "Tap Super on its own to open the launcher. Type to find an app, a setting or a sum. Its signs (> ; ! ? / + # @) open its other menus, see Launcher." },
        { t: "Control centre", k: "Super+K / Super+N", d: "Toggles, sliders, music, notifications, gauges and the pages for Wi-Fi, Bluetooth, sound, calendar and more. The top-right hot corner opens it too." },
        { t: "Settings", k: "Super+O", d: "One window for the whole machine, laid out as on macOS: Wi-Fi, sound, display, appearance, keyboard, pointer, power, storage, privacy and more." },
        { t: "Menu card (keyboard shortcuts)", k: "Super+ß", d: "Every Hyprland key with a description, printed like a café menu. The bottom-left hot corner opens it too." },
        { t: "Hot corners", k: "", d: "Rest the pointer on a screen's very corner for a moment. Top-left: café floor. Top-right: control centre. Bottom-right: the barista. Bottom-left: the menu card. Passing through does not count; game mode turns them off." },
        { t: "Restart or quit the shell", k: "Ctrl+Super+Alt+R / Ctrl+Super+Shift+R", d: "Restart waits for the old shell to close, then starts a fresh one. Quit stops it." }
    ] },
    { key: "bar", icon: "view_day", title: "The bar", intro: "Two islands along the top. Everything on them is a button, and scrolling stirs them.", items: [
        { t: "The counter (coffee game)", k: "Super+0", d: "A workspace of its own left of 1 (Super+0 again or Super+1 … 9 to leave; no windows open there). Customers come one a minute, ten can wait; the sign and the striped awning bring them sooner, the chalk A-board and the tram stop bring several at once, and the window bench and a longer line let more wait. Drag a glass out of its stack onto the machine's tray, hold the grinder, tap the scale at 9 g a shot, pull the shot when the needle sits in the green, knock the puck out, drag a jug over the glass to pour, a syrup bottle to drizzle, a shaker to dust it, ring the bell. Tap the bin after the bell, or drop the glass on it, to tip a drink out and start again. A good drink pays 5 beans and up. Each drink has its cup (demitasse, cup and saucer, mug, glass, or a paper cup to go) on the back row. Later some come in groups of 2 to 4: click a chip on the ticket to pick which drink you make, made ones wait on the tray and the group pays when the last is done. Look out for the critic (95 or more earns a café star), an office order to go, and once a week a famous guest who signs a photo for the wall. Some want decaf (flip the grinder to DEC), tea (dunk a bag from the tea chest into hot water), ice (tap the ice bucket) or a note like extra hot or dry. Hold the scale to tamp and let go when the bubble is level. Pour milk from the fridge into the steel pitcher and hold the pitcher under the steam wand: near the surface makes foam, deeper only heats; watch the thermometer. A note above the cups gives the wand's rates and how long to stretch for each foam, and the gauge beside the pitcher marks the order's foam in green. Empty hoppers and cartons refill for a few beans. The chalkboard sells staff and kit that earn while you are away (apprentices serve from the back of the line and leave the front one to you), upgrades (each says what it gives now), more drinks as the café grows, and a new café for renown. The café follows the clock and the weather through its window, dresses up for the holidays with a seasonal latte, and on the first weekend of each month holds a coffee festival where everything pays double. The board's Decor tab buys wallpapers, floors, lamps and a shelf. The café cat hops onto the counter now and then and may bat your glass along. Renown also buys perks on the board's Renown tab: five branches of eight, each kept for good, from stat boosts to new things to do: a morning rush, night opening, catering orders against the clock (staff make them a cup at a time too, so slow staff can still make them late), a pastry case, coconut milk, a cashier, a head barista, auto-restock and a manager who buys for you (switch it on the Staff tab). Renown 25, 50 and 100 bring a secret skin, a café theme and a title. The café club counts the counter too, with its own achievements." },
        { t: "Bean workspaces", k: "Super+1 … 9", d: "One bean per workspace: the one you are on is roasted, used ones are half-tone. Up to three app icons sit beside each as sugar cubes. Hover a bean to peek at that table live; named tables show their name." },
        { t: "Bar cup and brew timer", k: "", d: "Click the cup for the launcher. Right-click it for a 5, 25 or 50 minute brew: the cup drains with the minutes left and prints a ticket when done. Pomodoro repeats 25 minutes of work and a 5-minute break until you press Stop, or until the laptop sleeps through the end of one. The cup's latte art changes daily, with a pumpkin in October and a fir in December." },
        { t: "Mug battery", k: "", d: "The battery as a mug of coffee with the percentage. Beans hop out while charging; it turns cherry below 15 %. Hover it for the time left or to full. Click it for the Coffee level page. Scroll on it to change brightness." },
        { t: "Specials board (music)", k: "", d: "Hover the music slot and a slate board drops with the track, synced lyrics, buttons and progress; drag along the progress line to scrub. Scroll on the slot for next and previous. Steam rises beside the note as loud as the music." },
        { t: "Split-flap clock and forecast", k: "", d: "The clock's digits flip like a station board. Hover it for a chalk slate with the next six hours of weather, and the week number and day of the year under the digits. Scroll on it to page the date a day at a time." },
        { t: "Weather on the glass", k: "", d: "Rain puts water beads on both islands, snow gathers rime in their corners. It never takes clicks." },
        { t: "Live cup", k: "", d: "The left island grows for the one thing going on now: Sharing screen, Rebuilding, or a barista mode. Click a mode to end it." },
        { t: "Price tag (keyboard layout)", k: "Super+Space", d: "A string tag with the layout code, like DE. Click it or press Super+Space for the next layout (DE and US)." },
        { t: "Screen ruler", k: "Super+Alt+M", d: "Drag between two points to read the distance in pixels: across, down and straight. Drag again for a new measure; Esc or a right click puts it away." },
        { t: "Magnifier", k: "Super+Plus", d: "Super+Plus zooms in around the pointer, Super+Minus zooms out, Super+Esc turns it off." },
        { t: "Sugar caddy (tray)", k: "", d: "Tray icons stand in a caddy that folds shut and shows how many are inside. Click to open. Right-click an app to quit it, middle-click for its menu." },
        { t: "Pressure gauge and pour rate", k: "", d: "CPU load as an espresso manometer; hover for memory and heat, click for btop. Hover the network icon to see the speed in and out as two streams." },
        { t: "Status chips", k: "", d: "They appear only when needed: stale beans (the system is over two weeks old, click to update), a listening bean (an app uses the mic), the phone, to-go cups for headsets, an eject icon for USB drives, the Double shot badge, the saucer, and Now serving (unread tickets)." },
        { t: "Saucer (minimise)", k: "Super+H", d: "Puts the window on the saucer. Its icon waits in the right island; click it to bring the window back." }
    ] },
    { key: "cat", icon: "pets", title: "The cat", intro: "A caramel cat sleeps on the right island. It only plays: it never changes anything real.", items: [
        { t: "Moves", k: "", d: "Every 12 to 30 seconds it does something: over 60 little moves on the spot and over 60 bigger ones along the island, like chases, fetches, stunts and naps. Some wait for their moment: snow, music, October, dinner time. Above 28 °C it lies flat, in a storm it hides under a rug, on a low battery it frets beside the mug, and a full moon gives it the zoomies." },
        { t: "Pet and boop", k: "", d: "Stroke it left and right with the pointer: it purrs, leans in and hearts rise. Pet it too long and it swats once. Click its nose for a boop. Double-click it for its signature move, once a minute. Hover the bar and its eyes follow the pointer." },
        { t: "Window walk", k: "", d: "Every 20 to 40 minutes it hops down and walks along the tops of your windows, then comes home. Any window change sends it straight back." },
        { t: "Visitors", k: "", d: "Fifteen kinds of visitor, from a bird to a little robot, come by every 10 to 25 minutes. Click one to greet it. The cat says hello to each one, and the visitor leaves a tip of 1 to 5 beans (a rare one or the owl, 10 to 25). The owl only comes between 1 and 4 at night. One in twenty is the courier with a letter and a tin." },
        { t: "Wardrobe and skins", k: "", d: "Right-click the cat, or the coat hanger in the control centre. About 9,200 skins in tiers from Common to Insanity (one in ten million). Any tin can come out shiny, one in 256, and shinies glow. Tins arrive every 45 minutes at the desk; duplicates turn into beans. From cat level 100 many skins add a big move of their own." },
        { t: "Second cat and furniture", k: "", d: "From cat level 10 a second skin can nap beside it. One of 50 pieces of furniture from the Back room stands on the rim; many teach the cat a move while they are out."},
        { t: "The cat's place", k: "Super+C", d: "Zooms the cat's corner up to the whole screen: the cat, big, on its rug by the café window, with the real sky and weather outside and every piece of furniture you own on the floor. Click a toy and it comes to play; fling one and it chases it; hold right-click for a laser dot; Treat drops a fish. The lamp clicks on and off; the cat scratches the post, hides in the box, gets tangled in yarn thread, and on its own watches birds on the sill, chases the mouse from its hole, naps in the sun patch and hides under the rug in a storm. A rainbow shows for an hour after rain. Here it never does the moves that need the bar, like hanging off its edge or batting the clock. The Café club sign opens the club, larger, over the room. The bar and notifications stay on top meanwhile; the bar cat hops off the rim into the room and comes back when you leave. Esc or Super+C again leaves." }
    ] },
    { key: "club", icon: "local_cafe", title: "Café club", intro: "The cat's own window, with tins, quests and a collection. Super+B opens it, or the wardrobe's link or a club ticket.", items: [
        { t: "Tins", k: "", d: "Open the tins you have, or buy more with beans. Open and Buy do one; the arrow beside each picks any amount, from 1 up to the tins you have or the beans allow (type it, step it with − and +, or pick 1, 10 or Max). Holiday tins come once a day during their week. A quarter of café tins draw from the weather outside, 200 skins for each kind of weather. One tin spins a reel that lands on your new skin; many at once show what came out on one card, the rarest first, a skin drawn twice as one tile with its count. Every 20 tins of a kind without a Legendary or better make one 1% likelier, until it comes. The tin diary below shows how many you opened each month." },
        { t: "Quests and today's order", k: "", d: "One small desk deed a day, like taking a screenshot or switching workspaces five times, and three barista quests a week out of 300. Each pays 50 beans and 50 XP; all three add a tin." },
        { t: "Collection and wishlist", k: "", d: "Every skin, owned or as a shadow. Wish for up to three to double their odds. Sixty-five secret skins appear only after a special deed; once found, each shows the deed and the day. Roast 10 spare copies into beans, or press Roast all at the top (twice) to roast every skin with enough copies; one plain copy and every shiny stay. Clear wishlist (also twice) empties the wishlist. Take a photo of the cat. Find a skin by name across every tin, and sort by rarity, newest, name or most drawn; a skin drawn more than once shows ×N." },
        { t: "Sets and trade-in", k: "", d: "Finish a set of skins to unlock a new move. Enable all and Disable all on the Sets page switch every earned reward at once. Trade five spare copies for one skin of the next tier you do not own yet, up to Mythic. Trade in all does every trade-in your spares allow at once and shows what came out on one card. Sell all duplicates turns every spare copy into its tier's duplicate beans; the skin you wear, shinies and wishes never sell, and trading in pays better." },
        { t: "Accessories", k: "", d: "150 accessories for head, face, neck, back and paw, bought once with beans and worn over any skin in five colours. Some teach the cat a move." },
        { t: "Letters", k: "", d: "The courier brings 100 letters from the regulars, one at a time. They are read here, each with a postcard from the writer's town." },
        { t: "Back room", k: "", d: "Go fishing once an hour, count visits from the regulars, buy bar furniture, and from level 30 start over for a star." },
        { t: "Achievements, themes and profile", k: "", d: "321 achievements and 50 titles. 50 café themes recolour the whole shell, day and night; some also swap icons, change how things move or teach the cat a move. Profile names the cat, shows the beans earned on each of the last 30 days and holds the bean jar, which grows 1 % each day, at most 30 beans. Happy hour doubles XP for one hour a day." },
        { t: "The cat's gifts", k: "", d: "Up to five times a day the cat leaves a little parcel by itself on the bar or on the rug in its place; click it to take it. There are 1,000 kinds, a colour and a thing, and each thing gives one boost for good, capped: luck on Epic-or-better tins, beans an hour, XP, quicker café tins, spare beans on duplicates, shine, tips, quest pay, a holiday-tin deal or weather tins. One left at midnight is gone. Profile shows each boost and which things bring it; the Gifts tab in the café club shows every gift, the ones found in colour." },
        { t: "The encrypted save", k: "", d: "Every save file (club, wardrobe, notes, settings and the rest) is also sealed into crema/save.enc in the config, a minute after it changes, so it goes to git with the config. A file that is gone or would not read at launch comes back from it by itself. The key is ~/.config/crema/save.key and never goes in the repo: keep a copy somewhere safe, without it the save cannot be opened. To start over, delete save.enc along with the files." },
    ] },
    { key: "launcher", icon: "search", title: "Launcher", intro: "Tap Super and type. Apps rank by match, then by how often you open them.", items: [
        { t: "Signs", k: "", d: "Start with a sign for another menu: > open windows, ; clipboard history, ! run a command, ? search the web, / find a file, + search nixpkgs, # wallpapers, @ search past tickets, = translate German and English, * find a photo by what is in it. With nothing typed, the foot lists them." },
        { t: "Translator and photo search", k: "", d: "Type = and some German for English, or anything else for German; Enter copies the translation. Type * and describe a picture in ~/Pictures (\"a cat on a sofa\"); Enter opens it, Space tastes it. Both run on this laptop and wait for their models (setup steps 10 and 11) until then." },
        { t: "Dictation", k: "Super+Alt+D", d: "Press, speak, press again: what you said is typed where the cursor is. The live cup shows Listening (click it to finish) and then Writing it down. Runs on this laptop with whisper small; until the model is downloaded (setup step 12) a ticket says so and nothing records." },
        { t: "Live captions", k: "Super+Ctrl+L", d: "Subtitles for whatever is playing, in a strip near the bottom of the screen that clicks pass through. They trail about four seconds behind. Press again to put them away. Also needs setup step 12." },
        { t: "Sums and conversions", k: "", d: "Type a sum or \"250 ml to oz\" and the answer is the top row. Enter copies it." },
        { t: "Settings by name", k: "", d: "Type \"dark mode\", \"wifi off\" or \"work mode\" and the setting shows above the apps." },
        { t: "Smart clipboard", k: "Super+V", d: "Links, addresses, paths and colours are recognised. Shift+Enter opens the link or path, or copies the colour as rgb()." },
        { t: "House blends", k: "", d: "Right-click an app to pin it as a coffee bag on the shelf above the list, five at most. Bags show unread tickets and the track an app is playing." },
        { t: "Pastry case", k: "Tab", d: "With nothing typed, Tab shows every app in a glass case, one shelf per kind. Arrows walk it, Enter opens." },
        { t: "Taste spoon", k: "Space", d: "In a file search, pick a row with the arrows and press Space for a preview of the file beside the menu. Under its folder it says which of your programs have it open." },
        { t: "Files and wallpapers", k: "Super+Shift+F / Super+Shift+P", d: "Open the launcher straight on the file search or the wallpapers. In wallpapers, Enter plays one and keeps it for the next login." },
        { t: "Nixpkgs and past tickets", k: "Super+Alt+N / Super+Alt+T", d: "Open the launcher on the nixpkgs search (Enter opens the package in Nix Shelf) or on the tickets from the spike (Enter runs one again)." }
    ] },
    { key: "control", icon: "tune", title: "Control centre", intro: "Super+K, or the top-right corner. The main page, with pages that push in from the right.", items: [
        { t: "Toggles and sliders", k: "", d: "Wi-Fi, Bluetooth, Do not disturb and more. The Wi-Fi and Bluetooth tiles are split: the icon switches the radio, the rest opens the page. Sliders for volume and brightness; the key at the end of brightness steps the keyboard light." },
        { t: "Day and night", k: "Super+Shift+D", d: "Switch between latte (day) and espresso (night). With Follow the sun on, it switches by itself at sunrise and sunset." },
        { t: "Double shot and roast level", k: "Super+Shift+K", d: "Double shot keeps the screen awake. Roast level is the power profile: light, medium or dark beans." },
        { t: "Counter gauges", k: "Super+Alt+O / Super+Alt+G", d: "A mill for CPU, a jar for memory, a thermometer for heat and a knock box for disk. They open Orders (busiest programs, with End) and Grounds (old generations to clear)." },
        { t: "Order spike", k: "", d: "Past notifications on a brass spike. Clear all lifts them off at once." },
        { t: "Napkin", k: "", d: "One note that saves as you type, shared with Windows." },
        { t: "Wi-Fi page", k: "Super+Alt+W", d: "Saved networks first, then the rest in range. The password is typed as beans. Share this Wi-Fi prints a QR code a phone can join with." },
        { t: "Bluetooth and sound pages", k: "Super+Alt+B", d: "Your devices with their batteries, and devices in range. Sound has outputs, inputs and a level for each app; the app using the mic is marked." },
        { t: "Calendar page", k: "Super+Alt+C", d: "The month as a loyalty stamp card, time on shift since boot and how many days ago the system was rebuilt. Tap the card to flip it for badges." },
        { t: "Coffee level", k: "Super+Shift+B", d: "The battery's last 24 hours as coffee in a glass, time left, and how much the battery still holds compared to new." },
        { t: "Sort Downloads", k: "", d: "From the launcher: what lies loose in Downloads, by type, and one button that files it into Images, Documents, Archives, Audio, Video and Programs. Only when you press it. Every sort can be put back from the Undo list." },
        { t: "Battery report", k: "", d: "From Coffee level or the launcher: how much the battery holds against what it was built for, how many charge cycles it has had, and its last 7 days." },
        { t: "Machine room", k: "", d: "The laptop's own switches, under Coffee level (and in Settings under Battery & power): stop charging at 80 %, the fan (quiet, normal, strong), Fn lock, and the camera's power. Shows the charge and the roast." },
        { t: "Phone as webcam", k: "", d: "In the Machine room, or type \"webcam\" in the launcher: asks for your password or face, loads the phone camera driver and opens DroidCam. Switch it off there when done; the driver never loads at boot, so face unlock keeps the camera." },
        { t: "Back office", k: "Super+Shift+O", d: "Crema's own settings: when latte turns to espresso, idle lock and screen-off times, the pour, drain and print effects, and which chips the bar shows." },
        { t: "Night light", k: "", d: "The screen turns warmer from 21:00 to 07:00, fading in over half an hour. Switch it off in the Back office or type \"night light\" in the launcher." },
        { t: "Wallpaper follows the day", k: "", d: "A thin wash over the wallpaper: rose at dawn, none by day, amber at dusk, darker at night, on the same sunrise and sunset as latte and espresso. Off unless you switch it on in the Back office." },
        { t: "Screen time", k: "", d: "How long each app had the focus today and over the last 7 days, under Back office (or type \"screen time\" in the launcher). Kept on this laptop for 30 days and never sent; only the app's name, never a window title. The clock stops while locked, after 5 idle minutes and while asleep." },
        { t: "Sounds", k: "", d: "Small sounds, all made for crema: the shutter going up and down, a new ticket and one swept away, the brew timer, the charger, a wrong password, the counter's bell, a screenshot, a soft tick for each volume or brightness step, a quest or achievement done, low battery, and a USB device plugged in or out. Switch them off in the Back office." }
    ] },
    { key: "tickets", icon: "receipt_long", title: "Tickets", intro: "Notifications print out of a receipt printer under the right island.", items: [
        { t: "Order tickets", k: "", d: "Each notification is a torn receipt. Hover one to keep it; click it for its default action." },
        { t: "Stubs and reply", k: "", d: "Actions are tear-off stubs under a dotted line. When an app allows it, Reply opens a write-in line: Enter sends, Escape gives the keyboard back." },
        { t: "Bulldog clip", k: "", d: "Tickets from one app share a clip with the count. Click the clip to spread them out." },
        { t: "Do not disturb", k: "Super+Shift+N", d: "Tickets go straight to the spike without printing." },
        { t: "Clear", k: "Ctrl+Alt+C", d: "Clears every notification." },
        { t: "Notices from the café", k: "", d: "The shell prints its own: New on the menu after a rebuild, Extra seating when a screen is plugged in, Order up when a long terminal command ends, Descale day on the 1st, Sign in please for Wi-Fi portals, Back-door delivery for USB drives, and the week's receipt on Sundays." }
    ] },
    { key: "windows", icon: "select_window", title: "Windows", intro: "Hyprland tiles the windows; crema adds the café around them.", items: [
        { t: "The pour and the drain", k: "Super+Q", d: "A new window is brewed into its frame. Super+Q drains it like a cup before it closes. Both can be switched off in Back office." },
        { t: "Café floor", k: "Super+Tab", d: "Every workspace as a wooden table with its windows live. Click to go there, drag a window to another table, double-click a table's token to name it. Four fingers up on the touchpad opens it too." },
        { t: "Ticket rail", k: "Alt+Tab", d: "The windows on this workspace hang as tickets on a kitchen rail, each with a live picture of its window. Let go of Alt to pick one." },
        { t: "Brass pin and cup sizes", k: "Super+P", d: "Floating and pinned windows wear a brass pin. Click it for four sizes: Small, Medium, Large and Fill." },
        { t: "Demitasse", k: "Super+Shift+H", d: "Shrinks a window to a small live cup in the bottom-right corner. Click the cup to bring it back." },
        { t: "Deli label and click rings", k: "", d: "The focused window wears a paper label with its app's name. A left click leaves a small ring where it lands." },
        { t: "Find the pointer", k: "Ctrl Ctrl", d: "Tap Ctrl twice quickly and a ring closes in on the pointer for about a second. Not over fullscreen games. Switch it off in the Back office." },
        { t: "Hand signals", k: "", d: "Four fingers up: café floor. Three-finger pinch: drain the window like Super+Q." }
    ] },
    { key: "capture", icon: "photo_camera", title: "Capture", intro: "Screenshots, colours and text off the screen.", items: [
        { t: "Polaroid", k: "Super+Shift+S", d: "Drag an area. It is saved to Pictures/Screenshots, copied, and ejects as an instant print. Click it to draw on it, right-click to put it away." },
        { t: "Scrolling screenshot", k: "Super+Ctrl+S", d: "Drag an area, then scroll it slowly from top to bottom. Press Super+Ctrl+S again and the frames are joined into one tall picture, saved to Pictures/Screenshots and copied." },
        { t: "Taste card", k: "Super+Shift+C", d: "Pick a colour off the screen. It is copied and shown as a cup of that colour with its hex." },
        { t: "Reader", k: "Super+Shift+T", d: "Drag an area to copy a QR code or the text in it (English and German)." },
        { t: "Record", k: "Ctrl+Alt+R", d: "Records the screen; Super+Alt+R records with sound, Super+Alt+Shift+R an area. The On air frame shows while anything shares or records the screen." }
    ] },
    { key: "barista", icon: "coffee_maker", title: "Barista", intro: "Claude in a sheet down the right edge. It only talks; nothing runs on this machine.", items: [
        { t: "Ask the barista", k: "Super+A", d: "Enter asks, Shift+Enter breaks the line, New chat starts over. The bottom-right corner opens it too." },
        { t: "Explain this", k: "Super+Shift+A", d: "Select text anywhere, press the key, and the answer prints as a ticket. Ask more opens it in the sheet." },
        { t: "Remix", k: "Super+Shift+R", d: "Select text anywhere, press the key, and tear a stub: Fix, Shorter, Friendlier or DE ↔ EN. The rewrite is copied and prints as a ticket." },
        { t: "Show the barista", k: "Super+Alt+A", d: "Drag an area; the picture goes along with your next question, to Anthropic." },
        { t: "Regulars' notes", k: "", d: "With the sheet empty, your last 20 chats are listed. Tap one to pick it up again." },
        { t: "The house blend", k: "Copilot key", d: "The same sheet for a small model that runs on this laptop, so nothing leaves it and it works offline. If the model isn't downloaded yet, the sheet tells you the one command to run." }
    ] },
    { key: "lock", icon: "lock", title: "Lock and closing", intro: "The shutter comes down when you leave and goes up when you are back.", items: [
        { t: "Lock", k: "Super+L", d: "A shutter rolls down with a Closed sign. Type the password as a row of beans. A cup warns you 30 seconds before the idle lock. If the lock screen ever goes away, Super+Alt+L brings it back." },
        { t: "Screensaver", k: "", d: "After 10 idle minutes every screen goes dark with the café cat asleep and the time under it, moving a little each minute so nothing burns in. Any key or touch ends it. The lock follows at 15 minutes; a playing video or a Double shot holds both off." },
        { t: "Leave a note", k: "", d: "Anyone at the lock can leave you a note on a napkin. It arrives as a ticket after you unlock." },
        { t: "Who knocked", k: "", d: "The third wrong password takes one photo with the camera, kept only on this machine, and shows it after unlock." },
        { t: "Morning menu and missed orders", k: "", d: "The first unlock of the day prints a greeting with the weather and battery. Tickets that came while locked arrive as one." },
        { t: "Closing time", k: "Ctrl+Alt+Delete", d: "Six tiles: Lock, Suspend, Log out, Reboot, Windows and Shut down, with today's receipt under them. Windows reboots once into Windows (also Ctrl+Alt+Super+W)." },
        { t: "Sleep", k: "Super+Shift+L", d: "Suspends the laptop." }
    ] },
    { key: "desk", icon: "dashboard", title: "Desk and system", intro: "Everything else the café looks after.", items: [
        { t: "Dashboard", k: "Super+I", d: "A paper sheet slides down from the top middle: weather, warnings, holidays, your next trip, the canteen menu and Claude usage. Resting the pointer on the top edge's middle opens it too." },
        { t: "Barista modes", k: "Super+Shift+W / Super+Shift+G", d: "Work mode turns on Do not disturb. Game mode adds performance power, keeps the screen awake and turns off the hot corners; it comes on by itself in fullscreen." },
        { t: "Big order", k: "Super+Alt+plus / Super+Alt+minus", d: "Draw everything bigger or smaller: 1×, 1.25× or 1.5×." },
        { t: "Tablet mode", k: "", d: "Fold the laptop and everything grows for fingers, with an on-screen keyboard button and edge swipes. The pen's button opens the order pad to draw on a napkin." },
        { t: "Phone at the counter", k: "", d: "With KDE Connect, your phone's icon and battery show in the bar. Click to send the clipboard, drop files on it to send them." },
        { t: "Loyalty card and badges", k: "", d: "Each finished brew or rebuild earns a stamp; ten add a swan to the bar cup. Flip the calendar's card for badges." },
        { t: "Charger splash and kitchen light", k: "", d: "Plugging in fills the mug with a quiet chime. A critical ticket or finished brew blinks the keyboard light twice." }
    ] }
];

// Every entry with its section, for the search field. Matches the title first, then the text and keys.
function search(q) {
    q = q.trim().toLowerCase();
    if (!q)
        return [];
    var hits = [];
    for (var i = 0; i < sections.length; i++)
        for (var j = 0; j < sections[i].items.length; j++) {
            var it = sections[i].items[j];
            var inTitle = it.t.toLowerCase().indexOf(q) >= 0;
            if (inTitle || (it.d + " " + it.k).toLowerCase().indexOf(q) >= 0)
                hits.push({ t: it.t, k: it.k, d: it.d, s: sections[i].title, rank: inTitle ? 0 : 1 });
        }
    return hits.sort(function (a, b) { return a.rank - b.rank; });
}
