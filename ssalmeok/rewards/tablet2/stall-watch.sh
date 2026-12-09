#!/bin/bash
# 세션의 유일한 타이머: 새 STALL 줄을 보면 «STALL», 최대초가 지나면 «TICK» 을 찍고 끝남. 세션은 깨어날 때마다 처리·판단 1줄 기록 후 마지막 동작으로 이것만 다시 run_in_background.
# stall-watch.sh [최대초]  - 태블릿2 봇 로그(gbot/mbot/cbot/gmbot/lbot/sobot)에 새 STALL 줄이 생기면 출력하고 종료.
# 최대초(기본 900)가 지나도 종료해 세션이 주기 점검하게 함. Bash run_in_background 로 띄우고, 끝나면 처리 후 다시 띄운다.
D=D:/Temp/freecash-work/t2; max=${1:-180}; t=0
base=$(cat $D/gbot.log $D/mbot.log $D/cbot.log $D/gmbot.log $D/lbot.log $D/sobot.log 2>/dev/null | grep -c STALL)
while [ $t -lt $max ]; do
  sleep 5; t=$((t+5))
  now=$(cat $D/gbot.log $D/mbot.log $D/cbot.log $D/gmbot.log $D/lbot.log $D/sobot.log 2>/dev/null | grep -c STALL)
  if [ "$now" -gt "$base" ]; then echo "STALL"; grep -H STALL $D/gbot.log $D/mbot.log $D/cbot.log $D/gmbot.log $D/lbot.log $D/sobot.log | tail -3; exit 0; fi
done
echo "TICK ($max s)"
