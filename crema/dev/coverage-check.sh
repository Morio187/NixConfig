#!/usr/bin/env bash
# fails if a QML file, House guide item or theme is missing from dev/shots/review/COVERAGE.md, or it is stale
exec python3 "$(dirname "$0")/coverage.py" --check
