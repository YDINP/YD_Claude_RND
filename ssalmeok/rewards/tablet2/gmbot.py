"""Goblin Miner 보조(떠 있는 창, 고양이 자리): 튜토리얼 손가락 끝 탭, 그 외엔 «고블린 고용» 버튼이 켜져 있으면 탭,
같은 레벨 고블린 합치기는 화면 숫자 판독 없이 일단 손가락 안내만 따른다.
창 포커스를 잃으면 게임이 멈춰서 할 일이 없을 땐 빈 바위를 눌러 포커스를 되찾는다. 화면 60초 그대로면 STALL.
usage: t2.sh python ssalmeok/rewards/tablet2/gmbot.py <분> [간격초] [x0 y0]"""
import os, re, subprocess, sys, time, numpy as np, cv2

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
        t_end = time.time() + r
        while time.time() < t_end:   # 쉬는 동안에도 포커스는 지킴(포커스 잃으면 게임이 멈춤) — 빈 바위만 10초마다
            if not _rg.price_near(*_rg.GOBLIN_FOCUS): _orig_run(["adb", "shell", "input", "tap", str(_rg.GOBLIN_FOCUS[0]), str(_rg.GOBLIN_FOCUS[1])], capture_output=True)   # 상점 열린 채면 안 누름(10:00 Play 결제 시트)
            _orig_sleep(10)
        _next_rest[0] = time.time() + _r.uniform(7200, 10800)
time.sleep = _hsleep
_orig_run = subprocess.run
def _hrun(cmd, *a, **k):
    if isinstance(cmd, list) and cmd[:1] == ["adb"]:   # 10:00 상점이 열린 원인 추적: 모든 탭·끌기 좌표 기록 + 아래 탭바 왼쪽 상자(상점) 칸은 금지 구역
        _s = " ".join(map(str, cmd)); _m = re.findall(r"(?:tap|swipe|motionevent DOWN|motionevent UP) (\d+) (\d+)", _s)
        if _m:
            print(time.strftime("%H:%M:%S"), "TAPLOG", _s[-90:], flush=True)
            _xy = [(int(x), int(y)) for x, y in _m if (int(x), int(y)) != _rg.GOBLIN_FOCUS] or [(int(_m[-1][0]), int(_m[-1][1]))]   # 앞에 붙는 포커스 탭(창 윗막대) 말고 실제 누른 자리
            if os.path.exists("D:/Temp/freecash-work/t2/gm.cap") and any(abs(x - (X0 + 434)) < 90 and Y0 + 1300 <= y <= Y0 + 1417 for x, y in _xy):   # 12/12 01:3x 상한(«최대 10/10») 동안 아래 가운데 고용·레벨 버튼은 외부 광고(Chrome/Play)를 엶 — 2시간 차단이 풀리자 01:32 또 이탈 → 상한 동안 상시 금지
                print(time.strftime("%H:%M:%S"), "GUARD hire button while capped -> skipped", _xy[0], flush=True); return subprocess.CompletedProcess(cmd, 1, b"", b"")
            if any(_rg.bad(x, y) for x, y in _xy):   # 12/11 23:0x 광고 이탈을 부른 좌표는 다시 안 누름
                print(time.strftime("%H:%M:%S"), "GUARD ad zone (badtaps) -> skipped", _xy[0], flush=True); return subprocess.CompletedProcess(cmd, 1, b"", b"")
            _rg.note(*_xy[-1])
            if any(X0 <= int(x) <= X0 + 130 and Y0 + 1270 <= int(y) <= Y0 + 1417 for x, y in _m):
                print(time.strftime("%H:%M:%S"), "GUARD shop tab zone -> skipped", flush=True); return subprocess.CompletedProcess(cmd, 1, b"", b"")
    if isinstance(cmd, list) and BANNER[0] and any(Y0 + 1270 <= int(y) <= Y0 + 1417 for x, y in re.findall(r"(?:tap|swipe|motionevent DOWN|motionevent UP) (\d+) (\d+)", " ".join(map(str, cmd)))):   # 12/11 09:5x 재부팅 뒤 창 아래에 배너 광고가 아래 메뉴(고용·룬·상점)를 덮음 → 그 띠에 떨어지는 탭은 광고 클릭이라 막음
        print(time.strftime("%H:%M:%S"), "GUARD banner ad over bottom bar -> skipped", flush=True); return subprocess.CompletedProcess(cmd, 1, b"", b"")
    if isinstance(cmd, list) and cmd[:4] == ["adb", "shell", "input", "swipe"] and GATE_XY[0] and abs(int(cmd[4]) - X0 - GATE_XY[0][0]) < 180 and -60 < int(cmd[5]) - Y0 - GATE_XY[0][1] < 200:   # 12/11 06:4x 성문(광산 Lv7 조건) 작업 고블린을 배정·합치기가 끌어가 성문 방치 → 성문 둘레에서 시작하는 끌기는 막음
        print(time.strftime("%H:%M:%S"), "GUARD gate worker -> skipped", flush=True); return subprocess.CompletedProcess(cmd, 1, b"", b"")
    if isinstance(cmd, list) and len(cmd) >= 3 and cmd[0] == "adb" and not _rg.guard_cmd(_orig_run, cmd, "com.goblins.idle.merge.game", _SLOT): return subprocess.CompletedProcess(cmd, 1, b"", b"")   # 개인 태블릿 안전: 창이 안 보이면 탭 안 함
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
_SLOT = (X0, Y0, X0 + 850, Y0 + 1417)
W, H = 880, 1440
HAND = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "goblin_hand.png"), np.uint8), 1)
_h, _w = HAND.shape[:2]   # 아래 손 끝 (52,148) → 손끝에서 27px 더 간 곳을 누름
HANDS = [(HAND, (52, 175)),
         (cv2.rotate(HAND, cv2.ROTATE_90_COUNTERCLOCKWISE), (148 + 27, _w - 52)),
         (cv2.rotate(HAND, cv2.ROTATE_90_CLOCKWISE), (_h - 148 - 27, 52)),
         (cv2.rotate(HAND, cv2.ROTATE_180), (_w - 52, _h - 148 - 27))]
HOUSE = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "goblin_house.png"), np.uint8), 1)   # 12/11 집 «?» 상자 — 지도 기준점
XBTN = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "goblin_x.png"), np.uint8), 1)
BOX = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "goblin_box.png"), np.uint8), 1)
HIRE = (444, 1344)            # 창 안 좌표: 아래 가운데 «고용» 버튼
FOCUS = (150, 25)             # 12/11 23:1x 룬 Lv5 뒤 오른쪽 바위(835,1000) 자리에 실험실 톱니 버튼이 생겨 누를 때마다 실험실 창이 열림 → 창 윗막대(캡션)로
_rg.EXEMPT.add((X0 + FOCUS[0], Y0 + FOCUS[1])); _rg.EXEMPT.add((300, 271))   # 23:18 윗막대 포커스 탭이 화면에선 (300,271)로 찍혀 STALL repeat   # 포커스 되찾기 탭은 일부러 반복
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


RACEX = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "race_x.png"), np.uint8), 1)   # 17:41 «진행 레이스» 안내 팝업의 빨간 동그라미 X(기존 X 템플릿과 모양 달라 10분 넘게 막힘)


def xclose(win):
    _, sc, _, loc = cv2.minMaxLoc(cv2.matchTemplate(win[:900], XBTN, cv2.TM_CCOEFF_NORMED))
    if sc > 0.8: return (loc[0] + 25, loc[1] + 25)
    _, sc, _, loc = cv2.minMaxLoc(cv2.matchTemplate(win[:900], RACEX, cv2.TM_CCOEFF_NORMED))
    return (loc[0] + 25, loc[1] + 25) if sc > 0.85 else None


def coin(win):   # 장애물 부순 자리에 떨어진 금화(동그란 노란 덩어리 40~75px) → 눌러서 줍기
    m = cv2.inRange(cv2.cvtColor(win, cv2.COLOR_BGR2HSV), (18, 170, 200), (32, 255, 255))
    m[:150] = 0; m[1240:] = 0; m[:, :120] = 0; m[:, 730:] = 0   # 10:03 왼쪽 위 노란 선물(«주요 게임 보상 체인» 판매 창) 아이콘을 금화로 오인해 눌러 상점 창이 열림(10:00 Play 결제 시트도 같은 경로로 추정) → 좌우 가장자리 아이콘 줄 제외
    _, _, st, _ = cv2.connectedComponentsWithStats(m)
    for x, y, w, h, a in st[1:]:
        if 40 <= w <= 75 and 40 <= h <= 75 and abs(w - h) < 20 and a > 1200:
            return int(x + w / 2), int(y + h / 2)
    return None


def blobs(hsv, lo, hi, amin, amax):
    m = cv2.inRange(hsv, lo, hi); m[:150] = 0; m[1240:] = 0   # 광산 Lv5 는 고블린 칸이 아래(y≈1200)로 내려가 1040 에서 잘렸음
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    _, _, st, _ = cv2.connectedComponentsWithStats(m)
    return [(int(x + w / 2), int(y + h / 2)) for x, y, w, h, a in st[1:] if amin <= a <= amax and 20 <= w <= 120 and 20 <= h <= 120 and x > 20]


rounds = [0, -500, 0]
up_t = [0]
bc_t = [0, 0]
coin_hist = {}
rune_t = [time.time() - 1500]
rc_off = [0]; crate_t = [0]
CRATE = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "goblin_crate.png"), np.uint8), cv2.IMREAD_COLOR)
RUNE_CELLS = [(cx, by) for by in (525, 855, 1185) for cx in (190, 435, 680)]   # 마법 룬 탭 3x3 카드의 카드 수 막대 가운데(창 좌표)


def mtap(x, y):   # 창 윗막대로 포커스 후 손가락 누르기(룬 창 버튼은 input tap 이 가끔 안 먹음)
    _im = _grab(LIVE)
    if y > 1100 and _im is not None and (cv2.inRange(cv2.cvtColor(_im[Y0 + 1110:Y0 + 1300, X0 + 60:X0 + 790], cv2.COLOR_BGR2HSV), (125, 90, 90), (165, 255, 255)) > 0).mean() > 0.5:   # 12/11 23:2x 아래 보라 «광고 영구 제거» 띠(유료)가 아래 메뉴 위에 떠 있으면 안 누름 — 누르면 Play 로 나감
        print(time.strftime("%H:%M:%S"), "GUARD purple remove-ads promo over bottom -> skipped", (x, y), flush=True); return
    subprocess.run(["adb", "shell", f"input tap {X0 + 150} {Y0 + 25}; sleep 0.4; input motionevent DOWN {X0 + x} {Y0 + y}; sleep 0.1; input motionevent UP {X0 + x} {Y0 + y}"], capture_output=True)


def rune_full(win):   # 카드가 다 모여 업그레이드 가능한 룬 = 막대가 밝은 초록으로 꽉 참(모자라면 주황)
    hsv = cv2.cvtColor(win, cv2.COLOR_BGR2HSV)
    out = []
    for i, (cx, by) in enumerate(RUNE_CELLS):
        bar = hsv[by - 12:by + 12, cx - 60:cx + 70]
        if (cv2.inRange(bar, (35, 140, 190), (80, 255, 255)) > 0).mean() > 0.5: out.append(i)
    return out


def rune_round():   # 21:0x 손으로 룬 4개 올려 수입 2.7배 → 30분마다 룬 탭 순회, 포도로만 업그레이드(«자원 부족 — 보석 1» 창은 X)
    if _rg.bad(X0 + 176, Y0 + 1336): return   # 12/12 02:5x 코디: 룬 탭 자리가 광고 금지 구역이면 순회 자체를 안 함(막힌 탭 반복 = 루프 낭비)
    mtap(176, 1336); time.sleep(3)
    for _ in range(6):
        img = _grab(LIVE)
        if img is None: break
        win = img[Y0:Y0 + H, X0:X0 + W]
        if (cv2.inRange(cv2.cvtColor(win[130:240, 100:750], cv2.COLOR_BGR2HSV), (140, 120, 120), (170, 255, 255)) > 0).mean() < 0.4: break   # 자홍 «마법 룬» 띠가 없으면 룬 탭 아님
        full = rune_full(win)
        if not full: break
        i = full[0]; cx, by = RUNE_CELLS[i]
        mtap(cx, by - 150); time.sleep(2.5)
        if _rg.price_near(X0 + 425, Y0 + 900, rx=400, ry=500):
            print(time.strftime("%H:%M:%S"), "STALL rune detail price text -> skip", flush=True); mtap(724, 280); break
        mtap(424, 1196); time.sleep(3)          # 업그레이드
        mtap(424, 1289); time.sleep(2)          # «눌러서 계속하기»
        mtap(724, 494); time.sleep(1)           # «자원 부족» 창이면 X (없으면 상세 창 빈 곳)
        mtap(724, 280); time.sleep(1.5)         # 상세 창 X
        print(time.strftime("%H:%M:%S"), "rune up cell", i, "(row %d col %d)" % (i // 3 + 1, i % 3 + 1), flush=True)
    mtap(424, 1336); time.sleep(2)              # 아래 가운데 «레벨 N» = 광산으로
eta_t = [0, None, True]
GATE = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "vine_gate.png"), np.uint8), 1); GATE_XY = [None]; BANNER = [False]
chest_t = [0]
SAVE = "D:/Temp/freecash-work/t2/save.goblin"
NOMERGE = "D:/Temp/freecash-work/t2/nomerge.txt"   # x y 메모 — 창 좌표 ±40 은 합치기 안 함
hire_t = [time.time() - (3700 if os.environ.get("GM_SPEND") else 300)]   # 시작하자마자 저축(20:0x 재시작 2분 안에 실험실 379B 업그레이드로 저축이 날아감)
recent = {}
tried = {}


def upgrades(win):   # 작업장 위 연두 «+N 최대» 업그레이드 버튼(살 수 있을 때만 연두, 못 사면 회색)
    m = cv2.inRange(cv2.cvtColor(win[150:1040], cv2.COLOR_BGR2HSV), (38, 150, 150), (70, 255, 255))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    _, _, st, _ = cv2.connectedComponentsWithStats(m)
    return [(int(x + w / 2), int(150 + y + h / 2)) for x, y, w, h, a in st[1:] if 110 <= w <= 200 and 70 <= h <= 130 and a > 0.3 * w * h]   # 글자 때문에 채움 비율 ~0.4


_dz = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "gdigits.npz")); DIG, DIGL = _dz["T"], _dz["L"]   # 흰 숫자 틀(수정 옆 1~5 + 고블린 몸 위 2), DIGL = 각 틀의 숫자


def digits(win):   # 수정 옆·고블린 발밑의 흰 숫자 → [(x, y, 숫자)]. 못 읽으면 숫자 None(틀 1~5 밖 = 6 이상일 수 있음)
    hsv = cv2.cvtColor(win, cv2.COLOR_BGR2HSV)
    m = ((hsv[:, :, 2] > 225) & (hsv[:, :, 1] < 40)).astype(np.uint8) * 255
    m[:150] = 0; m[1250:] = 0
    _, _, st, _ = cv2.connectedComponentsWithStats(m)
    out = []
    for x, y, w, h, a in st[1:]:
        if 12 <= h <= 40 and 6 <= w <= 30 and a > 40:
            t = cv2.resize(m[y:y + h, x:x + w], (12, 18)).astype(np.float32) / 255
            sc = [((t - d) ** 2).mean() for d in DIG]
            k = int(np.argmin(sc))
            out.append((int(x + w / 2), int(y + h / 2), int(DIGL[k]) if sc[k] < 0.17 else None))
    return out


def near(p, digs, dy0, dy1, r=60):   # p 근처(아래쪽 dy0~dy1) 숫자
    c = [d for d in digs if abs(d[0] - p[0]) < r and dy0 <= d[1] - p[1] <= dy1]
    return min(c, key=lambda d: abs(d[0] - p[0]) + abs(d[1] - p[1]))[2] if c else None


def amount(img, pad=0):   # 12/11 05:3x 금액을 T 단위 실수로. 흰 글자 덩어리로 자릿수·소수점(가장 넓은 틈)·단위(마지막 글자, 구멍 2개=B)를 잡고 숫자는 Windows OCR(OCR 혼자는 "5.27T"→"527", T→1 로 읽음)
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    m = ((hsv[..., 2] > 185) & (hsv[..., 1] < 70)).astype(np.uint8)
    n, _, st, _ = cv2.connectedComponentsWithStats(m)
    hmax = max([st[k][3] for k in range(1, n)] or [0])
    g = sorted([st[k] for k in range(1, n) if st[k][4] > 40 and st[k][3] > 0.7 * hmax], key=lambda a: a[0])
    if len(g) < 2: return None
    ux, uy, uw, uh = g[-1][:4]; cs, _ = cv2.findContours(m[uy:uy + uh, ux:ux + uw].copy(), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    unit = 1e-3 if len(cs) >= 3 else 1.0          # B = 구멍 2개, T = 0개(그 위 단위는 아직 안 나옴)
    dg = g[:-1]; gaps = [dg[k + 1][0] - dg[k][0] for k in range(len(dg) - 1)]
    dot = len(dg)
    m2 = ((hsv[..., 2] > 155) & (hsv[..., 1] < 70)).astype(np.uint8); m2[m > 0] = 0   # 점은 작아서 흐려짐(05:33 고용가 점 V≈166)
    n2, _, st2, _ = cv2.connectedComponentsWithStats(m2)
    dots = [st2[k] for k in range(1, n2) if 3 <= st2[k][4] <= 40 and st2[k][3] < 0.5 * hmax and st2[k][1] > dg[0][1] + 0.45 * hmax and any(a[0] + a[2] <= st2[k][0] and st2[k][0] + st2[k][2] <= b[0] for a, b in zip(dg, dg[1:]))]   # 소수점 = 두 숫자 사이 아래쪽 작은 점
    if dots: dot = sum(1 for a in dg if a[0] < dots[0][0])
    elif len(gaps) >= 2 and max(gaps) > 1.25 * min(gaps): dot = gaps.index(max(gaps)) + 1   # 05:31 562.94 틈 21 vs 15(1.4배 미만)
    f = os.path.join(os.environ.get("TEMP", "."), "gm_ocr.png"); cv2.imwrite(f, cv2.resize(cv2.copyMakeBorder(img, 10, 10, 30, 10, cv2.BORDER_REPLICATE) if pad else img, None, fx=2, fy=2))
    try:
        r = subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", os.path.join(os.path.dirname(os.path.abspath(__file__)), "winocr.ps1"), "-Path", f], capture_output=True, timeout=15)
    except Exception:
        return None
    d = re.sub(r"\D", "", r.stdout.decode("utf-8", "replace"))
    txt = r.stdout.decode("utf-8", "replace").strip()
    mu = re.search(r"(\d{1,3})[.,\s](\d{1,2})\s*([KkMB])", txt) or re.search(r"(\d{1,3})\s*([KkMB])", txt)   # 12/11 07:1x Lv7 새 지도는 K·M 단위(131.07K) — 글자로 읽힌 단위는 그대로
    if mu:
        g_ = mu.groups(); v = float(g_[0] + "." + g_[1]) if len(g_) == 3 else float(g_[0])
        return v * {"K": 1e-9, "k": 1e-9, "M": 1e-6, "B": 1e-3}[g_[-1]]
    if re.fullmatch(r"\d{4,6}", txt) and not dots: return int(txt) * 1e-12   # 1000 미만 K 전 단계는 단위 없는 정수(86317) — 12/12 00:5x 코디: 소수점이 보이면 «7.35T»를 점·T 빠진 7351 로 읽은 것(7.351e-09 오독) → 아래 점 위치 규칙으로
    mt = re.search(r"(\d{1,3})\.(\d{1,2})", r.stdout.decode("utf-8", "replace"))
    if mt: return float(mt.group(1)[-3:] + "." + mt.group(2)) * unit   # 05:4x 코인 막대는 글자 덩어리가 흔들려(3·2·4개) OCR 이 점을 읽은 경우 그대로 씀(소수 둘째 자리 뒤 = 단위 T→1)
    if dot >= len(dg) or len(dg) - dot > 2: return None   # 소수는 둘째 자리까지(05:43 59.38 → 9.381 오독) / 금액은 늘 소수점이 있음(76.6T·140.73T) — 못 찾으면 버림(05:27 봇 안에서 562.94 → 56294 로 읽음)
    tk = [re.sub(r"\D", "", t) for t in r.stdout.decode("utf-8", "replace").replace(".", " ").replace(",", " ").split()]; tk = [t for t in tk if t]
    if len(tk) >= 2 and len(tk[-1]) >= len(dg) - dot and len(tk[-2]) >= dot:   # OCR 은 소수점을 띄어 읽음: [잡음(코인 아이콘→9)] 정수부 소수부+단위(T→1)
        d = tk[-2][-dot:] + tk[-1][:len(dg) - dot]
    elif len(d) == len(dg) + 1: d = d[:-1]   # 단위 T 를 1·7 로 읽은 것
    if len(d) != len(dg): return None
    return float(d[:dot] + "." + (d[dot:] or "0")) * unit
price_c = [None, None]; raw_c = [None]; same_c = []; good = []; bad_c = []; rate_g = [0]; _ls = [0]
money_h = []   # (시각, 코인 정수부, 고용가 정수부)
def hire_eta(win):   # 12/11 05:5x 코디: ETA=(고용가-코인)/수입. 읽은 코인이 예측(마지막 정상값+경과×수입)과 맞을 때만 정상, 아니면 추정 ETA(est=True)
    c, p = amount(win[80:130, 80:260]), price_c[0]
    if p is None:   # 고용가는 고용 때만 바뀜 → 같은 값 두 번 읽히면 확정해 다음 고용까지 고정
        q = amount(win[1350:1405, 355:560], 1)
        if q is not None and q == price_c[1]: price_c[0] = p = q
        price_c[1] = q
    now = time.time(); raw_c[0] = c; eta_t[2] = True
    if c is not None:
        same_c.append(c); del same_c[:-3]
        if len(same_c) == 3 and len(set(same_c)) == 1:   # 같은 코인값 3번 = 화면 캡처 정지(수입 3T/분과 모순) → 스트림 재시작
            print(time.strftime("%H:%M:%S"), "stale coin -> screenrecord restart", flush=True); _orig_run(["adb", "shell", "pkill -INT screenrecord"], capture_output=True); same_c.clear(); c = None
    if c is not None:
        if not good:
            good.append((now, c))
        else:
            t0, c0 = good[-1]; pred = c0 + rate_g[0] * (now - t0) / 60
            if abs(c - pred) <= 0.3 * pred:
                good.append((now, c)); del good[:-10]; bad_c.clear()
            else:
                bad_c.append((now, c)); del bad_c[:-3]
                if len(bad_c) == 3 and bad_c[0][1] <= bad_c[1][1] <= bad_c[2][1] <= 1.5 * bad_c[0][1]:   # 연달아 3번 서로 맞는 값 = 지출 등으로 진짜 바뀜 → 새 기준
                    good[:] = list(bad_c); bad_c.clear()
        if good and good[-1][0] == now:
            old = [g for g in good if now - g[0] >= 240]
            if old and good[-1][1] > old[-1][1]: rate_g[0] = (good[-1][1] - old[-1][1]) / ((now - old[-1][0]) / 60)
            eta_t[2] = False
    if not good or rate_g[0] <= 0: return None
    t0, c0 = good[-1]; cc = c0 + rate_g[0] * (now - t0) / 60   # 정상이 아니면 마지막 정상값 + 경과분×최근 수입
    money_h.append((now, cc, p)); del money_h[:-8]
    if p is None: return None   # 07:1x 고용가 못 읽어도 코인·수입은 갱신(업그레이드 10분 규칙에 씀)
    return max(0, (p - cc) / rate_g[0])
def assign(win):   # 노는 고블린을 가장 가까운 장애물(청록 수정)로 끌어다 놓기. 이미 캐는 중이면 같은 자리라 무해
    hsv = cv2.cvtColor(win, cv2.COLOR_BGR2HSV)
    obs = blobs(hsv, (85, 120, 150), (100, 255, 255), 2000, 6000)
    obs += [o for o in blobs(hsv, (135, 60, 235), (160, 255, 255), 600, 6000) if o[0] > 130]   # 밝은 보라 수정(보석 장애물), 왼쪽 물약 실험실 제외
    obs += [o for o in blobs(hsv, (101, 150, 140), (125, 255, 255), 1500, 8000) if o[1] < 1250]   # 아래 메뉴 막대(파란 버튼들) 제외. 파란 수정(차원문 앞 «3», 색상 ~106) — 광산 Lv5 조건, 08:45 청록 범위(85~100)에 안 걸려 아무도 안 캤음
    obs = [o for o in obs if o[0] > 105 and o[1] > 290 and not (o[0] > 720 and o[1] < 300) and not (o[0] > 680 and 380 < o[1] < 600)]   # 12:19 위쪽 퀘스트 막대(y≈230)를 숫자 없는 장애물로 봄 → y>290   # 오른쪽 위 파란 설정 버튼·오른쪽 분홍 물약병 제외(같은 칸 반복 원인)
    digs = digits(win)   # 09:35 광산 Lv5: 수정 숫자 = 필요 고블린 레벨(Lv6 고블린이 «3» 수정을 바로 깸) → 숫자 ≤ 고블린 레벨인 수정만, 높은 레벨 고블린부터
    _, hs, _, hl = cv2.minMaxLoc(cv2.matchTemplate(win, HOUSE, cv2.TM_CCOEFF_NORMED))
    hy = hl[1] + 45 if hs > 0.6 else 980   # 12/11 02:3x 체크포인트 뒤 지도가 바뀌어 집(«?» 상자)이 위로 감 → 고블린 대기 줄을 집 높이 기준으로(못 찾으면 옛 자리)
    gobs, glv = [], {}   # 09:48 색만 보고 고른 '고블린'(초록 장식)끼리 swipe 하다 지도가 위로 밀려 고블린이 화면 밖 → 발밑 숫자가 읽히는 것만 고블린
    for g in blobs(hsv, (35, 80, 80), (55, 255, 255), 300, 4500):
        L = near(g, digs, 0, 70)
        if L and hy - 110 < g[1] < hy + 100: gobs.append(g); glv[g] = L   # 10:36 위쪽 초록 덩굴+수정 숫자 «5» 를 L5 고블린으로 봐 헛합치기 → 고블린 칸 높이만
    for dx, dy, dv in digs:   # 고블린 칸 숫자(둘레가 초록 = 고블린 몸, 위쪽 초록 선물 상자 제외 y>950) → 몸은 숫자 바로 위
        nb = cv2.cvtColor(win[max(0, dy - 30):dy + 30, max(0, dx - 30):dx + 30], cv2.COLOR_BGR2HSV)
        green = (cv2.inRange(nb, (30, 80, 80), (60, 255, 255)) > 0).mean()
        if (nb[:, :, 2] < 45).mean() > 0.3: continue   # 12/11 04:2x 비행선 타이머 배지(검은 동그라미+초록 테·숫자 2)를 L2 고블린으로 봐 합치기 반복 → 숫자 둘레가 검으면 배지
        if dv and (green > 0.2 and 200 < dy < 1250 or green > 0.08 and hy - 80 < dy < hy + 120) and not any(abs(g[0] - dx) < 50 and 0 <= dy - g[1] < 115 for g in gobs):   # 12/11 03:4x 같은 고블린(몸 덩어리 y574·숫자 y667)을 둘로 봐 자기 자신과 합치기 반복 → 110 까지 같은 고블린
            g = (dx, dy - 30); gobs.append(g); glv[g] = dv
    rounds[0] += 1
    if rounds[0] % 3 == 0 and (hs < 0.6 or abs(hy - 650) > 200) and time.time() > rc_off[0]:   # 12/11 02:4x 한쪽으로만 밀면 끝(구름·문)까지 감 → 집이 가운데(y≈650)에 오게 집 위치만큼만 끌기, 집이 안 보이면 위아래 번갈아
        ex = X0 + 815   # 12/11 03:07 가운데(550)에서 끌면 실험실·고블린에 걸려 화면이 안 움직임 → 오른쪽 가장자리 바위
        if hs >= 0.6: d = int(max(-500, min(500, 650 - hy))); rounds[2] = 0
        else:
            rounds[2] += 1
            if rounds[2] % 2 == 0: rc_off[0] = time.time() + 600; print(time.strftime("%H:%M:%S"), "recenter off 10min (house not found x2)", flush=True)   # 12/11 23:3x 코디: 집 못 찾고 좌우 끌기만 반복 → 2회 실패면 10분 끔
            if rounds[2] % 5 == 0: rounds[1] = -rounds[1]   # 집이 안 보이면 한 방향으로 4번까지 밀고 그래도 없으면 반대로
            d = rounds[1]
        y1 = Y0 + 700 - d // 2; y2 = Y0 + 700 + d // 2
        subprocess.run(["adb", "shell", f"input tap {X0 + FOCUS[0]} {Y0 + FOCUS[1]}; sleep 0.3; input motionevent DOWN {ex} {y1}; sleep 0.1; input motionevent MOVE {ex} {(y1 + y2) // 2}; sleep 0.1; input motionevent MOVE {ex} {y2}; sleep 0.3; input motionevent UP {ex} {y2}"], capture_output=True)
        print(time.strftime("%H:%M:%S"), "recenter house", hs > 0.6 and hy, d, flush=True)
        time.sleep(1.5); return
    if True:   # 매번: 같은 레벨 고블린끼리 합치기(13:36 코디 — 대기 줄이기, 같은 레벨 보이면 즉시)
        pairs = []
        _nm = [tuple(map(int, l.split()[:2])) for l in open(NOMERGE, encoding="utf-8") if l.strip() and not l.startswith("#")] if os.path.exists(NOMERGE) else []   # 12/12 08:1x 코디: 캐는 중인 고블린 자리(창 좌표)는 합치기 후보에서 영구 제외 — 짝 짓기 전에 빼서 나머지끼리 짝
        for lv in set(glv.values()):
            same = sorted([g for g in gobs if glv[g] == lv and not any(abs(g[0] - x) <= 40 and abs(g[1] - y) <= 40 for x, y in _nm)], key=lambda g: (g[1] // 60, g[0]))
            pairs += list(zip(same[::2], same[1::2]))
        mk = lambda g: ("m", g[0] // 40, g[1] // 40)
        pairs = [(a_, b_) for a_, b_ in pairs if len([t for t in tried.get(mk(a_), []) if time.time() - t < 3600]) < 2]   # 12/12 05:5x 같은 L1 쌍을 15분마다 2번씩 헛시도(05:12~05:57) → 1시간   # 17:56~18:03 캐는 중인 (613,274) L3 를 아래 L3 로 8번 끌었는데 안 합쳐짐 → 15분 안 2번 끈 출발점은 15분 건너뜀
        for a_, b_ in pairs[:3]:
            tried[mk(a_)] = [t for t in tried.get(mk(a_), []) if time.time() - t < 3600] + [time.time()]
            subprocess.run(["adb", "shell", "input", "swipe", str(X0 + a_[0]), str(Y0 + a_[1]), str(X0 + b_[0]), str(Y0 + b_[1]), "600"], capture_output=True)
            print(time.strftime("%H:%M:%S"), "merge", a_, "->", b_, "L%s" % glv[a_], flush=True)
            time.sleep(1.2)
        if pairs: return
    req = {o: near(o, digs, -40, 70, 80) for o in obs}
    for dx, dy, dv in digs:   # 11:17 광산 Lv5 장애물 대부분이 어두운 덩굴·그루터기라 색 판정에 안 걸림 → 고블린 칸 위(200<y<870)의 숫자 자체를 장애물로(숫자 = 필요 레벨, 몸은 숫자 바로 위)
        if any(abs(e[0] - dx) < 30 and abs(e[1] - dy) < 8 and e != (dx, dy, dv) for e in digs): continue   # 여러 자리 글자(«18.66M» 의 1 등)는 장애물 숫자가 아님(11:35 금화 글자를 req1 장애물로 봄)
        if (cv2.inRange(cv2.cvtColor(win[max(0, dy - 45):dy + 10, max(0, dx - 30):dx + 30], cv2.COLOR_BGR2HSV), (30, 80, 80), (60, 255, 255)) > 0).mean() > 0.05: continue   # 13:10 캐고 있는 고블린(숫자 위가 초록 몸)을 req1 장애물로 봐 L3 와 자리바꿈 → 숫자 위에 초록이 있으면 장애물 아님
        if dv and 300 < dy < 1250 and not (hy - 110 < dy < hy + 130) and 90 < dx < 780 and not any(abs(g[0] - dx) < 50 and 0 <= dy - g[1] < 80 for g in gobs) and not any(abs(o[0] - dx) < 60 and abs(o[1] - dy) < 80 for o in obs):   # 11:34 수정 깨러 나간 고블린(«2», y 738)을 장애물로 봤음 → 고블린 숫자 제외
            o = (dx, dy - 25); obs.append(o); req[o] = dv
    top = max([v for v in glv.values() if v] or [0])
    gobs = sorted(gobs, key=lambda g: -(glv[g] or 0))
    for g in gobs:
        L = glv[g]
        ok = [o for o in obs if (req[o] is not None and req[o] <= L) or (req[o] is None and L == top and L > 0)]
        if not ok: continue
        o = min(ok, key=lambda o: (o[0] - g[0]) ** 2 + (o[1] - g[1]) ** 2)
        if abs(o[0] - g[0]) + abs(o[1] - g[1]) < 90: continue
        key = (o[0] // 40, o[1] // 40)
        if time.time() - recent.get(key, 0) < 90: continue   # 같은 수정에 1분 반 안에 다시 끌면 캐던 고블린을 떼어 냄(09:57 같은 L3 를 7초마다 다시 끔)
        hist = [t for t in tried.get(key, []) if time.time() - t < 7200]
        if len([t for t in hist if time.time() - t < 900]) >= 2 or len(hist) >= 4: continue   # 12/11 01:3x (70,425) reqNone 에 L5 를 15분마다 계속 보냄(안 붙음) → 2시간 안 4번이면 2시간 건너뜀   # 16:36~40 같은 reqNone 목적지(709,337)에 L4 를 4번 보냈는데 안 붙음 → 15분 안에 2번 보낸 목적지는 15분 건너뜀
        tried[key] = hist + [time.time()]
        recent[key] = time.time()
        subprocess.run(["adb", "shell", "input", "swipe", str(X0 + g[0]), str(Y0 + g[1]), str(X0 + o[0]), str(Y0 + o[1]), "700"], capture_output=True)
        print(time.strftime("%H:%M:%S"), "assign", g, "L%s" % L, "->", o, "req%s" % req[o], flush=True)
        time.sleep(1.5)


end = time.time() + mins * 60
prev, still, n, trail, last_assign, xs, last_next, last_adchk, ad_since, last_adback = None, 0, 0, [], 0, 0, 0, 0, 0, 0
hb = [0, {}]
while time.time() < end:
    _rg.paywall(_orig_run, _orig_sleep)   # 탭과 무관하게 매 바퀴 Play 결제 시트·스토어가 앞이면 즉시 뒤로 + STALL
    if time.time() - hb[0] > 120: hb[0] = time.time(); print(time.strftime("%H:%M:%S"), "hb", hb[1], flush=True); hb[1] = {}
    img = _grab(LIVE)
    hb[1]["img"] = hb[1].get("img", 0) + (img is None or img.shape[1] < img.shape[0])
    if img is None or img.shape[1] < img.shape[0]:
        time.sleep(gap); continue
    if _rg.price_near(X0 + 425, Y0 + 700, rx=425, ry=650):
        _tp = subprocess.run(["adb", "shell", "dumpsys activity activities | grep topResumedActivity"], capture_output=True).stdout.decode(errors="ignore")
        if any("goblins" in l and "UnityPlayerActivity" not in l for l in _tp.splitlines()):   # 16:16 AppLovin 광고의 «5000원» 글자에 '지도' 탭이 광고 본문에 떨어져 스토어 3번 → 광고 위에선 안 누르고 광고 처리로
            last_adchk = 0
        else:   # 10:00 상점(루비 ₩2,800~)이 열린 채 '집 업그레이드' 연두 탭이 루비 카드에 떨어져 Play 결제 시트 → 가격 글자 보이면 아무것도 안 누르고 아래 «지도» 버튼으로 나감
            print(time.strftime("%H:%M:%S"), "STALL shop/price screen -> map", flush=True)
            _orig_run(["adb", "shell", f"input tap {X0 + 150} {Y0 + 25}; sleep 0.5; input motionevent DOWN {X0 + 424} {Y0 + 1336}; sleep 0.15; input motionevent UP {X0 + 424} {Y0 + 1336}"], capture_output=True)
            time.sleep(3); continue
    win = img[Y0:Y0 + H, X0:X0 + W]
    BANNER[0] = (cv2.inRange(cv2.cvtColor(win[1300:1410], cv2.COLOR_BGR2HSV), (95, 120, 60), (125, 255, 255)) > 0).mean() < 0.25   # 아래 메뉴 막대는 남색·파랑 위주, 배너 광고면 비율이 낮음
    _, _gs, _, _gl = cv2.minMaxLoc(cv2.matchTemplate(win, GATE, cv2.TM_CCOEFF_NORMED)); GATE_XY[0] = (_gl[0] + 85, _gl[1] + 35) if _gs > 0.6 else None
    if (cv2.inRange(cv2.cvtColor(win[150:1250], cv2.COLOR_BGR2HSV), (122, 140, 130), (140, 255, 255)) > 0).mean() > 0.45:   # 12/11 05:5x 룬 회차 뒤 상자 열기 화면(밝은 보라 마름모 배경, 마법 가루 +N·남은 상자 K개)에 걸림 → 가운데 빈 곳 탭으로 넘김(광고·가격 버튼 없음), 30초 넘으면 BACK. 지도는 0.02
        chest_t[0] = chest_t[0] or time.time()
        if time.time() - chest_t[0] > 30:
            _orig_run(["adb", "shell", f"input tap {X0 + 150} {Y0 + 25}; sleep 0.5; input keyevent 4"], capture_output=True); chest_t[0] = 0; print(time.strftime("%H:%M:%S"), "chest screen stuck -> BACK", flush=True)
        else:
            mtap(424, 789); print(time.strftime("%H:%M:%S"), "chest screen tap", flush=True)
        time.sleep(1.5); continue
    chest_t[0] = 0
    if time.time() - last_adchk > 6:   # 레벨 넘긴 뒤 전면 광고가 뜨면 아무것도 누르지 않고 끝날 때까지 기다림(광고 버튼을 누르면 Play 스토어가 열림)
        last_adchk = time.time()
        top = subprocess.run(["adb", "shell", "dumpsys activity activities | grep topResumedActivity"], capture_output=True).stdout.decode(errors="ignore")
        gl = [l for l in top.splitlines() if "goblins" in l]
        if gl and "UnityPlayerActivity" not in gl[0]:   # Goblin 자기 창 최상단이 광고(AppLovin 등)일 때만 광고로 봄. 다른 앱의 Play 스토어는 paywall 가드가 처리(05:43 Frogs 광고 스토어 때문에 Goblin 을 강제종료한 사고)
            ad_since = ad_since or time.time()
            if time.time() - ad_since > 30 and time.time() - last_adback > 30:   # 30초마다 뒤로만. 강제종료 금지(광고 중 강제종료 = 몇 시간 흰 화면, 12/9)
                last_adback = time.time()
                _orig_run(["adb", "shell", f"input tap {X0 + 40} {Y0 + 25}; sleep 0.5; input keyevent 4"], capture_output=True)
                print(time.strftime("%H:%M:%S"), "ad -> back" + (" STALL ad >5min" if time.time() - ad_since > 300 else ""), flush=True)
            if time.time() - ad_since > 180:   # 코디 지시(16:2x): 광고 고착 3분 → 최근 앱에서 작업 제거 후 재실행·창 복구(강제종료 금지)
                m = re.search(r"taskId=(\d+): com\.goblins", subprocess.run(["adb", "shell", "am stack list"], capture_output=True).stdout.decode(errors="ignore"))
                if m:
                    _orig_run(["adb", "shell", f"am stack remove {m.group(1)}; sleep 3; am start --windowingMode 5 -n com.goblins.idle.merge.game/com.unity3d.player.UnityPlayerActivity"], capture_output=True)
                    time.sleep(8)
                    m2 = re.search(r"taskId=(\d+): com\.goblins", subprocess.run(["adb", "shell", "am stack list"], capture_output=True).stdout.decode(errors="ignore"))
                    if m2:
                        _orig_run(["adb", "shell", f"cmd activity task resize {m2.group(1)} {X0} {Y0} {X0 + 850} {Y0 + 1417}"], capture_output=True)
                    print(time.strftime("%H:%M:%S"), "STALL ad stuck >3min -> recents remove + relaunch", m.group(1), "->", m2.group(1) if m2 else None, flush=True)
                ad_since = 0; time.sleep(20)
            time.sleep(5); continue
        ad_since = 0
    if time.time() - crate_t[0] > 60:   # 12/12 02:2x 고용된 고블린은 지도 아래 분홍 상자로 쌓이고 열어야 나옴(안 열어 «최대 10/10»·합치기 짝 부족) → 1분마다 상자 템플릿 찾아 탭(«?» 상자는 모양이 달라 안 걸림)
        crate_t[0] = time.time(); _r_ = cv2.matchTemplate(win[700:1340], CRATE, cv2.TM_CCOEFF_NORMED); _hits = []
        for _y, _x in zip(*np.where(_r_ > 0.8)):
            if all(abs(_x - a) > 40 or abs(_y - b) > 40 for a, b in _hits): _hits.append((_x, _y))
        for _x, _y in _hits[:10]:
            tap(_x + CRATE.shape[1] // 2, 700 + _y + CRATE.shape[0] // 2); print(time.strftime("%H:%M:%S"), "open crate", (_x, 700 + _y), flush=True); time.sleep(1.2)
        if _hits: time.sleep(gap); continue
    _g = cv2.cvtColor(win[1005:1065, 130:380], cv2.COLOR_BGR2HSV); _o = cv2.cvtColor(win[1005:1065, 430:730], cv2.COLOR_BGR2HSV)
    if (cv2.inRange(_g, (35, 120, 150), (75, 255, 255)) > 0).mean() > 0.5 and (cv2.inRange(_o, (10, 120, 180), (30, 255, 255)) > 0).mean() > 0.4:   # 12/11 23:0x 코디: «잘 돌아오셨어요» 오프라인 보상 — 초록 «받기»만(오른쪽 주황 «2배 받기»=광고, 아래 보라 «광고 영구 제거»=유료 금지)
        tap(255, 1033); print(time.strftime("%H:%M:%S"), "welcome back -> 받기", flush=True); _ls[0] = 0; time.sleep(gap); continue
    sh = cv2.cvtColor(win[195:240, 150:730], cv2.COLOR_BGR2HSV).reshape(-1, 3)
    if ((sh[:, 0] > 95) & (sh[:, 0] < 115) & (sh[:, 1] > 150)).mean() > 0.6 and not xclose(win):   # 빨간 X 있는 창(룬·실험실)은 제외. 상점 화면(파란 «특가 상품» 띠) → 아래 «레벨» 탭으로 광산 복귀
        if _rg.bad(X0 + 444, Y0 + 1370): time.sleep(gap); continue   # 레벨 탭 자리가 금지 구역이면 누르지 않음
        tap(444, 1370); print(time.strftime("%H:%M:%S"), "leave shop", flush=True); _ls[0] += 1
        if _ls[0] == 5:   # 12/11 23:0x 코디: 같은 «leave shop» 5회 연속 = 헛돎 → 스크린샷·decision ⚠
            cv2.imwrite("D:/Temp/freecash-work/t2/leave_shop_stuck.png", win); open("D:/Temp/freecash-work/t2/decision.log", "a").write(time.strftime("%H:%M") + " ⚠ gmbot leave shop 5회 연속(헛돎) — t2/leave_shop_stuck.png\n")
        time.sleep(gap); continue
    _ls[0] = 0
    if ((sh[:, 0] > 140) & (sh[:, 0] < 170) & (sh[:, 1] > 120)).mean() > 0.75 and not xclose(win):   # «마법 룬» 화면(자홍 띠) — 여기선 합치기 끌기가 헛돎(03:30 갇힘) → 아래 «레벨» 탭으로 광산 복귀
        tap(444, 1370); print(time.strftime("%H:%M:%S"), "leave rune", flush=True); time.sleep(gap); continue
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
    elif time.time() - bc_t[0] > 8 and box(win):   # 12/11 02:5x 배정 분기(5초마다) 뒤에 있어 한 번도 안 닿음 → 앞으로, 대신 8초에 한 번
        bc_t[0] = time.time()
        tap(*box(win)); print(time.strftime("%H:%M:%S"), "open box", flush=True)   # 고용하면 생기는 분홍 상자 → 눌러야 고블린이 나옴
    elif time.time() - bc_t[1] > 20 and coin(win) and len([t for t in coin_hist.get((coin(win)[0] // 50, coin(win)[1] // 50), []) if time.time() - t < 600]) < 2:   # 12/11 03:1x 떠다니는 선물(광고 보상 창)을 금화로 20초마다 누름 → 같은 자리 10분 안 2번이면 건너뜀   # 금화도 같은 이유로 앞으로, 20초에 한 번(실험실 동전 아이콘 오인 시 굶기지 않게)
        bc_t[1] = time.time(); _ck = (coin(win)[0] // 50, coin(win)[1] // 50); coin_hist[_ck] = coin_hist.get(_ck, [])[-5:] + [time.time()]
        x, y = coin(win); subprocess.run(["adb", "shell", f"input motionevent DOWN {X0 + x} {Y0 + y}; sleep 0.15; input motionevent UP {X0 + x} {Y0 + y}"], capture_output=True); print(time.strftime("%H:%M:%S"), "coin", (x, y), flush=True)   # 10:29 input tap 은 13초마다 헛탭, motionevent 한 번에 주워짐
    elif time.time() - rune_t[0] > 1800:
        rune_t[0] = time.time(); rune_round()
    elif time.time() - last_assign > 5:
        last_assign = time.time(); assign(win)
        if (cv2.inRange(cv2.cvtColor(win[1270:1410, 300:590], cv2.COLOR_BGR2HSV), (35, 120, 150), (75, 255, 255)) > 0).mean() > 0.25 and not _rg.bad(X0 + HIRE[0], Y0 + HIRE[1]):   # 12/12 01:5x 고용 자리가 광고 금지 구역이면 고용 분기 건너뜀(막힌 탭만 7초마다 반복하며 합치기를 못 하던 것)   # 고용 가능하면 업그레이드보다 먼저(14:35 코디: 광산 Lv 목표 → 고블린 수 우선)
            tap(*HIRE); hire_t[0] = time.time(); up_t[0] = 0; price_c[:] = [None, None]; good.clear(); bad_c.clear(); os.path.exists(SAVE) and os.remove(SAVE); print(time.strftime("%H:%M:%S"), "hire", flush=True); time.sleep(gap); continue
        if os.path.exists(SAVE): time.sleep(gap); continue   # 12/11 05:1x 코디: 다음 고용까지 코인 지출 0 — 파일이 있으면 업그레이드 안 함, 고용하면 지움
        if time.time() - eta_t[0] > 60:
            eta_t[0] = time.time(); eta_t[1] = hire_eta(win); print(time.strftime("%H:%M:%S"), "eta", eta_t[1] if eta_t[1] is None else round(eta_t[1], 1), "est" if eta_t[2] else "ok", money_h[-1][1:] if money_h else None, raw_c[0], flush=True)
        _cap = os.path.exists("D:/Temp/freecash-work/t2/gm.cap")   # 12/11 17:5x 코디: 고블린 상한(고용 버튼 «최대 10/10») 동안엔 고용 적립 끄고 남는 코인은 지도 업그레이드로 — 파일은 손으로 만들고 지움
        if (BANNER[0] or _cap) and money_h and os.environ.get("GM_RESERVE") and time.time() - up_t[0] > 300:   # 12/11 10:0x 코디: 배너가 고용 버튼을 덮은 동안엔 «다음 고용 1회분+20%»(GM_RESERVE, 화면 표시 단위)만 남기고 지도 위 업그레이드에 5분마다 1탭
            up_t[0] = time.time(); _c = raw_c[0] if raw_c[0] is not None else -1; _ups = upgrades(win)[:1]   # 12:2x 추정값(149)이 실제 화면(31)보다 커서 → 방금 읽은 실제 값으로만
            if _c > (0 if _cap else float(os.environ["GM_RESERVE"])) and _ups:
                tap(*_ups[0]); print(time.strftime("%H:%M:%S"), "banner spend station up", _ups[0], "coin", _c, flush=True)
            time.sleep(gap); continue
        if time.time() - up_t[0] < 900: time.sleep(gap); continue
        if (eta_t[1] is None and not (price_c[0] is None and rate_g[0] > 0 and money_h)) or (eta_t[1] is not None and eta_t[1] <= (90 if eta_t[2] else 60)): time.sleep(gap); continue   # 07:1x Lv7 새 지도: 고용가 판독 불가면 ETA 없이 «코인/수입≤10분 1탭» 규칙만으로   # 05:5x 코디: 추정 ETA 면 90분 넘을 때만   # 12/11 05:2x 코디: 기준을 «마지막 고용 뒤 60분» → 고용 ETA. 60분 넘을 때만 15분마다 업그레이드(못 읽으면 지출 안 함)   # 19:5x 코디: 무부스트 ≈17B/분이면 고용(549.75B)까지 저축 30여 분 — 15분마다 업그레이드가 저축을 먹어 16:54 뒤 3시간 고용 0 → 고용 직후 한 번만 업그레이드, 그 뒤 60분은 고용 저축, 60분 넘게 못 사면(고용까지 >60분) 다시 15분마다 업그레이드   # 업그레이드는 15분에 한 번만 — 그 사이 코인을 모아 고용(14:17~14:35 업그레이드가 코인을 먹어 고용 0)
        up_t[0] = time.time()
        cw = money_h[-1][1] / rate_g[0] if money_h and rate_g[0] > 0 else 99   # 12/11 06:1x 코디: 사전 판정. 업그레이드 가격 글자는 스트림에서 12px 라 OCR 불가 → 가격 ≤ 지금 코인이므로 «코인/수입 ≤ 10분»이면 어떤 탭도 ETA 를 10분 넘게 못 늘림. 넘으면 안 누름, 회차당 1탭
        ups = upgrades(win)[:1] if cw <= 10 else []
        if not ups: print(time.strftime("%H:%M:%S"), "spend skip coin=%.1f min" % cw, flush=True)
        for ux, uy in ups:
            tap(ux, uy); print(time.strftime("%H:%M:%S"), "station up", (ux, uy), "coin=%.1f min" % cw, flush=True); time.sleep(1)
        u = win[1070:1110, 370:480].reshape(-1, 3).mean(0)
        if not ups and cw <= 10 and u[1] > 130 and u[1] - u[0] > 80:              # (06:1x 회차당 1탭·10분 규칙 같이) 집 업그레이드 버튼이 연두색 = 살 수 있음
            tap(424, 1092); print(time.strftime("%H:%M:%S"), "house up", flush=True)
    else:
        b = win[HIRE[1] - 20:HIRE[1] + 20, HIRE[0] - 80:HIRE[0] + 80].reshape(-1, 3).mean(0)
        if (cv2.inRange(cv2.cvtColor(win[1270:1410, 300:590], cv2.COLOR_BGR2HSV), (35, 120, 150), (75, 255, 255)) > 0).mean() > 0.25 and not _rg.bad(X0 + HIRE[0], Y0 + HIRE[1]):   # 12/12 01:5x 고용 자리가 광고 금지 구역이면 고용 분기 건너뜀(막힌 탭만 7초마다 반복하며 합치기를 못 하던 것)   # 12:48 연두 판(살 수 있음)인데 안 사던 것 — 평균색은 안쪽 주황 막대 때문에 빨강이 커서 실패 → 판 전체의 연두 비율로(회색 판은 0)          # 연두색 = 고용 가능. 12:10 코인 부족일 때 회색 판+주황 막대(BGR 90,174,216)도 통과해 헛탭 → 초록이 빨강보다 커야(연두)
            tap(*HIRE); hire_t[0] = time.time(); up_t[0] = 0; price_c[:] = [None, None]; good.clear(); bad_c.clear(); os.path.exists(SAVE) and os.remove(SAVE); print(time.strftime("%H:%M:%S"), "hire", flush=True)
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
