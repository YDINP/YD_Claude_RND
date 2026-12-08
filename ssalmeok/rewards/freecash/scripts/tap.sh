#!/bin/bash
# usage: tap.sh x y [out]  (display coords 2420-wide)
X=$(awk "BEGIN{printf \"%d\", $1*2944/2420}"); Y=$(awk "BEGIN{printf \"%d\", $2*2944/2420}")
adb shell input tap $X $Y; sleep ${WAIT:-3}; adb exec-out screencap -p > ${3:-t.png}
