#!/bin/bash
# 세션의 유일한 타이머: 새 STALL 줄을 보면 «STALL», 최대초가 지나면 «TICK» 을 찍고 끝남. 세션은 깨어날 때마다 처리·판단 1줄 기록 후 마지막 동작으로 이것만 다시 run_in_background.
# stall-watch.sh [최대초]  - 태블릿2 봇 로그(gbot/mbot/cbot/gmbot/lbot/sobot/wbot)에 새 STALL 줄이 생기면 출력하고 종료.
# 최대초(기본 900)가 지나도 종료해 세션이 주기 점검하게 함. Bash run_in_background 로 띄우고, 끝나면 처리 후 다시 띄운다.
D=D:/Temp/freecash-work/t2; max=${1:-180}; t=0
base=$(cat $D/gbot.log $D/mbot.log $D/cbot.log $D/gmbot.log $D/lbot.log $D/sobot.log $D/wbot.log $D/fkbot.log 2>/dev/null | grep -c STALL)
h0=$(md5sum $D/live/last.jpg 2>/dev/null | cut -c1-32)
while [ $t -lt $max ]; do
  sleep 5; t=$((t+5))
  now=$(cat $D/gbot.log $D/mbot.log $D/cbot.log $D/gmbot.log $D/lbot.log $D/sobot.log $D/wbot.log $D/fkbot.log 2>/dev/null | grep -c STALL)
  if [ "$now" -gt "$base" ]; then echo "STALL"; grep -H STALL $D/gbot.log $D/mbot.log $D/cbot.log $D/gmbot.log $D/lbot.log $D/sobot.log $D/wbot.log $D/fkbot.log | tail -3; exit 0; fi
done
echo "TICK ($max s)"
# 12/11 03:1x 라이브 스트림이 03:00 부터 같은 그림만 내보냄(파일 시각은 갱신) → 봇이 옛 화면 보고 움직임. TICK 동안 그림이 그대로면 기기 screenrecord 재시작
h1=$(md5sum $D/live/last.jpg 2>/dev/null | cut -c1-32)
if [ -n "$h0" ] && [ "$h0" = "$h1" ]; then echo "STREAM FROZEN -> screenrecord restart"; bash $(dirname "$0")/t2.sh adb shell "pkill -INT screenrecord" >/dev/null 2>&1; fi
P=$(dirname "$0")/progress.log   # 30분 주기 progress 기록 잊지 않게(11:05~12:05 멈춤) — 30분 넘으면 TICK 에 표시
age=$(( $(date +%s) - $(stat -c %Y "$P") ))
[ $age -gt 1800 ] && echo "PROGRESS DUE ($((age/60))분 전 기록)"
# 12/10 16:3x 사용자 지시: 메모리 회수로 봇·게임이 꺼지면 여유 6GB 이상일 때 같은 인자로 재시작 → TICK 마다 생존 표시
procs=$(powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='python.exe'\" | ForEach-Object { \$_.CommandLine }" 2>/dev/null)
for b in gmbot; do echo "$procs" | grep -q "$b.py" || echo "DEAD $b"; done
echo "FREE $(powershell -NoProfile -Command "[math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB,1)" 2>/dev/null | tr -d '\r') GB"
st=$(bash $(dirname "$0")/t2.sh adb shell "am stack list" 2>/dev/null)
echo "$st" | grep -q com.goblins || echo "GAME GONE goblin"
exit 0
