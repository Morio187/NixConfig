# crema for Android

The crema shell as the Pixel's home app. Build inside `nix develop path:android` with `gradle assembleDebug`.
`PARITY.md` maps the laptop's surfaces to the phone's; `INTERACTIONS.md` lists every interaction and its test.

## Phone colours follow the look (optional, one-time grant)

With this on, Android's own colours (the notification shade, Settings, other apps) follow the crema look, through the
same theme setting the Wallpaper & style screen writes. An app can only write that setting with a permission that
the phone never shows a dialog for. You grant it once from a computer, and it lasts across reboots:

```sh
adb shell pm grant dev.crema.launcher android.permission.WRITE_SECURE_SETTINGS
```

Then Home settings (long-press home → Home settings) shows **Phone colours follow the look**, on by default. crema saves
your own colours the first time it writes them, and puts them back when you switch this off or pick another home
app (crema notices that through its notification-dots access, so it needs that access on). Uninstalling crema can't run any code, so switch this off before you uninstall, or pick new colours in Wallpaper &
style afterwards. To take the permission back: `adb shell pm revoke dev.crema.launcher android.permission.WRITE_SECURE_SETTINGS`.

Each look's seed colour and theme style come from `app/src/test/java/dev/crema/launcher/MonetTable.kt`. It searches
the seeds and Android's theme styles for the scheme closest to the look's own palette (OKLab, both modes) and writes
`tools/monet.json`, which `tools/export.js` folds into `looks.json`.
