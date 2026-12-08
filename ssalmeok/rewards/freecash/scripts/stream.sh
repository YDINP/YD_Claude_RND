#!/bin/bash
# stream.sh OUTDIR [fps]  - keep OUTDIR/last.jpg updated from a live screen stream (width 1472).
# Reading last.jpg is instant; a screencap -p over wireless adb takes ~2.7 s.
# Run in background:  tablet1: bash stream.sh D:/Temp/freecash-work/live
#                     tablet2: bash ssalmeok/rewards/tablet2/t2.sh bash stream.sh D:/Temp/freecash-work/t2/live
# Same 1472-wide basis as tapq.sh. screenrecord stops every <=3 min, so the loop restarts it.
FF=$(ls -d "$LOCALAPPDATA"/Microsoft/WinGet/Packages/Gyan.FFmpeg*/ffmpeg-*/bin 2>/dev/null | head -1)/ffmpeg.exe
out=${1:?outdir}; fps=${2:-4}; mkdir -p "$out"
while true; do
  adb exec-out screenrecord --output-format=h264 --bit-rate 4000000 --time-limit 170 - \
    | "$FF" -loglevel error -f h264 -i - -vf "fps=$fps,scale=1472:-2" -q:v 4 -update 1 -y "$out/last.jpg"
  sleep 0.5
done
