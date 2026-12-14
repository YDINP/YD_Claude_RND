#!/bin/bash
# stream.sh OUTDIR [fps]  - keep OUTDIR/last.jpg updated from a live screen stream (half of native size:
# landscape 1472x920 = tapq.sh basis, portrait 920x1472). Reading last.jpg is instant; screencap -p takes ~2.7 s.
# Run in background:  tablet1: bash stream.sh D:/Temp/freecash-work/live
#                     tablet2: bash ssalmeok/rewards/tablet2/t2.sh bash ssalmeok/rewards/freecash/scripts/stream.sh D:/Temp/freecash-work/t2/live
# - One instance per OUTDIR (OUTDIR/stream.pid); a second start exits.
# - screenrecord stops every <=3 min, so the loop restarts it.
# - Rotation: screenrecord keeps the size it started with, so a watcher polls the display orientation every 3 s
#   and kills the device-side screenrecord when it changes; the loop then restarts with the new size.
FF=$(ls -d "$LOCALAPPDATA"/Microsoft/WinGet/Packages/Gyan.FFmpeg*/ffmpeg-*/bin 2>/dev/null | head -1)/ffmpeg.exe
out=${1:?outdir}; fps=${2:-4}; mkdir -p "$out"
if [ -f "$out/stream.pid" ] && kill -0 "$(cat "$out/stream.pid")" 2>/dev/null; then
  echo "stream already running for $out (pid $(cat "$out/stream.pid"))"; exit 0
fi
echo $$ > "$out/stream.pid"
orient() { adb shell dumpsys input 2>/dev/null | grep -m1 -o 'orientation=[0-9]' | tr -dc 0-9; }
(
  last=$(orient)
  while kill -0 $$ 2>/dev/null; do
    sleep 3; now=$(orient)
    if [ -n "$now" ] && [ "$now" != "$last" ]; then
      echo "$(date +%H:%M:%S) rotation $last->$now, restart" >> "$out/stream.log"
      adb shell pkill -INT screenrecord >/dev/null 2>&1; last=$now
    fi
  done
) &
trap 'kill %1 2>/dev/null; rm -f "$out/stream.pid"' EXIT
while true; do
  # 기기에서 절반 크기로 녹화 → PC ffmpeg 디코딩 메모리 절감(전체 해상도 디코딩 시 536MB, 12/8 23:40)
  o=$(orient); if [ "$o" = 0 ] || [ "$o" = 2 ]; then sz=920x1472; else sz=1472x920; fi  # 12/14 12:5x: orient 가 빈 값(dumpsys Broken pipe)이면 세로로 잡혀 판 인식이 깨짐 → 기본 가로
  adb exec-out screenrecord --output-format=h264 --size $sz --bit-rate 2000000 --time-limit 170 - \
    | "$FF" -loglevel error -threads 1 -f h264 -i - -vf "fps=$fps" -q:v 4 -update 1 -y "$out/last.jpg"
  sleep 0.5
done
