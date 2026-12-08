#!/usr/bin/env bash
# 봇 로그를 5초마다 보다가 새 STALL 줄·마지막 20줄 동일 반복(또는 봇 종료)이 생기면 출력하고 끝낸다. 세션은 run_in_background 로 띄워 두고, 끝나면 처리 후 다시 띄운다.
# 사용: stallwatch.sh <로그> [<로그> ...]   (최대 대기 STALL_MAX 초, 기본 180 → «TICK» 출력 = 3분 점검 타이머 겸용)
# 세션은 깨어날 때마다 처리·판단 1줄 기록 후 마지막 동작으로 이 스크립트 하나만 다시 run_in_background.
declare -A base
for f in "$@"; do n=$(grep -ac STALL "$f" 2>/dev/null); base[$f]=${n:-0}; done
end=$(( $(date +%s) + ${STALL_MAX:-180} ))
while [ "$(date +%s)" -lt "$end" ]; do
  for f in "$@"; do
    n=$(grep -ac STALL "$f" 2>/dev/null); n=${n:-0}
    if [ "$n" -gt "${base[$f]}" ]; then echo "STALL $f: $(grep -a STALL "$f" | tail -1)"; exit 0; fi
    # 시각을 뺀 마지막 20줄이 전부 같으면(같은 동작 반복) STALL
    if [ "$(tail -20 "$f" 2>/dev/null | wc -l)" -ge 20 ] && [ "$(tail -20 "$f" | sed 's/^[0-9:]* //' | sort -u | wc -l)" -eq 1 ]; then echo "STALL $f: repeat20 $(tail -1 "$f")"; exit 0; fi
    if grep -aq "^.*end \(sold\|plays\)\|done used\|Traceback" "$f" 2>/dev/null; then echo "STALL $f: 끝남/오류 $(tail -1 "$f")"; exit 0; fi
    # 로그가 120초 넘게 안 늘면 STALL
    age=$(( $(date +%s) - $(stat -c %Y "$f" 2>/dev/null || date +%s) ))
    lim=120; case "$f" in sl*) lim=300;; esac; if [ "$age" -gt "$lim" ]; then echo "STALL $f: 로그 ${age}s 정지 $(tail -1 "$f")"; exit 0; fi
  done
  sleep 5
done
echo "TICK"
