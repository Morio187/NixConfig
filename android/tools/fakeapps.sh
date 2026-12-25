#!/usr/bin/env bash
# About 80 empty launcher apps for the emulator, so the drawer runs several screens long like a real phone's (~100 apps):
# the fast scroller's rows and proof need a list that scrolls. Each is a manifest only (no code: its activity is the
# framework's own), with an invented two-word name; Tiber Arcade declares itself a game (the drawer's category search), Juniper Observatory is long enough for two lines (BadgesTest). Built once into build/fakeapps, installed when missing.
# Usage (inside `nix develop path:android`, emulator up): tools/fakeapps.sh [install|uninstall]
set -e
A="adb -s emulator-5580"
cd "$(dirname "$0")/.."
BT=$(ls -d "$ANDROID_HOME"/build-tools/* 2>/dev/null | tail -1); [ -n "$BT" ] || BT=$(ls -d "$(dirname "$(dirname "$(readlink -f "$(command -v adb)")")")"/libexec/android-sdk/build-tools/* | tail -1)
SDK=$(dirname "$(dirname "$BT")"); JAR=$(ls "$SDK"/platforms/*/android.jar | tail -1)
OUT=build/fakeapps; mkdir -p "$OUT"
NAMES="Acorn Notes,Amber Tide,Atlas Ledger,Aurora Maps,Basil Recipes,Beacon Mail,Birch Reader,Bramble Tasks,Canyon Weather,Cedar Budget,Comet Chat,Copper Radio,Dahlia Journal,Delta Transit,Dune Photos,Ember Fitness,Echo Podcasts,Elm Wallet,Fable Books,Fern Garden,Fjord Tickets,Garnet Scan,Glade Sleep,Granite Docs,Harbor Bank,Hazel Clock,Heron Translate,Indigo Draw,Iris Calendar,Ivy Lists,Jade Market,Jasper Code,Juniper Shop,Kestrel Flights,Kiln Studio,Koi Meditate,Lagoon Swim,Larch Files,Lumen Camera,Maple Music,Marble Chess,Meadow Habits,Mosaic Art,Nectar Food,Nimbus Cloud,Nova Stars,Oak Library,Onyx Vault,Orchid Health,Pebble Steps,Pine Hikes,Prism Edit,Quail Quiz,Quartz Timer,Quill Write,Raven News,Reed Courses,Ripple Pay,Saffron Cook,Sequoia Trails,Sparrow Notes,Spruce Rent,Tamarind Trips,Thistle Learn,Tundra Ski,Umber Paint,Upland Farm,Vale Movies,Velvet Sounds,Vine Social,Willow Diary,Wren Birds,Wharf Ferry,Xenon Lab,Yarrow Herbs,Yew Archive,Zephyr Kites,Zinnia Florist,Tiber Arcade,Juniper Observatory"
case "${1:-install}" in
uninstall) for p in $($A shell pm list packages dev.crema.fake | sed 's/package://' | tr -d '\r'); do $A uninstall "$p" >/dev/null; done; exit ;;
esac
have=$($A shell pm list packages dev.crema.fake | tr -d '\r')
IFS=, read -ra LIST <<< "$NAMES"; n=0
for name in "${LIST[@]}"; do
    n=$((n + 1)); pkg=dev.crema.fake.a$n
    case "$have" in *"package:$pkg"$'\n'*|*"package:$pkg") continue ;; esac
    apk=$OUT/a$n.apk
    if [ ! -f "$apk" ]; then
        d=$(mktemp -d)
        cat > "$d/AndroidManifest.xml" <<EOF
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="$pkg">
  <application android:label="$name" android:hasCode="false" $([ "$name" = "Tiber Arcade" ] && echo 'android:appCategory="game"')>
    <activity android:name="android.app.Activity" android:exported="true" android:label="$name">
      <intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter>
    </activity>
  </application>
</manifest>
EOF
        "$BT/aapt2" link -o "$d/u.apk" -I "$JAR" --manifest "$d/AndroidManifest.xml" --min-sdk-version 26 --target-sdk-version 36
        "$BT/zipalign" -f 4 "$d/u.apk" "$d/a.apk"
        "$BT/apksigner" sign --ks ~/.android/debug.keystore --ks-pass pass:android --out "$apk" "$d/a.apk"
        rm -r "$d"
    fi
    $A install --user 0 "$apk" >/dev/null 2>&1
done
echo "fake apps: $($A shell pm list packages dev.crema.fake | wc -l)"
