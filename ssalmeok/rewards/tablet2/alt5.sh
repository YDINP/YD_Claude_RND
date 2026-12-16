#!/bin/bash
# alt5.sh [SGH분] [동시분] — 12/16 00:2x 사용자 지시 병렬: Wasteland(포커스 없어도 돎) 상시 + 살 것 없을 때 고블린은 SGH 수확 뒤 시간당 90초만, SGH 는 수확 준비 때만. 아래 함수는 alt4 와 같음
# 12/16 16:1x 고블린 중단(사용자 결정): 고블린 봇·90초 차례·창 띄우기 없앰. 시간은 Wasteland 로, SGH 시간당 수확은 유지
# alt4.sh = alt3 + 무인용(12/15 23:1x 코디): SGH 는 수확 60분 지났거나 입장 가능할 때만, 막힌 게임은 새로 띄우기, 정지 파일 자동 해제(결제 제외), 죽은 봇·wake 되살리기, 멈춘 영상 재시작
# alt4.sh [SGH분] [WT분] [고블린분] — 세 게임 교대(12/15 21:0x, alt.sh 대신). 한 번에 한 게임만 앞·봇 가동, 나머지는 pause 파일로 정지.
# 메모리: 앞으로 띄운 뒤 여유 1GB 미만이면 안 쓰는 게임을 am kill(백그라운드만 내려감, force-stop 아님) — SGH → WT → 고블린 순.
# t2.sh bash alt3.sh 4 12 20   (백그라운드). 끄려면 D:/Temp/freecash-work/t2/alt.stop
D=D:/Temp/freecash-work/t2; S=${1:-4}; W=${2:-12}; G=${3:-20}
SP=net.supertreat.solitaire; SA=$SP/com.playtika.unity.plugincomposition.CompositeActivity
WP=com.rockbite.idlezombie; WA=$WP/com.rockbite.engine.AndroidLauncher
GP=com.goblins.idle.merge.game; GA=$GP/com.unity3d.player.UnityPlayerActivity
log() { echo "$(date '+%m/%d %H:%M:%S') $*" >> $D/alt.log; }
gm_idle() {
  last=$(grep -av TAPLOG $D/gmbot.log | tail -1 | tr -d '\r'); rt=$(echo "$last" | grep -oE '[0-9:]{8} rest [0-9]+$')
  echo "$last" | grep -qE '(^| )done [0-9]+$' && return 0
  [ -n "$rt" ] || return 1
  set -- $rt; e=$(( $(date +%s) - $(date -d "$1" +%s) )); [ $e -lt 0 ] && e=$((e + 86400)); [ $e -lt $3 ]
}
beat() { date +%s > $D/alt.beat; }
age() { echo $(( $(date +%s) - $(stat -c %Y "$1" 2>/dev/null || echo 0) )); }
sgh_ready() {   # 마지막 수확 + 60분. 실패하면 10분 뒤 한 번만 다시(2분), 그것도 실패면 1시간 쉼(12/16 03:0x 코디)
  local l=$(grep -a "harvest got" $D/sgbot.log | tail -1 | cut -c1-14) e
  [ -f $D/sg.fail2 ] && { [ $(age $D/sg.fail2) -lt 3600 ] && return 1; rm -f $D/sg.fail1 $D/sg.fail2; }
  [ -f $D/sg.fail1 ] && { [ $(age $D/sg.fail1) -lt 600 ] && return 1; return 0; }
  [ -n "$l" ] || return 0
  e=$(( $(date +%s) - $(date -d "$(date +%Y)/${l:0:5} ${l:6:8}" +%s) )); [ $e -lt 0 ] || [ $e -ge 3600 ] && return 0
  return 1
}
sgh_turn() {
  local n0=$(grep -ac "harvest got" $D/sgbot.log) m=${S1:-$S}; S1=""; [ -f $D/sg.fail1 ] && m=2
  sg_wait && turn sgh $m $SA pause.sg $D/sg.hold $WP $GP; sg_off
  if [ $(grep -ac "harvest got" $D/sgbot.log) -gt $n0 ]; then rm -f $D/sg.fail1 $D/sg.fail2
  elif [ -f $D/sg.fail1 ]; then touch $D/sg.fail2; log "sgh harvest failed twice -> 1h"
  else touch $D/sg.fail1; log "sgh harvest failed -> retry in 10m"; fi
}
bots() {   # 죽은 봇만 같은 인자로 다시 켬
  local p=$(powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='python.exe'\" | ForEach-Object { \$_.CommandLine }" 2>/dev/null); [ -n "$p" ] || return
  echo "$p" | grep -q "wtbot.py" || { log "wtbot dead -> restart"; PYTHONIOENCODING=utf-8 PYTHONWARNINGS=ignore nohup python wtbot.py 1440 1960 211 >> $D/wtbot.log 2>&1 & }
  [ $(age $D/wake.beat) -gt 300 ] && { log "wake.sh dead -> restart"; nohup bash wake.sh >/dev/null 2>&1 & }
}
unhold() {   # 이름 파일 분: 결제(vending·Play 결제·gm.hold)는 사람이 볼 때까지 그대로
  [ -f "$2" ] || return; grep -qi "vending\|Play 결제" "$2" && return
  [ $(age "$2") -ge $(($3 * 60)) ] && { log "$1 hold cleared after $3m: $(head -c 60 "$2")"; rm -f "$2"; touch $D/$1.fresh; }
}
mem() { adb shell "grep MemAvailable /proc/meminfo" 2>/dev/null | tr -dc 0-9; }
sg_on() { PYTHONIOENCODING=utf-8 PYTHONWARNINGS=ignore nohup bash botpy.sh sgbot.py 1440 >> $D/sgbot.log 2>&1 & }   # SGH 봇은 수확 차례에만(PC·그래픽 메모리 2~3GB 절약)
sg_wait() {   # 봇이 실제로 켜진 뒤(로그 start) SGH 를 앞으로 — 그동안 Wasteland 는 계속. 2분 안에 안 켜지면 이번 차례 넘김
  local n0=$(grep -ac " start " $D/sgbot.log) i; sg_on; [ -f $D/wt.hold ] || rm -f $D/pause.wt
  for i in $(seq 1 40); do beat; sleep 3; [ $(grep -ac " start " $D/sgbot.log) -gt $n0 ] && return 0; done
  log "sgbot not up in 2m -> skip sgh"; return 1
}
sg_off() { powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='python.exe'\" | ?{ \$_.CommandLine -match 'sgbot.py' } | %{ Stop-Process -Id \$_.ProcessId -Force }" >/dev/null 2>&1; }
turn() {   # 이름 분 액티비티 pause파일 hold파일 내릴패키지들
  local n=$1 m=$2 a=$3 p=$4 h=$5; shift 5
  [ "$m" = 0 ] && return
  [ -f "$h" ] && { log "$n skipped ($(basename $h): $(head -c 60 "$h"))"; return 1; }
  touch $D/pause.sg $D/pause.wt $D/pause.gmbot; sleep 3
  adb shell "input keyevent KEYCODE_HOME; sleep 1; $([ -f $D/$n.fresh ] && echo "sleep 2; am kill ${a%%/*}; sleep 1;") am start --windowingMode 5 -n $a" >/dev/null 2>&1; sleep 4
  [ -f $D/$n.fresh ] && { rm -f $D/$n.fresh; log "$n fresh start"; sleep 15; }
  local k="" f=$(mem)
  for q in "$@"; do [ "${f:-9999999}" -ge 1000000 ] && break; adb shell "am kill $q" >/dev/null 2>&1; sleep 2; f=$(mem); k="$k ${q##*.}"; done
  rm -f $D/$p; log "$n ${m}m (mem $((${f:-0} / 1024))MB${k:+, killed$k})"
  for i in $(seq 1 $((m * 6))); do
    [ -f $D/alt.stop ] && break
    [ -f $D/$p ] || [ -f "$h" ] && { log "$n paused (stall/hold) -> next"; break; }
    [ $n = goblin ] && gm_idle && { log "gmbot idle ($last) -> next"; break; }
    beat; sleep 10
    if [ $((i % 6)) = 0 ]; then md=$(md5sum $D/live/last.jpg 2>/dev/null | cut -c1-32); [ "$md" = "$md0" ] && fz=$((fz + 1)) || fz=0; md0=$md
      [ $fz -ge 2 ] && { log "stream frozen 2m -> screenrecord restart"; adb shell "pkill -INT screenrecord" >/dev/null 2>&1; fz=0; }; fi
  done
  touch $D/$p
}
fo() { adb shell "dumpsys window | grep -m1 mCurrentFocus" 2>/dev/null; }
front() { adb shell "am start --windowingMode 5 -n $1" >/dev/null 2>&1; }
duo() {   # 분: 두 창 나란히. gs=고블린 조각 초
  local m=$1 end=$(( $(date +%s) + $1 * 60 )) low=0 gsum=0 n=0 f lowg=0 tm=0
  touch $D/pause.sg $D/pause.wt $D/pause.gmbot; sleep 3
  if [ -n "$HOMEFIRST" ] || [ -f $D/wt.fresh ]; then
    case "$(fo)" in *vending*|*AdActivity*|*ads.*) log "pay/ad on top -> no kill";; *) adb shell "input keyevent KEYCODE_HOME; sleep 3; am kill $SP; am kill $GP; $([ -f $D/wt.fresh ] && echo "am kill $WP;") sleep 1" >/dev/null 2>&1;; esac
    [ -f $D/wt.fresh ] && { rm -f $D/wt.fresh; log "wt fresh start"; }
    HOMEFIRST=""
  fi
  front $WA; sleep 4; [ -f $D/wt.hold ] || rm -f $D/pause.wt
  log "duo ${m}m (mem $(( $(mem) / 1024 ))MB)"
  while [ $(date +%s) -lt $end ] && [ ! -f $D/alt.stop ]; do
    beat; sleep 5; n=$((n + 1))
    [ -f $D/pause.wt ] && { log "wt paused -> 60s"; for i in 1 2 3 4 5 6; do beat; sleep 10; done; break; }
    if [ $((n % 6)) = 0 ]; then f=$(mem); [ -n "$f" ] && [ $f -lt 819200 ] && low=$((low + 1)) || low=0
      [ $low -ge 4 ] && [ $lowg = 0 ] && { lowg=1; log "mem <0.8GB 2m"; }; fi
    if [ $((n % 12)) = 0 ]; then md=$(md5sum $D/live/last.jpg 2>/dev/null | cut -c1-32); [ "$md" = "$md0" ] && fz=$((fz + 1)) || fz=0; md0=$md
      [ $fz -ge 2 ] && { log "stream frozen 2m -> screenrecord restart"; adb shell "pkill -INT screenrecord" >/dev/null 2>&1; fz=0; }; fi
  done
  touch $D/pause.wt $D/pause.gmbot; log "duo end"
}
old=$(cat $D/alt.pid 2>/dev/null); if [ -n "$old" ] && [ "$old" != $$ ] && grep -aq "alt[0-9]*.sh" /proc/$old/cmdline 2>/dev/null; then kill -9 $old; log "old alt $old killed"; fi   # 12/16 01:00 두 개가 같이 돌아 서로 멈춤 파일을 건드림 → 항상 하나만
lastg=0; rm -f $D/alt.stop; echo $$ > $D/alt.pid; HOMEFIRST=1
while [ ! -f $D/alt.stop ]; do
  beat; bots; unhold wt $D/wt.hold 30; unhold sgh $D/sg.hold 60
  if sgh_ready && [ ! -f $D/sg.hold ]; then sgh_turn; HOMEFIRST=1; [ -f $D/alt.stop ] && break; fi
  [ -f $D/sg.fail1 ] && [ ! -f $D/sg.fail2 ] && duo 10 || duo $W
done
log "stop"
