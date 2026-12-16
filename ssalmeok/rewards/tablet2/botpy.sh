#!/bin/bash
# botpy.sh 봇.py 인자… — 그래픽 메모리 여유 2.5GB 이상이면 GPU 환경(D:/AI/venvs/t2bot), 아니면 공용 파이썬(CPU)으로 실행.
# 도는 중 그래픽 메모리가 모자라 봇이 죽으면 alt4 가 다음 차례에 이걸로 다시 켜므로 그때 CPU 로 내려감.
P=D:/AI/venvs/t2bot/Scripts/python.exe
free=$(nvidia-smi --query-gpu=memory.free --format=csv,noheader,nounits 2>/dev/null | head -1 | tr -dc 0-9)
[ -x "$P" ] && [ "${free:-0}" -ge 2500 ] || P=python
echo "$(date '+%m/%d %H:%M:%S') $1 -> $P (free ${free:-?}MB)" >> D:/Temp/freecash-work/t2/alt.log
exec "$P" "$@"
