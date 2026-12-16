#!/bin/bash
# wake.sh — 태블릿2 화면 꺼짐 방지 보조(12/15 11:3x 코디). 30초마다: 화면이 Awake 가 아니고 포커스가 봇 게임(고블린·SGH)이면 WAKEUP.
# 사용자가 다른 앱을 쓰는 중이면(포커스가 봇 게임 아님) 아무것도 안 함. 깨운 횟수는 wake.log.
# 실행: t2.sh bash ssalmeok/rewards/tablet2/wake.sh (백그라운드). 끄려면 D:/Temp/freecash-work/t2/wake.stop
D=D:/Temp/freecash-work/t2; rm -f $D/wake.stop
while [ ! -f $D/wake.stop ]; do
  date +%s > $D/wake.beat
  if [ ! -f $D/alt.stop ] && [ -f $D/alt.beat ] && [ $(( $(date +%s) - $(stat -c %Y $D/alt.beat) )) -gt 600 ]; then   # 교대 스크립트가 10분 넘게 조용함 = 죽음 → 다시 켬
    kill $(cat $D/alt.pid 2>/dev/null) 2>/dev/null; date +%s > $D/alt.beat; echo "$(date '+%m/%d %H:%M:%S') alt dead -> restart" >> $D/wake.log
    nohup bash "$(dirname "$0")/alt5.sh" 3 15 >/dev/null 2>&1 &
  fi
  if [ "$(adb get-state 2>/dev/null)" != "device" ]; then   # 12/15 15:3x adb 끊김 감시 → 같은 포트 재연결
    powershell -NoProfile -ExecutionPolicy Bypass -File "$(dirname "$0")/find-adb-port.ps1" >/dev/null 2>&1
    echo "$(date '+%m/%d %H:%M:%S') adb lost -> reconnect ($(adb get-state 2>&1 | tr -d '\r'))" >> $D/wake.log
  fi
  w=$(adb shell "dumpsys power | grep -m1 mWakefulness=" 2>/dev/null | tr -d '\r ')
  if [ -n "$w" ] && [ "$w" != "mWakefulness=Awake" ]; then
    f=$(adb shell "dumpsys window | grep -m1 mCurrentFocus" 2>/dev/null)
    if echo "$f" | grep -qE "goblins|supertreat|idlezombie|NotificationShade"; then
      adb shell "input keyevent KEYCODE_WAKEUP" >/dev/null 2>&1
      echo "$(date '+%m/%d %H:%M:%S') $w -> WAKEUP (focus: $(echo "$f" | grep -oE 'goblins|supertreat|idlezombie|NotificationShade'))" >> $D/wake.log
    fi
  fi
  sleep 30
done
