#!/bin/bash
# taps.sh [-w sec] "x y" "x y" ...  - several taps in ONE adb call (coords = 1472-wide basis, like tapq.sh).
# One adb round trip ~0.6 s instead of one per tap. -w = pause between taps (default 0.15).
w=0.15; [ "$1" = "-w" ] && { w=$2; shift 2; }
cmd=""
for p in "$@"; do set -- $p; cmd="$cmd input tap $(( $1*2 )) $(( $2*2 )); sleep $w;"; done
adb shell "$cmd"
