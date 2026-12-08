#!/bin/bash
# sw.sh x1 y1 x2 y2 ms  (display coords)
s(){ awk "BEGIN{printf \"%d\", $1*2944/2420}"; }
adb shell input swipe $(s $1) $(s $2) $(s $3) $(s $4) $5
