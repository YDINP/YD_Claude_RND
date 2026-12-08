#!/bin/bash
# usage: tapq.sh x y [wait] [out]
# 좌표 = 스크린샷을 1472x920 으로 줄인 그림 기준(분할·전체 화면 공통). 탭 후 wait초 뒤 out(기본 q.png)과 축소본 q_s.png 저장
adb shell input tap $(( $1*2 )) $(( $2*2 )); sleep ${3:-3}
OUT=${4:-q.png}; adb exec-out screencap -p > "$OUT"
python -c "import cv2,sys;i=cv2.imread(sys.argv[1]);cv2.imwrite(sys.argv[1].replace('.png','_s.png'),cv2.resize(i,(1472,920)))" "$OUT"
