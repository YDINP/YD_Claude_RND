#!/usr/bin/env bash
# 보상형 광고 한 편 보기: 봇 탭 멈춤 → (x y 있으면 탭) → 광고 끝날 때까지 기다림 → 뒤로가기로만 닫기.
# 광고 본문·«설치/스토어 열기»는 절대 누르지 않는다. Play 스토어·브라우저가 뜨면 즉시 뒤로가기.
# 사용: ad.sh [x y [cx cy]]   (x y = 광고 시작 버튼, cx cy = 광고 끝 카드의 X 자리. 창 모드라 뒤로가기가 안 먹는 경우가 많음)
D=D:/Temp/freecash-work/t2
T="$(dirname "$0")/t2.sh"
touch $D/pause; trap 'rm -f $D/pause' EXIT
top() { bash "$T" adb shell "dumpsys activity activities | grep -E 'topResumedActivity|ResumedActivity:'" | head -3; }
isad() { echo "$1" | grep -qiE 'ads|AdActivity|applovin|unity3d|ironsource|vungle|mbridge|pangle|bytedance|fyber|inmobi|mintegral|chartboost|facebook\.ads|moloco|bigo'; }
[ -n "$2" ] && bash "$T" adb shell input tap "$1" "$2"
sleep 5; t0=$(date +%s); seen=0
while :; do
  a=$(top); now=$(($(date +%s)-t0))
  if echo "$a" | grep -qE 'com\.android\.vending|com\.android\.chrome|browser'; then
    echo "$(date +%H:%M:%S) store/browser opened → back"; bash "$T" adb shell input keyevent 4; sleep 3; continue
  fi
  if isad "$a"; then
    seen=1
    # 보상형은 보통 15~30초. 35초 지나면 뒤로가기로 닫기 시도(끝난 광고만 닫힘)
    if [ $now -ge 35 ]; then if [ -n "$4" ] && [ $(( (now/6) % 2 )) = 0 ]; then bash "$T" adb shell input tap "$3" "$4"; else bash "$T" adb shell input keyevent 4; fi; sleep 6; else sleep 5; fi
  else
    [ $seen = 1 ] && { echo "$(date +%H:%M:%S) ad closed after ${now}s"; exit 0; }
    [ $now -ge 20 ] && { echo "$(date +%H:%M:%S) no ad activity seen"; exit 1; }
    sleep 3
  fi
  [ $now -ge 150 ] && { echo "$(date +%H:%M:%S) timeout, still: $a"; exit 2; }
done
