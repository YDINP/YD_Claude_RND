"""갓깨비 키우기 보조: 퀘스트 칸이 완료(빨간 머리띠)일 때만 그 칸을 눌러 받고,
5분마다 왼쪽 아래 수련(경지) 버튼 → 「수련」 몇 번(돌파 팝업은 아래 빈 곳 탭으로 닫음) → X 로 레벨을 올린다.
usage: t2.sh python ssalmeok/rewards/tablet2/gbot.py <분> [간격초] [win x0 y0 scale]
기본은 전체 화면 세로(1840x2944, 갓깨비가 앞에 있을 때만 누름).
win: 떠 있는 창 모드. 게임 화면 왼쪽 위가 (x0,y0)(스크린샷 픽셀), 배율 scale(창 폭/1840).
예) 오른쪽 창: win 1964 284 0.4587"""
import subprocess, sys, time, numpy as np, cv2

import os, sys  # livegrab
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "freecash", "scripts"))
from livegrab import grab as _grab
LIVE = os.environ.get("T2_LIVE", "D:/Temp/freecash-work/t2/live")

# HUMANIZE: 탭 좌표 ±12px·대기 ±30% 흔들림, 탭 사이 최소 0.6초, 2~3시간마다 5~15분 휴식, 02~07시엔 대기 2배
import random as _r
_orig_sleep = time.sleep
_last_tap = [0.0]
_next_rest = [time.time() + _r.uniform(7200, 10800)]
def _hsleep(s):
    k = 2.0 if 2 <= time.localtime().tm_hour < 7 else 1.0
    _orig_sleep(max(0.0, s * k * _r.uniform(0.7, 1.3)))
    if time.time() > _next_rest[0]:
        r = _r.uniform(300, 900); print(time.strftime("%H:%M:%S"), "rest", int(r), flush=True)
        _orig_sleep(r); _next_rest[0] = time.time() + _r.uniform(7200, 10800)
time.sleep = _hsleep
_orig_run = subprocess.run
def _hrun(cmd, *a, **k):
    while os.path.exists(os.environ.get("T2_PAUSE", "D:/Temp/freecash-work/t2/pause")): _orig_sleep(2)   # 광고 시청 중엔 탭 멈춤
    if isinstance(cmd, list) and len(cmd) >= 6 and cmd[-3:-2] == ["tap"]:
        cmd = cmd[:-2] + [str(int(float(cmd[-2])) + _r.randint(-12, 12)), str(int(float(cmd[-1])) + _r.randint(-12, 12))]
        gap = time.time() - _last_tap[0]
        if gap < 0.6: _orig_sleep(0.6 - gap + _r.uniform(0, 0.3))
        _last_tap[0] = time.time()
    return _orig_run(cmd, *a, **k)
subprocess.run = _hrun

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




def craft(n=5):
    tap((356, 2780), 2)                      # 장비 창 열기
    for _ in range(n):
        for xy in [(920, 2500), (1206, 2270), (918, 2430), (904, 1680)]:
            tap(xy, 1.8)
    tap((918, 2780), 2)                      # 닫기
    tap((904, 1680), 1)
    # 제련정령 LvUP 이 떠 제련이 막혔을 때: LvUP → 확인 → Lv업 → 닫기 (평소엔 빈 땅·퀘스트 칸이라 무해)
    tap((356, 2780), 2); tap((920, 2500), 2); tap((1212, 1657), 2.5); tap((933, 2069), 2.5); tap((911, 2411), 2); tap((918, 2780), 2)
    print(time.strftime("%H:%M:%S"), "craft", n, flush=True)


def train():
    tap(LEVEL_BTN, 2.5)
    if not front():
        return
    for _ in range(6):
        tap(BLANK)
        tap(TRAIN)
    tap(BLANK)
    tap((1474, 1720), 2.5)       # 진급 버튼(조건 미달이면 조건 창만 뜸)
    tap((914, 2158), 3)          # 창 안 진급
    tap((904, 1680), 1)
    tap((916, 2455), 2)          # 조건 창 X
    tap(CLOSE, 2)
    print(time.strftime("%H:%M:%S"), "train", flush=True)


end = time.time() + mins * 60
taps = 0
last_train = 0
last_craft = time.time()
prev, still = None, 0
claims = []
last_boss = 0
last_idle = 0
while time.time() < end:
    if front() and time.time() - last_train > 300:
        last_train = time.time()
        train()
    if WIN:
        chk = _grab(LIVE)
        if chk is not None:
            (lx1, ly1), (lx2, ly2) = M(20, 40), M(1820, 450)
            if chk[ly1:ly2, lx1:lx2].mean() < 25:          # 절전 화면(검정) → 슬라이더 밀어 해제
                a, b2 = M(471, 2241), M(1600, 2241)
                adb("shell", "input", "swipe", str(a[0]), str(a[1]), str(b2[0]), str(b2[1]), "800")
                print(time.strftime("%H:%M:%S"), "unlock powersave", flush=True)
                time.sleep(3)
    if front() and time.time() - last_idle > 1200:
        last_idle = time.time()
        # 자동사냥 수익(수련 재화·제련석)은 상자를 눌러야 들어온다 → 20분마다 수령
        tap((1544, 560), 2.5); tap((885, 1844), 3); tap((911, 2651), 1.5); tap((911, 2464), 2)
        print(time.strftime("%H:%M:%S"), "idle reward", flush=True)
    if front() and time.time() - last_boss > 600:
        last_boss = time.time()
        tap((911, 545), 2)       # 관문 보스 «재도전»(없으면 빈 하늘)
        print(time.strftime("%H:%M:%S"), "boss retry", flush=True)
    if front() and time.time() - last_craft > 240:
        last_craft = time.time()
        craft()
    if front():
        img = _grab(LIVE)
        if img is not None and (WIN or img.shape[0] > img.shape[1]):
            (x1, y1), (x2, y2) = M(700, 2384), M(1040, 2416)
            b, g, r = img[y1:y2 + 1, x1:x2].reshape(-1, 3).mean(0)
            (gx1, gy1), (gx2, gy2) = M(0, 300), M(1840, 2300)
            small = cv2.resize(img[gy1:gy2, gx1:gx2], (64, 96)).astype(int)
            if prev is not None and abs(small - prev).mean() < 3:
                still += 1
                if still * gap >= 60:
                    print(time.strftime("%H:%M:%S"), "STALL", flush=True)
                    still = 0
            else:
                still = 0
            prev = small
            claims = [t for t in claims if time.time() - t < 180]
            if r - b > 40 and len(claims) >= 7:
                # 같은 탭 반복 = 오판(수련 창 등) → 빈 곳·닫기로 빠져나와 5분 쉼
                tap((920, 2900)); tap((918, 2780), 2)
                print(time.strftime("%H:%M:%S"), "STALL repeat-claim, backoff", flush=True)
                claims = []; time.sleep(300); continue
            if r - b > 40:
                adb("shell", "input", "tap", *map(str, M(*QUEST)))
                claims.append(time.time())
                taps += 1
                print(time.strftime("%H:%M:%S"), "quest claim", taps, flush=True)
    time.sleep(gap)
print("done taps", taps)
