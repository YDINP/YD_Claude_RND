#!/bin/bash
# stall-watch.sh [최대초]  - 태블릿2 봇 로그(gbot/mbot/cbot/gmbot/lbot)에 새 STALL 줄이 생기면 출력하고 종료.
# 최대초(기본 900)가 지나도 종료해 세션이 주기 점검하게 함. Bash run_in_background 로 띄우고, 끝나면 처리 후 다시 띄운다.
D=D:/Temp/freecash-work/t2; max=${1:-900}; t=0
base=$(cat $D/gbot.log $D/mbot.log $D/cbot.log $D/gmbot.log $D/lbot.log 2>/dev/null | grep -c STALL)
while [ $t -lt $max ]; do
  sleep 5; t=$((t+5))
  now=$(cat $D/gbot.log $D/mbot.log $D/cbot.log $D/gmbot.log $D/lbot.log 2>/dev/null | grep -c STALL)
  if [ "$now" -gt "$base" ]; then grep -H STALL $D/gbot.log $D/mbot.log $D/cbot.log $D/gmbot.log $D/lbot.log | tail -3; exit 0; fi
done
echo "periodic check ($max s)"
