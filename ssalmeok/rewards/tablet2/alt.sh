#!/bin/bash
# alt.sh [SGH분] [고블린분] — 두 게임이 포커스를 잃으면 멈춰서 번갈아 앞에 둔다(12/15 00:4x). pause 파일로 봇을 멈추고 창 윗막대 왼쪽(가운데 점 메뉴 피함)을 눌러 포커스.
# t2.sh bash ssalmeok/rewards/tablet2/alt.sh 25 5   (백그라운드). 끄려면 D:/Temp/freecash-work/t2/alt.stop
D=D:/Temp/freecash-work/t2; dm=${1:-25}; gm=${2:-5}
log() { echo "$(date '+%m/%d %H:%M:%S') $*" >> $D/alt.log; }
rm -f $D/alt.stop
while [ ! -f $D/alt.stop ]; do
  touch $D/pause.gmbot; rm -f $D/pause.sg
  adb shell "am start --windowingMode 5 -n net.supertreat.solitaire/com.playtika.unity.plugincomposition.CompositeActivity" >/dev/null 2>&1; log "sgh ${dm}m"   # 12/15 02:4x 윗막대 탭은 포커스를 못 옮김 → am start 로 앞으로
  for i in $(seq 1 $((dm * 6))); do [ -f $D/alt.stop ] && break; sleep 10; done
  touch $D/pause.sg; rm -f $D/pause.gmbot
  adb shell "am start --windowingMode 5 -n com.goblins.idle.merge.game/com.unity3d.player.UnityPlayerActivity" >/dev/null 2>&1; log "goblin ${gm}m"
  for i in $(seq 1 $((gm * 6))); do [ -f $D/alt.stop ] && break; sleep 10; done
done
log "stop"
