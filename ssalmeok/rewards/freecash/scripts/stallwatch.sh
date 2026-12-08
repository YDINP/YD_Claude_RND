#!/usr/bin/env bash
# 봇 로그를 5초마다 보다가 새 STALL 줄(또는 봇 종료)이 생기면 출력하고 끝낸다. 세션은 run_in_background 로 띄워 두고, 끝나면 처리 후 다시 띄운다.
# 사용: stallwatch.sh <로그> [<로그> ...]   (최대 대기 시간 STALL_MAX 초, 기본 1800)
declare -A base
for f in "$@"; do n=$(grep -ac STALL "$f" 2>/dev/null); base[$f]=${n:-0}; done
end=$(( $(date +%s) + ${STALL_MAX:-1800} ))
while [ "$(date +%s)" -lt "$end" ]; do
  for f in "$@"; do
    n=$(grep -ac STALL "$f" 2>/dev/null); n=${n:-0}
    if [ "$n" -gt "${base[$f]}" ]; then echo "$f: $(grep -a STALL "$f" | tail -1)"; exit 0; fi
    if grep -aq "^.*end \(sold\|plays\)\|done used\|Traceback" "$f" 2>/dev/null; then echo "$f: 끝남/오류 $(tail -1 "$f")"; exit 0; fi
  done
  sleep 5
done
echo "timeout 점검 시간"
