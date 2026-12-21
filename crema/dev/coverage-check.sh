#!/usr/bin/env bash
# fails if a QML file, House guide item or theme is missing from dev/shots/review/COVERAGE.md, or it is stale; and on a
# glyph style too pale for the bar that is not marked fine (glyph-ink.sh)
python3 "$(dirname "$0")/coverage.py" --check && bash "$(dirname "$0")/glyph-ink.sh"
