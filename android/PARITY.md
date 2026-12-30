# crema for Android: parity with the Pixel Launcher

What the stock Pixel Launcher (Android 16/17, Pixel 10 Pro) does, and where crema's launcher really stands.

**Proof**, what exists today, not the plan:
- **seen (emu)**: built and seen working on the API 36 emulator (proof in `crema/dev/shots/review/q18`)
- **seen (Pixel)**: built and seen working on the user's Pixel
- **partial**: built, but missing part of what the Pixel Launcher does
- **broken**: built and wrong
- **not built**
- **system-only**: Android keeps it for the launcher in the system image; no app from outside can have it

On the Pixel so far (22 Dec, 01:20): installed and set as home by the user, no crashes, 2.8 % janky frames, a 99th percentile of 89 ms and 350 MB of memory, which is too heavy (see Performance). The screens have not been checked by eye on the Pixel yet: the phone was in use.

## Home screen

| Feature | Proof | Notes |
|---|---|---|
| Home grid of apps | seen (Pixel) | page 1 keeps crema's own row (glance, cat, row); pages 2 and on are app grids, 4 × 6 like the user's Pixel Launcher, gaps kept |
| Pages and their indicator | seen (Pixel) | the indicator is the laptop bar's workspace selector: the counter's marker for page 1, the look's own workspace markers after (beans, pieces, a world's props), from the laptop's paths; its coaster follows the swipe |
| Dock | seen (emu) | the user's own: drop an app on a slot to swap it in; imported from the Pixel Launcher |
| Folders | seen (emu) | by drag or the long-press menu, opened over home, renamed by tapping the name, named after their apps' category until renamed (`FolderTest.suggestedName`); more than 16 apps open in pages with dots (`aBigFolderOpensInPages`); a folder carries as an app does (a hold alone: Open, Remove from home); an app carried inside an open folder takes a new place among its apps; carried past its edge, the folder closes, and one app left stands alone in its place |
| Drag and drop (move apps, across pages, into folders and the dock) | seen (emu) | hold to lift (with the menu and a haptic), carry, the edge turns the page and opens a new one past the last; drop on an app makes a folder, on a folder adds, on a gap fills it, on Remove takes it off; a lifted app leaves a gap |
| Widgets: add | seen (emu) | picker with previews and a search, suggested ones first (crema's and the dock apps'), Android's bind and configure steps (`searchThenDragOntoAnAppPage`, `suggestedWidgetsLeadThePicker`); no exact cell or stacks: widgets flow along a page's top |
| Widgets: move and resize | done (emu) | hold for the frame and its four handles, carry to another cell, to another page (the edge turns it) or onto Remove; apps and widgets in the way move aside while it is carried, and a widget moves aside for an app carried over it (`WidgetBesideAppsTest`); Widget settings in the frame for a widget that can be set up again (`widgetHoldFramesItAndHandlesResizeByCells`, `widgetCarriedToRemoveLeavesHome`, `aWidgetCarriedToThePageEdgeMovesToTheNextPage`, `widgetSettingsChipOpensItsSetup`, `aWidgetWithoutSetupHasNoSettingsChip`) |
| At a Glance card | partial | time, date, weather (Open-Meteo), the next alarm within a day, next event, each opening its app on a tap; steam over the Playing line while music plays (`GlanceLinesTest.steamRisesByWhatPlays`, `GlanceTest.theSteamRisesAndFalls`); Pixel-only items are system-only |
| Search bar on home | built | Home settings → Layout → Search bar on home, off by default (home as it was): the look's pill under the dock, a tap opens the drawer's search (`theHomeSearchBarIsAnOptionAndOpensTheSearch`) |
| Wallpaper per look | seen (emu) | the laptop's wallpaper, graded as the laptop grades it, home and lock |
| Own wallpaper photo | built | long-press → Wallpaper: the system's photo picker (no permission), crop by drag and pinch, home, lock or both, a lock-only photo, Darken behind home; it scrolls with the pages (`ownPhotoSurvivesALookPick`, `WallCropTest`, `theDimSliderDarkensHomeAndIsKept`, `pagesScrollTheWallpaper`). Zoom while the drawer opens is system-only (setWallpaperZoomOut is hidden) |
| Moving (live) wallpaper | seen (emu) | LiveWall: the look's loop or a drifting still; pauses when unseen, on battery saver and under 20 % |
| Material You colours from the wallpaper | built | Home settings: the house's colours from the wallpaper (You.kt, `YouTest`); the phone's own colours can follow the look (`phoneColoursFollowTheLookAndGoBack`) |
| Themed icons | seen (emu) | one style per look: monochrome glyph, else foreground or alpha, in the look's ink |
| Notification dots | seen (emu) | after the user grants notification access (home menu) |
| App shortcuts (long-press) | seen (emu) | static, dynamic and pinned, plus add/remove, app info, uninstall |
| Pin shortcuts and widgets from other apps | shortcuts seen (emu) | an app's pin request opens the look's Add to home screen sheet; a shortcut held in an app's menu pins too; pins land on the last page with the app's badge. No drag-to-place from the sheet (the Pixel has one); a widget an app asks to pin gets the same sheet and joins the first app page (`aWidgetAnAppPinsJoinsHome`) |
| Swipe down for the notification shade | seen (emu) | the same as "Swipe down on home" below |
| Double-tap to sleep | seen (emu) | Home settings switch; locks through crema's optional accessibility service, which reads nothing on screen (SleepTest) |
| Home settings page | seen (emu) | grid, icons, names, pages, lock, rotation, gestures, looks, glance, sounds, drawer, apps (`settingsSetsTheGridAndBackCloses`, `everySettingsRowHasItsPage`); a switch row switches from anywhere on it (`aSwitchRowSwitchesFromItsWords`) |
| Back up, restore, reset the layout; kept across a reinstall | built | Home settings → Backup: a JSON file through the system's file picker (no storage permission), a restore checks every key and names what came back, a reset asks first; Android's Auto Backup keeps the "crema" prefs only (res/xml/crema_backup_rules.xml) (`aBackupRestoresTheLayout`, `foreignWidgetsLeaveTheOnesOnHome`, `resetLayoutAsksFirst`, `LayoutFileTest`) |
| Grid, icon size and shape, names on/off, long names | built | Home settings: 2 to 5 across (rows fit the screen, up to 6), icon size, four shapes, names off, a long name on one line with "…" or two (`settingsSetsTheGridAndBackCloses`, `iconSizeGrowsTheDockAndComesBack`, `namesGoAndComeBack`, `aLongNameTakesTwoLinesWhenAsked`, `GridTest`) |
| Icon while an app installs, updates or is archived | built | the plate dims with a progress ring from the install session (LauncherApps' session callback); an archived app dims with a cloud badge, and a tap opens it, which has Android bring it back (`anInstallShowsItsRing`; archived: no test, the emulator's shell can't archive an app it installed) |
| Badges for work, cloned and other profiles | built | work apps wear crema's briefcase in the look's accent, a cloned app's (or any other profile's) the system's own badge (`theOwnersAppsWearNoBadge`, `workTabShowsWorkAppsAndPauses`); instant apps get none: launchers never list them |
| App language, German | partial | Android's per-app language offers English and Deutsch; German so far for home's menu, the app, folder and widget menus, Home settings' headers and main rows, Today, the search bar and the names the system shows (`WordsTest`, `homeSpeaksGerman`); about 500 texts still English |
| Sideways, right to left, large text and display size, less motion | built | sideways once rotation is allowed (`sidewaysHomeStillWorks`); right to left the pages, the carry's page edge, Today and the wallpaper turn the other way (`rightToLeftTurnsThePagesTheOtherWay`); a full page keeps its last row at large sizes (`aFullPageKeepsItsLastRowAtALargeDisplaySize`); Android's Remove animations stills crema as its own Less motion (CalmTest). High contrast: crema's own switch, on by itself with the phone's high-contrast text (which reaches View text only): full ink, opaque glass, names on a plate (`ContrastTest`, `HighContrastTest`) |
| TalkBack | built | app and folder tiles open on a double tap, show their menu on a hold, and have Move to page N, a new page, page 1, Add to the dock; widgets Wider/Narrower/Taller/Shorter, Move to page N, Remove (`MovesTest`, `TalkBackMovesTest`); a keyboard or D-pad: arrows move a ring over tiles, folders, widgets, dock and search bar, Enter opens, Menu or Shift+F10 the menu, Tab between home, dock and search bar (`KeysTest`, `keysMoveARingOpenAndShowTheMenu`) |
| Haptics (long-press, drop, page edge) | seen (emu) | hold, drop, page edge, folder open, the drawer's open point (HapticsTest); unlock's is the system's |
| Motion (open, close, folder, page) | partial | fades and slides; apps open out of their icon; Home settings' "Less motion" stills it, as the laptop's |

## Gestures (as the Pixel Launcher's)

| Gesture | Proof | Notes |
|---|---|---|
| Swipe up anywhere on home: the drawer follows the finger | seen (Pixel) | claimed before the pager and icons once clearly vertical; settles on a critically damped spring by speed (1000 px/s) or position (35 %); filmed beside the Pixel Launcher on the emulator |
| At the top of the drawer, drag down: it closes, following the finger | seen (Pixel) | the list's nested scroll hands the drag to the drawer |
| The home gesture or button while the drawer, a folder or a sheet is open: it closes | seen (Pixel) | on home with nothing open: back to the first page |
| Swipe down on home: the notification shade | seen (emu) | StatusBarManager with EXPAND_STATUS_BAR; on the Pixel it opens, not shot (the user's notifications) |
| Long-press on home: the menu | seen (emu) | at the finger, with a long-press haptic: Looks, Wallpaper, Widgets, All apps, Home settings and crema's own (`looksPickerScrollsWithoutOpeningTheDrawer`, `dayWashTurnsTheGlassAtNight`, `widgetPickerScrolls`, `theHomeMenuOpensAllApps`, `settingsSetsTheGridAndBackCloses`) |
| Back closes the drawer, folder, sheet or menu | seen (emu) | predictive back: what is open shrinks toward the swipe edge (to 90 %, corners rounding) as the finger goes, closes on let go, springs back on cancel; the next page opens full-screen and centred again (PageBoundsTest) |
| Pull right past page 1: the left-most page | built | crema's own Today page in place of Google's Discover feed (which Google keeps to launchers it trusts): greeting, the calendar's next week, open to-dos, the napkin, today's screen time, recent apps; also in home's long-press menu (`TodayTest`, `TodayPageTest`) |
| Mensa Griebnitzsee menu | seen (emu) | a card on that page, off until turned on; the laptop dashboard's rules, one request a day |
| Ask, translate, Paste, dictate | seen (emu) | only on a tap: a question to the Claude app or one the user picks, words to an installed translator, the clip into the search, speech from Android's own dialog into the napkin and the to-dos (HandOff.kt) |
| Pinch on home | not built | the Pixel Launcher has none on home either; it opens nothing |

| Import the Pixel Launcher's layout | seen (Pixel) | tools/roster.py reads its own dumpsys data model (read-only) into crema's dock and pages 2 and on, cell for cell; folders by name |

## App drawer and search

| Feature | Proof | Notes |
|---|---|---|
| Swipe up for all apps, A–Z | seen (emu) | |
| Fast scroller | seen (emu) | the letters at the drawer's edge while it is sorted A–Z with no search (`fastScrollerJumpsByLetter`) |
| Search apps | seen (emu) | prefix, word, then substring |
| Search contacts, settings, shortcuts | seen (emu) | contacts need their permission (`aContactHasCallAndMessage`, `drawerSearchFindsSettingsPagesAndTheWeb`, `aShortcutShowsInTheSearch`) |
| Search answers | seen (emu) | sums, units, dates and times; Enter copies. No currency rates |
| Search the web | seen (emu) | Enter with no app found; its row leads with the house's magnifier-and-globe in the house and its café looks (`HouseSearchTest`); says so when no app can search (`drawerSearchFindsSettingsPagesAndTheWeb`, `searchKeyOpensTheTopApp`) |
| Web suggestions | seen (emu) | the phone only, off until turned on in Home settings, whose row says typed text goes to DuckDuckGo: three lines under the search's own results (`WebSuggestDeviceTest`) |
| Screensaver | seen (emu, house look) | the café at night: sleeping cat, time, date, drifting |
| crema's widgets | seen (emu) | cat, clock, weather, glance, and the specials board for music (built: cover, track, back, play, next; its progress is where it was at the last change) |
| Quick-settings tile | done (emu) | opens the look picker (`AnswerTest`) |
| Suggested apps row | seen (emu) | the latest used, above the drawer list, with usage access (`theSuggestedRowShowsTheLatestUsed`); also in the dock's free places, ringed, with Don't suggest this app, behind its own switch, off by default (`theDocksFreePlacesSuggestAndOneCanBeLeftOut`) |
| Work profile tab, pause work apps | seen (emu) | Personal and Work tabs in the drawer (a fling switches), work apps with the briefcase, Pause work apps (`workTabShowsWorkAppsAndPauses`) |
| Hidden apps | seen (emu) | Home settings → Hidden apps; they leave the drawer and its search (`aHiddenAppLeavesTheDrawerAndComesBack`) |
| Private space | not wanted (the user, 2026-12-23) | |
| Uninstall, app info from long-press | seen (emu) | |
| Uninstall several apps, with install date and size | built | Home settings → Apps → Uninstall apps; one system dialog at a time; an uninstalled app also leaves home (`uninstallAppsAsksOneAtATime`) |
| Night light | built | the laptop warms its screen itself, 21:00–07:00 (gammastep); the phone uses Android's own Night Light and its schedule: Home settings → Screen → Night light opens that page, crema sets nothing (`nightLightOpensAndroidsPage`) |

## System integration

| Feature | Proof | Notes |
|---|---|---|
| Recents (Overview) | system-only | Pixel Launcher stays installed and supplies it |
| Swipe-home animation into the icons | system-only | |
| Back gesture, gesture bar, taskbar | system-only | |
| Predictive back on crema's screens | partial | declared (enableOnBackInvokedCallback); the back gesture's preview animation is the system's |
| Smartspace data from Google | system-only | |

## crema's own

| Feature | Proof | Notes |
|---|---|---|
| The café cat on the dock (laptop's own moves and skins) | seen (emu) | idle moves, boop, stroke and purr, breath; music, weather, day or night and cold or hot (`CatMomentsTest.coldAndHotBringTheirMoves`) in its idle draw, the bat at a new dot, the swat, its pets counted for the club (`CatMomentsTest`, `CatContextTest`); the day's garland behind it (`DockGarlandTest`) |
| The cat's place | partial (emu) | home's long-press menu or the drawer's search ("cat"): the room for a portrait screen (wall, window on the real sky by day or night and weather, storm flashes, floor, mouse hole, sun patch by the hour, the season's rug), the cat on its rug (idle moves without the bar-only ones, boop, pet), a held finger for the laser dot it chases and pounces on, the Treat sign (the skin's own treat; in the house and its café looks the house's fish, as the laptop's button, a lollipop keeping its own), Café club and Close; it zooms out of the cat's corner. The lamp (a tap toggles it; after dark the room dims with it off), the scratching post (it scratches; claw marks fade over minutes) and the toy basket (it looks in), each 16 dp inside the screen; the cat stays on the free floor between basket and post, its idle moves only those that stay where it lies, the laser pounce landing on the dot. The club's toys on the floor, tapped, flung on ToyArt.js's arc and tidied into the basket (which hops), the lamp's chain tugged and the post's pompom swinging (`CatToysTest.theLampIsTuggedAndThePompomSwings`), and the gift the laptop's cat left today (`CatToysTest`); what it does counts for the club (`CatToysTest`); the day's garland over the window (`GarlandTest`). Autumn leaves and drops in the rain step down the window (`PlaceDriftTest`, `CatToysTest.dropsRunDownTheGlassWhileItRains`). Not yet: visitors, the second cat |
| 72 looks with their worlds | seen (emu) | palettes, faces, shapes, words in the glance |
| Club, wardrobe, tins, quests | partial (emu) | home's long-press menu (Café club) and the drawer's search open the Café club: profile (level, title, XP, beans, tins, the cat's level and mood), the collection by tier (a tap wears the skin here and on the laptop, through sync) and the achievements with progress, all computed by the laptop's Club.js and Skins.js (statsOf is shared). Tins are bought and opened with the reveal, five spares trade up, duplicates are sold or roasted, and missing skins can be wished for (`tools/cat-bridge.js` runs the laptop's rules). Accessories are bought, dyed and worn; a won shiny goes on and off; sets, their trick switch, quests, today's order, the tin diary, letters and gifts are shown (`TinsTest`). The laptop alone counts and pays quests and marks letters read, and the phone's cat doesn't do the sets' tricks yet. The profile keeps the bean jar, the cat's name, the birthday, the streak and last week's receipt; the back room has fishing, the regulars, the bar's furniture (drawn beside the laptop's cat only) and the star. The Themes tab buys a café theme by the laptop's rules, worn at once here and there and open in the look picker after (`TinsTest.aThemeIsBoughtOnceAndThenPicked`). The loyalty card and badges are shown from the laptop's synced files, the stamps and pins as the laptop draws them (only the laptop stamps and counts); the counter game is played by hand from Profile, paid by Counter.js's rules (`TinsTest`, `tins-test.mjs`); an achievement reached in the club is announced there (the laptop pays it at its next sync) |
| Launcher signs (sums, conversions, settings by name) | not built | |
| Control centre: the bar's clock, forecast, mug battery, gauges, brew timer, specials board, volume, toggles | built | home's long-press → Control centre (`CentreTest`): the split-flap clock and the next six hours on a slate; the mug opens Coffee level (24 h glass, noted while crema runs; health, cycles, heat, voltage, current, time to full); memory, heat and storage gauges (the processor's load is closed to apps, heat stands for it); 5/25/50-minute brews and Pomodoro with a ticket at the end; what plays with cover, scrub and buttons (notification access); media, ring and alarm volume; torch and vibrate, Android's panels and pages for the rest. No brightness (a new permission) |
| Order tickets: notifications on the spike, stubs, reply, clear | built | control centre → Notifications (`OrderTicketsTest`): slips by app on the brass spike, a tap opens, × or a swipe clears, Clear all; stubs under a perforation, Reply first, a tapped stub tears off; the laptop's popup tickets printing over the screen have no phone twin (Android shows its own). Its own notification access (crema order tickets). No Do not disturb (a new permission) |
| Live cup, charger splash, weather on the glass | built | under the glance, the brew while one runs (a tap opens the centre); plugging in pours the mug on home; rain beads, snow rime, fog haze and storm flashes over the glance, behind their own switch, off by default (`CentreTest`) |
| Sounds | done | Ogg Vorbis of the laptop's WAVs, same length and start (tools/export.js needs ffmpeg; SoundFilesTest); the cat, the club, panels and pages, with one volume and a switch each (Sounds.kt); no meow yet; the laptop's USB, lock and shot sounds are the phone's own |
| House guide | built | home's long-press → More → House guide (`GuideTest` on a device, not yet run for this version): every phone feature in 10 areas with a how-to, English or German as the phone's language, jump to an area or find by word; `GuideTextsTest` (JVM) checks both languages and that every Home settings section, page and hold-menu row is in it |
| Sync with the laptop (E2E) | seen (emu) | the look and skin both ways, the cat's name from the laptop; 555 ms laptop → phone on the live server; a look picked offline outlives a killed app and goes out on the next start; counters add up across devices (sync v2); Home settings → Laptop says where it stands (paired, last sync, changes waiting) and unpairs on a second tap (`SyncStatusTest`, `InteractionTest.syncPageSaysWhereItStandsAndUnpairsOnASecondTap`) |
| Send text and links | seen (emu) | off until turned on, on both sides; text only, 4,000 characters, sent on a tap (share sheet, search "send …", the bar's phone chip); links open on a tap, http and https only; gone from the state once received. Over the live server with throwaway keys: 7 of 7 fresh pairings, two of them shared before the phone's first pull; about 1 to 3 s each way |
| Pairing | seen (emu) | Home settings → Pair: the sheet's own camera reads the laptop's QR (CameraX + ZXing, no Play services); pasting the text still works; a code naming a non-HTTPS server is refused; Back closes it. A real scan is still to be seen on the Pixel |

## Performance (the Pixel, 22 Dec 01:20)

2,286 frames: 2.8 % janky, 50th percentile 7 ms, 99th 89 ms, 63 slow UI-thread frames; 350 MB memory. Known causes: all 56 look faces load at once, icons are drawn to bitmaps on the main thread, and the cat's sandbox starts with home.
