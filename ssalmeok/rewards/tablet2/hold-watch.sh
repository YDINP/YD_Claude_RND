#!/bin/bash
# hold-watch.sh — 하루 홀딩용 바깥 감시(작업 스케줄러 5분마다). 탭 없음. 교대(alt5)·화면 영상·배터리 감시가 죽으면 다시 켬. 기록은 hold_alert.log 에만
# 끄기: touch D:/Temp/freecash-work/t2/hold.off
cd "$(dirname "$0")" || exit; D=D:/Temp/freecash-work/t2; L=$D/hold_alert.log
export ANDROID_ADB_SERVER_PORT=5038 ANDROID_SERIAL="$(tr -d '\r\n' < serial.txt)" PYTHONIOENCODING=utf-8
[ -f $D/hold.off ] && exit
log() { echo "$(date '+%m/%d %H:%M:%S') $*" >> $L; }
once() { local f=$D/hold/said.$1; [ -f $f ] && [ $(( $(date +%s) - $(stat -c %Y $f) )) -lt 3600 ] && return; touch $f; shift; log "$*"; }   # 같은 말은 1시간에 한 번
age() { echo $(( $(date +%s) - $(stat -c %Y "$1" 2>/dev/null || echo 0) )); }
[ -f $D/dd.busy ] && [ $(age $D/dd.busy) -lt 900 ] && exit
st=$(timeout 20 adb get-state 2>/dev/null | tr -d '\r')
[ "$st" = device ] || { timeout 20 adb connect "$ANDROID_SERIAL" >/dev/null 2>&1; once adb "태블릿 연결 끊김($st) -> 다시 연결 시도"; exit; }
free=$(powershell -NoProfile -Command "[int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB)" 2>/dev/null | tr -dc 0-9)
[ "$(age $D/live/last.jpg)" -gt 120 ] && { if [ "${free:-0}" -ge 6 ]; then log "화면 영상 멈춤 -> 다시 켬"; powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='bash.exe'\" | ?{ \$_.CommandLine -match 'stream.sh D:/Temp/freecash-work/t2/live' } | %{ Stop-Process -Id \$_.ProcessId -Force }" >/dev/null 2>&1; nohup bash ../freecash/scripts/stream.sh D:/Temp/freecash-work/t2/live >/dev/null 2>&1 & sleep 10; else once mem "PC 여유 ${free}GB -> 영상 안 켬"; fi; }
for h in wt sg; do [ -f $D/$h.hold ] && once hold$h "$h 봇 정지 중: $(head -c 100 $D/$h.hold)"; done
if [ -f $D/alt.stop ]; then once stop "alt.stop 있음(배터리·손 작업) -> 교대 안 켬: $(tail -1 $D/batt.log | cut -c1-80)"
elif [ "$(age $D/alt.beat)" -gt 420 ]; then
  if [ "${free:-0}" -ge 6 ]; then log "교대(alt5) 멈춤 $(age $D/alt.beat)초 -> 다시 켬"; nohup bash alt5.sh 3 15 >/dev/null 2>&1 & else once mem "PC 여유 ${free}GB -> 교대 안 켬"; fi
fi
[ "$(age $D/wtbot.log)" -gt 1800 ] && once wtidle "wtbot 기록 30분 없음: $(tail -1 $D/wtbot.log | cut -c1-80)"
[ "$(age $D/batt.log)" -gt 1500 ] && { log "배터리 감시 멈춤 -> 다시 켬"; nohup bash batt.sh >/dev/null 2>&1 & }
date +%s > $D/hold/watch.beat
