"""고양이 마법학교 보조(떠 있는 창): 튜토리얼 손가락이 보이면 손끝을 탭, 대사 말풍선이 떠 있으면 탭해 넘김,
2분마다 «받기»(수업료 모으기) 탭. 화면이 60초 안 바뀌면 STALL 로그.
usage: t2.sh python ssalmeok/rewards/tablet2/cbot.py <분> [간격초] [x0 y0 x1 y1]  (창 게임 화면 영역, 스크린샷 픽셀)"""
import os, subprocess, sys, time, numpy as np, cv2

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

mins = float(sys.argv[1]) if len(sys.argv) > 1 else 60
gap = float(sys.argv[2]) if len(sys.argv) > 2 else 6
X0, Y0, X1, Y1 = (int(v) for v in sys.argv[3:7]) if len(sys.argv) > 6 else (1944, 284, 2790, 1624)
HAND = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "cat_hand.png"), np.uint8), 1)
BUBBLE = (X0 + 300, Y0 + 196, X0 + 750, Y0 + 296)   # 대사 말풍선 영역
COLLECT = (X0 + 764, Y0 + 276)                       # 오른쪽 «받기»
MISSION = [(X0 + 772, Y0 + 1132), (X0 + 616, Y0 + 750), (X0 + 720, Y0 + 422)]   # 미션 아이콘 → 받기 → 닫기


def adb(*a, out=False):
    r = subprocess.run(["adb", *a], capture_output=True)
    return r.stdout if out else None


def build_sign(win):
    """건설 팻말 왼쪽 위 초록 체크 원(밝은 초록 + 안쪽 흰 체크)을 찾는다."""
    b, g, r = win[:, :, 0].astype(int), win[:, :, 1].astype(int), win[:, :, 2].astype(int)
    m = ((g > 170) & (r < 120) & (b < 150) & (g - r > 80)).astype(np.uint8)
    n, lab, st, cen = cv2.connectedComponentsWithStats(m)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if 500 < a < 4000 and 0.75 < w / max(h, 1) < 1.35 and 28 < w < 80:
            box = win[y:y + h, x:x + w]
            white = ((box[:, :, 0] > 225) & (box[:, :, 1] > 225) & (box[:, :, 2] > 225)).mean()
            if white > 0.05:
                return int(cen[i][0]), int(cen[i][1])
    return None


def tap(x, y):
    adb("shell", "input", "tap", str(int(x)), str(int(y)))


end = time.time() + mins * 60
def panel_open(im):   # 교실 패널(크림색 아래 절반)이 열려 있으면 미션 탭이 업그레이드 버튼에 떨어져 골드가 샌다
    if im is None: return False
    px = [im[Y0 + y, X0 + x].astype(int) for y in (1000, 1250) for x in (40, 800)]
    return all(abs(p[0] - 210) < 12 and abs(p[1] - 239) < 12 and abs(p[2] - 254) < 12 for p in px)
last_collect, prev, still = 0, None, 0
dark_n = 0
while time.time() < end:
    img = _grab(LIVE)
    if img is None or img.shape[1] < img.shape[0]:
        time.sleep(gap); continue
    win = img[Y0:Y1, X0:X1]
    if panel_open(img):
        tap(X0 + 420, Y0 + 356); print(time.strftime("%H:%M:%S"), "close panel", flush=True); time.sleep(gap); continue
    m = cv2.matchTemplate(win, HAND, cv2.TM_CCOEFF_NORMED)
    _, score, _, loc = cv2.minMaxLoc(m)
    bx0, by0, bx1, by1 = BUBBLE
    ok = img[Y0 + 1180:Y0 + 1220, X0 + 340:X0 + 500].reshape(-1, 3).mean(0)
    if img[Y0 + 16:Y0 + 56, X0 + 56:X0 + 756].mean() < 60 and ok[1] > 150 and ok[1] - ok[2] > 35:
        tap(X0 + 420, Y0 + 1200)             # 안내 화면 «알겠어요!» 초록 버튼
        print(time.strftime("%H:%M:%S"), "ok-btn", flush=True)
        time.sleep(gap); continue
    box = img[Y0 + 730:Y0 + 880, X0 + 100:X0 + 760].astype(int)            # 마법 나무 상자 3개(주황) + 파란 배경
    orange = ((box[:, :, 2] > 200) & (box[:, :, 1] > 110) & (box[:, :, 0] < 110)).mean()
    if img[Y0 + 140:Y0 + 210, X0 + 230:X0 + 610].reshape(-1, 3).mean(0)[0] > 170 and orange > 0.08:
        tap(X0 + 420, Y0 + 816); time.sleep(3); tap(X0 + 738, Y0 + 120)   # 가운데 상자 → 닫기(«모두 받기»=광고는 안 누름)
        print(time.strftime("%H:%M:%S"), "tree box", flush=True)
        time.sleep(gap); continue
    if score <= 0.62 and img[Y0 + 16:Y0 + 56, X0 + 56:X0 + 756].mean() < 60:
        # 어두운 튜토리얼 화면: 흰 손가락 덩어리를 찾아 그 위쪽 끝을 탭 (결제 팝업엔 큰 흰 덩어리가 없음)
        wm = ((win[:, :, 0] > 225) & (win[:, :, 1] > 225) & (win[:, :, 2] > 225)).astype(np.uint8)
        n, lab, st, _ = cv2.connectedComponentsWithStats(wm)
        cand = [i for i in range(1, n) if 1500 < st[i, 4] < 20000 and st[i, 3] > st[i, 2] * 0.9]
        if cand:
            i = max(cand, key=lambda k: st[k, 4])
            dark_n += 1
            # 손가락이 위를 가리키면 위쪽, 같은 곳 반복이면 아래쪽(아래를 가리키는 손) 번갈아
            ty = Y0 + st[i, 1] - 35 if dark_n % 2 else Y0 + st[i, 1] + st[i, 3] + 45
            tap(X0 + st[i, 0] + st[i, 2] * 0.45, ty)
            print(time.strftime("%H:%M:%S"), "dark-hand", flush=True)
            time.sleep(gap); continue   # 상단 바가 어두움 = 팝업(결제 패키지 포함) → 아무것도 안 누르고 알림
        print(time.strftime("%H:%M:%S"), "STALL popup", flush=True)
        time.sleep(30); continue
    if score > 0.62:
        tap(X0 + loc[0] + HAND.shape[1] // 2, Y0 + loc[1] + 4)
        print(time.strftime("%H:%M:%S"), "hand", round(score, 2), flush=True)
    elif img[by0:by1, bx0:bx1].mean() > 215 or img[Y0 + 930:Y0 + 1020, X0 + 300:X0 + 750].mean() > 215:
        tap(X0 + 520, Y0 + 975 if img[by0:by1, bx0:bx1].mean() <= 215 else (by0 + by1) / 2)
        print(time.strftime("%H:%M:%S"), "dialog", flush=True)
    elif build_sign(win) is not None:
        bx, by = build_sign(win)
        tap(X0 + bx + 86, Y0 + by + 52)      # 초록 체크(=골드 충분) 붙은 건설 팻말 → 건설(명성 +60 안팎)
        print(time.strftime("%H:%M:%S"), "build", flush=True)
    elif time.time() - last_collect > 120:
        last_collect = time.time()
        tap(*COLLECT)
        time.sleep(2)
        if panel_open(_grab(LIVE)): tap(X0 + 420, Y0 + 356); time.sleep(1.5)
        for xy in MISSION:
            tap(*xy); time.sleep(2)
        # 명성: 교실 패널 열고 업그레이드(골드만, 회색 버튼은 무반응) → 닫기
        # 12/8 23:20 판단: 명성은 건설이 +60, 업그레이드는 미미 → 골드를 건설비로 모으려고 업그레이드는 CAT_UPGRADE=1 일 때만
        ups = [((X0 + 346, Y0 + 506), 1), ((X0 + 704, Y0 + 940), 3), ((X0 + 680, Y0 + 1120), 2), ((X0 + 284, Y0 + 1120), 1)] if os.environ.get("CAT_UPGRADE") == "1" else []
        for xy, n in ups:
            for _ in range(n):
                tap(*xy); time.sleep(1.2)
        tap(X0 + 718, Y0 + 390); time.sleep(1)   # 골드 모자랄 때 뜨는 «재화 부족»(젬 구매) 창 X — 결제 버튼은 누르지 않음
        tap(X0 + 400, Y0 + 300); time.sleep(1)
        print(time.strftime("%H:%M:%S"), "collect+mission+upgrade", flush=True)
    small = cv2.resize(win, (48, 76)).astype(int)
    if prev is not None and abs(small - prev).mean() < 3:
        still += 1
        if still * gap >= 60:
            print(time.strftime("%H:%M:%S"), "STALL", flush=True); still = 0
    else:
        still = 0
    prev = small
    time.sleep(gap)
