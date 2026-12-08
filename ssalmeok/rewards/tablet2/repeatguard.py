"""태블릿2 봇 공용: 같은 자리(±25px) 탭이 30초 안 간격으로 10번 연속이면 «STALL repeat» 를 찍고 60초 쉼(stall-watch 가 세션을 깨움).
봇의 _hrun(탭 흔들기 훅)에서 흔들기 전 좌표로 부른다. 일부러 반복하는 탭(포커스 되찾기 등)은 EXEMPT 에 넣는다."""
import time

EXEMPT = set()
_last = [None, 0, 0.0]


def check(x, y, sleep=time.sleep):
    if any(abs(x - ex) < 25 and abs(y - ey) < 25 for ex, ey in EXEMPT):
        return
    p = _last[0]
    near = p and abs(p[0] - x) < 25 and abs(p[1] - y) < 25 and time.time() - _last[2] < 30   # 30초 넘게 띄엄띄엄 누르는 건 정상(예: 집 업그레이드)
    _last[1] = _last[1] + 1 if near else 1
    _last[0] = (x, y); _last[2] = time.time()
    if _last[1] >= 10:
        print(time.strftime("%H:%M:%S"), "STALL repeat tap", (x, y), flush=True)
        _last[1] = 0
        sleep(60)
