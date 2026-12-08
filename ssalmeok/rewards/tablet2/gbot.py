"""갓깨비 키우기 보조: 퀘스트 칸이 완료(빨간 머리띠)일 때만 그 칸을 눌러 받고,
5분마다 왼쪽 아래 수련(경지) 버튼 → 「수련」 몇 번(돌파 팝업은 아래 빈 곳 탭으로 닫음) → X 로 레벨을 올린다.
usage: t2.sh python ssalmeok/rewards/tablet2/gbot.py <분> [간격초] [win x0 y0 scale]
기본은 전체 화면 세로(1840x2944, 갓깨비가 앞에 있을 때만 누름).
win: 떠 있는 창 모드. 게임 화면 왼쪽 위가 (x0,y0)(스크린샷 픽셀), 배율 scale(창 폭/1840).
예) 오른쪽 창: win 1964 284 0.4587"""
import subprocess, sys, time, numpy as np, cv2

PKG = "com.zzsjkr.google"
QUEST = (912, 2440)
mins = float(sys.argv[1]) if len(sys.argv) > 1 else 60
gap = float(sys.argv[2]) if len(sys.argv) > 2 else 20
WIN = None
if len(sys.argv) > 6 and sys.argv[3] == "win":
    WIN = (float(sys.argv[4]), float(sys.argv[5]), float(sys.argv[6]))


def M(x, y):
    if not WIN:
        return (x, y)
    return (int(WIN[0] + x * WIN[2]), int(WIN[1] + y * WIN[2]))


def adb(*a, out=False):
    r = subprocess.run(["adb", *a], capture_output=True)
    return r.stdout if out else None


def front():
    if WIN:
        return True
    s = adb("shell", "dumpsys", "window", out=True).decode(errors="ignore")
    for line in s.splitlines():
        if "mCurrentFocus" in line:
            return PKG in line
    return False


LEVEL_BTN, TRAIN, BLANK, CLOSE = (150, 2390), (920, 2320), (920, 2900), (918, 2780)


def tap(xy, wait=0.6):
    adb("shell", "input", "tap", *map(str, M(*xy)))
    time.sleep(wait)


def train():
    tap(LEVEL_BTN, 2.5)
    if not front():
        return
    for _ in range(6):
        tap(BLANK)
        tap(TRAIN)
    tap(BLANK)
    tap(CLOSE, 2)
    print(time.strftime("%H:%M:%S"), "train", flush=True)


end = time.time() + mins * 60
taps = 0
last_train = 0
while time.time() < end:
    if front() and time.time() - last_train > 300:
        last_train = time.time()
        train()
    if front():
        img = cv2.imdecode(np.frombuffer(adb("exec-out", "screencap", "-p", out=True), np.uint8), 1)
        if img is not None and (WIN or img.shape[0] > img.shape[1]):
            (x1, y1), (x2, y2) = M(700, 2384), M(1040, 2416)
            b, g, r = img[y1:y2 + 1, x1:x2].reshape(-1, 3).mean(0)
            if r - b > 40:
                adb("shell", "input", "tap", *map(str, M(*QUEST)))
                taps += 1
                print(time.strftime("%H:%M:%S"), "quest claim", taps, flush=True)
    time.sleep(gap)
print("done taps", taps)
