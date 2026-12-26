# Interactions

Every interaction on crema's phone surfaces and what it must do. The `Emulator` column is automated in
`app/src/androidTest/java/dev/crema/launcher/InteractionTest.kt` (test name in the row); `tools/interact.sh` runs it,
then `tools/rehearse.sh`. The `Pixel` column is `tools/pixel-pass.sh`, the shorter real-phone pass through
`tools/pixel.sh`'s guarded input. No phone install ships with a failing row. No user data goes in this file.

pass · FAIL · — not covered yet · n/a not built yet. Last run: 2026-12-22, emulator API 36 and the Pixel 10 Pro.

## Sheets over home (the user's scroll bug: these rows come first)

| Interaction | Expected | Emulator | Pixel |
|---|---|---|---|
| Looks picker: drag up, drag down | list scrolls both ways (scroll offset checked); home and drawer don't move (`looksPickerScrollsWithoutOpeningTheDrawer`) | pass | pass |
| Widget picker: drag up, drag down | list scrolls both ways (`widgetPickerScrolls`) | pass | — |
| Looks picker: back | picker closes (`backClosesLooksPicker`) | pass | pass |
| Looks picker: home gesture | picker closes (`homeGestureClosesLooksPicker`) | pass | — |
| Looks picker: type in the search; tap a star; tap "Surprise me" | only matching looks stay, "No looks match" when there is none; a starred look comes first the next time; another look is put on and the picker closes (`LookPickerTest`) | — | — |
| Looks picker on a phone paired with the laptop: tap a look that is not unlocked there; "Surprise me" | nothing happens, its row says "Unlock it on the laptop"; the surprise is always an unlocked one; open looks come first; the house look and the one being worn are always open; no club synced yet = all open (`LookPickerTest`) | pass |
| Home long-press → Napkin: type, back, open again | the note is kept as it is typed and still there; back or a tap beside it puts it away (`NapkinTest`) | pass | opens with the keyboard; typing not tried |
| Home long-press → Order pad: draw, tap beside it, back, Throw away, Keep | a finger or pen leaves ink; a tap beside it does nothing; back puts it away and the drawing is still there next time (until the launcher restarts); "Throw away" wipes it; "Keep" saves it as a picture in Pictures/Napkins (`PadTest`) | pass | — |
| Home long-press → To-dos: add, tap, tap again, clear, back | a tap marks one done and another takes it back; "Clear the done ones" removes them; the rest, and anything typed but not added, is still there next time (`SpikeTest`) | pass | — |
| Home long-press → House guide: tap an area, type, back | the list jumps to the area; only features with every typed word stay, "Nothing in the guide matches" for none; back puts it away (`GuideTest`) | — | — |
| Pick a look whose wallpaper recolours the system, then open the picker again | the system recreates home; the picker still opens (`pickerWorksAfterAWallpaperRecolour`, run alone with one retry: the harness can hang on the recreate) | pass | — |
| Pick a look with phone colours on (granted), then switch them off | Android's theme setting gets the look's seed and style, other keys kept; off puts the user's value back (`phoneColoursFollowTheLookAndGoBack`, run alone with one retry) | pass | — (needs the user's grant) |
| Pick every look once | the look applies and is saved, no crash (`everyLookPicks`) | pass | — |
| Home long-press → Control centre: tap the mug, back, back | the clock, the gauges, the bar cup, volume and the toggles; the mug opens Coffee level; the first back returns to the centre, the second puts it away (`theControlCentreShowsTheBarAndTheCoffeeLevel`) | — | — |
| Control centre → 5 min; back; tap the live cup; Stop | the cup drains and the time runs; under the glance the live cup shows the brew; its tap opens the centre; Stop ends it and the live cup goes (`aBrewDrainsTheCupAndShowsInTheLiveCup`) | — | — |
| Control centre: drag a volume slider; tap Torch, Vibrate; tap Internet, NFC, Bluetooth | the stream's volume follows; the torch and the ringer switch; Android's panel or page opens over home | — | — |
| Control centre → specials board, music playing: back, play, next; drag the progress | the player follows; the drag scrubs | — | — |
| Control centre → Notifications: tap a stub, Reply, type, Send; × on a slip; swipe a slip; tap a slip | the stub's action runs and it tears off; the reply reaches the app; × and the swipe clear it from the phone; the tap opens it and an auto-cancel one goes (`ticketsOpenTearStubsReplyAndClear`) | — | — |
| Control centre without notification access → Allow notification access | Android's access page for crema notification dots (one access serves the dots and the tickets) (`withoutAccessTheSpikeAsks`: the ask shows) | — | — |

## Home

| Interaction | Expected | Emulator | Pixel |
|---|---|---|---|
| Back on bare home (key or edge swipe) | nothing: home stays, never finished and restarted (`backOnBareHomeKeepsHome`) | pass | pass |
| Swipe left / right | the next page and back (pager offset checked; `pagesSwipeBothWays`) | pass | pass |
| Long-press empty space | home menu at the finger, at most seven rows; More holds the rest | — | — |
| Swipe up anywhere | drawer follows the finger and opens (`drawerOpensScrollsAndClosesFromTheTop`) | pass | — |
| Drawer open; swipe down on its search field | the drawer follows the finger down and closes, as on the Pixel; the tabs and the paused panel take the same pull (`drawerClosesFromItsSearchField`; failed before: the drawer stayed open, only its list took the pull) | pass | — |
| Drawer open; type "clock"; close it on home (swipe down, Back or Home); open it again | the search is empty and the full list shows, as on the Pixel (`drawerSearchIsEmptyAfterAClose`; failed before, seen on the Pixel 2026-12-23: the old text stayed and the next typing added to it, "clockclock"; only leaving home for an app emptied it) | pass | — |
| Drawer open; a quick flick of the list, then a touch on a tile while it still moves (three times); the same tile at rest | the touch only stops the list, as on the Pixel, and nothing opens; at rest the tap opens the app (`aTouchThatStopsAFlingOpensNothing`; failed before: the second flick's stopping touch opened an app). Home's pages and a folder's list take the same rule | pass | — |
| A list widget (the test APK's own, 40 rows) on page 2: drag up, drag down on it; then a swipe up off it | the list scrolls both ways and the drawer and shade stay put, as on the Pixel; off the widget the drawer opens (`WidgetScrollTest`; failed before: the drag on the widget opened the drawer) | pass | — |
| Tap an app on home or a shortcut in its menu; swipe down on home; Home settings → Gestures → Swipe down opens: Search, then swipe down; two fingers down | the app grows out of its icon's bounds (ActivityOptions scale-up from the icon); one finger opens the notification shade by default; with Search picked it opens the drawer and the keyboard comes once it rests; two fingers always open Quick Settings, never search (`OpenMotionTest`) | pass | — |
| Page 1 with an app and a folder; a notification for the app in another profile, for the app, for an app inside the folder | none for the other profile; a dot on the app; a dot on the folder (`dotsFollowTheProfileAndShowOnFolders`, dots set directly; failed before, with dots by package only: the other profile's notification dotted the app); which notifications count is Launcher3's rule (`DotsTest`) | pass | — |
| Imported 7-page layout, folder open, back, home | no crash, no safe mode (`rehearse.sh`) | pass | — |
| A folder on page 1: tap, rename with the keyboard, hold an app → Take out, Back; an app let go on a place's edge; an app let go on another app's middle | it opens; Done keeps the name and hides the keyboard; the app goes onto home and the folder keeps two; Back closes it; the edge moves the app (no folder); the middle makes a folder of the two (`foldersOpenRenameTakeOutAndMerge`) | pass | — |
| A folder's name being typed, then a tap outside; again, then an app lifted and carried past the folder's edge | the keyboard goes both times (at the lift); once the app is past the edge the folder and the wallpaper's blur are gone, as from the drawer (`aFolderTakesItsKeyboardAndBlurWhenItGoes`; failed before: the keyboard stayed with the app lifted out, then, with that fixed, the wallpaper stayed blurred) | pass | — |
| Hold a folder; carry it onto an app's middle; open it and carry an app out onto another app | the folder's menu (Open, Remove from home); the folder takes that place (folders don't nest); the folder fades behind the finger, the two apps make a folder, and the one app left stands alone where the folder was (`foldersCarryAndAppsLeaveThem`) | pass | — |
| An app asks to pin a shortcut; hold a shortcut in an app's menu; tap the pinned one; hold it, Remove from home | crema (as home) shows the look's Add to home screen sheet with the shortcut and Cancel / Add to home; the shortcut lands on the last page with its app's badge, as does one held in the menu; a tap opens it; removed, the system unpins it (`pinnedShortcutsConfirmAndFromTheMenu`, proof q18/shortcuts.webp; the sheet has no drag to place: the system drag reaches home behind the sheet without events) | pass | — |
| Home settings → Layout → Search bar on home; tap the bar; turn it off | off at first, home as it was; on, the look's pill sits under the dock on every page and a tap opens the drawer with its search focused; off, it goes (`theHomeSearchBarIsAnOptionAndOpensTheSearch`) | — | — |
| On page 1, pull right past it; Close; long-press → Today; Back | the left-most page (Today) slides in from the start: greeting, date, the calendar's next week (or a row asking for it), open to-dos, the napkin, today's screen time and recent apps; Close and Back shut it; Home shuts it and goes to page 1; a swipe left still turns to the app pages (`TodayPageTest`) | — | — |
| TalkBack on: an app on page 2 → Actions → Move to page 3, Add to the dock; a folder; double tap a tile | each move lands as a carry there would (its old place a gap); a double tap opens the app or folder, a double tap and hold its menu (`anAppMovesToAnotherPageAndTheDock`) | — | — |
| A folder of 20 apps on page 1: open it, swipe left in it | 16 apps on its first page, 4 × 4, dots under them; the swipe shows the other 4 (`aBigFolderOpensInPages`) | — | — |
| crema in a right-to-left language: swipe right, left, then left past page 1; carry an app to the left edge | the next page comes from the left; back on page 1 a further pull opens Today from the right; the left edge turns to the next page (`rightToLeftTurnsThePagesTheOtherWay`; failed before by reading: the edge turned the wrong way) | — | — |
| Rotation allowed, the phone sideways | the dock shows, the pages turn, the drawer opens (`sidewaysHomeStillWorks`) | — | — |
| A hardware keyboard on home (search bar on): arrows, Tab, Right in the dock, Menu, Back, Shift+F10, Back, Tab, Enter | the arrows bring a ring (accent, an ink edge inside) onto a tile and move it; Tab goes from the pages to the dock, then the search bar, then the pages; Menu and Shift+F10 show the app's menu as a hold does; Enter on the search bar opens the drawer's search (`keysMoveARingOpenAndShowTheMenu`, keys through the instrumentation) | — | Enter on a tile opens the app: by hand |
| Plug the charger in on home | the mug pours full with three drops and the charge, then goes by itself; nothing under it stops taking touches (`pluggingInSplashes`) | — | — |
| Rain, snow, fog, storm in the glance's weather; Home settings → At a glance → Weather on the glass off (the default), then on | off: nothing on the glance; on: beads, rime in the corners, a haze, beads and a flash now and then on the glance; none when clear (`rainAndSnowSitOnTheGlance`) | — | — |

## Pairing

| Interaction | Expected | Emulator | Pixel |
|---|---|---|---|
| Home settings → Pair with the laptop → Pair with the laptop, no camera allowed; Back; allow it, open again; paste a wrong code, a code naming an HTTP server, a good code | the sheet asks for the camera and keeps the paste field; Back closes it; allowed, the viewfinder shows (or, with no camera to open, a note says so); the wrong code and the HTTP one are refused with a line; the good one pairs and the sheet closes (`pairingScansOrTakesAPastedCode`, a dead `.invalid` server: nothing leaves the emulator) | pass | — |
| Paired (a made-up pairing to a dead `.invalid` server, a made-up doc): Home settings → the Laptop row; Pair again, tap it again, Back; the Laptop row again; Unpair this phone; tap it again | the row and the page say "Paired with" the laptop's name from the doc, "Synced 2 min ago" and "Changes waiting to sync"; the first tap on Pair again only asks ("Tap again to pair": the changes waiting would be lost), the second opens the pairing sheet; the first tap only asks ("Tap again to unpair"), the second forgets the pairing, the page says "Not paired" and the phone's copy stays (`syncPageSaysWhereItStandsAndUnpairsOnASecondTap`) | — | — |

## Café club

| Interaction | Expected | Emulator | Pixel |
|---|---|---|---|
| With the laptop's club synced: home's long-press → Café club; Collection, tap a skin; Achievements; Back; then the drawer's search "club" | the club opens on the profile with the synced level, beans (a counter's total), tins and the cat's name; the collection shows the owned skins drawn as cats, by tier; a tap wears the skin (and, paired, sends it to the laptop); Back closes the club; the search row opens it too. Page 1 is unchanged; unsynced, neither entry shows (`clubShowsTheLaptopsAndWearsASkin`, a made-up doc) | pass | — |

## Home's layout (the audit, 2026-12-22: every row failed on the old code first)

| Interaction | Expected | Emulator | Pixel |
|---|---|---|---|
| On an app page: New folder, rename, Remove from home inside a folder, Take out of folder, Remove from home | each acts on that page, in that place; page 1 is never touched (`anAppPagesMenusActOnThatPage`; failed before: New folder put a folder on page 1) | pass | — |
| An app from the drawer onto page 1 while it is also on page 2; then moved along page 1 | page 2 keeps its copy both times (`carryingOneCopyLeavesTheOthers`; failed before: page 2's copy became a gap) | pass | — |
| Home recreated 3 times (each look's colours and wallpaper do), then GC | no destroyed home stays alive (`aRecreatedHomeIsLetGo`; failed before: 3 held, by Icons' PackageManager, LauncherApps' callback and the looks' lazy fonts) | pass | — |
| An app away (disabled) and back while home is up | its glyph file is written again (`glyphsAreKeptOnDisk`; failed before: 112 of 113 files, memory still held it) | pass | — |
| The same app on two app pages; the second copy moved along its page | the copy under the finger moves; the other page keeps its own (`aCarryTakesTheCopyUnderTheFinger`; failed before: the first copy became a gap, the moved page held two) | pass | — |
| An app let go on a pinned shortcut's middle | it moves to that place; no folder is made of a shortcut (`anAppLetGoOnAShortcutMovesThere`; failed before: a folder held the shortcut) | pass | — |
| A dock app away (disabled), then a drop along the dock; an app in a folder away and back | the away app keeps its dock entry; the one in the folder is not added again (`anAppAwayKeepsItsPlace`; failed before: the dock lost it) | pass | — |
| A page that holds only a widget, then the page before it emptied | the widget's page stays; the empty page goes and the widget's page follows (`aPageWithOnlyAWidgetStays`; failed before, with every other fix in: the widget's page went) | pass | — |
| A new app with the last page full (4 × 6) | it starts a new page (`aFullLastPageStartsANewOne`; failed before: a 25th app on the page) | pass | — |
| Another app changes while one is carried | the carry goes on and ends with the finger (`aCarryOutlivesAnAppChange`; failed before: stuck, Remove still up) | pass | — |
| Carry an app over a half-full page 2; let go between two free places, at a free dot further down, over the page selector; on page 1 over the glance | faint dots show the free places (only while carrying), the place it would land in wears a soft outline in the accent; it lands on the lit place, exactly there after a relaunch, and over the selector or glance on the nearest place; nothing moves when the carry starts; the outline is round the plate the app lands as, on an app page, page 1 and the dock (an empty dock slot lights the one the app takes), and the carried plate keeps the touched point under the finger however far the first move goes (`DotGridTest`; failed before: no free places, a drop on nothing stayed put; the outline 37 px right of the plate; the plate 300 px off after one long first move) | pass | — |
| On a full page, carry an app toward the end (index 18 to 23, 0 to 23) and back (23 to 18) | the apps between close up toward the place it left, it lands on the lit place, and every app stays on the page (`aMoveOnAFullPageKeepsEveryAppOnIt`, `GridTest`; failed before: the last app went to a new page and the old place stayed a gap) | pass | — |
| Android takes the touch away mid-carry (a cancel), over a free place on an app page and over the dock from page 1 | nothing moves and nothing stays lifted (`aCancelledCarryPutsEverythingBack`, real events through the window; failed before: the app landed where the finger was, as a drop) | pass | — |
| Swipe to app page 2, then 3, on a still the glass is judged on | each page wears the glass judged on the still under it once it rests, never the phone mode's (`anAppPageJudgesItsGlassOnceItRests`; failed before: a page that came to rest while the pager still counted as scrolling stayed unjudged) | pass | — |
| An app's menu → Uninstall (a fake app), Cancel | the system's uninstall dialog shows; Cancel keeps the app (`uninstallShowsTheSystemsDialog`; failed before: no dialog, REQUEST_DELETE_PACKAGES missing) | pass | — |
| The weather's server takes the connection and never answers | the fetch gives up after its timeout and the clock keeps ticking (JVM `GlanceTest.aSilentServerTimesOut`; failed before: waited for good) | pass | — |
| The day's first look at home (the day starts at five) | the morning menu in the middle for eight seconds (greeting, time, date, weather, battery), not again that day (`MorningTest`) | pass | — |
| Tap the glance's date, or its alarm line | the calendar on today; the clock app's own page for the alarm (`theGlanceOpensWhatItShows`) | pass | — |
| Tap the glance's clock | the clock app opens (`GlanceLinesTest.theClockOpensTheClockApp`) | pass | pass |
| Tap the glance's weather, or its event | the Pixel's weather app (a web search without one); the event in the calendar | — | — |
| Hold on a line of the glance | home's menu, as anywhere on the wallpaper (`theGlanceOpensWhatItShows`) | pass | — |
| Switch a line of the glance off in Home settings, "At a glance" | the line leaves home at once and comes back with the switch; a line that is off is not looked up and asks for no access (`GlanceLinesTest.aLineSwitchedOffLeavesTheGlance`) | passes (2026-12-23) | — |
| Leave the flashlight on, then tap its line in the glance | "Flashlight on" stands there while it is lit; the tap turns it off and the line goes (`GlanceLinesTest.aFlashlightLeftOnShowsAndATapTurnsItOff`) | pass | — |
| Start a timer in the clock app (crema has notification access) | "Timer until" and the time it rings; no line while it is paused; a tap opens the clock app (`GlanceLinesTest.aRunningTimerShowsWhenItRings`: the line and its time) | pass | — |
| A weather warning is out for here, or the air is bad | "Warning: heavy rain from 23:00", "Air: poor"; nothing on a clear day; a tap opens the weather (JVM `GlanceTest.theWorstWarningIsNamed`, `onlyBadAirIsNamed`) | — | — |
| Music plays (crema has notification access) | "Playing", the title and the artist, with steam rising beside it; gone when it pauses; a tap opens the player (`GlanceLinesTest.whatPlaysShowsUntilItStops`) | pass | — |
| A contact's birthday is today or tomorrow (crema may read contacts) | the name and the day; a tap opens the contact (JVM `GlanceTest.aBirthdayIsNamedTheDayBeforeAndOnTheDay`; `GlanceLinesTest.aBirthdayTodayIsNamed`) | pass | — |
| Type "emoji cat" in the drawer's search, tap a row | emoji by name; the tap copies it (`AnswerTest.emojiAreFoundByNameAndCopied`) | pass | — |
| Type "@" and a word in the drawer's search (notification access given) | the waiting notifications with every typed word, newest first; a tap opens one, or copies its text if it opens nothing (JVM `TicketsTest`) | — | — |
| Type "wallpaper" in the drawer's search, tap crema's row | the drawer closes and the wallpaper sheet opens (`AnswerTest.theSearchOpensTheWallpapers`) | pass | — |

## Blur

| Interaction | Expected | Emulator | Pixel |
|---|---|---|---|
| Open the widgets, the looks, the drawer; Back from each; an app opened from the drawer, then Home | the wallpaper blurs behind each (SurfaceFlinger: a blur radius on home's layer) and is sharp again after, behind the app and back on home; with blur off (battery saver) the veil stays nearly opaque (`theWallpaperBlursBehindThePickersAndTheDrawer`, reading `dumpsys SurfaceFlinger`; failed before: no blur at all, home's window being opaque) | pass | no blur, 12:5x, release build before this fix |

## The cat's place

| Interaction | Expected | Emulator | Pixel |
|---|---|---|---|
| Home's long-press → The cat's place; Treat; hold the floor and move; tap the post, the basket, the lamp; Close; the drawer's search "cat"; Back | the room opens with the cat on its rug and the window's sky; the treat drops and the cat runs to it and eats it; a red dot follows the finger and the cat runs to it, faces it wide-eyed and pounces onto it; a treat the laser interrupted is eaten after; it scratches the post (marks), looks in the basket, the lamp toggles; Close and Back zoom it shut; the search row opens it with the keyboard put away (`catsPlaceOpensPlaysAndCloses`, shots place, place-toss, place-treat, place-laser, place-after, place-scratch on a held clock) | pass | — |
| The cat's place on a holiday (the laptop's dates; the birthday once paired) | its garland hangs over the window and sways, still with Less motion; a plain day has none (`GarlandTest`) | — | — |
| The cat's place with no answering JS sandbox: after an earlier visit, and on a first start with nothing kept | the cat lies asleep on its rug, from its kept look or the baked house cat (`assets/cat-default.json`); its treat sign keeps its icon (`catsPlaceKeepsItsCatWithoutTheSandbox`; failed before: the room was empty, then crashed) | pass | no cat in the release build, 12:53 (likely a call that never answered; unproven) |
| The sandbox's process gone under a live cat (the system reclaims it) | home carries on; the cat on screen wakes again by itself on a new sandbox, without leaving the room (`homeOutlivesTheCatsSandbox`; failed before: "isolate closed" crashed home; a killed sandbox process crashed it on the emulator) | pass | — |
| A sandbox call that never answers; the sandbox's process frozen (SIGSTOP, by hand on the emulator) | after 8 s the call is dropped and logged (`crema-cat`: the function and the wait), the cat sleeps, a new sandbox comes up (backing off 1 s to 60 s while it can't) and the cat wakes (`aStuckSandboxCallLetsTheCatWakeAgain`; failed before: the cat never woke; a frozen sandbox froze home into "crema isn't responding", now home stays live) | pass | — |

## Widgets

| Interaction | Expected | Emulator | Pixel |
|---|---|---|---|
| Hold a widget, drag the right handle 1.2 cells, then the bottom one | the frame and four handles show; the widget is a cell wider, then a row taller, snapped (`widgetHoldFramesItAndHandlesResizeByCells`; proof q18/widget-resize.webp) | pass | — |
| Back while a widget is framed | the frame goes (`backLeavesTheWidgetFrame`) | pass | — |
| Hold a widget and carry it onto Remove | it leaves home and its id is freed (`widgetCarriedToRemoveLeavesHome`) | pass | — |
| Hold a widget, carry it to the right edge and hold, let go on the next page | the page turns once; the widget is on the next app page (`aWidgetCarriedToThePageEdgeMovesToTheNextPage`) | — | — |
| Hold a widget that can be set up again → Widget settings; back | its own setup opens; back comes home with the widget kept; a widget without setup has no chip (`widgetSettingsChipOpensItsSetup`, `aWidgetWithoutSetupHasNoSettingsChip`) | — | — |
| TalkBack on: a widget → Actions → Wider, Narrower, Taller, Shorter, Move to page N, Remove | a cell at a time within the widget's own limits, as the frame's handles; to the end of that page's widgets; Remove with Undo (`aWidgetMovesAndGrows`) | — | — |
| Long-press → Widgets, nothing searched; then type "clock" | Suggested leads the list (crema's own and the dock apps' widgets, two an app, six in all), then All widgets; a search shows only matches (`suggestedWidgetsLeadThePicker`, `WidgetSuggestTest`) | — | — |

## Home settings

| Interaction | Expected | Emulator | Pixel |
|---|---|---|---|
| Long-press home → Home settings, pick a 5-across grid, back | the grid setting saves; back closes the sheet (`settingsSetsTheGridAndBackCloses`; proof q18/settings.webp) | pass | — |
| Hidden apps: hide one, scroll the list, open the drawer | the app is gone from the drawer; the list scrolls (`aHiddenAppLeavesTheDrawerAndComesBack`) | pass | — |
| Allow home screen rotation on, then off | home may turn with the phone, then stands upright again (`rotationSwitchFreesHome`) | pass | — |
| Phone colours switch (granted) | moved here from the looks picker; see the colours row above | pass | — |
| Home settings → Reset layout: Cancel, then Reset | Cancel keeps the layout; Reset asks first, then page 1 is bare and the pages are made again from the apps (`resetLayoutAsksFirst`) | — | — |
| Home settings → Long names: 2, then 1 | a name too long for its tile takes two lines, then one ending in "…" again (`aLongNameTakesTwoLinesWhenAsked`) | — | — |
| Settings → Apps → crema → Language → Deutsch; long-press home; Home settings | the menu and Home settings' headers and main rows in German (Hintergrund, Startbildschirm-Einstellungen, App-Raster); texts not yet in words.xml stay English (`homeSpeaksGerman`) | — | — |
| Home settings → Look → High contrast on, off; the phone's high-contrast text on with crema's switch untouched | on: the ink full on every ground, the glass opaque, names on the wallpaper on a plate, at once; off: the look as it was; the switch is kept; untouched it follows the phone's (`theSwitchTurnsItOnAndOff`, `followsThePhoneUntilTouched`) | — | the look itself: by eye |

## Dock

| Interaction | Expected | Emulator | Pixel |
|---|---|---|---|
| Page 1 with two curated apps, then five; a full dock of stock apps | a short row's glass fits its apps and sits centred; a full row fills the width; the dock holds five (`pageOneShortAndFullRows`) | pass | — |
| Carry a dock app along the dock; a drawer app to an empty place; a dock app to Remove; a drawer app onto a full dock | it moves along; the empty place (outlined while carrying) takes it; Remove takes it off the dock; on a full dock the place's app goes to the last app page, never off home; the search keyboard goes when an app is lifted out of the drawer (`dockEditsAsThePixels`; the very first run straight after an emulator boot can miss a hold while the phone is still busy starting; the suite runs it warm and it passes) | pass | — |
| A dock with free places, Settings just used (usage access), Suggested apps in the dock on; hold the ringed suggestion → Don't suggest this app; Suggested apps in the dock off | the latest used apps fill the free places, ringed, a tap opens one, a hold carries it in like a drawer app; left out, it goes from the dock at once; off, the places stay empty (`theDocksFreePlacesSuggestAndOneCanBeLeftOut`) | — | — |

## Haptics

| Interaction | Expected | Emulator | Pixel |
|---|---|---|---|
| A switch on and off, a scroller letter, a tab fling, a hold, the Remove zone reached, a drop | each answers with its own feel: ToggleOn/Off, SegmentFrequentTick, SegmentTick, LongPress, GestureThresholdActivate, Confirm (Reject for a drop on nothing); widget resize steps and edge page flips tick too (`hapticsMarkEachGesture`, through Haptics.heard; the phone's touch-feedback setting still rules) | pass | — |
| Hold an icon; drop it; carry it to the page edge; open a folder; pull the drawer up past its open point | one feel each, once: LongPress, Confirm, one SegmentTick at the edge, ContextClick for the folder, GestureThresholdActivate as the drawer passes its open point (not again while it stays past, and again after pulling back below) (`HapticsTest`, `DrawerMotionTest`) | pass | — |
| Home settings → Gestures → Double tap to sleep: off by default; turned on without crema's accessibility service; with it on | off: a double tap on empty home leaves the screen on; on without the service: the system's accessibility page opens and Home settings says it needs the service; with it: a double tap on empty home locks the phone (`SleepTest`) | pass | — |

## Drawer

| Interaction | Expected | Emulator | Pixel |
|---|---|---|---|
| Fling the grid up / down | grid scrolls (`drawerOpensScrollsAndClosesFromTheTop`) | pass | — |
| Drag down from the top of the grid | drawer closes (same test) | pass | — |
| Back | drawer closes (`backClosesDrawer`) | pass | — |
| Type "wifi" | the Wi-Fi Settings page, "Search the web", and a row asking for contacts, in that order, each with its mark; under the web's row "Search apps" with the store's glyph, where the phone has a store; nothing is read before the user allows it (`drawerSearchFindsSettingsPagesAndTheWeb`) | — | — |
| Type, then the keyboard's search key | the top app opens (`searchKeyOpensTheTopApp`) | pass | — |
| Type "espresso" in the house look, a café look (Matcha) and a world look | the web's row leads with the house's own magnifier-and-globe in the house and its seven café looks, the drawn globe in a world (`HouseSearchTest`); the cat's place's Treat sign is then the house's fish, a lollipop keeping its own | — | — |
| The search's keyboard up, then each way out: swipe down, Home, the Home gesture, Back, an app opened from a result, the search key; then open the drawer again | the keyboard goes as the close starts, every time; back on home after an app the drawer is shut and its search empty, as the Pixel's; the drawer opens and types as before (`theKeyboardLeavesWithTheDrawer`, `dumpsys input_method` mInputShown; failed before: the keyboard stayed after a swipe down, and after an app opened from a result) | pass | — |
| Open the drawer: hold mid-swipe; let it rest open; put the keyboard away; pull it shut; a half swipe that falls back; open again; Back | no keyboard while the finger holds or the drawer settles; the search takes focus and the keyboard comes once the drawer rests fully open; put away it stays away for that opening (a scroll first also keeps it away); none after the half swipe; the next opening brings it again; one Back closes the drawer and the keyboard together (`theKeyboardComesWhenTheDrawerIsOpen`, `backClosesDrawer`, with show_ime_with_hard_keyboard 1; failed before: no keyboard at rest open; then one Back only took the keyboard) | pass | keyboard vs last drawer frame: by construction (shown after the open spring ends); perfetto on the Pixel in the backlog |
| Home settings → App drawer → Keyboard with the drawer off; open the drawer; tap its search; Back; then Swipe down opens: Search | the drawer opens with no keyboard; a tap on the search brings it; Back closes both; the swipe down to search still brings it (it asks for the search) (`theKeyboardComesWhenTheDrawerIsOpen`, last part; `searchChoiceOpensTheDrawerWithItsSearchFocused`, last part) | — | — |
| Home settings → Look → Less motion on, then off | panels snap into place and the cat's idle moves rest; settings stay open across the switch; off brings the motion back (`CalmTest`) | pass | — |
| Home settings → Look → Another look at night, then the phone turns dark and light | each side wears the look picked in it; the change stays on the phone, the laptop keeps its own (`DayLookTest`) | pass | — |
| Home settings → Sounds: drag the volume and let go; The cat, The club, Panels and pages on and off | a chirp samples the new volume; a group that is off stays silent; panels and pages start off; all quiet on silent, vibrate or Do not disturb (`SoundsTest`) | pass | — |
| With usage access, use an app, then open the drawer; Home settings → App drawer → Suggested apps off; open it again | a row of the latest used apps (up to 5, crema left out) sits above the list, a line under it; with the switch off, or without usage access, or while searching or on Work, there is no row (`theSuggestedRowShowsTheLatestUsed`) | — | — |
| Type in the drawer search, then home stops with nothing opened (screen off); search again and open the top app with the search key; back home, open the drawer; tap the chip; empty the search, tap Clear | the half-typed text is not kept; the search that opened an app shows as a chip under the field (five at most, newest first); a tap types it again; Clear takes every chip away (`recentSearchesComeBackAndClear`) | — | — |
| Search the drawer with a typo: "whta", "spotfy", "calandar" | the app still shows, after every app that matches exactly; under 4 letters no typo is guessed; so Enter opens such an app where it used to search the web (a 4-letter web search that resembles an app name), the app shown as the top result first (`SearchRankTest`, unit) | — | — |
| Type a category's word in the drawer search: "games", "music", "photos" | the apps of that category show (Android's category as each app declares it), after every app whose name matches ; with only category hits the search key still searches the web (`aCategoryWordFindsItsApps`, with tools/fakeapps.sh's Tiber Arcade, a game; `CategoryTest`, unit) | — | — |
| Home settings → Apps → Screen time (with usage access; without it the row asks for it) | the row says today's total; the page shows it large, the last seven days as cups (today in the accent), then today's apps longest first; home itself doesn't count (`screenTimeListsTodaysApps`; `ScreenTimeTest`, unit) | — | — |
| Wallpaper → Wallpaper follows the day (off unless turned on) | a wash over the wallpaper on home: rose at dawn, none by day, amber at dusk, a deep roast at night, by Berlin's sunrise and sunset; the dock's glass is judged on the washed ground, so a middling still turns to dark glass at night; someone else's wallpaper keeps the look's own glass (`dayWashTurnsTheGlassAtNight`; `DayWashTest`, unit) | — | — |
| Home settings → Apps → Uninstall apps | the user's own apps (not crema, not the system's), newest first, each with its install date, and its size once usage access is given (asked only from the sizes row); Uninstall is off at 0; ticked apps go to Android one dialog at a time, a cancelled one stays ticked; an uninstalled app leaves page 1, its folder (one left stands alone), the dock and the app pages (`uninstallAppsAsksOneAtATime`; `FolderTest.purgeGone`, unit) | — | — |
| Home settings → Screen → Night light (only where the phone has the page) | Android's own Night Light page opens, with its warmth and schedule; crema writes nothing; Back returns to Home settings. The laptop runs its own 21:00–07:00 warm screen, the phone Android's (`nightLightOpensAndroidsPage`) | — | — |
| An app has a shortcut "Brew log"; type "brew lo" in the drawer search; tap it | a Shortcuts group under the apps lists it with its icon and its app's name; a tap opens it; a hidden app's shortcuts stay out, as do a paused work profile's (its apps leave the drawer) (`aShortcutShowsInTheSearch`, the hidden part too; crema is home for it, as only the home app may read shortcuts) | — | — |
| Contacts allowed; a contact with a number; type their name in the drawer search; tap Call | the contact's row ends in Call and Message buttons (none without a number), which TalkBack reads as "Call <name>" and "Message <name>"; Call opens the dialer with the number typed, nothing is called; Message opens a new message to them (`aContactHasCallAndMessage`, alone and last in interact.sh, which revokes contacts after it) | — | — |
| Open the drawer; look at the search field; type a letter | a microphone and a lens, 44 dp buttons, sit at the field's end while it is empty (the field keeps its height) (each only where an installed app does voice search or Lens; TalkBack: "Voice search", "Search with Lens"); typing puts them away. A tap opens that app (by hand on the phone) (`voiceAndLensSitInTheEmptySearch`) | — | — |
| Calendar allowed; an event "Cupping with Zelda" in two days; type "cupping" in the drawer search; tap it | a Calendar group lists it with its day and time (an all-day one with its day only); a tap opens it in the calendar app; without calendar access no group (`anEventShowsInTheSearch`, alone and last; interact.sh revokes the calendar before and after) | — | — |
| Hold the right edge on M, slide to S, let go | the list jumps to M with a letter bubble beside the finger and the M apps tinted, then to S (the first S app on screen, the first app gone); the bubble leaves, the drawer stays open (`fastScrollerJumpsByLetter`, with ~80 fake apps from tools/fakeapps.sh so the drawer is several screens long; no scroller when the list fits) | pass | — |
| Open the drawer after a restart | every glyph comes from disk, none made again (`glyphsAreKeptOnDisk`; a cold start on the emulator made 0) | pass | — |
| Fling left / right between Personal and Work; pause, unpause; hold a tile, drag it sideways | a fling switches tabs (the pill rides the swipe); Work lists only the work apps, each with a briefcase; "Pause work apps" pauses the profile (the system's quiet mode) and the tab says so; "Unpause" wakes it; a hold, then a sideways drag, carries the tile instead of switching tabs (`workTabShowsWorkAppsAndPauses`; interact.sh makes the profile; crema is home for this row only, as pausing is a home app's to ask) | pass | — |

## Looks

| Interaction | Expected | Emulator | Pixel |
|---|---|---|---|
| Every look (52), latte and espresso: page 1, a folder open, an app page, the drawer, Home settings, widgets, the looks | each in its own palette, fonts and wallpaper; each glass panel dark or light by the scene under it; the drawer and pickers see-through to the look's wallpaper; an open folder darkens and blurs home; names on the wallpaper white over a shadow; wide fonts step down before cutting a name (`tools/look-sheets.sh [espresso]`, proof q18/looks-01..04.webp and looks-espresso-01..04.webp; palettes all pass 7 / 4.5 / 3 : 1 for ink / inkSoft / inkFaint) | pass | — |

## Still to automate

The build that ships (release, shrunk by R8) runs the crash rehearsal (`tools/rehearse.sh <apk>`: pages, folder, drawer, looks, the cat's place), not this suite: the suite's APK needs a debuggable build, and keep rules for it would change what ships.

Scrolling a long folder, drag and drop (to another page, edge flip, new page), a widget carried to another page, a contact result
(needs the permission dialog), a real QR scan (the headless emulator's camera shows black; the decode is `QrTest`), the cat, rotation. The cat's place and the café club have their own rows below.
| Home key with Home settings, the club or the cat's place open; back from an app opened on page 3; a look switch (recreate) | each sheet closes; home stays on page 3; a recreate is no press (`HomeKeyTest`; group B 12) | pass | — |
| Opening a disabled app, a disabled pinned shortcut, a widget whose setup isn't exported | a short note, no crash, no SafeHome (`HomeKeyTest`; group B 13) | pass | — |
| A docked app goes away (disabled) and comes back; a pin confirmed while home is down | it keeps its dock slot (full dock: to the pages); the pin survives the next sync (`HomeKeyTest`, `WorkTest`; group B 16, 17) | pass | — |
| Clock and calendar tiles; an install session's progress | the clock's hands show the time and tick only while home shows; the calendar shows today; the ring fills and clears (`LiveIconsTest`, `LiveFaceTest`) | pass | — |
| Home settings → Icons: size, shape, names off and on; grid 2–5 across | tiles, folders and the dock follow; the defaults draw as before; apps flow on through the pages (`BadgesTest`, `GridTest`) | pass | — |
| Home's long-press → Wallpaper: own photo set, then a look picked; pages swiped | the photo stays (the look picker says so); the wallpaper's offset follows the page (`WallpaperTest`) | pass | — |
| Home settings → Backup: back up, change pins, dock and pages, restore; a bad file | the layout comes back, with the looks picker's stars ("favourite looks"); a wrong or oversized file is refused, unknown keys ignored, what came back is named (`LayoutBackupTest`, `LayoutFileTest`) | pass | — |
| Restore a file whose widgets belong to another phone | the widgets on home stay; the message doesn't claim widgets and says how many couldn't come back (`foreignWidgetsLeaveTheOnesOnHome`; failed before: every widget on home was deleted and it said "Restored widgets") | pass | — |
| Wallpaper → own photo that can't be decoded (or runs out of memory) | no crash; the row says "Couldn't open that photo" (`anUnreadablePhotoIsNoCrash`; before: nothing happened, no word) | pass | — |
| Home settings → Sort apps: A–Z, New (newest install first), Used without usage access | the drawer reorders and starts at its top; Used without access stays A–Z; apps installed since the last opening wear a dot that the next opening clears; an app's menu says when it was installed, and its size only with access (`DrawerSortTest`, `OrdersTest`; failed first: after a re-sort the list kept following the old first app) | pass | — |
| Home settings → Sort apps → Kind | a named shelf per kind of app, A–Z on each, "Other" last (`DrawerSortTest.byKindPutsAShelfPerKind`, `OrdersTest`) | — | — |
| Hold an app in the drawer → Keep on the shelf / Take off the shelf | up to five apps stay on a shelf above the list, in the order they were put there; a sixth is refused with a note; hidden, uninstalled and work apps never show there; gone while searching; a layout backup keeps it (`DrawerSortTest.theShelfKeepsUpToFiveApps`, `LayoutBackupTest`) | — | — |
| Looks → "House colours from the wallpaper" | the house look takes the wallpaper's hue; every text pair stays at 4.5:1 in latte and espresso; off by default (`YouTest`) | pass (JVM) | — |
| Home starts with an empty or broken app-pages value (a fresh process) | home comes up with its pages made again from the apps, no crash (`anEmptyPagesValueIsNoCrash`; failed before: JSONException "End of input at character 0" in Home(), seen when WidgetScrollTest ran after a test left "" behind) | pass | — |
| Drawer search: a sum, a conversion or a time; Enter | the answer is on top and Enter copies it (`AnswerTest`, `SumsTest`) | pass | — |
| Café club → tins: order, open, the haul | the tins are paid for and arrive; the reveal plays and the haul is listed (`TinsTest`) | pass | — |
| Café club → Achievements | every row has its medal, blank with a lock until the laptop has granted it (`theMedalsAreShown`) | pass | — |
| Café club → Collection: the odds on every skin | no empty or broken number, and every tier has its seal (`everySkinHasOddsAndEveryTierAPicture`) | pass | — |
| Café club → tins → Trade-in: trade five spares, trade in all, sell the duplicates (second press) | the spares go once and the new skin is shown; a first press or a double tap sells nothing (`sparesAreTradedRoastedAndSold`) | pass | — |
| Café club → back room: cast, reel in, buy, put out and away, start over | one cast an hour, the bite must be caught in 1.5 s; furniture is paid once and stands beside the laptop's cat; starting over needs a second press and level 30 (`TinsTest`) | pass | — |
| Café club: an achievement is reached while the club is open | a card at the bottom names it and what it pays once the laptop has synced, for five seconds and not over an open tin, a skin's card or the keyboard; a tap opens Achievements; the tabs stay free (`theBackRoomFishesAndFurnishes`, tap by hand only) | pass | — |
| Collection: hold a skin → its card → Roast; Roast all (second press) | ten spares become beans, the card says how many (`sparesAreTradedRoastedAndSold`; Roast all by the rules' own check, `tools/tins-test.mjs`) | pass | — |
| Collection → To find: a missing skin → Wish; Clear wishlist (second press) | the wish is saved and cleared, three at most (`aSkinIsWishedForAndTheListCleared`) | pass | — |
| Café club → Gear: Buy (second press), a colour, Take off, Wear | the beans go once, the home cat and the laptop's wear it (`anAccessoryIsBoughtDyedAndTakenOff`) | pass | — |
| Collection: hold the worn skin → Wear it shiny / plain, once its shiny is won | the switch is saved for both devices (`aWonShinyIsWornAndPutAway`) | pass | — |
| Café club → Quests | today's order and the week's three with their progress; the laptop counts and pays them (`theWeeksQuestsAreShown`) | pass | — |
| Café club → Sets | nearest to finished first, or the complete ones; a complete set's trick goes on and off for the laptop's cat (`theSetsAreShown`) | pass | — |
| Café club → Tins → tin diary | the last twelve months as bars, read out as month and number (`theTinDiaryIsShown`) | pass | — |
| Café club → Post | the courier's letters, newest first, and the cat's gifts with what they add up to; reading only (`thePostIsShown`) | pass | — |
| Café club → Profile → bean jar, name, days | beans go in and come back out once, the cat's name and the birthday are saved for the laptop too, the streak and last week's receipt are shown (`theProfileKeepsBeansNamesAndDays`) | pass | — |
| crema's widgets, light and dark, in seven looks | each draws in the look's colours and corners (`CremaWidgetsTest`; read by eye) | pass | — |
| The café screensaver, portrait and landscape (started with `cmd dreams start-dreaming`) | the sleeping cat, the time and the date, no crash (seen in the house look only) | pass | — |
| Carry an app, a widget, a folder's app onto Remove; Undo on the bar; or wait | it leaves home and "Item removed · Undo" shows for about 5 s; Undo brings pins, pages, dock and widgets back exactly (a widget with its same id); without Undo the removal stands and a widget's id is let go (`UndoTest`) | pass | — |
| Carry an app the user installed onto Uninstall; Cancel | the system's uninstall dialog; Cancel leaves home as it was; system apps show no Uninstall (`UndoTest`) | pass | — |
| While carrying: Remove and Uninstall at the top | home steps down toward the dock by just their strip, so they cover no row; a drop on the top row lands there; Remove still removes; let go, home springs back (`theTargetsLeaveTheTopRowFree`; failed before: Remove lay over the top row's first place, and a drop there landed in the cell under it) | pass | — |
| Home settings: tap a switch row's words (Add new apps to home; At a glance → Weather) | the row switches, with the switch's haptic, and reads as one switch; every switch row in Home settings is the same row (`aSwitchRowSwitchesFromItsWords`; failed before: only the switch itself took the tap) | pass | pass (Pixel, 2026-12-23) |
| Widget picker: search; hold a widget and carry it onto an app page; an app asks to pin a widget | the list filters by widget or app name, "No widgets match" for none; the picker fades while carrying, the widget lands on that page (a drop on another widget goes before it); a pin request shows crema's confirm sheet (`WidgetPickerTest`; failed before: a widget without a setup screen never reached home, a dangling else) | pass | pin request: emulator has no requesting app; phone backlog |
| A widget from the picker let go over the page selector, over the dock, or in the same instant as the lift (the search's keyboard still going away) | it lands on the app page in view, never nowhere; Remove still takes it when the finger is on it; page 1 holds none, as before (`aWidgetLetGoOffThePageLandsOnThePageInView` at 480 and 548 dpi; failed before: "over the selector: dropped nowhere") | pass | — |
| Carry one app, tap others with a second finger, let go on a page, an app, Remove | a count shows on the carried app and plates behind it; they fill places in the order tapped, join one folder, or all leave home (`MultiCarryTest`; failed before: inside home's shrunk layer the finger drifted from the tile, so a drop missed its target) | pass | — |
| Home settings → App pages: move a page up/down, add one, delete one; Lock home screen layout; Add new apps to home off | pages reorder, an added page stays while empty, a page with apps asks before it goes, its widgets go with it; page 1 never changes; locked, nothing lifts but the menu opens; off, a new install stays in the drawer (on by default, as the Pixel) (`PagesTest`, `AddedPageTest`) | pass | — |
| A folder of four open; Gmail (second) carried onto YouTube (fourth) inside it and let go | the folder stays open while the app is over it; Gmail takes the fourth place, the others shifting along (`anAppMovesInsideItsFolder`; before: the folder hid at the lift and the drop landed behind it on home) | pass | — |
| A widget already on an app page, carried and let go over the dock (no page or widget under the finger) | it stays where it was, first on its page; only a new widget from the picker falls back to the page in view (`aPlacedWidgetLetGoOffThePageStaysPut`; before: it went to the end of the page in view) | pass | — |
| An app left out of the suggested row, then Home settings → Suggest all apps again | the row shows only while something is left out ("1 left out of the suggested row"); its tap brings every app back and the row goes; a layout backup keeps the list (`aSuggestedAppCanBeLeftOut`, `LayoutFileTest.aGoodFileComesBackWhole`) | pass | — |
