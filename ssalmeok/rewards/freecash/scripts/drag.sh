#!/bin/bash
# drag.sh x1 y1 x2 y2 (display coords) - stepwise motionevent
s(){ awk "BEGIN{printf \"%d\", $1*2944/2420}"; }
X1=$(s $1);Y1=$(s $2);X2=$(s $3);Y2=$(s $4)
CMD="input motionevent DOWN $X1 $Y1; sleep 0.25;"
for i in 1 2 3 4 5 6 7 8 9 10; do
 X=$((X1+(X2-X1)*i/10)); Y=$((Y1+(Y2-Y1)*i/10)); CMD="$CMD input motionevent MOVE $X $Y;"
done
CMD="$CMD sleep 0.25; input motionevent UP $X2 $Y2"
adb shell "$CMD"
