"""태블릿2 봇 공용: 같은 자리(±25px) 탭이 30초 안 간격으로 10번 연속이면 «STALL repeat» 를 찍고 60초 쉼(stall-watch 가 세션을 깨움).
봇의 _hrun(탭 흔들기 훅)에서 흔들기 전 좌표로 부른다. 일부러 반복하는 탭(포커스 되찾기 등)은 EXEMPT 에 넣는다."""
import os, time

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


_pay = [0.0, False]


def paywall(run, sleep=time.sleep):
    """탭 직전 호출. 앞에 Play 스토어/결제 시트(com.android.vending)가 떠 있으면 True — 탭을 건너뛰고 뒤로가기 후 STALL.
    3초 안에 다시 부르면 지난 결과를 씀(adb 부담 줄이기)."""
    if time.time() - _pay[0] < 3:
        return _pay[1]
    _pay[0] = time.time()
    out = run(["adb", "shell", "dumpsys activity activities | grep topResumedActivity"], capture_output=True).stdout
    hit = b"com.android.vending" in (out or b"")
    _a = "D:/Temp/freecash-work/t2/allow.store"   # 총괄이 오퍼 무료 설치 중일 때만 손으로 만듦 — 5분 지나면 무효
    if hit and os.path.exists(_a) and time.time() - os.path.getmtime(_a) < 300:
        hit = False
    _pay[1] = hit
    if hit:
        run(["adb", "shell", "input", "keyevent", "4"], capture_output=True)
        print(time.strftime("%H:%M:%S"), "STALL paywall/store on top -> back, tap skipped", flush=True)
        sleep(3)
    return hit
