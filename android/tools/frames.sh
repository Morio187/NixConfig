#!/usr/bin/env bash
# Frame times on the user's Pixel: 10 drawer open/close cycles, then 10 page swipes, each with gfxinfo's percentiles.
# Run inside `nix develop path:android` with crema on home and the phone idle. Target: p99 under 16 ms.
cd "$(dirname "$0")/.."
source tools/pixel.sh; P=dev.crema.launcher
# HOME only when crema holds the home role; otherwise crema's own activity, started by name (never the role itself)
home() { if $A shell cmd role get-role-holders android.app.role.HOME | grep -q crema; then $A shell input keyevent KEYCODE_HOME; else $A shell am start -n $P/.HomeActivity >/dev/null; fi; }
$A shell input keyevent KEYCODE_WAKEUP; home; sleep 2
stats() { $A shell dumpsys gfxinfo $P | grep -E "Total frames|Janky frames:|50th|95th|99th percentile" | tr -s ' ' | paste -sd ';'; }
$A shell dumpsys gfxinfo $P reset >/dev/null
for i in 1 2 3 4 5 6 7 8 9 10; do swipe 640 2300 640 900 220; sleep 1.2; $A shell input keyevent KEYCODE_BACK; sleep 1.2; done
echo "drawer: $(stats)"
$A shell dumpsys gfxinfo $P reset >/dev/null
for i in 1 2 3 4 5; do swipe 900 1500 150 1500 250; sleep 1; done; for i in 1 2 3 4 5; do swipe 150 1500 900 1500 250; sleep 1; done
echo "pages: $(stats)"
home
