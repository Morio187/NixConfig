#!/usr/bin/env bash
# Every @Test of the source is in exactly one part's list: a new test once was in none, and the run passed without it.
cd "$(dirname "$0")"
src=$(find ../../android/app/src/androidTest -name '*.kt' -exec awk '
  /^package /{p=$2} /^(@.*)?class |^ *class /{if (match($0,/class [A-Za-z0-9_]+/)) c=substr($0,RSTART+6,RLENGTH-6)}
  /@Test/{t=1} t&&/fun /{n=$0; sub(/.*fun /,"",n); sub(/\(.*/,"",n); gsub(/`/,"",n); print p"."c"#"n; t=0}' {} \; | sort)
d=$(diff <(echo "$src") <(cat ./*.list | grep . | sort)) || { echo "the lists and the source differ (< source only, > lists only):"; echo "$d"; exit 1; }
echo "$(echo "$src" | wc -l) tests, each in one list"
