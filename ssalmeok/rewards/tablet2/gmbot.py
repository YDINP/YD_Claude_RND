"""Goblin Miner 보조(떠 있는 창, 고양이 자리): 튜토리얼 손가락 끝 탭, 그 외엔 «고블린 고용» 버튼이 켜져 있으면 탭,
같은 레벨 고블린 합치기는 화면 숫자 판독 없이 일단 손가락 안내만 따른다.
창 포커스를 잃으면 게임이 멈춰서 할 일이 없을 땐 빈 바위를 눌러 포커스를 되찾는다. 화면 60초 그대로면 STALL.
usage: t2.sh python ssalmeok/rewards/tablet2/gmbot.py <분> [간격초] [x0 y0]"""
import os, json, re, subprocess, sys, time, numpy as np, cv2

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "freecash", "scripts"))
from livegrab import grab as _grab
LIVE = os.environ.get("T2_LIVE", "D:/Temp/freecash-work/t2/live")

# HUMANIZE: 탭 좌표 ±12px·대기 ±30% 흔들림, 탭 사이 최소 0.6초, 2~3시간마다 5~15분 휴식, 02~07시엔 대기 2배
import random as _r
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import repeatguard as _rg
class _DateOut:   # 12/12 16:3x 코디: 로그에 날짜가 없어 어제 줄을 오늘로 셈(2번) → 줄마다 «MM/DD » 머리
    def __init__(self, f): self.f, self.bol = f, True
    def write(self, s):
        out = []
        for ch in s.splitlines(True):
            if self.bol and ch.strip(): out.append(time.strftime("%m/%d ")) 
            out.append(ch); self.bol = ch.endswith("\n")
        try: self.f.write("".join(out))
        except UnicodeEncodeError: self.f.write("".join(out).encode(getattr(self.f, "encoding", None) or "cp949", "replace").decode(getattr(self.f, "encoding", None) or "cp949"))   # 11:1x cp949 로 못 쓰는 글자(—)에 봇이 죽던 것
    def flush(self): self.f.flush()
    def __getattr__(self, k): return getattr(self.f, k)
sys.stdout = _DateOut(sys.stdout)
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
ADBS = {"n": 0, "slow": 0}   # 연속 adb timeout 수, 느린 모드 끝 시각
def _hrun(cmd, *a, **k):
    if isinstance(cmd, list) and cmd[:1] == ["adb"]:
        if "keyevent 4" in " ".join(map(str, cmd)): _rg.note_back()   # 12/12 15:4x 우리 BACK 도 «우리 손»   # 10:00 상점이 열린 원인 추적: 모든 탭·끌기 좌표 기록 + 아래 탭바 왼쪽 상자(상점) 칸은 금지 구역
        _s = " ".join(map(str, cmd)); _m = re.findall(r"(?:tap|swipe|motionevent DOWN|motionevent UP) (\d+) (\d+)", _s)
        if _m:
            print(time.strftime("%H:%M:%S"), "TAPLOG", _s[-90:], flush=True)
            _xy = [(int(x), int(y)) for x, y in _m if (int(x), int(y)) != _rg.GOBLIN_FOCUS] or [(int(_m[-1][0]), int(_m[-1][1]))]   # 앞에 붙는 포커스 탭(창 윗막대) 말고 실제 누른 자리
            if not _hire_pass[0] and os.path.exists("D:/Temp/freecash-work/t2/gm.cap") and any(abs(x - (X0 + 434)) < 90 and Y0 + 1300 <= y <= Y0 + 1417 for x, y in _xy):   # 12/12 01:3x 상한(«최대 10/10») 동안 아래 가운데 고용·레벨 버튼은 외부 광고(Chrome/Play)를 엶 — 2시간 차단이 풀리자 01:32 또 이탈 → 상한 동안 상시 금지
                print(time.strftime("%H:%M:%S"), "GUARD hire button while capped -> skipped", _xy[0], flush=True); return subprocess.CompletedProcess(cmd, 1, b"", b"")
            if not _hire_pass[0] and any(_rg.bad(x, y) for x, y in _xy):   # 12/11 23:0x 광고 이탈을 부른 좌표는 다시 안 누름
                print(time.strftime("%H:%M:%S"), "GUARD ad zone (badtaps) -> skipped", _xy[0], flush=True); return subprocess.CompletedProcess(cmd, 1, b"", b"")
            if not _upg_pass[0] and any(abs(x - (X0 + ux)) < 110 and abs(y - (Y0 + uy)) < 80 for x, y in [(int(a_), int(b_)) for a_, b_ in _m] for ux, uy in UPGB):
                print(time.strftime("%H:%M:%S"), "GUARD green upgrade button (not intended) -> skipped", _xy[0], flush=True); return subprocess.CompletedProcess(cmd, 1, b"", b"")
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
        _mg = 1.5 if time.time() < ADBS["slow"] else 0.6   # 22:4x 코디: PC 부하(연속 timeout) 동안 탭 간격 0.6→1.5초
        if gap < _mg: _orig_sleep(_mg - gap + _r.uniform(0, 0.3))
        _last_tap[0] = time.time()
    k.setdefault("timeout", 60)   # adb 가 걸려도 봇 전체가 멈추지 않게
    if isinstance(cmd, list) and cmd[:1] == ["adb"]: k["timeout"] = max(k["timeout"], 20)   # 22:4x 코디: 부하 중 짧은 타임아웃(8·15초)이 연달아 끊겨 → 최소 20초
    try:
        _t0 = time.time(); _res = _orig_run(cmd, *a, **k)
        if isinstance(cmd, list) and cmd[:1] == ["adb"]:
            ADBS["n"] = 0
            if " tap " in " ".join(map(str, cmd)) + " " and "swipe" not in " ".join(map(str, cmd)): ADBS["lat"] = (ADBS.get("lat", []) + [time.time() - _t0])[-3:]
        return _res
    except subprocess.TimeoutExpired:
        if not (isinstance(cmd, list) and cmd[:1] == ["adb"]):   # 13:1x OCR(powershell winocr) 타임아웃까지 adb 로 세어 LAGGY·느린 모드가 잘못 켜지던 것
            print(time.strftime("%H:%M:%S"), "subprocess timeout (not adb)", " ".join(map(str, cmd))[:60], flush=True); raise
        ADBS["n"] += 1; ADBS["slow"] = time.time() + 600; ADBS["lat"] = (ADBS.get("lat", []) + [float(k.get("timeout", 20))])[-3:]
        print(time.strftime("%H:%M:%S"), "adb timeout #%d" % ADBS["n"], " ".join(map(str, cmd))[:70], flush=True)
        if ADBS["n"] >= 3:   # 22:4x 코디: 연속 3회면 재연결 폭주 대신 30초 쉬고 connect(reconnect 는 device not found 위험) 후 재시도, 10분간 느린 모드
            print(time.strftime("%H:%M:%S"), "adb busy: 30s rest + connect, slow mode 10min", flush=True); _orig_sleep(30)
            try: _orig_run(["adb", "connect", os.environ.get("ANDROID_SERIAL", "")], capture_output=True, timeout=30)
            except Exception: pass
            ADBS["n"] = 0
        return subprocess.CompletedProcess(cmd, 1, b"", b"")
subprocess.run = _hrun
LAGP = [0]
def _laggy():   # 12:5x 코디: adb 응답(최근 3회 평균) 2초 넘으면 위쪽 점검·업그레이드 단계 쉬고 실험실 동전 수거(수입 직결)만
    l = ADBS.get("lat", [])
    lag = len(l) >= 3 and sum(l) / len(l) > 2.0
    if lag and time.time() - LAGP[0] > 300: LAGP[0] = time.time(); print(time.strftime("%H:%M:%S"), "LAGGY adb avg %.1fs -> skip upper-map steps" % (sum(l) / len(l)), [round(x, 1) for x in l], flush=True)
    return lag

mins = float(sys.argv[1]) if len(sys.argv) > 1 else 60
gap = float(sys.argv[2]) if len(sys.argv) > 2 else 4
X0, Y0 = (int(v) for v in sys.argv[3:5]) if len(sys.argv) > 4 else (1940, 200)
SLOTH = int(os.environ.get("T2_SLOTH", 1417))   # 12/15 00:1x 재실행 뒤 배너가 메뉴 아래로 자리 잡음 → 창을 배너 높이만큼 늘려(150,78-1000,1628, 1550) 게임 영역을 예전 1343 그대로
_SLOT = (X0, Y0, X0 + 850, Y0 + SLOTH)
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
            try:   # 14:1x 체크포인트 «활성화»(같은 노란 버튼)를 다음 레벨로 오인해 창을 열던 것 — 활성화 틀과 맞으면 건너뜀
                _c = win[max(0, y - 10):y + h + 10, max(0, x - 10):x + w + 10]
                if _c.shape[0] >= ACT.shape[0] and _c.shape[1] >= ACT.shape[1] and cv2.minMaxLoc(cv2.matchTemplate(_c, ACT, cv2.TM_CCOEFF_NORMED))[1] > 0.7: continue
            except NameError: pass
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
    _, _, st, _ = cv2.connectedComponentsWithStats(cv2.inRange(hsv, (170, 110, 180), (180, 255, 255)) | cv2.inRange(hsv, (0, 110, 180), (8, 255, 255)))   # 21:2x 라이브 화면에선 색상이 179/0 에 걸쳐 쪼개짐 → 두 범위 합침   # 12/12 21:0x 재실행 직후 «수정 급증» 팝업의 «나중에»는 색상 178(분홍빛 빨강)이라 위에서 빠짐 → 아래 가운데(x 380~470)의 넓은 버튼만
    for x, y, w, h, a in st[1:]:
        if 200 <= w <= 300 and 50 <= h <= 90 and a > 0.6 * w * h and 380 <= x + w / 2 <= 470:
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
SHOP_PAT = re.compile(r"KRW|₩|\d,\d{3}\s*원|(?:\d{1,3},\d{3}(?!\s*[BMKT])[\s\S]*){2}")   # 12/13 18:04 실험실 동전 «1.94T» 를 «1947 원» 으로 읽어 BACK → «\d{4,}원» 제거(게임 가격은 ₩6,500 처럼 ₩·쉼표)   # 12/12 15:40 OCR 잡음 «9원» 에 걸려 BACK → Chrome 광고·런처로 빠짐 → 원은 «2,800원»·«2800원» 꼴만
NOMERGE = "D:/Temp/freecash-work/t2/nomerge.txt"   # x y 메모 — 창 좌표 ±40 은 합치기 안 함
hire_t = [time.time() - (3700 if os.environ.get("GM_SPEND") else 300)]   # 시작하자마자 저축(20:0x 재시작 2분 안에 실험실 379B 업그레이드로 저축이 날아감)
mtried = []
recent = {}
tried = {}
TRIAL = "D:/Temp/freecash-work/t2/hire.trial"   # 12/12 11:35 코디: 파일이 있으면 «고용 1회 → 5분 쉼 → 초록일 때 1회», 광고면 10분, 광고 2연속이면 금지·종료, 성공 3회(7/10→10/10)면 종료
tr = {"t": 0, "gap": 300, "pend": None, "streak": 0, "ok": 0, "ad": 0}
_hire_pass = [False]
UPGB = []; _upg_pass = [False]   # 15:3x 저축 중 합치기 끌기가 초록 실험실 업그레이드 패널(고블린으로 오인)을 눌러 216T 지출 → 살 수 있는(초록) 업그레이드 버튼 근처 탭·끌기는 의도한 구매 때만
def _trial_check():
    if tr["pend"] is None or time.time() - tr["pend"] < 25: return
    hx, hy = X0 + HIRE[0], Y0 + HIRE[1]
    rows = [l for l in open(_rg.BAD, encoding="utf-8", errors="ignore") if l.strip()] if os.path.exists(_rg.BAD) else []
    hit = [l for l in rows if abs(int(l.split()[0]) - hx) <= 40 and abs(int(l.split()[1]) - hy) <= 40 and float(l.split()[2]) >= tr["pend"] - 2]
    t0 = tr["pend"]; tr["pend"] = None
    if hit:
        tr["ad"] += 1; tr["streak"] += 1; tr["gap"] = 600
        if tr["streak"] >= 2:
            os.path.exists(TRIAL) and os.remove(TRIAL); print(time.strftime("%H:%M:%S"), "TRIAL stop: ad x2 in a row -> hire blocked", tr, flush=True); return
        open(_rg.BAD, "w", encoding="utf-8").writelines([l for l in rows if l not in hit])
        print(time.strftime("%H:%M:%S"), "TRIAL ad -> gap 10min", tr, flush=True)
    else:
        tr["ok"] += 1; tr["streak"] = 0
        print(time.strftime("%H:%M:%S"), "TRIAL hire ok", tr, flush=True)
        if tr["ok"] >= 3:
            os.path.exists(TRIAL) and os.remove(TRIAL); print(time.strftime("%H:%M:%S"), "TRIAL stop: 3 hires (10/10)", tr, flush=True)
def _hire_allowed():
    _trial_check()
    if os.path.exists(TRIAL): return tr["pend"] is None and time.time() - tr["t"] >= tr["gap"]
    return not _rg.bad(X0 + HIRE[0], Y0 + HIRE[1]) and not os.path.exists("D:/Temp/freecash-work/t2/gm.cap")   # 상한 모드면 고용 분기 자체를 건너뜀(막힌 탭만 반복 방지)
def _hire_tap():
    last_buy[0] = time.time()
    if os.path.exists(TRIAL):
        tr["t"] = tr["pend"] = time.time(); _hire_pass[0] = True
        try: tap(*HIRE)
        finally: _hire_pass[0] = False
        print(time.strftime("%H:%M:%S"), "TRIAL hire tap", flush=True)
    else: tap(*HIRE)


UPG_PRIO = "D:/Temp/freecash-work/t2/upg_prio.txt"   # 12/12 14:2x 코디: «수입 증가÷비용» 높은 패널부터 — x y 가중치 메모(창 좌표 ±60), 0 = 1시간 안엔 안 삼
last_buy = [time.time()]
obs_log = [0]
nl_t = []; nl_off = [0]; lvl_chk = [0]; top_t = [time.time() - 1620]   # 첫 top_check 는 시작 3분 뒤
DOOR = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "exit_door.png"), np.uint8), cv2.IMREAD_COLOR); DOOR_Y0 = 560   # 12/12 15:2x 지도가 위아래로 밀려 패널 좌표가 바뀜 → 출구 문(줄무늬 막대) 위치로 보정, upg_prio.txt 좌표는 문 윗변 y=560 기준
def _door_y(w):
    _, ds, _, dl = cv2.minMaxLoc(cv2.matchTemplate(w, DOOR, cv2.TM_CCOEFF_NORMED))
    return dl[1] if ds > 0.7 else None
def _fresh():
    time.sleep(1.5); im = _grab(LIVE)
    return None if im is None else im[Y0:Y0 + H, X0:X0 + W]
def top_check():   # 12/12 17:0x 코디: «다음 레벨» 버튼은 지도 맨 위라 평소 화면 밖 → 30분마다 지도를 올려 누르고(조건 미달이면 «계속»으로 닫힘) 출구 문 기준으로 원위치
    w = _fresh()
    if w is None: return
    d0 = _door_y(w)
    if d0 is None: print(time.strftime("%H:%M:%S"), "top check skip (door not visible)", flush=True); return
    ex = X0 + 600   # 12/12 17:5x 오른쪽 가장자리(815) 끌기는 지도가 안 움직임(restored 412->412) → 600
    for _ in range(3):
        subprocess.run(["adb", "shell", f"input swipe {ex} {Y0 + 350} {ex} {Y0 + 1050} 1200"], capture_output=True); w = _fresh()
        if w is None or nextbtn(w): break
    nb = nextbtn(w) if w is not None else None
    print(time.strftime("%H:%M:%S"), "top check: next level", "visible" if nb else "not found", flush=True)
    if nb:
        tap(*nb); w = _fresh()
        if w is not None and limebtn(w): tap(*limebtn(w)); print(time.strftime("%H:%M:%S"), "top check: go level", flush=True); time.sleep(4); lvl_chk[0] = time.time() + 1
    for _ in range(5):
        w = _fresh(); d = _door_y(w) if w is not None else None
        if d is None or abs(d0 - d) < 40: break
        diff = int(max(-500, min(500, d0 - d)))
        subprocess.run(["adb", "shell", f"input swipe {ex} {Y0 + 700 - diff // 2} {ex} {Y0 + 700 + diff // 2} 1200"], capture_output=True)
    print(time.strftime("%H:%M:%S"), "top check: restored (door %s -> %s)" % (d0, d), flush=True)
    if d is None or d0 is None or abs(d - d0) > 40: _to_bottom()   # 04:1x 문을 못 찾았으면(지도 꼭대기에 멈춤 — 04:10 구름·차원문 화면에서 수입 정지) 바닥까지 내림
def _rank_ups(ups, win=None):
    pr = [tuple(float(v) for v in l.split()[:3]) for l in open(UPG_PRIO, encoding="utf-8") if l.strip() and not l.startswith("#")] if os.path.exists(UPG_PRIO) else []
    if pr and win is not None:
        _, ds, _, dl = cv2.minMaxLoc(cv2.matchTemplate(win, DOOR, cv2.TM_CCOEFF_NORMED))
        pr = [(px, py + dl[1] - DOOR_Y0, pw) for px, py, pw in pr] if ds > 0.7 else (pr if os.path.exists("D:/Temp/freecash-work/t2/norecenter") else [])   # 문을 못 찾으면 우선순위 없이(먼저 초록 된 것)   # 12/12 17:5x 레벨 8 새 지도엔 출구 문이 안 보임 → 지도 고정(norecenter)이면 창 좌표 그대로
    def w(u): return next((pw for px, py, pw in pr if abs(u[0] - px) <= 60 and abs(u[1] - py) <= 60), 1.0)
    top = max([pw for _, _, pw in pr] or [1.0])
    ups = [u for u in ups if w(u) >= top or (time.time() - last_buy[0] > 3600 and not os.path.exists("D:/Temp/freecash-work/t2/toponly"))]   # 21:5x 코디: toponly 파일 있으면 1시간 무구매여도 1순위(집 Lv80)만   # 1순위만 사고 코인은 1순위용으로 모음, 1시간 무구매면 아무거나
    return sorted(ups, key=w, reverse=True)


def upgrades(win):   # 작업장 위 연두 «+N 최대» 업그레이드 버튼(살 수 있을 때만 연두, 못 사면 회색)
    m = cv2.inRange(cv2.cvtColor(win[150:1240], cv2.COLOR_BGR2HSV), (38, 150, 150), (70, 255, 255))   # 12/12 14:5x 집 업그레이드(아래쪽)까지 보도록 1040→1240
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
UPA = {"idle": 0, "last": 0, "off": 0, "none": {}}   # 12/12 20:1x 코디: 할 일 없는 고블린 2틱 → 지도를 위로 끌어 «숫자≤레벨» 수정에 배치 → 되돌리고 원위치 확인
def _shift(ref, w):
    _, sc, _, l = cv2.minMaxLoc(cv2.matchTemplate(w, ref, cv2.TM_CCOEFF_NORMED))
    return l[1] - 300, sc
def _ring(w, x, y):   # 숫자가 어두운 원(덩굴 표식) 안인지 — 버섯 숫자는 밝은 파랑 위
    if w is None: return False
    v = cv2.cvtColor(w[max(0, y - 30):y + 30, max(0, x - 30):x + 30], cv2.COLOR_BGR2HSV)[:, :, 2]
    return v.size > 0 and (v < 70).mean() > 0.35
VDW = [None]
def _vd(t): return (max(25, t[0] - 120), t[1] + 45, t[2]) if t[2] >= 8 and _ring(VDW[0], t[0], t[1] + 25) else t   # 08:5x 덩굴 8 은 가운데 숫자 원에 놓으면 안 받음(손 끌기 3회 무반응), 왼쪽 가지에 놓으니 작업 시작(13분)
BLK_F = "D:/Temp/freecash-work/t2/upg_black.json"   # 14:0x 코디: 도달 못 한 원거리 대상(체크포인트 너머) 블랙리스트 — 재시작해도 유지, 체크포인트 받으면 지움
def _blk_load():
    try: return json.load(open(BLK_F, encoding="utf-8"))
    except Exception: return {"black": [], "last": None}
def _blk_save(d):
    try: json.dump(d, open(BLK_F, "w", encoding="utf-8"))
    except Exception: pass
def _blk_hit(view, x, y): return any(b[0] == view and abs(b[1] - x) < 70 and abs(b[2] - y) < 70 for b in _blk_load()["black"])
def _far(pos, L, ex, want=5, view0=None):   # 00:4x 코디: 고레벨(L5+)은 덩굴 6·8 등 여러 단 위 대상까지 — 가장자리로 끌어 올렸다가 지도 올리기 반복(최대 4단), 숫자 5 이상·≤레벨 대상에 배치
    steps = 0
    for _ in range(4):
        if pos[1] + 272 > 1200:
            subprocess.run(["adb", "shell", "input", "swipe", str(X0 + pos[0]), str(Y0 + pos[1]), str(X0 + pos[0]), str(Y0 + 420), "900"], capture_output=True); time.sleep(1.2); pos = (pos[0], 420)
        wa = _fresh()
        if wa is None: break
        rf = wa[300:600].copy()
        subprocess.run(["adb", "shell", f"input swipe {ex} {Y0 + 761} {ex} {Y0 + 1011} 1500"], capture_output=True); steps += 1
        wb = _fresh()
        if wb is None: break
        d, sc = _shift(rf, wb)
        if sc < 0.5: break
        pos = (pos[0], pos[1] + d)
        if pos[1] > 1235: break
        VDW[0] = wb; _dgb = digits(wb); cand = [(dx, dy - 25, dv) for dx, dy, dv in _dgb if dv and _single(_dgb, dx, dy) and want <= dv <= L + 1 and 300 < dy < pos[1] - 120 and 25 < dx < 820 and not _body(wb, dx, dy) and not (view0 is not None and _blk_hit(view0 + steps, dx, dy - 25))]
        if cand:
            t = min(cand, key=lambda c: (-c[2], (c[0] - pos[0]) ** 2 + (c[1] - pos[1]) ** 2))
            t = _vd(t)
            subprocess.run(["adb", "shell", "input", "swipe", str(X0 + pos[0]), str(Y0 + pos[1]), str(X0 + t[0]), str(Y0 + t[1]), "800"], capture_output=True); time.sleep(1.5)
            return steps, t
    return steps, None
def up_assign(g, L):
    HIA[L] = time.time()   # 02:3x 원거리 배정한 레벨은 화면 배정이 10분간 안 건드림(걸어가는 중을 '놂'으로 봐 7로 되돌리던 것)
    w0 = _fresh()
    if w0 is None: return
    ref = w0[300:600].copy(); ex = X0 + 750
    subprocess.run(["adb", "shell", f"input swipe {ex} {Y0 + 761} {ex} {Y0 + 1011} 1500"], capture_output=True)
    w1 = _fresh(); d, sc = _shift(ref, w1) if w1 is not None else (0, 0)
    tgt = None
    if sc > 0.6 and g[1] + d < 1235:
        g1 = (g[0], g[1] + d)
        cand = []
        for dx, dy, dv in digits(w1):
            if not dv or dv > L + (1 if L >= 5 else 0) or not (300 < dy < g1[1] - 150 and 25 < dx < 820): continue   # 02:2x 코디: L5+ 는 자기+1(L7→덩굴 8: L2 가 11시간22분 걸리던 걸 L7 이 17분) 까지
            if any(abs(e[0] - dx) < 30 and abs(e[1] - dy) < 8 and e != (dx, dy, dv) for e in digits(w1)): continue
            if (cv2.inRange(cv2.cvtColor(w1[max(0, dy - 45):dy + 10, max(0, dx - 30):dx + 30], cv2.COLOR_BGR2HSV), (30, 80, 80), (60, 255, 255)) > 0).mean() > 0.05: continue
            cand.append((dx, dy - 25, dv))
        if L >= 5 and not any(c[2] >= 5 for c in cand):
            fs, ft = _far(g1, L, ex)
            if ft: tgt = ("far", ft)
            elif fs: tgt = ("far-none", fs)   # 끌어 올린 뒤 못 찾았으면 고블린 위치가 바뀌었으니 아래 대체 배치는 건너뜀
            for _ in range(fs): subprocess.run(["adb", "shell", f"input swipe {ex} {Y0 + 1011} {ex} {Y0 + 761} 1500"], capture_output=True)
            if ft: cand = []
        if tgt: pass
        elif cand:
            tgt = min(cand, key=lambda c: (-c[2], (c[0] - g1[0]) ** 2 + (c[1] - g1[1]) ** 2))
            subprocess.run(["adb", "shell", "input", "swipe", str(X0 + g1[0]), str(Y0 + g1[1]), str(X0 + tgt[0]), str(Y0 + tgt[1]), "700"], capture_output=True); time.sleep(1.5)
        elif True:   # 22:4x 위쪽에도 숫자≤레벨 없으면 고블린 안 붙은 것 중 숫자 가장 낮은 수정으로(느려도 노는 것보다 이득)
            gl_ = _gobs_in(w1); alt = []
            for dx, dy, dv in digits(w1):
                if dv and 300 < dy < g1[1] - 150 and 25 < dx < 820 and not any(abs(h[0] - dx) < 100 and abs(h[1] - dy) < 110 for h in gl_): alt.append((dx, dy - 25, dv))
            if alt:
                tgt = min(alt, key=lambda c: (c[2], (c[0] - g1[0]) ** 2 + (c[1] - g1[1]) ** 2))
                subprocess.run(["adb", "shell", "input", "swipe", str(X0 + g1[0]), str(Y0 + g1[1]), str(X0 + tgt[0]), str(Y0 + tgt[1]), "700"], capture_output=True); time.sleep(1.5)
            else: UPA["none"][L] = time.time()
    print(time.strftime("%H:%M:%S"), "up assign L%s" % L, g, "shift", d, "sc %.2f" % sc, "->", tgt, flush=True)
    subprocess.run(["adb", "shell", f"input swipe {ex} {Y0 + 1011} {ex} {Y0 + 761} 1500"], capture_output=True)
    for _ in range(6):
        w2 = _fresh(); r, sc2 = _shift(ref, w2) if w2 is not None else (999, 0)
        if sc2 > 0.5 and abs(r) <= 25: break
        if sc2 <= 0.5 or abs(r) > 400:   # 21:14 수정 깬 상자 화면이 되돌리기 중에 떠 판정 실패 → 상자 화면이면 넘기고 다시 확인
            r = None; mtap(424, 789); time.sleep(2.5); continue
        k = int(r / 1.1)
        subprocess.run(["adb", "shell", f"input swipe {ex} {Y0 + 900} {ex} {Y0 + 900 - k} 2000"], capture_output=True)
    if r is not None and abs(r) <= 25: UPA["fails"] = 0   # 03:3x 코디: 대비책 성공 시 10분만 쉼, 연속 3회 실패만 30분
    print(time.strftime("%H:%M:%S"), "up assign restore", "ok %s" % r if r is not None and abs(r) <= 25 else "FAIL %s" % r, flush=True)
    if r is None or abs(r) > 25:
        hw = _fresh()
        _, hs2, _, hl2 = cv2.minMaxLoc(cv2.matchTemplate(hw, HOUSE, cv2.TM_CCOEFF_NORMED)) if hw is not None else (0, 0, 0, (0, 0))
        UPA["fails"] = UPA.get("fails", 0) + 1; _to_bottom(); UPA["off"] = time.time() + (1800 if UPA["fails"] >= 3 else 600); print(time.strftime("%H:%M:%S"), "up assign off %dmin (fail #%d)" % (30 if UPA["fails"] >= 3 else 10, UPA["fails"]), " (restore failed, house %.2f y%s)" % (hs2, hl2[1]), flush=True)
def _up_hook(idle, glv):
    idle = [g for g in idle if not _labw(g[0], g[1], glv[g]) and (g[1] > 800 or (glv[g] or 0) >= 5) and glv[g] and time.time() - UPA["none"].get(glv[g], 0) > 1800]   # 12/13 18:2x L5+ 는 어디 있든 원거리 배치 대상
    UPA["idle"] = UPA["idle"] + 1 if idle else 0
    if UPA["idle"] >= 2 and time.time() > UPA["off"] and time.time() - UPA["last"] > 300 and not os.path.exists("D:/Temp/freecash-work/t2/noupassign"):
        UPA["last"] = time.time(); UPA["idle"] = 0
        g = max(idle, key=lambda g: glv[g]); up_assign(g, glv[g])


XS1 = [0]
LRATE = [4.0]   # 최근 COINRATE(구매 없는 구간)
LGAP = [time.time()]   # 마지막 실험실 수거 성공 시각 — 공백 길면 수입 손실 기록
LABC = [cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "lab_coin.png"), np.uint8), cv2.IMREAD_COLOR), 0, 0]
HB = [time.time() - 1200]
HBM = [1]   # 팝업 닫기 방식 번갈아 시험
HBL = [0, 0]   # 직전 burst (hires, ads)
HBN = [None, 0]
MERGE_T = []   # 고용칸 추정(마지막 burst 판독 + 탭 성공), 그 뒤 합치기마다 -1   # 12/12 20:5x 코디: 재실행 직후엔 배너가 없어 고용이 됨 → 40분마다 최근앱 제거+am start(강제종료 금지)+창 맞춤 → 배너 뜨기 전 고용 연속 탭
def _focus():
    return subprocess.run(["adb", "shell", "dumpsys window | grep mCurrentFocus"], capture_output=True).stdout.decode(errors="ignore")
MAPREF = [None, 0]   # 22:1x 지도 위일 때 30초마다 띠 저장 — 광고 중 재실행하면 이걸로 원위치
PANEL_LR = [cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", f), np.uint8), cv2.IMREAD_COLOR) for f in ("panel_L.png", "panel_R.png")]
def _panel(w):   # 19:5x→20:0x 진짜 고용판 = 양옆 아이콘 칸(상자·카드 / 보석·선인장)이 16:05 그림과 일치(≥0.6). 색 비율은 파란 INSTALL·Play Now 배너가 통과해 폐기
    a = w[1260:1417, 0:250]; b = w[1260:1417, 590:880]
    return cv2.minMaxLoc(cv2.matchTemplate(a, PANEL_LR[0], cv2.TM_CCOEFF_NORMED))[1] >= 0.6 and cv2.minMaxLoc(cv2.matchTemplate(b, PANEL_LR[1], cv2.TM_CCOEFF_NORMED))[1] >= 0.6
def hire_burst(from_ad=False):
    last_buy[0] = time.time()
    w0 = None if from_ad else _fresh(); ref = w0[300:600].copy() if w0 is not None else MAPREF[0]   # 21:0x 재실행하면 지도 스크롤이 바뀜(아래로 ~260) → 끝나고 이 띠 기준으로 원위치
    m = re.search(r"taskId=(\d+): com\.goblins", subprocess.run(["adb", "shell", "am stack list"], capture_output=True).stdout.decode(errors="ignore"))
    if not m: return
    _orig_run(["adb", "shell", f"am stack remove {m.group(1)}; sleep 3; am start --windowingMode 5 -n com.goblins.idle.merge.game/com.unity3d.player.UnityPlayerActivity"], capture_output=True); time.sleep(3)
    m2 = re.search(r"taskId=(\d+): com\.goblins", subprocess.run(["adb", "shell", "am stack list"], capture_output=True).stdout.decode(errors="ignore"))
    if m2: _orig_run(["adb", "shell", f"cmd activity task resize {m2.group(1)} {X0} {Y0} {X0 + 850} {Y0 + SLOTH}"], capture_output=True)
    hires, ads, why, t0, trail, seen, gcrop = 0, 0, "timeout", time.time(), "", False, None; lastp = 0; gst = 0; bsince = None; edge = 0; edge_t = 0   # 21:0x 코디: 1초 간격 판정, 고용판 보이는 즉시 탭, 초마다 상태 기록(L 로딩·P 팝업·B 배너·G 연두·g 회색)
    while time.time() - t0 < 150:
        time.sleep(1.0); im = _grab(LIVE)
        if im is None or im.shape[1] < im.shape[0]: trail += "."; continue
        w = im[Y0:Y0 + H, X0:X0 + W]
        if "UnityPlayerActivity" not in _focus(): trail += "L"; continue
        if laterbtn(w):   # 23:0x 코디 시험: 짝수 회 = BACK 키로 닫기, 홀수 회 = '나중에' 탭 + 0.3초 뒤 바로 고용 1탭(포커스 확인)
            lastp = time.time()
            if False: _rg.note_back(); _orig_run(["adb", "shell", "input keyevent 4"], capture_output=True); trail += "K"; continue   # 23:18 BACK 은 이 팝업을 못 닫음(150초 K 반복) → 한 번만 시도하고 다음 프레임부터 '나중에'+빠른 탭
            tap(*laterbtn(w)); trail += "P"; time.sleep(0.3)
            _orig_run(["adb", "shell", f"input tap {X0 + HIRE[0]} {Y0 + HIRE[1]}"], capture_output=True); time.sleep(0.45)
            if "goblins" not in _focus():
                ads += 1; _rg.note_back(); _orig_run(["adb", "shell", "input keyevent 4"], capture_output=True); why = "ad opened at quick tap"; break
            hires += 1; trail += "q"; continue
        if xclose(w): tap(*xclose(w)); trail += "X"; continue
        bar = (cv2.inRange(cv2.cvtColor(w[1300:1410], cv2.COLOR_BGR2HSV), (95, 120, 60), (125, 255, 255)) > 0).mean()
        grn = (cv2.inRange(cv2.cvtColor(w[1270:1410, 300:590], cv2.COLOR_BGR2HSV), (35, 120, 150), (75, 255, 255)) > 0).mean()
        if bar < 0.25 or not _panel(w):   # 19:5x 코디: 배너 가림 → ①배너 위로 보이는 고용판 테두리(파랑 줄) 가운데를 탭(배너 자체는 절대 X) ②배너는 30~60초마다 바뀜 → 가림이 65초 넘게 이어질 때만 중단
            trail += "B"; bsince = bsince or time.time()
            _rows = (cv2.inRange(cv2.cvtColor(w[1240:1330, 300:590], cv2.COLOR_BGR2HSV), (95, 120, 60), (125, 255, 255)) > 0).mean(1)
            _blue = [i for i, v in enumerate(_rows) if v > 0.6]
            if _blue and edge < 2 and time.time() - edge_t > 3:
                _bt = next((i for i in range(_blue[-1] + 1, len(_rows)) if _rows[i] < 0.2), None)   # 테두리 바로 아래 = 배너 시작
                _run = [i for i in _blue if i >= _blue[-1] - 12]
                if _bt is not None and len(_run) >= 3 and _bt - _run[-1] <= 3:
                    ty = 1240 + (_run[0] + _run[-1]) // 2 - 2; edge += 1; edge_t = time.time()
                    if 1240 + _bt - ty >= 4:
                        _orig_run(["adb", "shell", f"input tap {X0 + HIRE[0]} {Y0 + ty}"], capture_output=True); time.sleep(0.6)
                        if "goblins" not in _focus():
                            ads += 1; _rg.note_back(); _orig_run(["adb", "shell", "input keyevent 4"], capture_output=True); why = "ad opened at edge tap y%d" % ty; break
                        trail += "e%d" % ty; hires += 1   # 02:0x 테두리 탭도 고용(02:00 142.7→4.1T) — 저축 해제·고용가 stale 처리가 안 되던 것
            if time.time() - bsince > 65 or (not seen and time.time() - t0 > 110): why = "banner"; break
            continue
        bsince = None
        if not seen: cv2.imwrite("D:/Temp/freecash-work/t2/hireburst_panel.png", w[1240:1417])   # 고용가 판독용(배너 없는 첫 프레임)
        seen = True
        gst = gst + 1 if grn > 0.25 else 0
        if grn > 0.25 and lastp and gst < 2: trail += "w"; continue   # 22:26 팝업 닫은 뒤 첫 연두 프레임 탭에서 광고 2번째 → 팝업이 있었으면 연두 2프레임 연속일 때만   # 21:27 팝업 닫은 직후 첫 G 에서 탭 → 광고(Chrome) — 팝업 닫고 2초는 기다림
        if grn > 0.25:
            trail += "G"; _ad = False
            if gcrop is None: gcrop = w[1285:1340, 440:570].copy()   # 21:2x 코디: 고용칸 N/10 판독용(배너 없는 이 순간만 보임) — OCR 은 끝나고
            for _k in range(int(os.environ.get("GM_BURST_TAPS", "6"))):   # 21:1x 코디 승인: 연두 첫 프레임부터 0.45초 간격 최대 4탭, 탭마다 포커스 확인(밖이면 BACK·중단)
                _orig_run(["adb", "shell", f"input tap {X0 + HIRE[0]} {Y0 + HIRE[1]}"], capture_output=True); time.sleep(0.45)
                if "goblins" not in _focus():
                    ads += 1; _rg.note_back(); _orig_run(["adb", "shell", "input keyevent 4"], capture_output=True); why = "ad opened at tap %d" % (_k + 1); _ad = True; break
                hires += 1; trail += "t"
            if _ad: break
            time.sleep(0.5)
        else:
            trail += "g"
            if trail.count("g") >= 6:
                cv2.imwrite("D:/Temp/freecash-work/t2/hireburst_grey.png", w[1250:1417]); why = "hire panel grey (coin short or max 10/10, see hireburst_grey.png)"; break
    rr = None
    for _ in range(4):
        if ref is None: break
        w2 = _fresh()
        if w2 is None: continue
        rr, sc2 = _shift(ref, w2)
        if sc2 < 0.55 or abs(rr) <= 25 or abs(rr) > 700: break
        subprocess.run(["adb", "shell", f"input swipe {X0 + 750} {Y0 + 900} {X0 + 750} {Y0 + 900 - int(rr / 1.1)} 2000"], capture_output=True)
    why += " restore=%s" % rr
    if gcrop is not None:
        cv2.imwrite("D:/Temp/freecash-work/t2/hireburst_slots.png", gcrop); f = os.path.join(os.environ.get("TEMP", "."), "gm_slots.png"); cv2.imwrite(f, cv2.resize(cv2.copyMakeBorder(gcrop, 10, 10, 20, 20, cv2.BORDER_REPLICATE), None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC))
        try: _t = subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", os.path.join(os.path.dirname(os.path.abspath(__file__)), "winocr.ps1"), "-Path", f.replace("/", "\\")], capture_output=True, timeout=15).stdout.decode("utf-8", "replace")
        except Exception: _t = ""
        _m = re.search(r"(\d{1,2})\s*/\s*10", _t)
        if _m: HBN[0] = min(10, int(_m.group(1)) + hires); HBN[1] = time.time()
        why += " slots_before=%s ocr=%r" % (_m.group(1) if _m else None, _t.strip()[:20])
    if hires and os.path.exists(SAVE) and open(SAVE).read().startswith("eta"):   # 19:3x 저축 고용 성공 → 저축 해제, 고용가 바뀜 → hirecost.txt 를 stale 로(손으로 새 값 넣을 때까지 ETA 규칙 쉼)
        _hc = "D:/Temp/freecash-work/t2/hirecost.txt"   # 09:5x 코디: 업그레이드 중단·항상 저축 — 고용 뒤에도 저축 유지, 다음 고용가는 ×4 추정으로 바로 갱신(실제가는 COINRATE buy 낙폭으로 확인해 손으로 고침)
        try: _old = float(open(_hc, encoding="utf-8").read().split()[0])
        except Exception: _old = None
        if _old and LASTC[0] is not None and LASTC[0] < 0.9 * _old:   # 12/14 18:2x 18:02 AppLovin 재실행 버스트가 hires 2 로 잘못 세어 562.94→2251.76 으로 바뀜(코인 230T라 고용 불가) → 코인이 고용가에 못 미치면 고용으로 안 봄
            open(_hc + ".log", "a", encoding="utf-8").write("%s hire count %d ignored (coin %.2f < est %.2f)\n" % (time.strftime("%m-%d %H:%M"), hires, LASTC[0], _old)); _old = None
        if _old:
            open(_hc + ".log", "a", encoding="utf-8").write("%s hired at est %.2f, coin before %s\n" % (time.strftime("%m-%d %H:%M"), _old, raw_c[0]))
            open(_hc, "w", encoding="utf-8").write("%.2f est x4 auto after hire %s\n" % (_old * 4, time.strftime("%m-%d %H:%M")))
        why += " save_kept"
    HBL[0], HBL[1] = hires, ads; why += " mode=%s" % ("BACK" if HBM[0] % 2 == 0 else "later+quick"); HBM[0] += 1
    msg = "%s HIRE BURST hires %d ads %d stop=%s %.0fs trail=%s" % (time.strftime("%H:%M:%S"), hires, ads, why, time.time() - t0, trail)
    print(msg, flush=True); open("D:/Temp/freecash-work/t2/hireburst.log", "a", encoding="utf-8").write(time.strftime("%m/%d ") + msg + "\n")


def _body(w, dx, dy):   # 00:2x 코디: 숫자 바로 위(12~95px)에 고블린 몸(연두, 색상 30~60·채도 90+·밝기 110+)이 있어야 고블린 레벨로 채택 — 덩굴·장애물 배지 숫자(L8 오인) 제외. 실측 몸 0.30 / 덩굴 0.00
    up = cv2.cvtColor(w[max(0, dy - 95):max(1, dy - 12), max(0, dx - 35):dx + 35], cv2.COLOR_BGR2HSV)
    return up.size > 0 and (cv2.inRange(up, (30, 90, 110), (60, 255, 255)) > 0).mean() > 0.15
def _single(dg, dx, dy): return not any(abs(e[0] - dx) < 30 and abs(e[1] - dy) < 10 and (e[0], e[1]) != (dx, dy) for e in dg)   # 03:1x 장애물 배지는 한 자리 — '80'(집 레벨)·'52'(실험실) 같은 여러 자리 숫자의 일부는 대상 아님(03:13 L7 을 집 위 '8' 로 보냄)
UPG = [time.time() - 1200]   # 시작 1분 뒤 첫 점검
def up_upgrade():   # 03:1x 코디: 30분마다 위 4단 — L5+ 가 자기+1 보다 낮은 숫자 옆이면 비어 있는 L+1 대상으로. 04:0x 먼저 4단 훑어 '가장 높은 레벨' 고블린부터(L5 만 계속 옮기고 위쪽 L7 은 못 보던 것)
    ex = X0 + 750; found = []
    for k in range(4):
        w = _fresh()
        if w is None: break
        dg = digits(w)
        for g in _gobs_in(w):
            if g[2] < 5 or _labw(g[0], g[1] - 272 * k, g[2]) or time.time() - HIA.get(g[2], 0) < 600: continue   # 04:0x 방금(10분 안) 옮긴 레벨은 걷는 중 — 다시 안 옮김
            near = max([dv for dx, dy, dv in dg if dv and _single(dg, dx, dy) and abs(dx - g[0]) < 130 and -40 < dy - g[1] < 170 and not _body(w, dx, dy)] or [0])
            if near >= g[2] + 1: continue
            if any(dv and dv >= g[2] + 1 and abs(dx - g[0]) < 320 and -360 < dy - g[1] < 360 and not _body(w, dx, dy) for dx, dy, dv in dg): continue   # 08:5x 덩굴 8 은 가운데 숫자에서 240px 떨어진 끝에서 캠(L7 이 덩굴 8 작업 중인데 near=3 오판) → 근처에 L+1 이상 숫자가 있으면 그 작업 중으로 봄
            tg = [(dx, dy - 25, dv) for dx, dy, dv in dg if dv == g[2] + 1 and _single(dg, dx, dy) and 300 < dy < 1235 and 25 < dx < 820 and not _body(w, dx, dy)]
            found.append((g[2], k, g, near, tg))
        if k < 3: subprocess.run(["adb", "shell", f"input swipe {ex} {Y0 + 761} {ex} {Y0 + 1011} 1500"], capture_output=True)
    moved = None
    _bd = _blk_load()
    if _bd.get("last") and any(f[0] == _bd["last"][0] and f[3] == 0 for f in found):   # 지난번 원거리로 보낸 레벨이 또 놀고 있으면 그 대상은 못 간 것
        _bd["black"].append(_bd["last"][1:]); print(time.strftime("%H:%M:%S"), "up upgrade blacklist", _bd["last"], flush=True)
    _bd["last"] = None; _blk_save(_bd)
    if found:
        L, k, g, near, tg = max(found, key=lambda f: (f[0], -f[1]))
        for _ in range(3 - k): subprocess.run(["adb", "shell", f"input swipe {ex} {Y0 + 1011} {ex} {Y0 + 761} 1500"], capture_output=True)
        w = _fresh(); VDW[0] = w; gg = [h for h in (_gobs_in(w) if w is not None else []) if h[2] == L]
        if gg:
            g = min(gg, key=lambda h: abs(h[0] - g[0]) + abs(h[1] - g[1]))
            if tg:
                t = min(tg, key=lambda c: (-c[2], abs(c[0] - g[0]) + abs(c[1] - g[1])))   # 07:2x L+1 이 없으면(덩굴 8 캔 뒤) near 보다 높은 가장 큰 숫자
                t = _vd(t)
                subprocess.run(["adb", "shell", "input", "swipe", str(X0 + g[0]), str(Y0 + g[1]), str(X0 + t[0]), str(Y0 + t[1]), "800"], capture_output=True); time.sleep(1.5)
                moved = ("L%d" % L, near, "->", t, "view", k)
            else:
                st, t = _far((g[0], g[1]), L, ex, want=L + 1, view0=k)   # 08:4x 되돌림: L7 이 덩굴 8(어두운 원 숫자, 판독 안 됨)을 캐는 중인데 near=3 으로 오판 → 넓힌 범위면 버섯 5~7 로 떼어냄
                if t:
                    moved = ("L%d" % L, near, "->far", t, "view", k + st)
                    _bd = _blk_load(); _bd["last"] = [L, k + st, int(t[0]), int(t[1])]; _blk_save(_bd)
        if moved: HIA[L] = time.time()
    print(time.strftime("%H:%M:%S"), "up upgrade", moved, "seen", [(f[0], f[1], f[3]) for f in found], flush=True)
    _to_bottom()
UPM = [time.time() - 1500, 0]   # 22:3x 코디: 30분마다(또는 할 일 없음 2틱) 지도를 올려 위쪽 고블린끼리 같은 레벨 합치기(고레벨 쌍 우선) → 원위치, 실패면 30분 정지
def _to_bottom():   # 22:5x 되돌리기 실패 시(22:47 버섯밭에 멈춰 실험실 동전 탭이 헛돌아 코인 22:24~22:50 정지) — 기본 화면 = 지도 맨 아래라 느린 긴 끌기로 바닥까지
    for _k in range(10):   # 04:1x 꼭대기에서도 바닥까지(약 10단)   # 12/14 18:5x 같은 자리(300,1040) 느린 끌기가 집·고블린을 집어 지도가 안 내려감(18:51~59 수거 0) → 가로 위치 번갈아·빠르게
        _sx = (300, 600, 450)[_k % 3]; subprocess.run(["adb", "shell", f"input swipe {X0 + _sx} {Y0 + 940} {X0 + _sx} {Y0 + 340} 1500"], capture_output=True); time.sleep(0.8)
    print(time.strftime("%H:%M:%S"), "restore fallback: scrolled to map bottom", flush=True)
def _gobs_in(w):
    out = []
    for dx, dy, dv in digits(w):
        if not dv or not (200 < dy < 1240): continue
        nb = cv2.cvtColor(w[max(0, dy - 30):dy + 30, max(0, dx - 30):dx + 30], cv2.COLOR_BGR2HSV)
        if (nb[:, :, 2] < 45).mean() > 0.3: continue
        if (cv2.inRange(nb, (30, 80, 80), (60, 255, 255)) > 0).mean() > 0.2 and _body(w, dx, dy): out.append((dx, dy - 30, dv))
    return out
PREV_LV = [{}]
CEN = []
OBSC = []
LABS = [(110, 600), (696, 394), (40, 280)]   # 06:0x 왼쪽 분홍 물약 실험실 옆(기본 화면 64,245 의 L6 = 실험실 일꾼)   # 21:2x 코디: 실험실 L6 = 고정 일꾼 → 합치기 제외(기본 화면 좌표, 반경 170)
def _labw(x, by, lv): return (lv or 0) >= 6 and any(abs(x - lx) < 170 and abs(by - ly) < 170 for lx, ly in LABS)
UPM_HI = [0]
LCOIN = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "lab_coin_full.png"), np.uint8), cv2.IMREAD_COLOR)
ACT = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "activate_btn.png"), np.uint8), cv2.IMREAD_COLOR)
CKP = [0, None]   # 마지막 시도 시각, 못 받은 활성화 버튼의 단(None = 없음)
def checkpoint(w, steps=None):   # 09:2x 코디: 덩굴 8 돌파 뒤 «활성화» → 체크포인트 창(상자+실험실 수익·고블린 한도 +1 부스트) 최우선 수령. 받기 버튼이 배너에 가리면 60초까지 배너 교체 대기, 배너 탭 금지
    if w is None or time.time() - CKP[0] < 900 or os.path.exists("D:/Temp/freecash-work/t2/nockp"): return False   # 11:3x 받기 버튼 자리에 보이지 않는 광고 층 — 탭하니 Play OKX 열림 → nockp 파일 있으면 체크포인트 단계 끔   # 09:4x 코디: 배너가 안 빠지니 15분 간격
    _, sc, _, loc = cv2.minMaxLoc(cv2.matchTemplate(w, ACT, cv2.TM_CCOEFF_NORMED))
    if sc < 0.8: return False
    CKP[0] = time.time(); ax, ay = loc[0] + ACT.shape[1] // 2, loc[1] + ACT.shape[0] // 2
    tap(ax, ay); time.sleep(2.5); print(time.strftime("%H:%M:%S"), "checkpoint activate", (ax, ay), "%.2f" % sc, flush=True)
    t0 = time.time()
    p = None
    while time.time() - t0 < 45:   # 코디: 30~60초 배너 교체 대기
        p = _fresh()
        if p is None: break
        hsv = cv2.cvtColor(p, cv2.COLOR_BGR2HSV)
        if (cv2.inRange(hsv[120:260, 100:780], (95, 120, 120), (115, 255, 255)) > 0).mean() < 0.25: print(time.strftime("%H:%M:%S"), "checkpoint panel gone", flush=True); return True
        m = cv2.inRange(hsv[1180:1440], (20, 120, 150), (80, 255, 255)); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
        _, _, st, _ = cv2.connectedComponentsWithStats(m)
        bt = [(x + w_ // 2, 1180 + y + h // 2, w_) for x, y, w_, h, a in st[1:] if w_ >= 200 and 40 <= h <= 120 and abs(x + w_ // 2 - 424) < 90 and a > 0.4 * w_ * h]
        if bt:
            bx, by, bw = max(bt, key=lambda b: b[2]); cv2.imencode(".png", p)[1].tofile("D:/Temp/freecash-work/t2/checkpoint_panel.png")
            CKP[1] = None; _blk_save({"black": [], "last": None}); tap(bx, by); time.sleep(3); print(time.strftime("%H:%M:%S"), "checkpoint CLAIM tap", (bx, by), "w", bw, "after %.0fs" % (time.time() - t0), flush=True)
            open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "progress.log"), "a", encoding="utf-8").write(f"{time.strftime('%m-%d %H:%M')} [자동] 체크포인트 받기 탭 ({bx},{by}) — 덩굴 8 돌파 보상\n")
            for _ in range(6):   # 상자 열기 화면 등은 가운데 빈 곳 탭으로 넘김
                q = _fresh()
                if q is None: break
                tap(424, 700); time.sleep(1.5)
            return True
        time.sleep(5)
    if p is not None: cv2.imencode(".png", p)[1].tofile("D:/Temp/freecash-work/t2/checkpoint_fail.png")
    tap(724, 150); time.sleep(1.5); print(time.strftime("%H:%M:%S"), "checkpoint: claim button hidden 45s (banner) -> X, retry in 5 min", flush=True)
    if steps is not None: CKP[1] = steps
    return True
def up_merge():
    PREV_LV[0] = {}; UPM_HI[0] = 0
    w0 = _fresh()
    if w0 is None: return
    ref = w0[300:600].copy(); ex = X0 + 750; steps = 0; merged = []
    _g0 = _gobs_in(w0); CEN[:] = [(g[0], g[1], g[2]) for g in _g0]; OBSC[:] = [(dx, dy, dv) for dx, dy, dv in digits(w0) if dv and 200 < dy < 1240 and not _body(w0, dx, dy)]; PREV_LV[0] = {g[2]: (g[0], g[1]) for g in _g0 if sum(1 for h in _g0 if h[2] == g[2]) == 1}
    for _ in range(4):   # 12/13 18:1x 덩굴 6 까지 보이게 3→4단
        subprocess.run(["adb", "shell", f"input swipe {ex} {Y0 + 761} {ex} {Y0 + 1011} 1500"], capture_output=True); steps += 1
        w = _fresh()
        if w is None: break
        if checkpoint(w, steps): w = _fresh()
        if w is None: break
        gs = _gobs_in(w); done = 0
        CEN.extend((g[0], g[1] - 272 * steps, g[2]) for g in gs)
        OBSC.extend((dx, dy - 272 * steps, dv) for dx, dy, dv in digits(w) if dv and 200 < dy < 1240 and not _body(w, dx, dy))   # 00:3x 코디: 지도 레벨 진행 = 남은 장애물(숫자별) 기록   # 21:1x 레벨별 마릿수(겹친 화면은 아래에서 합쳐 셈)
        for lv in sorted(set(g[2] for g in gs if g[2] <= 7), reverse=True):   # 21:1x 코디: 짝 생긴 L6·L7 도 합치기 먼저   # 12/13 18:1x 코디: L6 은 실험실 일꾼+새 L6 → 합치지 말고 덩굴 6 배치 우선(L6 합치기 잠시 제외)
            same = [g for g in gs if g[2] == lv and not _labw(g[0], g[1] - 272 * steps, lv)]   # 실험실 L6 는 짝에서 빼고, 짝이 그것뿐이면 대기
            for a_, b_ in list(zip(same[::2], same[1::2]))[:2]:
                subprocess.run(["adb", "shell", "input", "swipe", str(X0 + a_[0]), str(Y0 + a_[1]), str(X0 + b_[0]), str(Y0 + b_[1]), "600"], capture_output=True); time.sleep(1.2)
                merged.append("L%d" % lv); MERGE_T.append(time.time()); done += 1
            if done >= 3: break
        print(time.strftime("%H:%M:%S"), "up merge view", steps, "gobs", sorted(g[2] for g in gs), flush=True)
        if not UPM_HI[0]:   # 12/13 18:1x 코디: L6+ 고블린은 같은 화면의 숫자 6~자기레벨 대상(덩굴 6 → 실험실 개방)에 우선 배치(1회/실행), 다른 고블린 붙은 대상 제외
            _dg = digits(w)
            for g in sorted([g for g in gs if 6 <= g[2] <= 6], key=lambda g: -g[2]):   # 09:1x L7+ 는 hi-assign 제외 — 덩굴 8 가지를 캐는 L7 을 08:51·09:00·09:07 세 번 옮김(덩굴 숫자가 진행 호 때문에 안 읽힘)
                if _labw(g[0], g[1] - 272 * steps, g[2]): continue   # 21:2x 실험실 L6 는 옮기지 않음
                tg = [(dx, dy - 25, dv) for dx, dy, dv in _dg if dv and _single(_dg, dx, dy) and (g[2] + 1 if g[2] >= 7 else 6) <= dv <= g[2] + 1 and 300 < dy < 1235 and 25 < dx < 820 and not _body(w, dx, dy) and not any(abs(h[0] - dx) < 100 and abs(h[1] + 30 - dy) < 110 for h in gs)]
                if not tg: continue   # 08:5x L7+ 는 L+1(덩굴 8)만 — 08:51 덩굴 8 끝(가운데 숫자 화면 밖)을 캐던 L7 을 near=3 으로 오판해 7 로 떼어냄
                _near = max([dv for dx, dy, dv in _dg if dv and _single(_dg, dx, dy) and abs(dx - g[0]) < 130 and -40 < dy - g[1] < 170 and not _body(w, dx, dy)] or [0])
                _best = max(c[2] for c in tg)
                if any(dv and dv >= g[2] + 1 and abs(dx - g[0]) < 320 and -360 < dy - g[1] < 360 and not _body(w, dx, dy) for dx, dy, dv in _dg): continue   # 09:0x 덩굴 8 가지에서 캐는 L7 을 자기 덩굴 숫자로 다시 끌던 것 — 근처에 L+1 이상이면 작업 중
                if _near >= g[2] - 2 and _near >= _best: continue   # 02:4x 코디: 이미 같거나 더 높은 숫자 옆이면 그대로
                if time.time() - L5A.get(g[2], 0) < 900 and _best <= _near: continue   # 15분 잠금은 같은 급 왕복 방지용 — 더 높은 숫자(L+1 이내)가 비어 있으면 잠금 무시하고 옮김
                if True:
                    t = max(tg, key=lambda c: (c[2], -abs(c[0] - g[0]) - abs(c[1] - g[1])))
                    t = _vd(t)
                    subprocess.run(["adb", "shell", "input", "swipe", str(X0 + g[0]), str(Y0 + g[1]), str(X0 + t[0]), str(Y0 + t[1]), "800"], capture_output=True); time.sleep(1.5)
                    UPM_HI[0] = 1; HIA[g[2]] = time.time(); merged.append("L%d->%d" % (g[2], t[2])); print(time.strftime("%H:%M:%S"), "up merge hi-assign L%d" % g[2], (g[0], g[1]), "->", t, flush=True); break
        left = [g for g in gs if sum(1 for h in gs if h[2] == g[2]) == 1 and not _labw(g[0], g[1] - 272 * steps, g[2])]   # 23:4x 코디 '모으기': 이 화면에 한 마리뿐인 레벨이 바로 아래 화면에도 한 마리 있으면 아래 가장자리로 끌어내리고 한 단 내려가 합치기
        for g in sorted(left, key=lambda g: -g[2]):
            if g[2] >= 3 and g[2] in PREV_LV[0] and not (abs(g[0] - PREV_LV[0][g[2]][0]) < 70 and abs(g[1] - PREV_LV[0][g[2]][1] - 272) < 100):   # 00:0x 겹치는 두 화면에서 같은 L6 를 두 번 봄 → 한 단 스크롤(272) 만큼 아래에 있으면 같은 고블린
                subprocess.run(["adb", "shell", "input", "swipe", str(X0 + g[0]), str(Y0 + g[1]), str(X0 + g[0]), str(Y0 + 1190), "800"], capture_output=True); time.sleep(1.2)
                subprocess.run(["adb", "shell", f"input swipe {ex} {Y0 + 1011} {ex} {Y0 + 761} 1500"], capture_output=True); steps -= 1
                wl = _fresh(); gl2 = _gobs_in(wl) if wl is not None else []
                same = [h for h in gl2 if h[2] == g[2] and not _labw(h[0], h[1] - 272 * steps, h[2])]
                if len(same) >= 2:
                    a_, b_ = same[0], same[1]
                    subprocess.run(["adb", "shell", "input", "swipe", str(X0 + a_[0]), str(Y0 + a_[1]), str(X0 + b_[0]), str(Y0 + b_[1]), "600"], capture_output=True); time.sleep(1.2)
                    merged.append("gather L%d" % g[2]); MERGE_T.append(time.time())
                print(time.strftime("%H:%M:%S"), "up merge gather L%d" % g[2], "found", len(same), flush=True)
                break
        PREV_LV[0] = {g[2]: (g[0], g[1]) for g in gs if sum(1 for h in gs if h[2] == g[2]) == 1}
    steps0 = steps
    for _ in range(steps):
        subprocess.run(["adb", "shell", f"input swipe {ex} {Y0 + 1011} {ex} {Y0 + 761} 1500"], capture_output=True)
    r = None
    for _ in range(6):
        w2 = _fresh(); r, sc2 = _shift(ref, w2) if w2 is not None else (999, 0)
        if sc2 > 0.5 and abs(r) <= 25: break
        if sc2 <= 0.5 or abs(r) > 700: r = None; mtap(424, 789); time.sleep(2.5); continue
        subprocess.run(["adb", "shell", f"input swipe {ex} {Y0 + 900} {ex} {Y0 + 900 - int(r / 1.1)} 2000"], capture_output=True)
    ok = r is not None and abs(r) <= 25
    _u = []
    for c in CEN:
        if not any(c[2] == u[2] and abs(c[0] - u[0]) < 70 and abs(c[1] - u[1]) < 100 for u in _u): _u.append(c)
    _cnt = {L: sum(1 for u in _u if u[2] == L) for L in range(1, 8)}
    _line = "%s [자동] 고블린 레벨 마릿수(합치기 전 화면 %d단): %s · 합침 %s" % (time.strftime("%m-%d %H:%M"), steps0, " ".join("L%d %d" % (L, _cnt[L]) for L in range(1, 8)), merged)
    _ou = []
    for c in OBSC:
        if not any(c[2] == u[2] and abs(c[0] - u[0]) < 50 and abs(c[1] - u[1]) < 60 for u in _ou): _ou.append(c)
    _line += " | 지도 레벨8→9 조건(모든 실험실 가동+차원문 앞 치우기) 진행: 보이는 숫자 장애물 %d개(%s)" % (len(_ou), " ".join("%d:%d" % (L, sum(1 for u in _ou if u[2] == L)) for L in range(1, 9) if any(u[2] == L for u in _ou)))
    print(time.strftime("%H:%M:%S"), "CENSUS", _line, flush=True)
    try: open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "progress.log"), "a", encoding="utf-8").write(_line + "\n")
    except Exception: pass
    print(time.strftime("%H:%M:%S"), "up merge done", merged, "restore", "ok %s" % r if ok else "FAIL %s" % r, flush=True)
    UPM.append(0) if len(UPM) < 3 else None; UPM[2] = 0 if ok else UPM[2] + 1
    if not ok: UPM[1] = time.time() + (1800 if UPM[2] >= 3 else 600); print(time.strftime("%H:%M:%S"), "up merge off %dmin (fail #%d)" % (30 if UPM[2] >= 3 else 10, UPM[2]), flush=True); _to_bottom()


def _burst_ok():   # 12/13 16:1x 코디: 고용가가 코인 보유의 20% 이하일 때만 burst(저축 안 함·업그레이드 우선). 고용가는 hirecost.txt(T 단위, 회색판 그림에서 읽어 손으로 갱신), 코인은 coinread.py
    f = "D:/Temp/freecash-work/t2/hirecost.txt"
    if not os.path.exists(f): print(time.strftime("%H:%M:%S"), "burst go: hirecost.txt 없음", flush=True); return True
    try: cost = float(open(f, encoding="utf-8", errors="ignore").read().split()[0])
    except Exception: print(time.strftime("%H:%M:%S"), "burst go: hirecost.txt 판독 실패", flush=True); return True
    try: t = subprocess.run(["python", os.path.join(os.path.dirname(os.path.abspath(__file__)), "coinread.py")], capture_output=True, timeout=90).stdout.decode(errors="ignore").strip()
    except Exception: t = ""
    m = re.match(r"([\d.]+)([KMBT])", t)
    if not m: print(time.strftime("%H:%M:%S"), "burst skip (coin unread %r)" % t, flush=True); return False
    coin = float(m.group(1)) * {"K": 1e-9, "M": 1e-6, "B": 1e-3, "T": 1}[m.group(2)]
    if not _coin_sane(coin): print(time.strftime("%H:%M:%S"), "burst skip (coin %r 급증 - 점 누락 오독 의심)" % t, flush=True); return False
    ok = cost <= 0.2 * coin or (os.path.exists(SAVE) and coin >= cost)   # 19:3x 코디 ETA 규칙으로 저축 중이면 고용가만큼 모였을 때 burst(gm.cap 이라 초록 버튼 고용 분기는 꺼져 있음)
    print(time.strftime("%H:%M:%S"), "burst %s: hire cost %.2fT vs coin %s (20%% rule)" % ("go" if ok else "skip", cost, t), flush=True)
    return ok


CRF = "D:/Temp/freecash-work/t2/coinrate_base.txt"   # 02:4x 코디: 재시작해도 기준점 유지
try: CR = [float(open(CRF).read().split()[0]), float(open(CRF).read().split()[1])]; CR = CR if time.time() - CR[0] < 1200 else [0, None]
except Exception: CR = [0, None]
if CR[1] is not None: last_buy[0] = min(last_buy[0], CR[0])   # 재시작 시각을 구매로 오인 안 하게   # 12/13 18:5x 코디: 10분마다 보유 코인(T) 판독 → 'COINRATE x/분' 기록(구매로 줄면 음수·참고값), 고용비/분당수입 = 고용까지 예상 분
def _coin_t():
    _t0 = time.time()
    try:
        _r = subprocess.run(["python", os.path.join(os.path.dirname(os.path.abspath(__file__)), "coinread.py")], capture_output=True, timeout=90)
        t = _r.stdout.decode(errors="ignore").strip(); _e = _r.stderr.decode(errors="ignore").strip().splitlines()[-1:]
    except Exception as e: t = ""; _e = [repr(e)[:60]]
    m = re.match(r"([\d.]+)([KMBT])", t); CR_RAW[0] = "%s err=%s %.0fs" % (t, _e, time.time() - _t0)
    c = float(m.group(1)) * {"K": 1e-9, "M": 1e-6, "B": 1e-3, "T": 1}[m.group(2)] if m else None
    if c is not None and not _coin_sane(c): CR_RAW[0] += " 급증 버림"; return None
    return c
LASTC = [None, 0]
def _coin_sane(c):   # 21:5x 21:07 '1.33T' 를 '133T' 로(점 누락) — 직전 정상값(30분 안)보다 max(5T, 3T/분×경과) 넘게 늘면 오독으로 버림
    if LASTC[0] is not None and time.time() - LASTC[1] < 1800 and c > LASTC[0] + max(5.0, 15.0 * (time.time() - LASTC[1]) / 60): return False
    if LASTC[0] is not None and time.time() - LASTC[1] < 1800 and c < 0.5 * LASTC[0] and last_buy[0] < LASTC[1]: return False   # 16:0x 소수점 오독(88.1→8.81)이 기준이 돼 다음 정상값 91T 를 '급증'으로 버리던 것 — 구매 없이 절반 아래면 버림
    LASTC[0], LASTC[1] = c, time.time(); return True
L5A = {}
CRJ = [None]   # 직전에 오독으로 버린 값
HIA = {}
CR_RAW = ["", 0]   # 20:1x 코디: 마지막 coinread 출력·오류·걸린 초, 연속 실패 수
CLEAN = "D:/Temp/freecash-work/t2/cleanrate.txt"   # 12/13 19:1x 코디: 구매 없는 10분 구간 1회로 순수 수입(T/분) 측정 → 고용 ETA ≤60분이면 SAVE(업그레이드 멈춤), >60분이면 업그레이드 우선
NOSP = [0]
SVC = [0, 0]
def coin_rate():
    c = _coin_t()
    if c is None:
        CR_RAW[1] += 1; CR[0] = time.time() - 480
        print(time.strftime("%H:%M:%S"), "COINRATE coin unread #%d (2분 뒤 재시도, 크롭 t2/coin_fail.png) out=%r%s" % (CR_RAW[1], CR_RAW[0][:120], " - 3회+ 연속: 저축 판단 직전 값 유지(save %s)" % ("on" if os.path.exists(SAVE) else "off") if CR_RAW[1] >= 3 else ""), flush=True); return
    CR_RAW[1] = 0
    buy = last_buy[0] > CR[0] or (CRJ[0] is not None and abs(CRJ[0] - c) < 9)
    if not buy and CR[1] is not None and c < CR[1] - 5 and CR_RAW[0:1] and not (CRJ[0] is not None and abs(CRJ[0] - c) < 3 + 3 * 2):   # 같은 낮은 값이 두 번 연속이면 진짜(재시작 전 구매 등) → 받아들임   # 05:0x 구매 없이 5T 넘게 줄면 오독(05:00 93.8T 를 66.2T 로)
        CRJ[0] = c; CR_RAW[1] += 1; CR[0] = time.time() - 480; print(time.strftime("%H:%M:%S"), "COINRATE coin drop without buy %.2f -> %.2f (오독 버림, 2분 뒤 재시도)" % (CR[1], c), flush=True); return
    if CR[1] is not None:
        r = (c - CR[1]) / max(1e-6, (time.time() - CR[0]) / 60)
        try: hc = float(open("D:/Temp/freecash-work/t2/hirecost.txt", encoding="utf-8", errors="ignore").read().split()[0])
        except Exception: hc = None
        if not buy and NOSP[0] and r > 0: open(CLEAN, "w").write("%.4f %s\n" % (r, time.strftime("%m/%d %H:%M"))); NOSP[0] = 0
        eta = (hc - c) / r if hc and r > 0 and hc > c else None
        print(time.strftime("%H:%M:%S"), "COINRATE %.3fT/분 (coin %.2fT, 10분 전 %.2fT)%s%s" % (r, c, CR[1], " buy" if buy else "", " hire %.2fT ETA %.0f분(구매 없을 때)" % (hc, eta) if eta and not buy else ""), flush=True)
        if r > 0 and not buy: LRATE[0] = r
        try: rc = float(open(CLEAN).read().split()[0])
        except Exception: rc = None
        if rc and hc:
            ce = max(0.0, hc - c) / rc
            if os.path.exists(SAVE) and c >= hc: HB[0] = 0   # 고용가만큼 모임 → 다음 루프에서 burst 판정
            try: _lim = float(open("D:/Temp/freecash-work/t2/save_eta.txt").read().split()[0])   # 21:5x 코디: 집 Lv80 뒤 60→120
            except Exception: _lim = 60.0
            if ce <= _lim and not os.path.exists(SAVE): open(SAVE, "w").write("eta"); print(time.strftime("%H:%M:%S"), "SAVE on: 고용 ETA %.0f분 <=60 (순수 %.3fT/분) -> 업그레이드 멈춤" % (ce, rc), flush=True)
            elif ce > _lim and os.path.exists(SAVE) and open(SAVE).read().startswith("eta"): os.remove(SAVE); print(time.strftime("%H:%M:%S"), "SAVE off: 고용 ETA %.0f분 >60 -> 업그레이드 우선" % ce, flush=True)
    if not os.path.exists(CLEAN) and not NOSP[0]: NOSP[0] = time.time() + 660; print(time.strftime("%H:%M:%S"), "COINRATE clean window: 11분 구매 없음(순수 수입 측정 1회)", flush=True)
    if NOSP[0] and time.time() > NOSP[0] + 1200: NOSP[0] = 0
    CR[0], CR[1] = time.time(), c; CRJ[0] = None
    try: open(CRF, "w").write("%.0f %.4f\n" % (CR[0], c))
    except Exception: pass


def assign(win):   # 노는 고블린을 가장 가까운 장애물(청록 수정)로 끌어다 놓기. 이미 캐는 중이면 같은 자리라 무해
    hsv = cv2.cvtColor(win, cv2.COLOR_BGR2HSV)
    obs = blobs(hsv, (85, 120, 150), (100, 255, 255), 2000, 6000)
    obs += [o for o in blobs(hsv, (135, 60, 235), (160, 255, 255), 600, 6000) if o[0] > 130]   # 밝은 보라 수정(보석 장애물), 왼쪽 물약 실험실 제외
    obs += [o for o in blobs(hsv, (101, 150, 140), (125, 255, 255), 1500, 8000) if o[1] < 1250]   # 아래 메뉴 막대(파란 버튼들) 제외. 파란 수정(차원문 앞 «3», 색상 ~106) — 광산 Lv5 조건, 08:45 청록 범위(85~100)에 안 걸려 아무도 안 캤음
    obs = [o for o in obs if o[0] > 35 and not (o[0] < 120 and o[1] > 1050) and not (o[0] > 720 and o[1] > 1080) and o[1] > 290 and not (o[0] > 720 and o[1] < 300) and not (o[0] > 680 and 380 < o[1] < 600)]   # 12:19 위쪽 퀘스트 막대(y≈230)를 숫자 없는 장애물로 봄 → y>290   # 오른쪽 위 파란 설정 버튼·오른쪽 분홍 물약병 제외(같은 칸 반복 원인)   # 12/12 15:1x 왼쪽 가장자리 «4» 파란 수정(x≈56)을 x>105 로 놓쳐 L4 를 req1 에 배치 → 35, 왼쪽 아래 부스트(광고) 아이콘 칸은 제외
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
        if dv and (green > 0.2 and 200 < dy < 1250 and _body(win, dx, dy) or green > 0.08 and hy - 80 < dy < hy + 120) and not any(abs(g[0] - dx) < 50 and 0 <= dy - g[1] < 115 for g in gobs):   # 12/11 03:4x 같은 고블린(몸 덩어리 y574·숫자 y667)을 둘로 봐 자기 자신과 합치기 반복 → 110 까지 같은 고블린
            g = (dx, dy - 30); gobs.append(g); glv[g] = dv
    rounds[0] += 1
    if rounds[0] % 3 == 0 and (hs < 0.6 or abs(hy - 650) > 200) and time.time() > rc_off[0] and not os.path.exists("D:/Temp/freecash-work/t2/norecenter"):   # 12/12 14:5x 집 모양이 바뀌어 못 찾고 ±500 끌기만 해서 지도가 밀림 → 파일 있으면 안 끔   # 12/11 02:4x 한쪽으로만 밀면 끝(구름·문)까지 감 → 집이 가운데(y≈650)에 오게 집 위치만큼만 끌기, 집이 안 보이면 위아래 번갈아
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
        _, _ds, _, _dl = cv2.minMaxLoc(cv2.matchTemplate(win, DOOR, cv2.TM_CCOEFF_NORMED)); _ddy = _dl[1] - DOOR_Y0 if _ds > 0.7 else None
        _nm = [(int(l.split()[0]), int(l.split()[1]) + (_ddy if l.split()[3:4] == ["door"] else 0)) for l in open(NOMERGE, encoding="utf-8") if l.strip() and not l.startswith("#") and (l.split()[3:4] != ["door"] or _ddy is not None)] if os.path.exists(NOMERGE) else []   # 12/12 15:3x «x y 메모 door» = 출구 문 기준 좌표(지도 밀림 보정)
        gobs = [g for g in gobs if not any(abs(g[0] - x) <= 50 and abs(g[1] - y) <= 60 for x, y in _nm)]   # 덩굴 관문 캐는 L4 등 붙박이 고블린은 합치기·재배치 둘 다 안 함   # 12/12 08:1x 코디: 캐는 중인 고블린 자리(창 좌표)는 합치기 후보에서 영구 제외 — 짝 짓기 전에 빼서 나머지끼리 짝
        for lv in sorted(set(v for v in glv.values() if (v or 0) <= 7), key=lambda v: -(v or 0)):   # 12/13 21:1x 코디: L8 목표 — 같은 레벨 짝(L6·L7 포함)은 합치기 먼저   # (18:1x L6 합치기 제외 해제)   # 12/12 21:5x 코디: 레벨9용 고레벨 확보 — 가장 높은 레벨 쌍부터 합침(L5+L5→L6 우선)
            same = sorted([g for g in gobs if glv[g] == lv and not _labw(g[0], g[1], lv) and not any(abs(g[0] - x) <= 40 and abs(g[1] - y) <= 40 for x, y in _nm)], key=lambda g: (g[1] // 60, g[0]))
            pairs += list(zip(same[::2], same[1::2]))
        mk = lambda g: ("m", g[0] // 80, g[1] // 80)   # 12/12 15:3x 오른쪽 가장자리 L2·L3 겹친 자리(760±8,880±8)를 40칸 경계에서 매번 다른 키로 봐 25초마다 헛합치기 → 80칸
        pairs = [(a_, b_) for a_, b_ in pairs if len([1 for x, y, t, bx, by in mtried if time.time() - t < 3600 and abs(x - a_[0]) < 60 and abs(y - a_[1]) < 60 and abs(bx - b_[0]) < 60 and abs(by - b_[1]) < 60]) < 2]   # 12/12 19:0x 출발점만 보면 비행선 배지로 헛합치기 실패한 자리(집 옆)에서 진짜 L1 짝도 1시간 막힘 → 출발·도착 둘 다 같을 때만   # 12/12 16:3x 칸 나누기(40·80)는 경계(x=160)에서 흔들려 같은 출발점을 다른 칸으로 봄 → 거리 60px 안 실패 2번이면 1시간 건너뜀
        for a_, b_ in pairs[:3]:
            mtried.append((a_[0], a_[1], time.time(), b_[0], b_[1])); del mtried[:-200]
            subprocess.run(["adb", "shell", "input", "swipe", str(X0 + a_[0]), str(Y0 + a_[1]), str(X0 + b_[0]), str(Y0 + b_[1]), "600"], capture_output=True)
            print(time.strftime("%H:%M:%S"), "merge", a_, "->", b_, "L%s" % glv[a_], flush=True)
            MERGE_T.append(time.time()); del MERGE_T[:-50]
            time.sleep(1.2)
        if pairs: return
    obs = [o for o in obs if not any(abs(o[0] - x) <= 60 and abs(o[1] - y) <= 60 for x, y in _nm)]   # 12/13 16:1x 색 덩어리 장애물도 nomerge 자리('?' 상자 108,1000) 제외
    req = {o: near(o, digs, -40, 70, 80) for o in obs}
    for dx, dy, dv in digs:   # 11:17 광산 Lv5 장애물 대부분이 어두운 덩굴·그루터기라 색 판정에 안 걸림 → 고블린 칸 위(200<y<870)의 숫자 자체를 장애물로(숫자 = 필요 레벨, 몸은 숫자 바로 위)
        if any(abs(e[0] - dx) < 30 and abs(e[1] - dy) < 8 and e != (dx, dy, dv) for e in digs): continue   # 여러 자리 글자(«18.66M» 의 1 등)는 장애물 숫자가 아님(11:35 금화 글자를 req1 장애물로 봄)
        if (cv2.inRange(cv2.cvtColor(win[max(0, dy - 45):dy + 10, max(0, dx - 30):dx + 30], cv2.COLOR_BGR2HSV), (30, 80, 80), (60, 255, 255)) > 0).mean() > 0.05: continue   # 13:10 캐고 있는 고블린(숫자 위가 초록 몸)을 req1 장애물로 봐 L3 와 자리바꿈 → 숫자 위에 초록이 있으면 장애물 아님
        if dv and 300 < dy < 1250 and not (hy - 110 < dy < hy + 130) and 25 < dx < 820 and not (dx < 120 and dy > 1050) and not (dx > 700 and dy > 1060) and not any(abs(g[0] - dx) < 50 and 0 <= dy - g[1] < 80 for g in gobs) and not any(abs(o[0] - dx) < 60 and abs(o[1] - dy) < 80 for o in obs):   # 11:34 수정 깨러 나간 고블린(«2», y 738)을 장애물로 봤음 → 고블린 숫자 제외
            if any(abs(x - dx) <= 60 and abs(y - dy) <= 60 for x, y in _nm): continue   # 12/12 19:5x 집 아래 배지 숫자를 req2 장애물로 봐 L2 를 보냄 → nomerge 자리는 장애물 숫자로도 안 씀
            o = (dx, dy - 25); obs.append(o); req[o] = dv
    if time.time() - obs_log[0] > 300: obs_log[0] = time.time(); print(time.strftime("%H:%M:%S"), "obstacles", len(obs), "numbered", len([o for o in obs if req[o]]), flush=True)   # 12/12 18:1x 코디: 장애물 줄어드는 속도 비교용 5분 기록
    top = max([v for v in glv.values() if v] or [0])
    gobs = sorted(gobs, key=lambda g: -(glv[g] or 0))
    idle = []
    for g in gobs:
        L = glv[g]
        ok = [o for o in obs if (req[o] is not None and req[o] <= L + (1 if (L or 0) >= 5 else 0)) or (req[o] is None and L == top and L > 0)]   # 02:2x L5+ 는 자기+1 숫자까지
        if L >= 5: ok = [o for o in ok if req[o] is not None and req[o] >= L - 2]   # 12/13 18:2x 코디: L5+ 는 자기레벨-2 미만 대상 금지(낮은 건 L1~L4 몫) → 없으면 원거리 배치(up assign) 대기
        if _labw(g[0], g[1], L): continue   # 06:0x 실험실 일꾼 L6 은 화면 배정도 안 옮김
        if (L or 0) >= 5 and time.time() - HIA.get(L, 0) < 600: continue   # 02:3x 위 배정 직후 10분 잠금
        if not ok and L >= 5: idle.append(g); continue
        if not ok:   # 22:4x 코디 승인: 숫자는 권장 레벨(낮은 레벨도 느리게 캠, '7' 수정을 L3 가 캐는 것 확인) → 맞는 게 없으면 다른 고블린이 안 붙은 것 중 숫자 가장 낮은 장애물로
            free = [o for o in obs if req[o] is not None and not any(abs(o[0] - h[0]) < 100 and abs(o[1] - h[1]) < 110 for h in gobs if h != g)]
            if free:
                ok = [min(free, key=lambda o: (req[o], (o[0] - g[0]) ** 2 + (o[1] - g[1]) ** 2))]
            else: idle.append(g); continue
        o = min(ok, key=lambda o: (-(req[o] or 0), (o[0] - g[0]) ** 2 + (o[1] - g[1]) ** 2))   # 12/12 18:1x 코디: 가까운 것 → 자기 레벨 이하 중 숫자 큰 장애물 우선(같으면 가까운 것), 낮은 건 낮은 고블린 몫
        if abs(o[0] - g[0]) + abs(o[1] - g[1]) < 115: continue   # 22:5x 캐는 L4(545,338)를 바로 아래 수정(545,434~444, 거리 96~106)에 8분마다 다시 끌던 것 → 115
        key = (o[0] // 40, o[1] // 40)
        if time.time() - recent.get(key, 0) < 90: continue   # 같은 수정에 1분 반 안에 다시 끌면 캐던 고블린을 떼어 냄(09:57 같은 L3 를 7초마다 다시 끔)
        hist = [t for t in tried.get(key, []) if time.time() - t < 7200]
        if len([t for t in hist if time.time() - t < 3600]) >= 2 or len(hist) >= 4: continue   # 12/12 15:5x 코디: 같은 자리 2번이면 1시간 건너뜀(오른쪽 아래 상점 아이콘 파란 창을 req2 수정으로 봐 3분마다 L2 를 보냄 → 상점 칸 x>720·y>1080 도 장애물에서 제외)   # 12/11 01:3x (70,425) reqNone 에 L5 를 15분마다 계속 보냄(안 붙음) → 2시간 안 4번이면 2시간 건너뜀   # 16:36~40 같은 reqNone 목적지(709,337)에 L4 를 4번 보냈는데 안 붙음 → 15분 안에 2번 보낸 목적지는 15분 건너뜀
        tried[key] = hist + [time.time()]
        recent[key] = time.time()
        subprocess.run(["adb", "shell", "input", "swipe", str(X0 + g[0]), str(Y0 + g[1]), str(X0 + o[0]), str(Y0 + o[1]), "700"], capture_output=True)
        print(time.strftime("%H:%M:%S"), "assign", g, "L%s" % L, "->", o, "req%s" % req[o], flush=True)
        if L and L >= 5 and req[o] is not None and req[o] >= L - 2: L5A[L] = time.time()   # 20:2x up merge hi-assign 이 이 고블린을 15분간 안 옮기게
        time.sleep(1.5)
    if not _laggy(): _up_hook(idle, glv)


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
    if _rg.price_near(X0 + 425, Y0 + 680, rx=425, ry=530, pat=SHOP_PAT):   # 23:57 포도가 1070 이 되자 위 정보줄 '1070'+잡음 '원'을 가격으로 봐 6초마다 BACK → 위 정보줄(y<150) 제외   # 12/12 16:47 아래 배너 광고 글자(«1113원»·OKX)를 상점으로 봄 → 탭바·배너(y>1210) 빼고 읽음   # 12/12 12:4x 지도 위 «167,361» 숫자 하나에 상점으로 오탐(7분마다) → 원·₩ 표시나 쉼표 가격 2개 이상일 때만
        _tp = subprocess.run(["adb", "shell", "dumpsys activity activities | grep topResumedActivity"], capture_output=True).stdout.decode(errors="ignore")
        if any("goblins" in l and "UnityPlayerActivity" not in l for l in _tp.splitlines()):   # 16:16 AppLovin 광고의 «5000원» 글자에 '지도' 탭이 광고 본문에 떨어져 스토어 3번 → 광고 위에선 안 누르고 광고 처리로
            last_adchk = 0
        else:   # 10:00 상점(루비 ₩2,800~)이 열린 채 '집 업그레이드' 연두 탭이 루비 카드에 떨어져 Play 결제 시트 → 가격 글자 보이면 아무것도 안 누르고 아래 «지도» 버튼으로 나감
            print(time.strftime("%H:%M:%S"), "STALL shop/price screen -> map", flush=True)
            _rg.note_back(); _orig_run(["adb", "shell", f"input keyevent 4"], capture_output=True)
            time.sleep(3); continue
    win = img[Y0:Y0 + H, X0:X0 + W]
    _xc = xclose(win)   # 12/14 18:1x 코디 규칙①: 매 루프 빨간 X 팝업 닫기(18:02 재실행 뒤 '고블린 클럽' 홍보창에 지도 9분 멈춤). X 만 누름 — 결제·받기·설치 버튼은 안 누름
    XS1[0] = XS1[0] + 1 if _xc else 0
    if _xc and XS1[0] >= 2 and cv2.minMaxLoc(cv2.matchTemplate(win, HAND, cv2.TM_CCOEFF_NORMED))[1] < 0.7:
        tap(*_xc); XS1[0] = 0; print(time.strftime("%H:%M:%S"), "close popup (rule1)", _xc, flush=True); time.sleep(1.5); continue
    if time.time() - top_t[0] > 1800 and not _laggy() and time.time() > nl_off[0] and not os.path.exists("D:/Temp/freecash-work/t2/notopcheck"):
        top_t[0] = time.time(); top_check(); continue
    if lvl_chk[0] and time.time() > lvl_chk[0]:   # 12/12 16:4x 코디: «레벨 N 가기» 뒤 20초 — 출구 문(지도 기준점)이 안 보이면 새 레벨로 보고 좌표 파일 초기화
        lvl_chk[0] = 0; _, _lds, _, _ = cv2.minMaxLoc(cv2.matchTemplate(win, DOOR, cv2.TM_CCOEFF_NORMED))
        if _lds < 0.5 and not nextbtn(win):
            _ts = time.strftime("%H%M")
            for _f in (UPG_PRIO, NOMERGE):
                if os.path.exists(_f): os.replace(_f, _f + ".old" + _ts)
            open(NOMERGE, "w", encoding="utf-8").write("# x y memo [door] - reset on level up " + _ts + "\n"); nl_off[0] = 0
            print(time.strftime("%H:%M:%S"), "LEVEL UP detected (door gone) -> upg_prio/nomerge reset", flush=True)
        else: print(time.strftime("%H:%M:%S"), "level check: same map (door %.2f)" % _lds, flush=True)
    UPGB[:] = upgrades(win)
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
    _hbn = None if HBN[0] is None else HBN[0] - sum(1 for t in MERGE_T if t > HBN[1])
    _hbi = 600 if HBL[0] >= 4 and HBL[1] == 0 else 1200 if HBL[0] >= 1 else 1800   # 22:4x 코디: 직전 회 hires≥4·ads 0 → 10분, 1~3 → 20분, 0 → 30분
    if _hbn is not None and 10 - _hbn >= 3: _hbi = min(_hbi, 600)   # 21:2x 코디: 빈 칸 ≥3 이면 10분, 아니면 30분, 상한(10/10)이면 합치기로 빈 칸 생길 때까지 건너뜀
    if time.time() - HB[0] > _hbi and not (_hbn is not None and _hbn >= 10) and not os.path.exists("D:/Temp/freecash-work/t2/nohireburst"):
        HB[0] = time.time()
        if _burst_ok(): hire_burst()
        continue
    if not _laggy() and (time.time() - UPM[0] > 1800 or UPA["idle"] >= 2 and time.time() - UPM[0] > 600 or os.path.exists("D:/Temp/freecash-work/t2/upmerge.now")) and time.time() > UPM[1] and not os.path.exists("D:/Temp/freecash-work/t2/noupmerge"):
        UPM[0] = time.time(); os.path.exists("D:/Temp/freecash-work/t2/upmerge.now") and os.remove("D:/Temp/freecash-work/t2/upmerge.now"); up_merge(); continue
    if os.path.exists(SAVE) and os.path.exists("D:/Temp/freecash-work/t2/hirecost.txt") and time.time() - SVC[0] > 120:   # 19:3x 코디: 저축 중엔 2분마다 코인≥고용가 확인 → 1회 burst(20% 규칙 대신)
        SVC[0] = time.time()
        try: _hcv = float(open("D:/Temp/freecash-work/t2/hirecost.txt", encoding="utf-8").read().split()[0]); _rcv = float(open(CLEAN).read().split()[0])
        except Exception: _hcv = _rcv = None
        _est = (CR[1] + _rcv * (time.time() - CR[0]) / 60) if (_hcv and _rcv and CR[1] is not None) else None   # 12:0x 항상 저축이면 2분마다 코인 판독(PC 부하 땐 90초+)이 루프를 막아 실험실 동전 수거가 반으로 → 추정 코인이 고용가 90% 넘을 때만 판독
        if (_est is None or _est >= 0.9 * _hcv) and _burst_ok(): HB[0] = time.time(); hire_burst(); continue
    if time.time() - SVC[1] > 300 and win is not None and _panel(win):   # 19:5x 배너 없는 순간 고용판 저장(고용가 손 판독용)
        SVC[1] = time.time(); cv2.imwrite("D:/Temp/freecash-work/t2/hirepanel.png", win[1240:1417]); open("D:/Temp/freecash-work/t2/hirepanel.t", "w").write(time.strftime("%m/%d %H:%M:%S"))
    if CKP[1] is not None and not os.path.exists("D:/Temp/freecash-work/t2/nockp") and time.time() - CKP[0] > 900 and time.time() > UPA["off"]:   # 09:2x 체크포인트가 배너에 가려 못 받았으면 5분마다 그 단으로 올라가 재시도
        _ex = X0 + 750
        for _ in range(CKP[1]): subprocess.run(["adb", "shell", f"input swipe {_ex} {Y0 + 761} {_ex} {Y0 + 1011} 1500"], capture_output=True)
        _w = _fresh(); _ckr = checkpoint(_w)
        if not _ckr: CKP[0] = time.time(); CKP[1] = None; print(time.strftime("%H:%M:%S"), "checkpoint retry: button not found at step", CKP[1], flush=True)
        _to_bottom(); continue
    if time.time() - UPG[0] > 1800 and not _laggy() and time.time() > UPA["off"]:
        UPG[0] = time.time(); up_upgrade(); continue
    if time.time() - CR[0] > 600: CR[0] = time.time() if CR[1] is None else CR[0]; coin_rate()
    if time.time() - LABC[1] > 36 and os.path.exists("D:/Temp/freecash-work/t2/labcoin.xy"):   # 21:0x 라이브 화면은 흐려 템플릿 0.54 → 파일의 고정 좌표를 2분마다 누름(지도 고정 norecenter)   # 12/12 20:5x 실험실 위 동전(초록 고리) = 생산 한 바퀴(895.79M) 모인 것 — 눌러야 받음(158M→1.06B) → 30초마다 찾아 누름
        LABC[1] = time.time(); _lmiss = 0
        for _ln in open("D:/Temp/freecash-work/t2/labcoin.xy").read().splitlines():   # 22:1x 실험실 2곳 → 줄마다 x y
          if len(_ln.split()) < 2: continue
          x, y = [int(v) for v in _ln.split()[:2]]; _ls2 = 1
          try:   # 16:0x 지도가 40px 밀리면 고정 좌표가 동전 거품을 빗나가 15:4x~ 수입 0.2T/분 → ±100px 안에서 동전 아이콘 틀 찾기(0.55+)
            _x0, _y0 = max(0, x - 100), max(0, y - 80); _c = win[_y0:y + 140, _x0:x + 100]
            _, _cs, _, _cl = cv2.minMaxLoc(cv2.matchTemplate(_c, LCOIN, cv2.TM_CCOEFF_NORMED))
            _mx, _my = _cl[0] + LCOIN.shape[1] // 2 + _x0, _cl[1] + LCOIN.shape[0] // 2 + _y0
            _near = abs(_mx - x) <= 25 and abs(_my - y) <= 25   # 17:1x 왼쪽 실험실 동전은 할인 선물 상자 아이콘에 반쯤 가려 0.4~0.6 — 제자리(±25)면 같은 거품으로 봄(잠긴 실험실 오검출은 55px 떨어짐)
            if _cs >= 0.8 or (_cs >= 0.4 and _near): x, y = _mx, _my
            if _cs < 0.8 and not (_cs >= 0.4 and _near):   # 12/14 17:0x 지도가 위로 밀리면 잠긴 '용기 물약 실험실'이 0.56으로 걸려 정보 창만 열림(16:55~ 수입 0) → 0.8 미만은 안 누르고 바닥으로
              print(time.strftime("%H:%M:%S"), "lab coin miss %.2f at" % _cs, (x, y), "-> map bottom", flush=True)
              _lmiss += 1; continue
          except Exception: pass
          _orig_run(["adb", "shell", f"input motionevent DOWN {X0 + x} {Y0 + y}; sleep 0.15; input motionevent UP {X0 + x} {Y0 + y}"], capture_output=True); print(time.strftime("%H:%M:%S"), "lab coin", (x, y), "%.2f" % _ls2, flush=True)
          if time.time() - LGAP[0] > 90: print(time.strftime("%H:%M:%S"), "LABGAP 실험실 수거 공백 %d초 → 손실 약 %.1fT (최근 %.2fT/분 기준, 36초 주기 대비)" % (time.time() - LGAP[0], max(0, time.time() - LGAP[0] - 40) / 60 * LRATE[0], LRATE[0]), flush=True); open("D:/Temp/freecash-work/t2/labgap.log", "a").write(time.strftime("%m/%d %H:%M:%S") + " gap %ds loss~%.1fT\n" % (time.time() - LGAP[0], max(0, time.time() - LGAP[0] - 40) / 60 * LRATE[0]))
          LGAP[0] = time.time()
        if _lmiss >= 2 and time.time() - LABC[2] > 60: LABC[2] = time.time(); _to_bottom()   # 두 실험실 다 못 찾으면 지도가 밀린 것
    if time.time() - last_adchk > 15:   # 12/13 17:4x 6→15초(adb 지연, 광고는 스트림 화면·탭 가드로도 잡힘)   # 레벨 넘긴 뒤 전면 광고가 뜨면 아무것도 누르지 않고 끝날 때까지 기다림(광고 버튼을 누르면 Play 스토어가 열림)
        last_adchk = time.time()
        top = subprocess.run(["adb", "shell", "dumpsys activity activities | grep topResumedActivity"], capture_output=True).stdout.decode(errors="ignore")
        gl = [l for l in top.splitlines() if "goblins" in l]
        if gl and "UnityPlayerActivity" not in gl[0]:   # Goblin 자기 창 최상단이 광고(AppLovin 등)일 때만 광고로 봄. 다른 앱의 Play 스토어는 paywall 가드가 처리(05:43 Frogs 광고 스토어 때문에 Goblin 을 강제종료한 사고)
            ad_since = ad_since or time.time()
            if time.time() - ad_since > 5 and time.time() - last_adback > 30:   # 12/14 18:1x 코디 규칙②: 광고 전면 → BACK 1회, 30초 안 안 닫히면 최근 앱 제거+am start   # 30초마다 뒤로만. 강제종료 금지(광고 중 강제종료 = 몇 시간 흰 화면, 12/9)
                last_adback = time.time()
                _orig_run(["adb", "shell", f"input tap {X0 + 40} {Y0 + 25}; sleep 0.5; input keyevent 4"], capture_output=True)
                print(time.strftime("%H:%M:%S"), "ad -> back" + (" STALL ad >5min" if time.time() - ad_since > 300 else ""), flush=True)
            if time.time() - ad_since > 35 and "AppLovin" in gl[0] and not os.path.exists("D:/Temp/freecash-work/t2/nohireburst"):   # 22:1x 코디: 상자 뒤 AppLovin(X 없음) 은 어차피 재실행으로 풀림 → 5초 확인 후 바로 재실행+HIRE BURST(배너 없는 틈 활용)
                print(time.strftime("%H:%M:%S"), "AppLovin stuck -> relaunch + hire burst", flush=True)
                hire_burst(from_ad=True); HB[0] = time.time(); ad_since = 0; continue
            if time.time() - ad_since > 60:   # 12/12 17:4x 코디: 상자 뒤 AppLovin 고착(X 없음·BACK 무효) — 3분→60초. 코디 지시(16:2x): 광고 고착 3분 → 최근 앱에서 작업 제거 후 재실행·창 복구(강제종료 금지)
                m = re.search(r"taskId=(\d+): com\.goblins", subprocess.run(["adb", "shell", "am stack list"], capture_output=True).stdout.decode(errors="ignore"))
                if m:
                    _orig_run(["adb", "shell", f"am stack remove {m.group(1)}; sleep 3; am start --windowingMode 5 -n com.goblins.idle.merge.game/com.unity3d.player.UnityPlayerActivity"], capture_output=True)
                    time.sleep(8)
                    m2 = re.search(r"taskId=(\d+): com\.goblins", subprocess.run(["adb", "shell", "am stack list"], capture_output=True).stdout.decode(errors="ignore"))
                    if m2:
                        _orig_run(["adb", "shell", f"cmd activity task resize {m2.group(1)} {X0} {Y0} {X0 + 850} {Y0 + SLOTH}"], capture_output=True)
                    print(time.strftime("%H:%M:%S"), "STALL ad stuck >3min -> recents remove + relaunch", m.group(1), "->", m2.group(1) if m2 else None, flush=True)
                ad_since = 0; time.sleep(20)
            time.sleep(5); continue
        ad_since = 0
        if time.time() - MAPREF[1] > 30: MAPREF[0] = win[300:600].copy(); MAPREF[1] = time.time()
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
        lvl_chk[0] = time.time() + 20
        nl_t[:] = [t for t in nl_t if time.time() - t < 300] + [time.time()]
        if len(nl_t) >= 2: nl_off[0] = time.time() + 1800; print(time.strftime("%H:%M:%S"), "next level off 30min (조건 미달: 모든 실험실·출구 앞)", flush=True)
    elif time.time() > nl_off[0] and nextbtn(win):   # 12/12 14:5x «레벨 8 가기» 조건(모든 실험실 활성·출구 앞 치우기) 미달이면 다음 레벨↔닫기 반복 → 30분 쉼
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
        if (cv2.inRange(cv2.cvtColor(win[1270:1410, 300:590], cv2.COLOR_BGR2HSV), (35, 120, 150), (75, 255, 255)) > 0).mean() > 0.25 and _hire_allowed():   # 12/12 01:5x 고용 자리가 광고 금지 구역이면 고용 분기 건너뜀(막힌 탭만 7초마다 반복하며 합치기를 못 하던 것)   # 고용 가능하면 업그레이드보다 먼저(14:35 코디: 광산 Lv 목표 → 고블린 수 우선)
            _hire_tap(); hire_t[0] = time.time(); up_t[0] = 0; price_c[:] = [None, None]; good.clear(); bad_c.clear(); os.path.exists(SAVE) and os.remove(SAVE); print(time.strftime("%H:%M:%S"), "hire", flush=True); time.sleep(gap); continue
        if os.path.exists(SAVE): time.sleep(gap); continue   # 12/11 05:1x 코디: 다음 고용까지 코인 지출 0 — 파일이 있으면 업그레이드 안 함, 고용하면 지움
        if time.time() - eta_t[0] > 60:
            eta_t[0] = time.time(); eta_t[1] = hire_eta(win); print(time.strftime("%H:%M:%S"), "eta", eta_t[1] if eta_t[1] is None else round(eta_t[1], 1), "est" if eta_t[2] else "ok", money_h[-1][1:] if money_h else None, raw_c[0], flush=True)
        _cap = os.path.exists("D:/Temp/freecash-work/t2/gm.cap")   # 12/11 17:5x 코디: 고블린 상한(고용 버튼 «최대 10/10») 동안엔 고용 적립 끄고 남는 코인은 지도 업그레이드로 — 파일은 손으로 만들고 지움
        if (_cap or (BANNER[0] and money_h)) and os.environ.get("GM_RESERVE") and time.time() - up_t[0] > (15 if _cap else 300):   # 12/12 14:5x 코디: 상한 모드는 5분 주기 대신 15초마다 — 1순위 초록이면 바로 삼   # 12/11 10:0x 코디: 배너가 고용 버튼을 덮은 동안엔 «다음 고용 1회분+20%»(GM_RESERVE, 화면 표시 단위)만 남기고 지도 위 업그레이드에 5분마다 1탭
            up_t[0] = time.time(); _c = raw_c[0] if raw_c[0] is not None else -1; _ups = _rank_ups(upgrades(win), win)[:1]   # 12:2x 추정값(149)이 실제 화면(31)보다 커서 → 방금 읽은 실제 값으로만
            if _ups and time.time() > NOSP[0] and (_cap or _c > float(os.environ["GM_RESERVE"])):   # 12/12 14:5x 상한 모드는 남길 코인 0 → 초록 버튼(게임이 살 수 있다고 표시)이면 코인 글자 못 읽어도 삼(14:47 초록인데 OCR 실패로 놓침)
                _lab = not (abs(_ups[0][0] - 350) <= 80 and _ups[0][1] > 900)   # 08:2x 코디: 실험실 업그레이드 전후 화면을 남겨 산출 변화 비교(집은 효과 없음 확인)
                _upg_pass[0] = True
                try: tap(*_ups[0])
                finally: _upg_pass[0] = False
                last_buy[0] = time.time(); print(time.strftime("%H:%M:%S"), "banner spend station up", _ups[0], "coin", _c, "lab" if _lab else "", flush=True)
                if _lab:
                    try:
                        _d = "D:/Temp/freecash-work/t2/labup"; os.makedirs(_d, exist_ok=True); _ts = time.strftime("%m%d_%H%M%S"); time.sleep(2); _wa = _fresh()
                        cv2.imwrite(f"{_d}/{_ts}_before.png", win)
                        if _wa is not None: cv2.imwrite(f"{_d}/{_ts}_after.png", _wa)
                        open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "progress.log"), "a", encoding="utf-8").write(f"{time.strftime('%m-%d %H:%M')} [자동] 실험실 업그레이드 탭 {_ups[0]} coin {_c} -> 전후 화면 labup/{_ts}_before/after.png\n")
                    except Exception as e: print("labup save fail", e, flush=True)
            time.sleep(gap); continue
        if time.time() - up_t[0] < 900: time.sleep(gap); continue
        if (eta_t[1] is None and not (price_c[0] is None and rate_g[0] > 0 and money_h)) or (eta_t[1] is not None and eta_t[1] <= (90 if eta_t[2] else 60)): time.sleep(gap); continue   # 07:1x Lv7 새 지도: 고용가 판독 불가면 ETA 없이 «코인/수입≤10분 1탭» 규칙만으로   # 05:5x 코디: 추정 ETA 면 90분 넘을 때만   # 12/11 05:2x 코디: 기준을 «마지막 고용 뒤 60분» → 고용 ETA. 60분 넘을 때만 15분마다 업그레이드(못 읽으면 지출 안 함)   # 19:5x 코디: 무부스트 ≈17B/분이면 고용(549.75B)까지 저축 30여 분 — 15분마다 업그레이드가 저축을 먹어 16:54 뒤 3시간 고용 0 → 고용 직후 한 번만 업그레이드, 그 뒤 60분은 고용 저축, 60분 넘게 못 사면(고용까지 >60분) 다시 15분마다 업그레이드   # 업그레이드는 15분에 한 번만 — 그 사이 코인을 모아 고용(14:17~14:35 업그레이드가 코인을 먹어 고용 0)
        up_t[0] = time.time()
        cw = money_h[-1][1] / rate_g[0] if money_h and rate_g[0] > 0 else 99   # 12/11 06:1x 코디: 사전 판정. 업그레이드 가격 글자는 스트림에서 12px 라 OCR 불가 → 가격 ≤ 지금 코인이므로 «코인/수입 ≤ 10분»이면 어떤 탭도 ETA 를 10분 넘게 못 늘림. 넘으면 안 누름, 회차당 1탭
        ups = upgrades(win)[:1] if cw <= 10 else []
        if not ups: print(time.strftime("%H:%M:%S"), "spend skip coin=%.1f min" % cw, flush=True)
        for ux, uy in ups:
            _upg_pass[0] = True
            try: tap(ux, uy)
            finally: _upg_pass[0] = False
            last_buy[0] = time.time(); print(time.strftime("%H:%M:%S"), "station up", (ux, uy), "coin=%.1f min" % cw, flush=True); time.sleep(1)
        u = win[1070:1110, 370:480].reshape(-1, 3).mean(0)
        if not ups and cw <= 10 and u[1] > 130 and u[1] - u[0] > 80:              # (06:1x 회차당 1탭·10분 규칙 같이) 집 업그레이드 버튼이 연두색 = 살 수 있음
            tap(424, 1092); last_buy[0] = time.time(); print(time.strftime("%H:%M:%S"), "house up", flush=True)
    else:
        b = win[HIRE[1] - 20:HIRE[1] + 20, HIRE[0] - 80:HIRE[0] + 80].reshape(-1, 3).mean(0)
        if (cv2.inRange(cv2.cvtColor(win[1270:1410, 300:590], cv2.COLOR_BGR2HSV), (35, 120, 150), (75, 255, 255)) > 0).mean() > 0.25 and _hire_allowed():   # 12/12 01:5x 고용 자리가 광고 금지 구역이면 고용 분기 건너뜀(막힌 탭만 7초마다 반복하며 합치기를 못 하던 것)   # 12:48 연두 판(살 수 있음)인데 안 사던 것 — 평균색은 안쪽 주황 막대 때문에 빨강이 커서 실패 → 판 전체의 연두 비율로(회색 판은 0)          # 연두색 = 고용 가능. 12:10 코인 부족일 때 회색 판+주황 막대(BGR 90,174,216)도 통과해 헛탭 → 초록이 빨강보다 커야(연두)
            _hire_tap(); hire_t[0] = time.time(); up_t[0] = 0; price_c[:] = [None, None]; good.clear(); bad_c.clear(); os.path.exists(SAVE) and os.remove(SAVE); print(time.strftime("%H:%M:%S"), "hire", flush=True)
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
