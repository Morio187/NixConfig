# crema ideas, round 6 (2026-12-03)

100 ideas in 20 groups of 5, none of them built yet. Each one keeps the house rules: coffee objects, drawn in code, motion at 280 ms or less (two ask for a named slow exception), no third-party art.

Size is Claude's build-and-test time: **S** about 1 h, **M** about 3 h, **L** a day.

Checked on this laptop before proposing: no fingerprint reader and no light sensor (the only IIO sensor is the accelerometer), so face/finger unlock and auto-brightness are left out. Volume and workspace scrolling, 3-finger swipes and the 4-finger-down sleep gesture already exist.

## 1. Bar

1. **Name on the cup**: the focused window's title is written in marker on a paper cup sleeve in the left island; a long title scrolls once, then rests truncated. *From:* macOS app menu, Waybar window title. **S**
2. **Now serving**: unread tickets as a deli "Now serving" counter in the right island; click opens the spike, it clears as you read. *From:* deli number displays, iOS badges. **S**
3. **Pressure gauge**: a tiny espresso-machine manometer for CPU load, the needle swinging into a cherry arc past 90%; hover shows memory and heat. *From:* espresso machine gauges, iStat Menus, eww sidebars. **S**
4. **Stir the mug**: scroll the mug for brightness, the music note to skip tracks, the clock to page through the week. *From:* Waybar, KDE Plasma panel. **S**
5. **Eye bean**: a cherry eye beside the listening bean while any app uses the camera; click to see which. *From:* iOS and Android privacy dots. **S**

## 2. Order tickets

6. **Rush order**: critical notifications print with a cherry RUSH stamp, ring the bell twice and stay until tapped. *From:* kitchen rush tickets, Android heads-up. **S**
7. **Back in 10**: fling a ticket downward to snooze it; stubs pick 10 min, 1 h or tomorrow, and it prints again then. *From:* Gmail snooze, Android notification snooze. **M**
8. **Lunch rush**: chosen chatty apps are held back and printed as one summary receipt at 12:00 and 18:00. *From:* iOS Scheduled Summary. **M**
9. **Keyboard at the pass**: Super + N takes the newest ticket: Enter runs it, Tab walks the stubs, Delete spikes it, Esc lets go. *From:* Windows notification centre keyboard use. **S**
10. **Find an order**: `@` in the launcher searches the spike; Enter copies the text or runs the action again. *From:* Android notification history, Raycast. **S**

## 3. Menu board (launcher)

11. **Pastry case**: with nothing typed, Tab shows every app in a glass display case, one shelf per category, icons on doilies. *From:* macOS Launchpad, GNOME app grid. **M**
12. **The usual?**: at the times you usually open something (the browser at 09:00) it waits on top, pre-selected, labelled "The usual?". *From:* iOS Siri Suggestions, Android app predictions. **S**
13. **Order modifiers**: → on any result opens its actions: an app's own (New private window), open on a new table, pin; for files, copy path or show in folder. *From:* Raycast's action panel, Windows jump lists. **M**
14. **Recipe cards**: `'` lists saved snippets (addresses, replies, templates with `{date}`); Enter copies one. *From:* Raycast snippets, Espanso. **S**
15. **Live bags**: the pinned blend bags show live things: an unread count on a chat app's bag, the playing track on the music app's bag. *From:* Windows Phone live tiles, macOS Dock badges. **S**

## 4. Windows

16. **Serving tray**: dragging a floating window to the top edge lowers a tray with cup spots (halves, thirds, quarters); drop it on one to place it. *From:* Windows 11 Snap Layouts, PowerToys FancyZones. **M**
17. **Demitasse**: shrink any window to a small live cup in a corner, always on top; click to bring it back. *From:* picture-in-picture on macOS and Android, PowerToys Crop & Lock. **M**
18. **Cup sizes**: right-click a floating window's brass pin for Small, Medium, Large or Fill, centred. *From:* Rectangle, Magnet. **S**
19. **Cup warmer**: the last five drained windows stay "warm"; one key or the launcher pours the last one again. *From:* browsers' reopen closed tab. **S**
20. **Into the saucer**: Super + H pours the window down into its saucer icon in 280 ms; clicking the icon pours it back out. *From:* macOS Genie, Compiz magic lamp. **M**

## 5. More windows

21. **On ice**: the Orders page gains Ice, which pauses a hungry program (SIGSTOP) and frosts its row; Thaw resumes it. *From:* Android app standby, macOS App Nap. **S**
22. **Label tab**: the focused window wears a small paper label on its top edge with the app's name, like a deli tub. *From:* BeOS and Haiku window tabs. **S**
23. **House rules**: right-click a window on the café floor for "Always open on table 3", "Always float", "Always this size", saved as Hyprland rules in a crema file. *From:* KDE window rules. **M**
24. **Back room**: a second drop-down like the shot terminal, for one app you choose (music, chat, notes). *From:* Guake, i3 scratchpad. **S**
25. **Counter dock**: touch the bottom edge and a wooden counter slides up with running apps as cups, a dot under each open one; drag to reorder. *From:* macOS Dock, DankMaterialShell, Plank. **M**

## 6. Café floor (workspaces)

26. **Table names**: double-click a table's brass token to name it ("Uni", "Code"); the name shows on the bean's hover. *From:* KDE and Windows named desktops. **S**
27. **Table tent**: switching tables flashes a brass table-number tent in the middle of the screen. *From:* macOS Spaces and GNOME workspace OSD. **S**
28. **Shifts**: save the windows on your tables as a shift ("Morning", "Uni"); opening the shift launches and seats them. *From:* KDE Activities, PowerToys Workspaces. **L**
29. **Same order**: a key spreads out every window of the focused app, from all tables, on one tray. *From:* macOS App Exposé. **S**
30. **Table settings**: per table, pick round table (dwindle), counter (master) or long bench (a scrolling row you slide along). *From:* PaperWM, niri, COSMIC per-workspace tiling. **M**

## 7. Breaks & bedtime

31. **Break bell**: when a brew ends, a "Break · 5 min" sign hangs over the screen (Esc skips); the next brew is offered after. *From:* Stretchly, ZoomIt break timer. **S**
32. **Glass of water**: as in a Viennese café, a glass of water stands by the cup and empties over an hour; click to drink and refill. *From:* water reminder apps. **S**
33. **Brown noise**: a toggle plays brown noise generated on the fly (sox, no sound files); the volume is the steam's height. *From:* macOS Background Sounds, Endel. **S**
34. **Decaf**: a "Last orders" ticket 30 min before your bedtime, then the screen fades to grayscale (Hyprland screen shader); a tap gives 15 more minutes of colour. *From:* Android Bedtime mode, iOS Downtime. **M**
35. **Weekly receipt**: Sunday's first unlock prints the week: open time per day as rows of beans, and the top apps. *From:* iOS Screen Time weekly report. **S**

## 8. Music & sound

36. **Turntable**: in the control centre's media card the cover spins as a record, a tonearm tracking the progress. *From:* iPod and Winamp-era players, eww music widgets. **S**
37. **Takeaway or eat in**: middle-click the volume to swap speakers and headphones; the OSD shows a mug or a to-go cup. *From:* SoundSource, Windows audio flyout. **S**
38. **Last song**: right-click the music slot to stop after this song, or in 15, 30 or 60 min. *From:* iOS Clock sleep timer. **S**
39. **Café sounds**: a few generated sounds (cup clink on volume, grinder on screenshot, door bell at login and unlock), with a mute bean. *From:* classic Mac startup chime, macOS volume pop, Switch menu clicks. **M**
40. **Mic check**: the Sound page's input row shows your voice as rising foam, to check the mic before a call. *From:* macOS and Windows input level meters. **S**

## 9. Lock & idle

41. **Latte screensaver**: after a minute on the lock, foam slowly draws latte art in a dark cup, never the same twice, until the screen goes off. Needs your OK as a named slow exception. *From:* macOS and Windows screensavers. **M**
42. **Leave a note**: anyone can write on a napkin on the lock screen without unlocking; it waits as a ticket after you unlock. *From:* notes on a shop door, Android lock-screen messages. **S**
43. **Back soon sign**: the door sign shows "Closed since 14:20", or "Back at 15:30" when you lock from Closing time with a time. *From:* MSN and Slack "Be right back", shop door clocks. **S**
44. **StandBy**: folded as a tent, charging and idle, it shows a big split-flap clock and the weather instead of going dark. *From:* iOS StandBy. **M**
45. **Who knocked?**: after three wrong passwords the camera takes one photo, shown as a polaroid ticket after you unlock. *From:* Android intruder selfie. **M**

## 10. Control centre & power

46. **Back office**: a settings page for crema itself: day and night times, idle times, pour, drain and print on or off, which bar chips show. *From:* HyprPanel settings, GNOME Tweaks. **L**
47. **Fresh beans**: a toggle that stops charging at 60% (this IdeaPad's conservation mode) to spare the battery; needs a small NixOS udev rule. *From:* Lenovo Vantage, macOS Optimised Charging. **S**
48. **Coffee level today**: the mug opens a 24 h battery chart and the battery's health ("holds 91% of new"). *From:* iOS battery usage, GNOME Power Statistics. **M**
49. **Auto roast**: the roast level follows the charger, light on battery and medium plugged in, unless you set it by hand. *From:* Windows power mode on battery, TLP. **S**
50. **Order board**: a to-do page with tickets in three columns, Ordered, Brewing, Served; drag to move. *From:* Ax-Shell's kanban board, Things. **M**

## 11. Nix & the system

51. **Roast log**: Grounds lists system generations with their dates and what changed (nvd diff); Roll back opens a terminal for sudo. *From:* Timeshift, Windows restore points. **M**
52. **New on the menu**: after a rebuild, a ticket lists the packages that changed version (top 5, then "12 more"). *From:* macOS "What's new", Windows update history. **S**
53. **Roaster**: during a rebuild the live cup becomes a roasting drum that fills with built / total derivations (nix-output-monitor). *From:* coffee roaster software curves, Steam download graph. **M**
54. **Spills**: a cherry drop in the bar if the journal has errors or a service failed since boot; click for the list. *From:* macOS Console, Windows Event Viewer. **S**
55. **Descale day**: once a month a checklist ticket: knock out old generations, update the flake, empty caches, check firmware (fwupd goes online, so it asks first). *From:* espresso machine descale lights, macOS Optimise Storage. **S**

## 12. Files & clipboard

56. **To-go bag**: drag files onto a paper bag at the screen edge to hold them while you move around, then drag them out where they go. Dragging out of Quickshell is untested. *From:* ChromeOS Tote, Yoink, Dropover. **M**
57. **Taste spoon**: Space on a `/` result previews it: image, text, PDF first page. *From:* macOS Quick Look, PowerToys Peek. **M**
58. **Deliveries**: a new file in Downloads prints a "Delivery" ticket with Open and Show in folder. *From:* browser download bars, macOS Downloads stack. **S**
59. **Pinned clips**: in `;`, pin entries to the top; they survive history wipes. *From:* Windows Win + V pins, Maccy. **S**
60. **Strain it**: a key strips formatting from what you copied, keeping plain text. *From:* PowerToys Advanced Paste, macOS Paste and Match Style. **S**

## 13. Screen tools

61. **Slow-pour cam**: record an area or the screen (wf-recorder); the live cup shows a red dot and the time, click to stop; it ejects as a polaroid with a play mark. *From:* macOS Screenshot toolbar, Windows Game Bar, Kooha. **M**
62. **On the fridge**: pin a polaroid on top of everything with a magnet, as a reference while you work. *From:* Snipaste, PixPin. **S**
63. **Sample tray**: the last 8 tasted colours as cups on a tray; click to copy one again. *From:* PowerToys Color Picker history. **S**
64. **Where's the spoon**: press Ctrl twice and everything dims but a ring round the pointer; Super + scroll zooms round it like a loupe. *From:* PowerToys Find My Mouse, macOS Zoom. **S**
65. **Chalk on the glass**: a key lets you draw chalk lines over the screen for a call or a quick explanation; Esc wipes them. *From:* ZoomIt, KDE Mouse Mark. **M**

## 14. Desktop & wallpaper

66. **Cup-rim corners**: the screen's four corners get a small round rim, so the display reads as a rounded glass. *From:* end-4's illogical-impulse screen corners. **S**
67. **Day and night wallpaper**: a day and a night Wallpaper Engine item, swapped with latte and espresso. *From:* macOS Dynamic Desktop. **S**
68. **Save the beans**: on battery below 30%, or on light roast, the animated wallpaper freezes on its current frame. *From:* Windows Battery Saver, phone low-power modes. **S**
69. **Table menu**: right-click the empty desktop for Terminal, Wallpapers, Café floor and Closing time on a paper menu. *From:* Windows and KDE desktop menus, Openbox root menu. **S**
70. **Café cat**: a small cat drawn in code lives on the bar: it sleeps on an island, stretches when you come back, bats at a new ticket. *From:* oneko, Shimeji desktop pets. **M**

## 15. Time, calendar & weather

71. **Sun-up schedule**: latte and espresso flip at Berlin's sunrise and sunset (computed locally) instead of 07:00 and 19:00. *From:* macOS Auto appearance. **S**
72. **Forecast board**: hover the weather on the glass to see the next 6 hours in chalk on a slate (same Open-Meteo call). *From:* iOS Weather, KDE weather widget. **S**
73. **Reservations**: events from a local calendar file (.ics or khal) on the stamp card, with countdowns ("Exam · 12 days"), and the next one in the bar 15 min before. *From:* macOS menu bar calendar, Fantastical. **M**
74. **Shot timer**: click the clock for a stopwatch with laps, like an espresso scale's timer. *From:* coffee scales, iOS stopwatch. **S**
75. **Chalk note**: one line in the bar only when it matters: "Rain from 16:00", "Battery ~40 min", "Rebuild done". *From:* Android At a Glance. **S**

## 16. Touch, pen & gestures

76. **Hand signals**: 4 fingers up opens the café floor, a 3-finger pinch drains the window; the existing swipes stay. *From:* macOS trackpad and GNOME gestures. **S**
77. **Edge swipes**: in tablet mode, swipe in from the right for the control centre, from the top for tickets, from the left for the rail. *From:* Windows 10 tablet mode, iPadOS. **M**
78. **Order pad**: in tablet mode the pen's button opens a napkin you write on by hand, saved as an image. *From:* Windows Ink, Samsung S Pen. **M**
79. **Sugar wheel**: hold a key for a round menu at the pointer: screenshot, colour, napkin, café floor, barista. *From:* Kando, Krita pop-up palette, Blender pie menus. **M**
80. **Big order**: Super + plus and minus scale the whole shell (1×, 1.25×, 1.5×), as tablet mode already does. *From:* browser zoom, iOS Larger Text. **S**

## 17. Devices & network

81. **Wi-Fi on the receipt**: the Wi-Fi page prints the network's password as a QR code on a receipt for a phone to scan. *From:* Android Wi-Fi sharing, café receipts. **S**
82. **Sign in, please**: when a Wi-Fi wants a login page (hotel, train, café), a ticket offers "Open sign-in page". *From:* macOS captive network assistant. **S**
83. **Extra seating**: plugging in a screen prints a ticket: Extend, Mirror, Only this one. *From:* Windows Win + P. **S**
84. **Back-door delivery**: a USB stick going in prints a ticket with Open; an eject bean sits in the bar while it is mounted. *From:* Windows Safely Remove, macOS eject. **S**
85. **To-go cup**: connected Bluetooth headphones sit in the right island as a to-go cup with their battery. *From:* iOS AirPods battery. **S**

## 18. The barista (AI)

86. **Show the barista**: drag over an area and ask about it; the picture goes to Claude with your question (it is sent to Anthropic). *From:* Circle to Search, Copilot Vision. **M**
87. **Remix**: select text and press a key for Fix, Shorter, Friendlier or DE ↔ EN; the result is copied and shown on a ticket. *From:* Apple Writing Tools. **S**
88. **Write me a command**: `!!` plus words ("find big files in Downloads"); the barista writes the command, you read it and press Enter to run it. *From:* Warp AI, GitHub Copilot CLI. **M**
89. **Regulars' notes**: past chats are kept across restarts in a list on the sheet, to reopen. *From:* chat history in ChatGPT and Claude. **S**
90. **Voice order**: hold a key and speak; a local Whisper model turns it into text for the barista (only the text leaves, to Claude). *From:* macOS dictation, Windows voice typing. **L**

## 19. Beyond the shell

91. **Grinder boot**: a Plymouth boot splash with beans ground into a cup while the system starts. *From:* Plymouth themes. **M**
92. **Closing up**: Shut down and Reboot drain every window at once and bring the shutter down before power-off. Needs your OK as a named slow exception. *From:* macOS restart, Windows "Shutting down". **M**
93. **Order up!**: a terminal command that runs over 30 s while you look elsewhere prints a ticket when it finishes. *From:* iTerm2 and kitty notify-on-finish. **S**
94. **Crema for the terminal**: a fish prompt (git branch as the blend, run time as brew time, a bean for the exit status) and btop, bat and lazygit themes that follow latte and espresso. *From:* Starship, Catppuccin ports. **S**
95. **Café menu new tab**: Firefox's new tab as a café menu with a clock and your regular sites as menu items. Applies the next time you restart Firefox yourself. *From:* r/startpages. **M**

## 20. Seasons & delight

96. **Advent calendar**: in December the stamp card has 24 doors; one opens each day with a latte art or a coffee fact. *From:* advent calendars. **S**
97. **Seasonal latte art**: the daily art follows the month: a pumpkin in October, a fir in December, a heart in February. *From:* café seasonal menus. **S**
98. **Charger splash**: plugging in fills the mug with a splash and a soft chime. *From:* macOS MagSafe chime, Android charging animation. **S**
99. **Kitchen light**: the keyboard backlight pulses for a rush ticket or a finished brew. *From:* Nothing Phone Glyph lights. **S**
100. **Barista badges**: badges on the back of the loyalty card: 100 windows poured, 7 days in a row, first rollback. *From:* Steam and Xbox achievements. **S**

## Older ideas, still not built

From the 2026-12-02 list: an emoji picker, a warm-light (night colour) toggle, and a kraft-paper window frame through the `imgborders` Hyprland plugin.
