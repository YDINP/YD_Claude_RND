#!/bin/bash
# drag.sh x1 y1 x2 y2 — Unity 퍼즐용 누름 0.6초 → 6단계 이동 → 0.8초 멈춤 → 뗌 (input swipe 은 안 먹음)
x1=$1; y1=$2; x2=$3; y2=$4
cmd="input motionevent DOWN $x1 $y1; sleep 0.6"
for i in 1 2 3 4 5 6; do cmd="$cmd; input motionevent MOVE $((x1+(x2-x1)*i/6)) $((y1+(y2-y1)*i/6)); sleep 0.1"; done
bash "$(dirname "$0")/t2.sh" adb shell "$cmd; sleep 0.8; input motionevent UP $x2 $y2"
