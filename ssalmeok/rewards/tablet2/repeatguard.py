"""태블릿2 봇 공용: 같은 자리(±25px) 탭이 10번 연속이면 «STALL repeat» 를 찍고 60초 쉼(stall-watch 가 세션을 깨움).
봇의 _hrun(탭 흔들기 훅)에서 흔들기 전 좌표로 부른다. 일부러 반복하는 탭(포커스 되찾기 등)은 EXEMPT 에 넣는다."""
import time

EXEMPT = set()
_last = [None, 0]


def check(x, y, sleep=time.sleep):
    if any(abs(x - ex) < 25 and abs(y - ey) < 25 for ex, ey in EXEMPT):
        return
    p = _last[0]
    _last[1] = _last[1] + 1 if p and abs(p[0] - x) < 25 and abs(p[1] - y) < 25 else 1
    _last[0] = (x, y)
    if _last[1] >= 10:
        print(time.strftime("%H:%M:%S"), "STALL repeat tap", (x, y), flush=True)
        _last[1] = 0
        sleep(60)
