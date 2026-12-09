"""Goblin Miner 보조(떠 있는 창, 고양이 자리): 튜토리얼 손가락 끝 탭, 그 외엔 «고블린 고용» 버튼이 켜져 있으면 탭,
같은 레벨 고블린 합치기는 화면 숫자 판독 없이 일단 손가락 안내만 따른다.
창 포커스를 잃으면 게임이 멈춰서 할 일이 없을 땐 빈 바위를 눌러 포커스를 되찾는다. 화면 60초 그대로면 STALL.
usage: t2.sh python ssalmeok/rewards/tablet2/gmbot.py <분> [간격초] [x0 y0]"""
import os, subprocess, sys, time, numpy as np, cv2

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "freecash", "scripts"))
from livegrab import grab as _grab
LIVE = os.environ.get("T2_LIVE", "D:/Temp/freecash-work/t2/live")

# HUMANIZE: 탭 좌표 ±12px·대기 ±30% 흔들림, 탭 사이 최소 0.6초, 2~3시간마다 5~15분 휴식, 02~07시엔 대기 2배
import random as _r
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import repeatguard as _rg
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
    while os.path.exists(os.environ.get("T2_PAUSE", "D:/Temp/freecash-work/t2/pause")) or os.path.exists("D:/Temp/freecash-work/t2/pause.gmbot"): _orig_sleep(2)   # 광고 시청 중엔 탭 멈춤
    if isinstance(cmd, list) and len(cmd) >= 6 and cmd[-3:-2] == ["tap"]:
        if _rg.paywall(_orig_run, _orig_sleep):   # Play 결제 시트·스토어가 앞이면 탭 안 함
            return subprocess.CompletedProcess(cmd, 1, b"", b"")
        _rg.check(int(float(cmd[-2])), int(float(cmd[-1])), _orig_sleep)
        cmd = cmd[:-2] + [str(int(float(cmd[-2])) + _r.randint(-12, 12)), str(int(float(cmd[-1])) + _r.randint(-12, 12))]
        gap = time.time() - _last_tap[0]
        if gap < 0.6: _orig_sleep(0.6 - gap + _r.uniform(0, 0.3))
        _last_tap[0] = time.time()
    k.setdefault("timeout", 60)   # adb 가 걸려도 봇 전체가 멈추지 않게
    try:
        return _orig_run(cmd, *a, **k)
    except subprocess.TimeoutExpired:
        print(time.strftime("%H:%M:%S"), "adb timeout", flush=True)
        return subprocess.CompletedProcess(cmd, 1, b"", b"")
subprocess.run = _hrun

mins = float(sys.argv[1]) if len(sys.argv) > 1 else 60
gap = float(sys.argv[2]) if len(sys.argv) > 2 else 4
X0, Y0 = (int(v) for v in sys.argv[3:5]) if len(sys.argv) > 4 else (1940, 200)
W, H = 880, 1440
HAND = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "goblin_hand.png"), np.uint8), 1)
_h, _w = HAND.shape[:2]   # 아래 손 끝 (52,148) → 손끝에서 27px 더 간 곳을 누름
HANDS = [(HAND, (52, 175)),
         (cv2.rotate(HAND, cv2.ROTATE_90_COUNTERCLOCKWISE), (148 + 27, _w - 52)),
         (cv2.rotate(HAND, cv2.ROTATE_90_CLOCKWISE), (_h - 148 - 27, 52)),
         (cv2.rotate(HAND, cv2.ROTATE_180), (_w - 52, _h - 148 - 27))]
XBTN = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "goblin_x.png"), np.uint8), 1)
BOX = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "goblin_box.png"), np.uint8), 1)
HIRE = (444, 1344)            # 창 안 좌표: 아래 가운데 «고용» 버튼
FOCUS = (835, 1000)           # 오른쪽 가장자리 바위, 눌러도 아무 일 없음
_rg.EXEMPT.add((X0 + FOCUS[0], Y0 + FOCUS[1]))   # 포커스 되찾기 탭은 일부러 반복
_rg.EXEMPT.add((X0 + 424, Y0 + 1092))   # 집 업그레이드도 돈이 될 때마다 같은 자리(레벨은 실제로 오름)


def tap(x, y):
    x, y = min(max(x, 30), W - 30), min(max(y, 60), H - 30)   # 창 밖(뒤의 Play 스토어 등)으로 새지 않게
    subprocess.run(["adb", "shell", "input", "tap", str(int(X0 + x)), str(int(Y0 + y))], capture_output=True)


def nextbtn(win):   # 가로로 긴 노란 버튼(폭 200~350, 높이 35~70) — 화면이 위아래로 밀려 있어도 찾음
    m = cv2.inRange(cv2.cvtColor(win[:1200], cv2.COLOR_BGR2HSV), (18, 130, 200), (28, 255, 255))
    _, _, st, _ = cv2.connectedComponentsWithStats(m)
    for x, y, w, h, a in st[1:]:
        if 200 <= w <= 350 and 35 <= h <= 70 and a > 0.6 * w * h:
            return int(x + w / 2), int(y + h / 2)
    return None


def limebtn(win):   # 창 아래쪽 넓은 연두 버튼
    m = cv2.inRange(cv2.cvtColor(win, cv2.COLOR_BGR2HSV), (30, 150, 180), (45, 255, 255))
    m[:700] = 0; m[1280:] = 0
    _, _, st, _ = cv2.connectedComponentsWithStats(m)
    for x, y, w, h, a in st[1:]:
        if w >= 240 and 50 <= h <= 110:
            return int(x + w / 2), int(y + h / 2)
    return None


def box(win):
    _, sc, _, loc = cv2.minMaxLoc(cv2.matchTemplate(win, BOX, cv2.TM_CCOEFF_NORMED))
    return (loc[0] + 35, loc[1] + 38) if sc > 0.75 else None


def laterbtn(win):   # 아래쪽 가로로 긴 빨강·분홍 버튼(폭 150~330, 높이 40~90)
    hsv = cv2.cvtColor(win[900:1400], cv2.COLOR_BGR2HSV)
    m = cv2.inRange(hsv, (0, 110, 180), (7, 255, 255))   # 진한 빨강만. 분홍(보석 가격 버튼, 색상 160~180)은 제외 — 상점에서 헛누르던 원인
    _, _, st, _ = cv2.connectedComponentsWithStats(m)
    for x, y, w, h, a in st[1:]:
        if 150 <= w <= 330 and 40 <= h <= 90 and a > 0.6 * w * h:
            return int(x + w / 2), int(900 + y + h / 2)
    return None


def xclose(win):
    _, sc, _, loc = cv2.minMaxLoc(cv2.matchTemplate(win[:900], XBTN, cv2.TM_CCOEFF_NORMED))
    return (loc[0] + 25, loc[1] + 25) if sc > 0.8 else None


def coin(win):   # 장애물 부순 자리에 떨어진 금화(동그란 노란 덩어리 40~75px) → 눌러서 줍기
    m = cv2.inRange(cv2.cvtColor(win, cv2.COLOR_BGR2HSV), (18, 170, 200), (32, 255, 255))
    m[:150] = 0; m[1000:] = 0
    _, _, st, _ = cv2.connectedComponentsWithStats(m)
    for x, y, w, h, a in st[1:]:
        if 40 <= w <= 75 and 40 <= h <= 75 and abs(w - h) < 20 and a > 1200:
            return int(x + w / 2), int(y + h / 2)
    return None


def blobs(hsv, lo, hi, amin, amax):
    m = cv2.inRange(hsv, lo, hi); m[:150] = 0; m[1040:] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    _, _, st, _ = cv2.connectedComponentsWithStats(m)
    return [(int(x + w / 2), int(y + h / 2)) for x, y, w, h, a in st[1:] if amin <= a <= amax and 20 <= w <= 120 and 20 <= h <= 120 and x > 20]


rounds = [0]


def upgrades(win):   # 작업장 위 연두 «+N 최대» 업그레이드 버튼(살 수 있을 때만 연두, 못 사면 회색)
    m = cv2.inRange(cv2.cvtColor(win[150:1040], cv2.COLOR_BGR2HSV), (38, 150, 150), (70, 255, 255))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    _, _, st, _ = cv2.connectedComponentsWithStats(m)
    return [(int(x + w / 2), int(150 + y + h / 2)) for x, y, w, h, a in st[1:] if 110 <= w <= 200 and 70 <= h <= 130 and a > 0.5 * w * h]


def assign(win):   # 노는 고블린을 가장 가까운 장애물(청록 수정)로 끌어다 놓기. 이미 캐는 중이면 같은 자리라 무해
    hsv = cv2.cvtColor(win, cv2.COLOR_BGR2HSV)
    gobs = blobs(hsv, (35, 80, 80), (55, 255, 255), 300, 4500)
    gobs = [g for g in gobs if not (g[0] < 140 and g[1] < 720)]   # 왼쪽 물약 실험실의 초록 병 제외
    obs = blobs(hsv, (85, 120, 150), (100, 255, 255), 2000, 6000)
    obs += [o for o in blobs(hsv, (135, 60, 235), (160, 255, 255), 600, 6000) if o[0] > 130]   # 밝은 보라 수정(보석 장애물), 왼쪽 물약 실험실 제외
    obs = [o for o in obs if not (o[0] > 720 and o[1] < 300) and not (o[0] > 680 and 380 < o[1] < 600)]   # 오른쪽 위 파란 설정 버튼·오른쪽 분홍 물약병 제외(같은 칸 반복 원인)
    rounds[0] += 1
    if rounds[0] % 5 == 0:   # 화면이 위로 밀려 집·상자가 안 보이게 됨 → 오른쪽 가장자리 바위를 위로 쓸어 아래쪽으로 되돌림
        subprocess.run(["adb", "shell", "input", "swipe", str(X0 + 840), str(Y0 + 1150), str(X0 + 840), str(Y0 + 450), "500"], capture_output=True)
        time.sleep(1.5); return
    if rounds[0] % 4 == 2 and len(gobs) >= 2:   # 네 번에 한 번: 고블린끼리 겹치기(같은 레벨이면 합쳐짐, 다르면 자리만 바뀜)
        gobs.sort(key=lambda g: (g[1] // 60, g[0]))
        for a_, b_ in list(zip(gobs[::2], gobs[1::2]))[:3]:
            subprocess.run(["adb", "shell", "input", "swipe", str(X0 + a_[0]), str(Y0 + a_[1]), str(X0 + b_[0]), str(Y0 + b_[1]), "600"], capture_output=True)
            print(time.strftime("%H:%M:%S"), "merge try", a_, "->", b_, flush=True)
            time.sleep(1.2)
        return
    for g in gobs:
        if not obs: break
        o = min(obs, key=lambda o: (o[0] - g[0]) ** 2 + (o[1] - g[1]) ** 2)
        if abs(o[0] - g[0]) + abs(o[1] - g[1]) < 90: continue
        subprocess.run(["adb", "shell", "input", "swipe", str(X0 + g[0]), str(Y0 + g[1]), str(X0 + o[0]), str(Y0 + o[1]), "700"], capture_output=True)
        print(time.strftime("%H:%M:%S"), "assign", g, "->", o, flush=True)
        time.sleep(1.5)


end = time.time() + mins * 60
prev, still, n, trail, last_assign, xs, last_next, last_adchk, ad_since = None, 0, 0, [], 0, 0, 0, 0, 0
hb = [0, {}]
while time.time() < end:
    _rg.paywall(_orig_run, _orig_sleep)   # 탭과 무관하게 매 바퀴 Play 결제 시트·스토어가 앞이면 즉시 뒤로 + STALL
    if time.time() - hb[0] > 120: hb[0] = time.time(); print(time.strftime("%H:%M:%S"), "hb", hb[1], flush=True); hb[1] = {}
    img = _grab(LIVE)
    hb[1]["img"] = hb[1].get("img", 0) + (img is None or img.shape[1] < img.shape[0])
    if img is None or img.shape[1] < img.shape[0]:
        time.sleep(gap); continue
    win = img[Y0:Y0 + H, X0:X0 + W]
    if time.time() - last_adchk > 6:   # 레벨 넘긴 뒤 전면 광고가 뜨면 아무것도 누르지 않고 끝날 때까지 기다림(광고 버튼을 누르면 Play 스토어가 열림)
        last_adchk = time.time()
        top = subprocess.run(["adb", "shell", "dumpsys activity activities | grep topResumedActivity"], capture_output=True).stdout.decode(errors="ignore")
        if "goblins" in top and "AppLovin" in top or "com.android.vending" in top:
            ad_since = ad_since or time.time()
            print(time.strftime("%H:%M:%S"), "ad showing, wait", flush=True)
            if time.time() - ad_since > 75:   # 75초 넘게 안 끝나면 게임째 다시 띄움(스토어도 닫음, 설치 안 누름)
                for c in (["am", "force-stop", "com.android.vending"], ["am", "force-stop", "com.goblins.idle.merge.game"]):
                    subprocess.run(["adb", "shell", *c], capture_output=True)
                time.sleep(2)
                subprocess.run(["adb", "shell", "am", "start", "--windowingMode", "5", "-n", "com.goblins.idle.merge.game/com.unity3d.player.UnityPlayerActivity"], capture_output=True)
                print(time.strftime("%H:%M:%S"), "ad stuck -> relaunch", flush=True); ad_since = 0; time.sleep(20)
            time.sleep(5); continue
        ad_since = 0
    sh = cv2.cvtColor(win[195:240, 150:730], cv2.COLOR_BGR2HSV).reshape(-1, 3)
    if ((sh[:, 0] > 95) & (sh[:, 0] < 115) & (sh[:, 1] > 150)).mean() > 0.6 and not xclose(win):   # 빨간 X 있는 창(룬·실험실)은 제외. 상점 화면(파란 «특가 상품» 띠) → 아래 «레벨» 탭으로 광산 복귀
        tap(444, 1370); print(time.strftime("%H:%M:%S"), "leave shop", flush=True); time.sleep(gap); continue
    score, tip = 0, None
    for t, off in HANDS:   # 손가락 네 방향(아래·오른쪽·왼쪽·위)
        _, sc, _, loc = cv2.minMaxLoc(cv2.matchTemplate(win, t, cv2.TM_CCOEFF_NORMED))
        if sc > score: score, tip = sc, (loc[0] + off[0], loc[1] + off[1])
    if score > 0.7:
        trail = [p for p in trail if time.time() - p[2] < 8] + [(tip[0], tip[1], time.time())]
        far = max(trail, key=lambda p: abs(p[0] - trail[0][0]) + abs(p[1] - trail[0][1]))
        if abs(far[0] - trail[0][0]) + abs(far[1] - trail[0][1]) > 80:   # 손가락이 움직임 = 끌어다 놓기 안내
            if all(30 <= p[0] <= W - 30 and 90 <= p[1] <= H - 30 for p in (trail[0], far)):
                subprocess.run(["adb", "shell", "input", "swipe", str(X0 + trail[0][0]), str(Y0 + trail[0][1] - 30),
                                str(X0 + far[0]), str(Y0 + far[1] - 30), "900"], capture_output=True)
            trail = []; print(time.strftime("%H:%M:%S"), "drag", flush=True)
        else:
            tap(*tip)
        n += 1
        print(time.strftime("%H:%M:%S"), "hand", n, round(float(score), 2), flush=True)
    elif laterbtn(win):   # 유료 상품 팝업의 빨간 «나중에» → 닫기(가격 버튼은 절대 안 누름)
        tap(*laterbtn(win)); print(time.strftime("%H:%M:%S"), "later (paid popup)", flush=True)
    elif time.time() - last_next < 8 and limebtn(win):   # «다음 레벨» 직후 뜬 «레벨 N 가기» 창의 연두 «다음 레벨»
        tap(*limebtn(win)); last_next = 0; print(time.strftime("%H:%M:%S"), "go level", flush=True)
    elif nextbtn(win):
        tap(*nextbtn(win)); last_next = time.time(); print(time.strftime("%H:%M:%S"), "next level", flush=True)   # 판 다 깨면 뜨는 노란 «다음 레벨»
    elif xclose(win):
        xs += 1
        if xs >= 2:                                    # 손가락 안내 없는 팝업이 두 번 연속 → 빨간 X 로 닫기
            tap(*xclose(win)); xs = 0; print(time.strftime("%H:%M:%S"), "close popup", flush=True)
    elif time.time() - last_assign > 12:
        last_assign = time.time(); assign(win)
        for ux, uy in upgrades(win)[:2]:
            tap(ux, uy); print(time.strftime("%H:%M:%S"), "station up", (ux, uy), flush=True); time.sleep(1)
        u = win[1070:1110, 370:480].reshape(-1, 3).mean(0)
        if u[1] > 130 and u[1] - u[0] > 80:              # 집 업그레이드 버튼이 연두색 = 살 수 있음
            tap(424, 1092); print(time.strftime("%H:%M:%S"), "house up", flush=True)
    elif box(win):
        tap(*box(win)); print(time.strftime("%H:%M:%S"), "open box", flush=True)   # 고용하면 생기는 분홍 상자 → 눌러야 고블린이 나옴
    elif coin(win):
        x, y = coin(win); tap(x, y); print(time.strftime("%H:%M:%S"), "coin", flush=True)
    else:
        b = win[HIRE[1] - 20:HIRE[1] + 20, HIRE[0] - 80:HIRE[0] + 80].reshape(-1, 3).mean(0)
        if b[1] > 170 and b[1] - b[0] > 80:          # 연두색 = 고용 가능
            tap(*HIRE); print(time.strftime("%H:%M:%S"), "hire", flush=True)
        else:
            tap(*FOCUS)   # 이 게임은 창 포커스를 잃으면 멈춤 → 오른쪽 아래 바위(빈 곳)를 눌러 포커스 되찾기
    hb[1]["loop"] = hb[1].get("loop", 0) + 1; hb[1]["sinceA"] = int(time.time() - last_assign)
    small = cv2.resize(win, (88, 144)).astype(np.int16)
    if prev is not None and np.abs(small - prev).mean() < 1.5:
        still += 1
        if still * gap >= 60:
            print(time.strftime("%H:%M:%S"), "STALL", flush=True); still = 0
    else:
        still = 0
    prev = small
    time.sleep(gap)
print("done", n)
