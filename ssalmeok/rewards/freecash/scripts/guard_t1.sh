#!/bin/bash
export ANDROID_SERIAL=$(cat D:/Temp/freecash-work/t1/serial.txt 2>/dev/null || echo 100.84.16.7:45045)  # 13:32 localhost:6520(오프라인)이 붙어 adb 가 기기를 못 고름
# 3분 TICK + OOM 복구(코디 12/10 16:3x): 봇이 죽으면 PC 여유 메모리 6GB 이상일 때만 같은 인자로 재시작, 같은 봇 3회 연속이면 멈추고 보고
W=D:/Temp/freecash-work; T=$W/t1; S="C:/Users/parkk/orca/workspaces/YD_Claude_RND/쌀먹/ssalmeok/rewards/freecash/scripts"
D=$T/decision.log; declare -A N L SEEN  # SEEN: 이 guard 가 살아 있는 걸 본 봇만 OOM 복구(코디 12/22 04:1x: 일부러 멈춘 봇 되살리지 않기)
procs() { powershell -NoProfile -Command "Get-CimInstance Win32_Process | ? { \$_.CommandLine } | % { \$_.CommandLine }" 2>/dev/null; }
freegb() { powershell -NoProfile -Command "Add-Type -AssemblyName Microsoft.VisualBasic; [math]::Round((New-Object Microsoft.VisualBasic.Devices.ComputerInfo).AvailablePhysicalMemory/1GB,1)" 2>/dev/null | tr -d '\r'; }  # 사용 가능 메모리(대기 캐시 포함)
nextlog() { n=$(ls $W/$1_r*.log 2>/dev/null | grep -o "$1_r[0-9]*" | grep -o '[0-9]*$' | sort -n | tail -1); echo $W/$1_r$((n+1)).log; }
start() {
  case $1 in
    shbot) (cd "$S"; SH_FS=1 SH_UPG="1160,1355,1550,1745" SH_Y=1505 SH_CARD="1280,1210;1370,1220;1470,1210;1570,1220;1660,1210" SH_TURN=150 PYTHONUTF8=1 nohup python shbot.py 14400 > $(nextlog sh) 2>&1 &) ;;
    slbot) st=$(cat $T/slime_last.txt 2>/dev/null); (cd "$S"; SL_LIGHT=1 SL_TURN_FROM=150 SL_STAGE=${st:-77} SL_WIN="5 1180 401 650" PYTHONUTF8=1 nohup python slbot.py 14400 > $(nextlog sl) 2>&1 &) ;;
    wwbot) (cd "$S"; PYTHONUTF8=1 nohup python wwbot.py 14400 > $(nextlog ww) 2>&1 &) ;;
    hwbot) (cd "$S"; PYTHONUTF8=1 nohup python hwbot.py 43200 > $(nextlog hw) 2>&1 &) ;;
    mcbot) (cd "$S"; PYTHONUTF8=1 nohup python mcbot.py 43200 > $(nextlog mc) 2>&1 &) ;;
    stream) (nohup bash $T/stream_pk.sh $W/live > /dev/null 2>&1 &) ;;
    prog_loop) (nohup bash $T/prog_loop.sh > /dev/null 2>&1 &) ;;
  esac
}
while true; do
  export ANDROID_SERIAL=$(cat D:/Temp/freecash-work/t1/serial.txt 2>/dev/null || echo 100.84.16.7:45045)
 
  sh=$(ls -t $W/sh_r*.log | head -1); sl=$(ls -t $W/sl_r*.log | head -1)
  a=$(grep -v "not game screen" "$sh" | grep -E "^[0-9]" | tail -1 | cut -c1-70)
  b=$(grep -E "^[0-9].*stage [0-9]+/900" "$sl" | tail -1 | cut -c1-30)
  c=$(grep -E "^[0-9]" "$sl" | tail -1 | cut -c1-50)
  [ -f $T/shbot.hold ] && [ -f $T/slbot.hold ] || echo "$(date +%H:%M) TICK SH[$(basename $sh .log)] $a | SL[$(basename $sl .log)] $b · $c" >> $D  # 코디 12/12 11:56: SH·SL 둘 다 정지면 TICK 줄 생략
  P=$(procs)
  for bot in shbot slbot wwbot hwbot mcbot stream prog_loop; do
    pat=$bot.py; [ $bot = prog_loop ] && pat=prog_loop.sh; [ $bot = stream ] && pat="stream_pk.sh $W/live"
    [ -f $T/$bot.hold ] && { unset "SEEN[$bot]"; continue; }  # 일부러 멈춘 봇(손작업·3회 연속): 살아 있어도 표시만 지우고 건드리지 않음, hold 파일은 지우지 않음
    if echo "$P" | grep -q "$pat"; then SEEN[$bot]=1; [ $(( $(date +%s) - ${L[$bot]:-0} )) -gt 1800 ] && N[$bot]=0; continue; fi
    [ -n "${SEEN[$bot]}" ] || continue  # 이 guard 가 돌아가는 걸 본 적 없는 봇(일부러 꺼 둔 것)은 다시 켜지 않음
    if [ "${N[$bot]:-0}" -ge 3 ]; then echo "$(date +%H:%M) OOM 복구 중단 $bot 3회 연속 죽음 → 코디 보고" >> $D; touch $T/$bot.hold
      orca orchestration send --from term_57b420ca-f93e-4e71-817b-559c4be24fe1 --type status --subject "t1 $bot 3회 연속 죽음" --body "OOM 자동 복구 3회 뒤에도 $bot 이 계속 꺼져 재시작 멈춤(t1/$bot.hold). 여유 $(freegb)GB" >/dev/null 2>&1; continue; fi
    g=$(freegb); if awk "BEGIN{exit !(${g:-0} >= 6)}"; then start $bot; N[$bot]=$(( ${N[$bot]:-0} + 1 )); L[$bot]=$(date +%s); echo "$(date +%H:%M) OOM 복구 $(date +%H:%M) $bot 여유 ${g} GB (${N[$bot]}회째)" >> $D
    else echo "$(date +%H:%M) $bot 꺼짐, 여유 ${g} GB < 6 → 다음 TICK" >> $D; fi
  done
  # 코디 20:4x: 자정 연쇄 예약 프로세스 생존 점검(메모리 회수로 죽으면 같은 예약으로 다시 띄움)
  hh=$(date +%H%M)
  for job in noah_reset dungeon_daily; do
    echo "$P" | grep -q "t1/$job.sh" && continue
    [ -f $T/$job.hold ] && continue
    if [ $job = noah_reset ]; then
      if [ "$hh" -lt 0003 ]; then na="$(date +%F) 00:03"; else na="$(date -d tomorrow +%F) 00:03"; fi  # noah_reset 은 한 번 돌고 끝나므로 다음 00:03 으로 다시 예약
      (NOAH_AT="$na" nohup bash $T/noah_reset.sh >/dev/null 2>&1 &)
    else (nohup bash $T/dungeon_daily.sh >/dev/null 2>&1 &); fi
    echo "$(date +%H:%M) 예약 복구: $job 꺼져 있어 다시 예약" >> $D
  done
  # 게임 앱: 작업 목록에 없고 광고 중이 아니면 다시 띄움(force-stop 금지)
  stk=$(adb shell am stack list 2>/dev/null); top=$(adb shell dumpsys activity activities 2>/dev/null | grep -m1 topResumedActivity)
  if ! echo "$top" | grep -qiE "applovin|AdActivity|vending"; then
    [ -f $T/sh.pause ] || echo "$stk" | grep -q games.midnite.sid || { adb shell am start --windowingMode 1 -n games.midnite.sid/com.singular.unitybridge.SingularUnityActivity >/dev/null 2>&1; echo "$(date +%H:%M) 앱 복구 SH am start" >> $D; }
    if [ ! -f $T/slime.off ] && ! echo "$stk" | grep -q slimeidle; then  # 코디 10:1x: 슬라임 칸 교체 — slime.off 면 다시 띄우지 않음 adb shell am start --windowingMode 5 -n com.loadcomplete.slimeidle/com.loadcomplete.UnityPlayerActivityExtension >/dev/null 2>&1; sleep 8
      t=$(adb shell am stack list | grep slimeidle | grep -o 'taskId=[0-9]*' | head -1 | cut -d= -f2); [ -n "$t" ] && adb shell am task resize $t 5 1180 406 1830; echo "$(date +%H:%M) 앱 복구 슬라임 am start + 창 5,1180-406,1830" >> $D; fi
  fi
  sleep 180
done
