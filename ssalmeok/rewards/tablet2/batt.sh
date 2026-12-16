#!/bin/bash
# batt.sh — 태블릿2 배터리 보호(12/15 01:5x 코디). 10분마다 dumpsys battery 를 batt.log 에.
# level ≤15 또는 온도 ≥40℃: SGH 정지(alt.sh 멈추고 pause.sg, 고블린만) + 밝기 최소(원래 값 batt.bright 에 저장)
# level ≤10: 모든 봇 pause + decision.log 경보. SGH 정지 뒤 status 가 바뀌는지 한 번 기록.
# 실행: t2.sh bash ssalmeok/rewards/tablet2/batt.sh  (백그라운드). 끄려면 D:/Temp/freecash-work/t2/batt.stop
D=D:/Temp/freecash-work/t2; rm -f $D/batt.stop; low=0; crit=0
log() { echo "$(date '+%m/%d %H:%M:%S') $*" >> $D/batt.log; }
while [ ! -f $D/batt.stop ]; do
  b=$(adb shell dumpsys battery 2>/dev/null | tr -d '\r')
  lv=$(echo "$b" | awk -F': ' '/^  level:/{print $2}'); st=$(echo "$b" | awk -F': ' '/^  status:/{print $2}')
  tp=$(echo "$b" | awk -F': ' '/^  temperature:/{print $2}'); ac=$(echo "$b" | awk -F': ' '/AC powered/{print $2}')
  log "level=$lv status=$st temp=$((tp / 10)).$((tp % 10)) ac=$ac sgh_stopped=$low"
  if [ -n "$lv" ] && { [ "$lv" -le 15 ] || [ "${tp:-0}" -ge 400 ]; } && [ $low -eq 0 ]; then
    low=1; touch $D/alt.stop $D/pause.sg $D/pause.wt; rm -f $D/pause.gmbot
    adb shell "input tap 300 250" >/dev/null 2>&1
    [ -f $D/batt.bright ] || adb shell settings get system screen_brightness | tr -d '\r' > $D/batt.bright
    adb shell settings put system screen_brightness 1 >/dev/null 2>&1
    log "LOW level=$lv temp=$tp -> SGH stop, goblin only, brightness 1 (was $(cat $D/batt.bright))"
    echo "$(date '+%m/%d %H:%M') ⚠ 배터리 $lv% 온도 $((tp / 10))℃ status=$st → SGH 정지·고블린만·밝기 최소" >> $D/decision.log
  fi
  if [ -n "$lv" ] && [ "$lv" -le 10 ] && [ $crit -eq 0 ]; then
    crit=1; touch $D/pause.gmbot $D/pause.sg $D/pause.wt $D/alt.stop
    log "CRIT level=$lv -> all bots paused"
    echo "$(date '+%m/%d %H:%M') ⚠⚠ 배터리 $lv% → 모든 봇 pause, 코디 경보" >> $D/decision.log
  fi
  sleep 600
done
log "stop"
