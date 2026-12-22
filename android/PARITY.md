# crema for Android: parity with the Pixel Launcher

What the stock Pixel Launcher (Android 16, Pixel 10 Pro) does, and whether crema's launcher can do the same.

- **✓**: crema does it, the same way or better.
- **~**: crema does it with a public API that gives less than Google's own launcher gets.
- **system-only**: Android keeps it for the launcher built into the system image (Google's own, signed with the platform key). No app from outside can have it. crema doesn't fake these; it says so.

The status column is the plan. Each row gets its proof (an emulator shot or a test) as it's built.

## Home screen

| Feature | Status | How, or why not |
|---|---|---|
| Home grid of apps (rows × columns, user-sized) | ✓ | Compose grid; 4×5 to 6×7, chosen in settings |
| Multiple home pages, swipe between them | ✓ | HorizontalPager |
| Dock (hotseat) of 5 apps | ✓ | Fixed row above the gesture bar |
| Folders: create by dropping one app on another, rename, reorder | ✓ | Own folder model, stored locally and synced |
| Drag and drop of apps between pages, dock and folders | ✓ | Long-press drag with Compose pointer input |
| Widgets: add, place, resize | ✓ | AppWidgetHost + AppWidgetManager.bindAppWidgetIdIfAllowed (the user confirms once per provider) |
| Widget picker with previews | ✓ | Provider list with previewImage/previewLayout |
| At a Glance card (date, weather, next event) | ✓ / ~ | crema's own glance: date, weather from Open-Meteo (the same source as the laptop's bar) and the next calendar event via CalendarContract (calendar permission). Google's card also shows Pixel-only items (flight status, doorbell, earthquake alerts); those come from Android System Intelligence, which only the system launcher can show |
| Google search bar on home | ~ | crema's search bar opens crema's search; a tap on the G mark opens the Google app if installed (no Play-services API needed) |
| Wallpaper; live wallpapers | ✓ | Each look sets its own wallpaper (the laptop's, graded as the laptop grades it) behind home and lock; crema's own live wallpaper (LiveWall) plays the look's loop or drifts its still, paused when unseen, on battery saver and under 20 % (emulator: 13.6 % CPU playing, 0.6 % paused) |
| Material You colours from the wallpaper | ✓ | dynamicColorScheme (Android 12+) for the house look; the 44 worlds use their own palettes, as on the laptop |
| Themed (monochrome) icons | ✓ | Every look dresses its apps: the adaptive icon's monochrome glyph in the look's ink on a plate in the look's shape, or the app's own icon on that plate where it has none (brand drawings from Brands.js: later) |
| Icon shape | ~ | crema can mask icons in its own shapes; the system-wide shape setting is Pixel Launcher's own |
| Notification dots / counts | ✓ | NotificationListenerService (the user grants notification access once) |
| App shortcuts on long-press (static, dynamic, pinned) | ✓ | LauncherApps.getShortcuts; this needs crema to be the default home app, which it is once chosen |
| Pin shortcuts and widgets from other apps ("Add to home screen") | ✓ | ACTION_CONFIRM_PIN_SHORTCUT / APPWIDGET handled by the default launcher |
| Swipe down on home for the notification shade | ~ | Opens the shade through StatusBarManager's expand call, a hidden API; crema uses the accessibility global action when the user turns that on, or otherwise skips the gesture |
| Double-tap to sleep | ~ | Needs crema's optional accessibility service (GLOBAL_ACTION_LOCK_SCREEN); off unless the user turns it on |
| Home settings (grid, dots, suggestions, rotation) | ✓ | crema settings page |
| Rotation of the home screen | ✓ | Allowed per setting |

## App drawer and search

| Feature | Status | How, or why not |
|---|---|---|
| Swipe up for all apps, A–Z | ✓ | LauncherApps.getActivityList for every profile |
| Fast scroller | ✓ | Letter rail |
| Search apps | ✓ | Local fuzzy search, the same ranking idea as the laptop launcher |
| Search contacts, settings, shortcuts | ✓ | ContactsContract (contacts permission), Settings panels via public intents, LauncherApps shortcuts |
| Search the web | ✓ | Opens the default browser with the query |
| Search on-device content from other apps (AppSearch) | ~ | Only where apps publish to AppSearch's global search; most do it only for the system launcher |
| Suggested apps row (prediction) | ~ | crema predicts from its own usage counts (UsageStatsManager with usage access, or its own launch log); Google's prediction service is system-only |
| Work profile tab, pause work apps | ✓ | LauncherApps + UserManager.requestQuietModeEnabled (the default launcher may call it) |
| Private space (Android 15+): show, lock, unlock | ~ | Android 16 lets the default launcher list private-space apps and ask to unlock (LauncherApps / UserManager APIs for the default home app); the setup flow itself stays in Settings |
| Hidden apps | ✓ | crema's own hidden list |
| Install / uninstall / app info from long-press | ✓ | ACTION_DELETE, app details settings intent |

## System integration

| Feature | Status | How, or why not |
|---|---|---|
| Recents (Overview) built into the launcher | system-only | Quickstep is part of the system launcher. With crema as home, Android shows the stock 3-button or gesture recents from the system launcher (Pixel Launcher stays installed and supplies it). crema can't draw recents |
| Gesture navigation's home-swipe animation into crema's icons | system-only | The window-to-icon animation comes from the system launcher's Quickstep; with a third-party home the system uses a plain fade |
| Back gesture and the gesture bar | system-only | Part of SystemUI |
| Predictive back on crema's own screens | ✓ | Android 16 predictive back in crema's activity |
| Split screen and app pairs from home | ~ | Split screen is started from recents (system). crema can launch an app adjacent (FLAG_ACTIVITY_LAUNCH_ADJACENT) when one app is already in split |
| Taskbar on large screens / desktop windowing | system-only | Taskbar belongs to the system launcher |
| Smartspace / At a Glance data from Google | system-only | See the glance row above |
| Wallpaper zoom and depth effects with launcher motion | ~ | crema can send wallpaper offsets (WallpaperManager.setWallpaperOffsets) for paging; the zoom-out on app open is system-only |
| Lock screen, quick settings, notification shade | system-only | SystemUI. crema's cat and themes stay in the launcher, widgets and its own app |

## crema's own (beyond the Pixel Launcher)

| Feature | From the laptop |
|---|---|
| The café cat on home: same moves and skins, generated from CatMoves.js / Skins.js | modules/bar/CafeCat.qml |
| The cat's place (toy basket, treat, laser) as a full-screen page | modules/catplace/ |
| 52 looks: the house, 7 café themes and 44 worlds, with their palettes, type, shapes, words, icons, sounds | theme/Themes.js, theme/glyphs |
| The café club: tins, collection, quests, achievements, progress | services/Club.js, Wardrobe |
| Launcher signs: sums and conversions, settings by name | modules/launcher |
| End-to-end encrypted sync with the laptop | ✓ the look and the cat's skin both ways, the cat's name from the laptop: Sync.kt against crema/sync (Cloudflare Durable Object, AES-256-GCM, merge.js run in the sandbox); a laptop change shows on the phone in about 0.5 s (crema/dev/shots/review/q18/sync-e2e.txt) |

## Plain-words summary for the user

crema can be your home screen with everything you use day to day: grid, folders, widgets, drawer, search, dots, long-press shortcuts, work and private profiles, plus the cat, the themes and sync. Four things stay Google's, because Android only gives them to the launcher that ships with the phone:
1. the recents screen;
2. the swipe-home animation into your icons;
3. the taskbar;
4. the Pixel-only parts of At a Glance.

Those keep working the stock way while crema is your home app; Pixel Launcher stays installed to provide them.
