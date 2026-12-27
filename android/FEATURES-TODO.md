# crema for Android: every feature still to build or check

From the user, Dec 22: "think of any features missing from that list, that are in the pixel launcher or in crema, add them to the list, no matter how minor, ALL features that can be made in any way".

Written from memory of the Pixel Launcher, crema's Guide.js, its modules and PARITY.md, without testing. So first check each line: already in the code → test it and mark it in PARITY.md; stock behaviour → compare it with the user's Pixel (Android 17) before building. Every line ends up as a PARITY.md row. None is dropped silently: one that can't be built gets the reason.
(P) = needs a permission or special access the user grants. Ask at first use, and home must work without it.

## 0. In the code, but PARITY.md says "not built": test and correct the rows
- [x] Widget resize, move, remove, reconfigure (Widgets.kt) (`widgetHoldFramesItAndHandlesResizeByCells`, `widgetCarriedToRemoveLeavesHome`, `undoBringsBackARemovedWidget`, `aWidgetCarriedToThePageEdgeMovesToTheNextPage`, `widgetSettingsChipOpensItsSetup`, `aWidgetWithoutSetupHasNoSettingsChip`)
- [x] Hidden apps, grid of 4 or 5 columns, home settings (Settings.kt) (`aHiddenAppLeavesTheDrawerAndComesBack`, `settingsSetsTheGridAndBackCloses`; the grid offers 2 to 5)
- [x] Fast scroller (Scroller.kt) (`fastScrollerJumpsByLetter`; in the drawer while sorted A–Z with no search text)
- [x] Search for contacts (P), settings and the web (Search.kt) (`aContactHasCallAndMessage`, `drawerSearchFindsSettingsPagesAndTheWeb`, `searchKeyOpensTheTopApp`)
- [x] Sounds beyond the purr (Sounds.kt)

## 1. Pixel Launcher: home
- [ ] Widgets: drag from the picker to an exact cell, search in the picker, suggested widgets, stacking, themed corners and colours (built: search, `searchThenDragOntoAnAppPage`; suggested, `suggestedWidgetsLeadThePicker`, `WidgetSuggestTest`; the look's corners and the look as Android's dynamic colours, Widgets.colours, seen by eye only; a drag from the picker lands on a page or before a widget. Not built: an exact cell and stacks: widgets flow along a page's top, apart from its app grid; both need widgets placed in the grid's cells, the next line's job)
- [ ] Widgets next to apps on the same page; apps and widgets move aside while one is carried over them (built, not yet run: a page is one grid of cells, widgets cover blocks and apps fill the free cells in order, saved as before. A carried widget: the apps and widgets in its block move aside live, as the drop leaves them (Grid.placeWidget). A carried app over a widget's cells: the widget moves to the nearest block that leaves that cell free and the app takes it (Grid.makeRoom), refused when the widget has no room. Nothing saved till the drop: `WidgetBesideAppsTest`, `SavedLayoutTest`, `WidgetRoomTest`. An app over apps still shifts them on the drop, not live)
- [x] Pinned widget requests from other apps (ConfirmWidgetPin in WidgetPins.kt: the look's sheet, Add to home, onto the first app page: `aWidgetAnAppPinsJoinsHome`)
- [x] Search bar on home (page 1 stays as it is: only as an option or from page 2 on) (Home settings → Layout → Search bar on home, off by default: a pill under the dock opening the drawer's search; HomeSearch.kt, `theHomeSearchBarIsAnOptionAndOpensTheSearch`)
- [x] Suggested apps in the dock and at the top of the drawer, from use on the phone (P: usage access); "don't suggest this app" (drawer: `theSuggestedRowShowsTheLatestUsed`, `aSuggestedAppCanBeLeftOut`; the dock's free places, ringed: `theDocksFreePlacesSuggestAndOneCanBeLeftOut`; Home settings → App drawer → Suggested apps, and for the dock its own switch, Suggested apps in the dock, off by default so home stays as it was)
- [x] Undo after removing an app or widget (`undoBringsBackARemovedApp`, `undoBringsBackARemovedWidget`)
- [x] Remove and uninstall targets while carrying; carry several apps at once (`uninstallTargetWhileCarrying`, MultiCarryTest)
- [x] Reorder, add and delete whole pages; lock the layout; add new apps to home automatically (option) (`aPageMovesAndPageOneStays`, `aDeletedPageAsksFirstAndItsAppsLeaveHome`, `aLockedHomeLiftsNothingButTheMenuOpens`, `aNewAppJoinsHomeOnlyWhenAsked`)
- [x] Folders: reorder inside, several pages, suggested name, dots on the folder, drag out (reorder inside: `anAppMovesInsideItsFolder`; dots: `dotsFollowTheProfileAndShowOnFolders`; drag out: `foldersCarryAndAppsLeaveThem`; pages of 16 with dots: `aBigFolderOpensInPages`; the suggested name from its apps' category until renamed: `FolderTest.suggestedName`. A carried app doesn't turn a folder's pages)
- [x] Back up, restore and reset the layout; keep it across a reinstall (LayoutBackup.kt, crema_backup_rules.xml: `aBackupRestoresTheLayout`, `foreignWidgetsLeaveTheOnesOnHome`, `resetLayoutAsksFirst`, `LayoutFileTest`)
- [x] Grid sizes incl. smaller ones, icon size, icon shape, labels on/off, long labels (2 to 5 across, rows fit the screen up to 6: `settingsSetsTheGridAndBackCloses`, `GridTest`; `iconSizeGrowsTheDockAndComesBack`, `namesGoAndComeBack`, `aLongNameTakesTwoLinesWhenAsked`; shape: no test of its own)
- [x] Clock icon with moving hands, calendar icon with today's date (`theClockWearsLiveHandsAndTicksOnlyWhileHomeIsUp`, `theCalendarShowsToday`)
- [x] Icon while an app installs, updates or is archived (progress, dimmed, tap to restore) (LiveIcons.kt: `anInstallShowsItsRing`; archived: built, no test: the emulator's shell can't archive an app, and a tap restoring it is Android's own work on startMainActivity)
- [x] Badges for work, cloned and instant apps (Badges.kt: work the briefcase, a clone the system's badge: `theOwnersAppsWearNoBadge`, `workTabShowsWorkAppsAndPauses`; a clone isn't tested, the emulator has no clone profile; instant apps: none, LauncherApps never lists them)
- [x] Long-press menu: wallpaper and style, widgets, all apps list, home settings (Looks, Wallpaper, Widgets, All apps, Home settings: `looksPickerScrollsWithoutOpeningTheDrawer`, `dayWashTurnsTheGlassAtNight`, `widgetPickerScrolls`, `theHomeMenuOpensAllApps`, `settingsSetsTheGridAndBackCloses`)
- [x] Material You palette from the wallpaper, as an option for the house look (You.kt, `YouTest`; the phone's colours following the look: `phoneColoursFollowTheLookAndGoBack`)
- [x] Wallpaper: own photo, crop, scroll with pages, dimming, separate lock wallpaper (WallPick.kt: the system's photo picker, no permission; `ownPhotoSurvivesALookPick`, `WallCropTest`, `pagesScrollTheWallpaper`, `theDimSliderDarkensHomeAndIsKept`, `anUnreadablePhotoIsNoCrash`; Lock screen photo is its own row). Zoom while the drawer opens: system-only, WallpaperManager.setWallpaperZoomOut is hidden from apps
- [x] Landscape, split screen, large text, display size, right-to-left, reduced motion (`sidewaysHomeStillWorks`; `aFullPageKeepsItsLastRowAtALargeDisplaySize`, `smallerIconsGiveAFullPageItsRoomBack`; `rightToLeftTurnsThePagesTheOtherWay`, which found the carry's page edge turning the wrong way, fixed; Android's Remove animations: Calm.still, CalmTest). Split screen: a home screen is never one of the two halves, system-only
- [x] High contrast: Android's high-contrast text reaches View text only, not crema's Compose text, so crema has its own: Home settings → Look → High contrast (on by itself while the phone's high-contrast text is on, until touched). Every palette home, the drawer and the sheets wear goes through Contrast.of: the ink at least 7:1 on every ground, the soft and faint inks full ink, the glass and every see-through colour opaque; a name on the wallpaper sits on a plate of the look's ground (Contrast.kt: `ContrastTest` over all looks, `HighContrastTest`). Colours a screen fades itself (`.copy(alpha = …)` on hairlines and borders) stay as they are
- [x] TalkBack: labels, custom actions to move apps and widgets (Moves.kt: a tile opens on a double tap and has its menu on a hold; Move to page N, a new page, page 1, Add to the dock; a widget Wider/Narrower/Taller/Shorter, Move to page N, Remove: `MovesTest`, `TalkBackMovesTest`). Switch access uses the same actions
- [x] Keyboard access: with a hardware keyboard or a D-pad the arrows move a ring (the accent, an ink edge inside) between home's tiles, folders, widgets, the dock and the search bar (Compose's focus search); Enter, the D-pad's centre or Space opens (on a widget: into its own views), Menu or Shift+F10 shows the menu (a widget's frame); Tab and Shift+Tab go between the pages, the dock and the search bar; the shut drawer takes no focus (Keys.kt: `KeysTest`, `keysMoveARingOpenAndShowTheMenu`). Arrows past a page's edge: wherever Compose's focus search lands, no page turn of its own
- [ ] App language and German texts (first slice: Settings → Apps → crema → Language offers English and Deutsch (res/xml/locales_config.xml); German for home's menu, the app, folder and widget menus, Home settings' headers and main rows, Today and the search bar, and every name the system shows (widgets, tile, live wallpaper, the sleep service): Words.kt, words.xml, `WordsTest`, `homeSpeaksGerman`. Still to do: about 500 more texts written in English in the Kotlin, most in Settings' subtitles, Search, Sums' answers and the club (Club, Room, Profile, Tins, Trade: another session's files), each into words.xml in turn; Today's "Tomorrow" and weekday names; Moves' TalkBack labels)

## 2. Pixel Launcher: At a Glance (what public data allows)
- [x] Tap targets: date → calendar, weather → forecast, event → the event
- [x] Next alarm
- [x] Phone battery and charging time, rain soon, sunrise and sunset, event countdown (battery and rain seen on the emulator; the sunset and the countdown in `InteractionTest.theGlanceShowsWhatIsNear`)
- [x] Running timer (`GlanceLinesTest.aRunningTimerShowsWhenItRings`)
- [ ] Battery of Bluetooth devices
- [x] Weather warnings, air quality (`GlanceTest`; seen on the emulator's screen in `InteractionTest.theGlanceShowsWhatIsNear`, with the services' answers the test's own)
- [x] Flashlight left on (`GlanceLinesTest.aFlashlightLeftOnShowsAndATapTurnsItOff`)
- [x] Now playing, birthdays (P) (`GlanceLinesTest`)
- [ ] Commute (P)
- [x] Settings: choose what it shows

## 3. Pixel Launcher: gestures and motion
- [x] App opens out of its icon and shrinks back where Android allows it (ActivityOptions; not the system's swipe-home part) (`openFromCarriesTheIconsBounds`; shrinking back is the system's)
- [x] Swipe down for notifications or search (choice); two fingers for quick settings (`swipeDownOpensTheShadeByDefault`, `searchChoiceOpensTheDrawerWithItsSearchFocused`, `twoFingersDownOpenQuickSettingsNotSearch`)
- [x] Double tap to sleep (P: accessibility service; locks without breaking fingerprint unlock) (SleepTest)
- [x] Swipe up twice or hold in the drawer: keyboard straight away (option) (the keyboard comes as the drawer rests open since 33daf311; Home settings → App drawer → "Keyboard with the drawer" turns it off, a tap then brings it; the swipe down to search always brings it)
- [x] Icon press, folder open, page edge, drop, unlock and drawer motion, each with its haptic (HapticsTest: `holdingAnIconSoundsOnce`, `aDropSoundsOnce`, `thePageEdgeTicksOnce`, `openingAFolderSoundsOnce`, `theDrawerTicksOnceAtItsOpenPoint`; unlock's is the system's)
- [x] Left-most page: a feed substitute of crema's own (Google's Discover feed isn't open to other launchers: the Google app's feed overlay only answers launchers it trusts, as far as known without a test on the Pixel; Lawnchair's way round is a separately installed bridge app) (Today.kt: a pull right past page 1 or long-press → Today; the calendar's next week, open to-dos, the napkin, today's screen time, recent apps; `TodayTest`, `TodayPageTest`)

## 4. Pixel Launcher: drawer and search
- [x] Suggested row (the 5 latest used apps above the drawer list, from usage access; Home settings → App drawer → "Suggested apps" turns it off)
- [x] Best match opens with Enter (the keyboard's search key opens the top app, else searches the web)
- [x] Recent searches (the last five that opened something, as chips under the drawer search; a tap types one again, Clear forgets them; kept on the phone only)
- [x] Typo tolerance (from 4 letters, a word one wrong, missing, extra or swapped letter off; ranked after every exact hit)
- [x] App store search for an app not installed (a row under the web search, the phone's store opening on its search)
- [x] App shortcuts in results (up to 4, by name, under the apps, each with its app's name; crema must be the home app)
- [x] Search by category (a category's word, from 3 letters: games, music, video, photos, social, news, maps, productivity, accessibility; Android's category as each app declares it, after every name hit)
- [x] Search: contacts with call and message buttons (P) (Call opens the dialer with the number typed: crema asks for no phone permission)
- [x] Search: calendar events (P) (up to 3 whose title matches, yesterday to three months on, with day and time; a tap opens the calendar app)
- [ ] Search: files and photos (P), web suggestions (sends typed text to a search engine: ask the user first, off until then)
- [x] Voice search and Google Lens buttons, opening the installed apps (in the empty search field; each only where an app answers)
- [x] ~~Private space tab, lock and unlock~~ not wanted (the user, 2026-12-23)
- [x] Work tab: pause and resume (`workTabShowsWorkAppsAndPauses`); work-only search results: to check on the Pixel (search covers both profiles, work apps with the briefcase)
- [x] Sort by name, use or install date; new-app marker (DrawerSort)
- [ ] Drawer folders (not built, 2026-12-24: the Pixel Launcher's drawer has none either; it would change the drawer grid's own list, which another session is changing now)
- [x] Bulk uninstall, app size, install date, app info (Home settings → Apps → Uninstall apps: one system dialog at a time, sizes with usage access; App info from an app's menu). An uninstalled app leaves page 1, folders, the dock and the app pages

## 5. crema: bar, glance and system
- [x] Mug battery, pressure gauge (memory, processor, storage), charger splash, battery and charging report (home's long-press → Control centre: the mug from the sticky battery broadcast, a tap opens Coffee level: the last 24 h as coffee in a glass, noted while crema runs, health, cycles, heat, voltage, current, time to full; gauges for memory, heat and storage: the processor's load is closed to apps since Android 8, so Android's thermal headroom stands for it; plugging in pours the mug on home. `CentreTest.theControlCentreShowsTheBarAndTheCoffeeLevel`, `CentreTest.pluggingInSplashes`, `BarTest`)
- [x] Specials board: media title, cover, progress and controls (P: notification access) (in the control centre, through the dots' access; drag the progress to scrub; asks for the access when it is missing. `CentreTest.theControlCentreShowsTheBarAndTheCoffeeLevel`; with music playing: by hand)
- [x] Split-flap clock, forecast board, weather on the glass (rain, snow, fog, storm) (the clock and the next six hours' slate head the control centre, the week and day under it; beads, rime, haze and a storm's flashes over the glance from the glance's own weather, with its own switch (Home settings → At a glance → Weather on the glass, off by default); the board's hours from the same Open-Meteo, asked as the centre opens. `CentreTest.rainAndSnowSitOnTheGlance`, `BarTest.theForecastBoardShowsTheNextSixHours`)
- [x] Brew timer, bar cup, live cup (the bar cup in the control centre: 5, 25, 50 minutes or Pomodoro, draining as it runs, a ticket at the end by an inexact alarm: an exact one needs a new permission; the live cup under the glance shows a running brew only (the glance already says what plays) and opens the centre. The laptop's live cup modes (sharing, rebuilding) have no phone twin. `CentreTest.aBrewDrainsTheCupAndShowsInTheLiveCup`, `BarTest.aBrewEndsAsTheLaptopsDoes`)
- [ ] Commute (BVG), Mensa menu, calendar page, coffee level
- [x] Screen time (P: usage access) (Home settings → Apps → Screen time: today's total, the week as cups, today's apps; from Android's usage events, nothing kept)
- [x] Night light: Home settings → Screen → Night light opens Android's own page and schedule; crema sets nothing (the user's choice; the laptop runs its own 21:00–07:00)
- [x] Wallpaper follows the day: a wash on home, as the laptop's, off unless turned on
- [x] Battery-saving rest: the moving wallpaper holds its still on battery saver and under 20 % (LiveWall)
- [x] crema's volume and brightness sheet inside home (P for brightness), quick toggles that Android lets apps change, panels for the rest (control centre: media, ring and alarm volume; the torch and vibrate switch here; Internet and NFC open Android's panels; Bluetooth, location, battery saver and Do not disturb their pages. Brightness not built: it needs WRITE_SETTINGS, a new permission. `CentreTest.theControlCentreShowsTheBarAndTheCoffeeLevel`)
- [x] Order tickets: notifications inside home, stubs, reply, clear (in the control centre under the specials board: slips on the brass spike by app, newest first; a tap opens one, × or a swipe clears it, Clear all; its actions are stubs under a perforation, Reply first, a tapped stub tears off; a reply is written on the slip and sent through the app's RemoteInput; music stays on the specials board. Read through the dots' listener: one notification access serves both. `TicketsTest`, `OrderTicketsTest.ticketsOpenTearStubsReplyAndClear`, `OrderTicketsTest.withoutAccessTheSpikeAsks`)
- [ ] Clean up (P: All files access, which the user turns on from the page) (built, not yet run: CleanUp.kt, Clean.kt; search "clean up", "sort downloads", "storage", "aufräumen", Home settings → Apps → Clean up, or a tap on the control centre's storage jar. Space used and free; the laptop's sortdl.py types and " (2)" names, but over every folder the user made, into Pictures, Documents, Music, Movies, Download/Archives and Download/Installers, with folders that are one thing (a project, .git, .nomedia, an album, an unpacked archive, a saved page) kept whole and system and app folders left alone, each with its reason; a journal written before each move undoes a whole run, even one stopped halfway. Empty folders, folders of apps no longer installed ("guess" on a loose match), folders unchanged for 180 days, installers in Download, files over 100 MB unchanged for 90 days, exact twins; ticked, counted and confirmed, then into Android's trash (media) or crema's (.crema-trash, kept until emptied, offered after 30 days). Other apps' caches and Android/data: said, with a link to the storage settings. `CleanTest`, `CleanUpTest.nothingComesTickedATickCountsAndASortGoesBack`)
  - Laptop: "folders no longer used" has no laptop counterpart yet (the user will be asked); the laptop sorts Downloads only and empties its trash after 30 days by itself
- [ ] Do not disturb from crema (P: needs ACCESS_NOTIFICATION_POLICY, a new permission; the toggle opens Android's page)
- [x] Widgets from crema: cat, clock, weather, glance
- [x] A music widget (Specials board widget: cover, track, artist, progress at the last change, back, play and next, in the look; `CremaWidgetsTest` draws it in every look)
- [x] Quick-settings tile (built; declared and bound: CremaWidgetsTest.theTileIsBound; its tap: `AnswerTest.theQuickSettingsTileOpensTheLooks`, already there)

## 6. crema: launcher signs
- [x] Sums, unit conversions, time zones, dates (AnswerTest)
- [ ] Currency conversions (rates need the network: ask the user first)
- [x] Settings by name, web, files, wallpapers, recent apps by use (P): Settings pages, the web and emoji were already in the search (AnswerTest); files by name, newest first, with All files access (Clean up's), a row to allow it otherwise (`AnswerTest.theSearchFindsFilesByName`); recent apps by use is the drawer's House blends (usage access)
- [ ] Translator, dictation, photo search, clipboard (only what Android lets a launcher read), emoji
  - Dictation: the search field's mic (Voice). Emoji: in the search. Photo search: pictures by file name, with their thumbnail. Clipboard: left out, Android tells the user "crema pasted from your clipboard" on every read, so it would show at each search. Translator: no public API
- [x] House blends (the shelf above the list) and pastry case (sort by kind): built, `DrawerSortTest`
- [ ] Taste spoon (needs the files search first, section 4)
  - A file row shows a picture's or film's thumbnail; which apps have the file open, as the laptop says, Android does not tell a launcher
- [x] Past tickets: "history" in the search opens Android's own notification history: tested on the emulator, not yet on the Pixel
- [ ] Ask the barista, only through a service the user has chosen

## 7. crema: cat and its place
- [ ] The cat on the dock walking the whole width, jumping between icons, reacting to touches, music, notifications, charging, weather, time and season (built: the whole width, touches, time and season; music, weather and day/night into its idle draw, and cold under 3 °C and hot over 28 °C from the glance's temperature (`Sky.temp`), as CafeCat.qml, `CatMomentsTest` (`coldAndHotBringTheirMoves`), `CatContextTest`; a new notification's dot makes it bat, not tested on screen. Not built: jumping between icons and moves at a bar spot (`at` is empty on the phone, so the battery worry stays off though `flat` is passed))
- [ ] Moves that need the bar, adapted to the phone; second cat, visitors, window walk (built: from cat level 10 the second cat naps just left of the dock cat in the skin the collection picked, the furniture left of both, as Bar.qml, cat-bridge.js dockSecond; now and then (10–25 min) one of fifteen visitors comes along the dock in its gait, drawn from ToyArt.js, the owl only 1–4 am and one in twenty the courier with its envelope (dockVisitor): when it stops the dock cat says hello and it tips (dockTip, as Club.qml tip), a tap says hello (dockVisit, as Club.qml visit: a regular's hearts, cheer(8), catGain(10), gain(5), 2 beans, the courier's tin and letter), only while synced, as Visitor.qml; every 20–40 min the dock cat hops up onto page 1's row above the dock, walks along its top, sits at the end peering down and runs back (catRoam, M.roam on the row as one window top, as WindowWalk.qml), never under Less motion or while home is hidden, sent straight home (catRoamHome) by a swipe, the drawer, a carry, another page or a sheet; `tins-test.mjs`, `DockCatsTest`. Not built: the moves that need the bar)
- [x] Toys to tap and fling (seven on the floor, the rest in the basket); tap the basket to put them away (built: in ToyArt.js's full drawings with each toy's own move after a knock, none under Less motion; the room's lamp, post and basket drawn from ToyArt.js too; a flung toy flies ToyArt.js's arc (`flight`, cat-bridge.js toyFlight: it falls, bounces by what it is made of, squashes and rolls to a stop, its shadow shrinking with its height, as Piece.qml); a tap on the lamp tugs its chain and the light flickers on or fades (`lampPose`), the cat's scratch swings the post's pompom (`postPose`), and the basket hops as the toys go in or come out (`basketPose`), all none under Less motion; `tins-test.mjs`, `ToyArtTest`, `CatToysTest.toysArePlayedWithCountedAndPutAway`, `CatToysTest.theLampIsTuggedAndThePompomSwings`)
- [x] Bar furniture beside the dock cat, as on the bar (built: the pieces out on the laptop, `club.json:shelf`, drawn left of the dock cat as far as the screen has room, and their tricks in its idle draw, `DockToysTest`, `ToyArtTest`. The laptop's bar doesn't knock or fling them either)
- [x] Furniture, gifts, leaves and drops in the cat's place (built: the furniture is the laptop place's own, the club's toys bought in the back room on its floor (CatPlace.qml's Piece.qml), the entry above, each with its shadow; the gift the laptop's cat left today, on the rug before the cat; a tap has the cat trot over, the lid come off and the club count it as Club.qml takeGift, cat-bridge.js placeGift and placeGiftTake, `tins-test.mjs`, `CatToysTest.theGiftOnTheRugIsTaken` passes on the emulator; the phone never brings one itself; autumn leaves (September to November, 7) and drops while it rains (5) step down the window's glass as CatRoom.qml's Drift, each step at once under Less motion, `PlaceDriftTest`, `CatToysTest.dropsRunDownTheGlassWhileItRains`)
- [x] The cat's place counts for the club (visits, weather, toys, flings, the dot, treats; not the rainbow: the phone draws none). Built, `CatToysTest`
- [x] The dock cat's doings count for the club (strokes as `pets`, and `pet3` at 3 am, as Club.pet, with CafeCat.qml's limits: strokes within 900 ms are one pet, and 10 s of one pet ends in a 4 s cooldown, `PetClockTest`; the full-moon zoomies as `moonZoomies`, once; each pet also Club.pet's cheer(4) and catGain(2): mood, cat XP, `catXpGained`, `joy` and `grumpy` once, a tin every 5th cat level, shared with the gift's take; written through cat-bridge.js dockCount as home pauses or once a minute, only while synced. Not counted, as the bar's cat counts none of them: boops, the notification bat, music and weather moves). Built, `tins-test.mjs`, `CatMomentsTest` passes on the emulator
- [ ] Moon, holidays and birthday events; the cat as a live wallpaper (built: the day's garland, birthday included, strung behind the dock cat, `DockGarlandTest`, and over its place's window, `GarlandTest`, both pass on the emulator)

## 8. crema: club, wardrobe and counter
- [x] Buy and open tins with the reveal, haul and skip (TinsTest passes on the emulator)
- [x] Trade, trade in, sell, roast (TinsTest passes on the emulator)
- [x] Wishlist (TinsTest passes on the emulator)
- [x] Accessories shop, shiny switch (TinsTest passes on the emulator)
- [x] Sets and the tin diary (TinsTest passes on the emulator)
- [x] Furniture and theme shop; the phone's cat doing the sets' tricks
  - Theme shop: the club's Themes tab buys a look by the laptop's rules (cat-bridge.js lookBuy, tins-test.mjs), worn at once and open in the look picker; `TinsTest.aThemeIsBoughtOnceAndThenPicked` passes on the emulator
  - The sets' tricks: home's cat draws the rewards of the finished sets switched on, one draw in eight as the laptop's (cat-bridge.js catGifts, tins-test.mjs). Furniture shop: the back room buys it by the laptop's rules (Room.kt roomBuy; tins-test.mjs, TinsTest)
- [x] Letters and the cat's gifts, shown (TinsTest passes on the emulator)
- [x] Quests and today's order, shown (TinsTest passes on the emulator)
- [x] Bean jar, streak, birthday, the cat's name and last week's receipt in the profile
- [x] Back room: fishing, regulars, bar furniture, prestige
- [x] Postcards on the letters
- [x] Loyalty card, badges: the laptop syncs `loyalty` and `badges.json` (Vault.qml); the club's Profile stamps the laptop card's bean, the stamps to come as dashed rings, and the badges as their enamel pins, earned or still to earn (cat-bridge.js cardOf, Profile.kt Loyalty; `TinsTest` passes on the emulator). Only the laptop stamps and counts, as there
- [x] Achievement messages: said once in the club when a count is reached there; the laptop pays them at its next sync
- [x] Morning menu: a card in the middle of home at the day's first look at it (from five in the morning)
- [x] The counter coffee game with its customers, perks and earnings: "Serve at the counter" on the club's Profile or the drawer search (Counter.kt), the laptop's game by hand (cup, grind, tamp, pull, milk, extras) with Counter.js's rules in the sandbox: the phone's own line of customers, the synced café's perks and upgrades, a served cup paid into the café's totals and the wardrobe's beans (cat-bridge.js counterView, counterServe; `tins-test.mjs`, `TinsTest` passes on the emulator). Staff serve on the laptop only, as the café earns by itself there
- [x] Napkin: one note, from home's long-press menu; on this phone only (Napkin.kt, NapkinTest)
- [x] To-dos (the phone's own list; the laptop has none)
- [x] Order pad (draw on a napkin with a finger or pen)
- [ ] Barista modes (focus): needs Do not disturb access, ask the user first. Big order is Android's own display size

## 9. crema: look and sound
- [x] Every look's own drawer, folders, menus, sheets, page markers, cursor and haptics
- [x] Look selector with search, favourites, random look
- [x] Look by time of day: one for the light theme, one for the dark (DayLook.kt, DayLookTest; Home settings → Another look at night)
- [x] Steam by the Playing line and the holiday garland in the cat's window: built; the garland has `GarlandTest`; the steam has `steamRisesByWhatPlays` (GlanceLinesTest: drawn while playing, gone when it stops, still under Less motion) and `theSteamRisesAndFalls` (GlanceTest: six wisps, 3 to 18 dp as the laptop's), both pass (`steamRisesByWhatPlays` on the emulator, `theSteamRisesAndFalls` in the JVM tests) (no pour or drain on the phone: the user, 2026-12-23)
- [ ] Drips: they belong to the laptop's espresso machine, which the phone doesn't have
- [x] Sounds: the cat, the club, panels and pages, one volume and a switch each; silent mode and Do not disturb respected (Sounds.kt, SoundsTest). The laptop's USB, lock and shot sounds are the phone's own
- [x] "Less motion" switch (Calm.kt, CalmTest)
- [x] Screensaver (DreamService) with the café (seen on the emulator upright and sideways in the house look, the widest fonts, a script and wide capitals)
- [x] A lock-screen wallpaper to match the screensaver: both use the look's own still (Walls.follow, Dream.kt); a photo the user set stays
- [x] House guide on the phone, covering every phone feature: hold home → More → House guide, 81 features in 10 areas, each with a how-to in English and German (the phone's or crema's language); `GuideTextsTest` (JVM) checks both languages and that every Home settings section, page and hold-menu row is named. "Phone colours follow the look" left out: its permission is only granted by hand from the laptop

## 10. Phone and laptop together
- [ ] Sync beans, tins, stats, quests, wardrobe, furniture, napkin and orders (desktop session does the sync core)
- [ ] Ring the phone or laptop, battery of the other device, send text, links and files, shared clipboard on request
- [ ] Media control of the laptop, notes left at the lock screen
- [x] Clear sync status, last sync, unpair, new device, offline changes kept (built, `SyncStatusTest` (JVM) and `InteractionTest.syncPageSaysWhereItStandsAndUnpairsOnASecondTap`, which passes on the emulator: Home settings → Laptop opens a sync page, also from the drawer's search "sync", "pairing", "Synchronisierung", "koppeln". Paired or not, with the laptop's hostname from the doc; the last sync that reached the server ("Synced 2 min ago") or that the last try failed; "Changes waiting to sync" or "All synced" (the phone keeps a change on its copy and sends it at the next sync: one waiting flag, so no count); unpair on a second tap, this phone only, its copy kept; pair again or a new laptop through the pairing sheet, on a second tap while changes wait, as pairing starts from the laptop's copy)

## 11. Not possible for an outside launcher (keep these rows, with the reason)
- Recents screen, swipe-home animation into icons, back gesture and gesture bar, restyling Android's shade or lock screen (needs root), Google's own At a Glance data
- From the shell without a phone counterpart: tiling, ticket rail, hot corners, screen ruler, magnifier, click rings, keyboard layout tag, system tray, Nixpkgs search, sorting the laptop's downloads. Look for a sensible phone version before writing one off.
