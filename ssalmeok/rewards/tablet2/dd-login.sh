#!/bin/bash
# dd-login.sh — Doomsday 하루 한 번 열고 본 화면까지만 기다렸다 닫음. 화면 탭 없음(홈 키만). 성공한 날은 다시 안 함. 기록 hold_alert.log, 화면 hold/dd_*.jpg
cd "$(dirname "$0")" || exit; D=D:/Temp/freecash-work/t2; L=$D/hold_alert.log; ok=$D/hold/dd_ok.$(date +%m%d)
export ANDROID_ADB_SERVER_PORT=5038 ANDROID_SERIAL="$(tr -d '\r\n' < serial.txt)" PYTHONIOENCODING=utf-8
WP=com.rockbite.idlezombie; DP=com.igg.android.doomsdaylastsurvivors; DA=$DP/com.gpc.sdk.unity.GPCSDKMainActivity
log() { echo "$(date '+%m/%d %H:%M:%S') [로그인] $*" >> $L; }
fo() { adb shell "dumpsys window | grep -m1 mCurrentFocus" 2>/dev/null | tr -d '\r'; }
mem() { adb shell "grep MemAvailable /proc/meminfo" 2>/dev/null | tr -dc 0-9; }
[ -f $D/hold.off ] && [ "$1" != test ] && exit; [ -f $ok ] && exit
[ "$(timeout 20 adb get-state 2>/dev/null | tr -d '\r')" = device ] || { log "태블릿 연결 안 됨 -> 건너뜀"; exit; }
touch $D/dd.busy; stopped=0; [ -f $D/alt.stop ] || { stopped=1; touch $D/alt.stop; }
for i in $(seq 1 60); do tail -1 $D/alt.log | grep -q " stop$" && break; sleep 1; done; touch $D/pause.wt $D/pause.sg; sleep 3
f=$(fo); r=no
case "$f" in
  *vending*|*[Aa]d[Aa]ctivity*|*applovin*|*ads.*) log "광고·스토어 화면이라 열지 않음: $f";;
  *$WP*|*solitaire*|*[Ll]auncher*|*doomsday*)
    adb shell "input keyevent KEYCODE_HOME; sleep 2; am kill $WP; am kill net.supertreat.solitaire; sleep 2" >/dev/null 2>&1; m=$(mem)
    if [ "${m:-0}" -lt 1048576 ]; then log "여유 $((${m:-0} / 1024))MB < 1GB -> 열지 않음"
    else
      adb shell "am start --windowingMode 5 -n $DA" >/dev/null 2>&1
      for i in $(seq 1 12); do sleep 15; m=$(mem); f=$(fo)
        case "$f" in *doomsday*) ;; *) log "게임이 앞에 없음: $f"; break;; esac
        [ "${m:-9999999}" -lt 1048576 ] && { log "여유 $((m / 1024))MB < 1GB -> 중단"; break; }
        s=$(timeout 60 python dd_main.py 2>/dev/null | tail -1); [ "${s%% *}" = MAIN ] && { r=yes; sleep 30; break; }
      done
      cp $D/live/last.jpg $D/hold/dd_$(date +%m%d_%H%M).jpg
      [ $r = yes ] && { touch $ok; log "본 화면 확인, 여유 $((${m:-0} / 1024))MB ($s)"; } || log "본 화면 확인 못 함(${s:-판독 없음}) -> 다음 예약 때 다시"
      case "$(fo)" in *doomsday*) adb shell "input keyevent KEYCODE_HOME; sleep 2; am kill $DP" >/dev/null 2>&1;; *) log "닫을 때 다른 화면: $(fo)";; esac
    fi;;
  *) log "사용자 앱 등 다른 화면이라 열지 않음: $f";;
esac
touch $D/wt.fresh; rm -f $D/dd.busy
[ $stopped = 1 ] && { rm -f $D/alt.stop; nohup bash alt5.sh 3 15 >/dev/null 2>&1 & }
sleep 2
