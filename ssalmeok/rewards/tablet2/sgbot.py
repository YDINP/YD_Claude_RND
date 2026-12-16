"""Solitaire Grand Harvest(net.supertreat.solitaire) 트라이픽스 봇 — 태블릿2 떠 있는 가로 창(1050,320-2900,1360).
판: 앞면 카드(흰 카드) 숫자를 OCR 로 읽어 버린 카드와 ±1(K-A 이어짐)이면 놓고, 없으면 덱을 넘긴다.
판 밖: 흔한 화면 글자(눌러서 수집·계속·받기·플레이 …)만 누르고, 금지어(구매·₩·광고·결제·로그인 …)가 보이면 누르지 않는다.
판 입장(플레이 비용)은 코인 3,000 이상일 때만. 같은 탭 3회 화면 무변화 → 그 규칙 2분 쉼, 10분 진행 없음 → pause.sg + STALL.
usage: t2.sh python ssalmeok/rewards/tablet2/sgbot.py <분> [x0 y0 x1 y1]"""
import os, sys, re, time, subprocess, cv2, numpy as np, easyocr
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "freecash", "scripts"))
from livegrab import grab
import payguard, tapcrop
D = "D:/Temp/freecash-work/t2"; LIVE = D + "/live"; PAUSE = D + "/pause.sg"
mins = float(sys.argv[1]) if len(sys.argv) > 1 else 30
X0, Y0, X1, Y1 = (int(v) for v in sys.argv[2:6]) if len(sys.argv) > 5 else (1050, 320, 2900, 1360)
GX, GY = X0, Y0 + 74
PKG = "net.supertreat.solitaire"
RANK = {"A": 1, "J": 11, "Q": 12, "K": 13, **{str(i): i for i in range(2, 11)}}
NEVER = ("구매", "₩", "KRW", "원", "광고", "설치", "결제", "보석", "로그인", "Facebook", "페이스북", "친구", "구독", "무료 체험")
PAYW = ("구매", "₩", "KRW", "결제", "보석")
PAYRE = re.compile(r"[₩￦wWvV]{1,2}\s*[\diIlO]{1,3}[,.]\s?[\doOU]{3}|OFFER|Offer|SALE|할인|패키지|\d+\s*%")
BK = [0]
GO = ("아니요", "나중에", "허용 안함", "허용 안 함", "눌러서 수집", "수집", "수확", "훌륭해요", "좋아요", "알겠어요", "계속", "받기", "확인", "닫기", "시작")   # «탭하여 …» 안내문은 글자 자리를 눌러 헛탭이라 뺌
ocr = easyocr.Reader(["ko", "en"], gpu=True, verbose=False)

def log(*a): print(time.strftime("%m/%d %H:%M:%S"), *a, flush=True)
def sh(c): return subprocess.run(["adb", "shell", c], capture_output=True, timeout=20).stdout.decode("utf-8", "replace")
def focused(): return PKG in sh("dumpsys window | grep -m1 mCurrentFocus")
def frame():
    im = grab(LIVE)
    return None if im is None else im[GY:Y1, GX:X1].copy()

FOC = [time.time()]; REP = []
LAST = {"k": None, "n": 0, "img": None}; COOL = {}; PROG = [time.time()]
CUR = [None]; BTN = {"t": 0, "xy": None, "img": None}; LASTTAP = [0]
PAYALL = re.compile(r"[₩￦]|KRW|구매|결제|SUPER|OFFER|(?:^|[^A-Za-z])(?:For\s*)?[WwVv]{1,2}\s?[\diIlO]{1,3}[,.]\s?[\doOU]{3}")
HONLY = os.environ.get("SGPLAY") != "1"   # 12/16 07:2x 코디: 03:23 이후 8판 모두 패 → 수확만, 판은 안 함(되살릴 땐 SGPLAY=1)
BOARD = ("draw", "play ", "cheese", "undo")   # 판 위 카드 탭(판이 환하게 보일 때만 나옴 — 창이 뜨면 카드가 어두워져 인식 안 됨)
SAFE = ("close", "quit game")   # 가격 창에서도 허용: X·나가기
def thumb(i): return cv2.resize(cv2.cvtColor(i, cv2.COLOR_BGR2GRAY), (64, 36)).astype(int)
CURT = [None]   # CUR 화면 전체를 screen_step 이 이미 읽은 글자
def pay_text(i, x, y):   # 화면 전체(0.5배, 이미 읽었으면 재사용) + 탭 자리 주변(원본 크기) 가격 검사
    t = CURT[0] if CURT[0] is not None else " ".join(ocr.readtext(cv2.resize(i, None, fx=0.5, fy=0.5), detail=0)); m = PAYALL.search(t)
    if not m:
        c = i[max(0, int(y) - 150):int(y) + 170, max(0, int(x) - 230):int(x) + 230]; m = PAYALL.search(" ".join(ocr.readtext(c, detail=0)))
    return m.group(0).strip() if m else None

def guard(x, y, why):   # 12/15 20:18 코디: 버튼 탭 공통 안전장치. 문제 있으면 이유, 없으면 None
    if why.startswith(BOARD): return None
    w = frame()
    if w is None: return "no frame"
    if CUR[0] is not None and abs(thumb(w) - thumb(CUR[0])).mean() > 8: return "screen changed since read"
    b = BTN
    if b["xy"] and abs(b["xy"][0] - x) < 70 and abs(b["xy"][1] - y) < 70 and time.time() - b["t"] < 5 and abs(thumb(w) - b["img"]).mean() < 3: return "same spot, screen not changed yet"
    if not why.startswith(SAFE):
        m = pay_text(w, x, y)
        if m: return f"price on screen «{m}»"
        if abs(thumb(frame()) - thumb(w)).mean() > 8: return "screen changed during check"
    b.update(t=time.time(), xy=(x, y), img=thumb(w)); return None

def tap(x, y, why, prog=False):
    if HONLY and why.startswith(BOARD + ("play", "green popup", "buy", "free ", "map next", "wild booster", "시도", "go 플레이", "go 시작")): return False
    g_ = guard(x, y, why)
    if g_: log(f"GUARD {g_} -> no tap: {why[:40]}"); CUR[0] is not None and tapcrop.save("sg", CUR[0], x, y, g_ + " | " + why, True); return False
    k = f"{why if why.startswith(('draw', 'play ')) else why.split()[0]}@{int(x) // 40},{int(y) // 40}"   # 12/15 04:5x 덱 뽑기는 덱 주변 변화가 작아 REPEAT 오판 → 버린 카드 숫자까지 같은 탭만 반복으로   # 같은 자리 탭만 반복으로 셈(카드 한 장 이동은 화면 변화가 작아 규칙 이름으로 세면 오판)
    if time.time() < COOL.get(k, 0): return False
    w = frame(); small = None if w is None else cv2.resize(w[max(0, int(y) - 100):int(y) + 100, max(0, int(x) - 100):int(x) + 100], (40, 40))   # 탭 자리 주변만 비교
    same = small is not None and LAST["img"] is not None and small.shape == LAST["img"].shape and cv2.absdiff(small, LAST["img"]).mean() < 5
    LAST["n"] = LAST["n"] + 1 if (k == LAST["k"] and same) else 1; LAST["k"] = k; LAST["img"] = small
    if LAST["n"] >= 3:
        COOL[k] = time.time() + 120; LAST["n"] = 0; log("REPEAT", k, "3x no change -> cooldown 120s")
        REP.append(time.time()); REP[:] = [t for t in REP if time.time() - t < 600]
        if len(REP) >= 4: PROG[0] = 0   # 12/15 03:0x 덱 소진에 «+5» 를 덱으로 알고 8분 반복(뽑기가 진행으로 잡혀 STALL 안 남) → 10분에 REPEAT 4번이면 정체로
        return False
    if w is not None and not why.startswith(BOARD): tapcrop.save("sg", w, x, y, why)
    LASTTAP[0] = time.time(); sh(f"input tap {GX + int(x)} {GY + int(y)}"); log("tap", why, (int(x), int(y)))
    if prog: PROG[0] = time.time()
    return True

def faces(b):   # 12/15 19:0x 나란히 붙은 카드(6 9 10 / J Q)가 한 덩어리 → 맨 오른쪽만 보던 것: 열마다 위·아래 끝이 같은 구간(폭 105+, 높이 170~200)을 온전히 드러난 카드로 떼어 냄
    W = b.shape[1]; on = cv2.morphologyEx(cv2.copyMakeBorder(b, 30, 30, 30, 30, cv2.BORDER_CONSTANT), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))[30:-30, 30:-30] > 0; top = np.where(on.any(0), on.argmax(0), -99); bot = np.where(on.any(0), b.shape[0] - on[::-1].argmax(0), -99)
    out = []; s = 0
    for x in range(1, W + 1):
        if x < W and abs(top[x] - top[x - 1]) <= 4 and abs(bot[x] - bot[x - 1]) <= 4: continue
        n = x - s; t = int(np.median(top[s:x])); h = int(np.median(bot[s:x])) - t
        if n >= 98 and 170 <= h <= 200:
            k = max(1, round(n / 122)); cw = n / k
            if cw >= 98: out += [(int(s + i * cw), t, int(cw), h) for i in range(k)]
        s = x
    if not any(c[0] + c[2] > W - 20 for c in out):   # 부채꼴 맨 앞(오른쪽 끝) 카드: 오른쪽 끝 열들의 위쪽 기준
        t = int(np.median(top[max(0, W - 50):W - 10])); out.append((max(0, W - 125), max(0, t), 125, min(186, b.shape[0] - max(0, t))))
    return out

def cards(img):
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    m = ((hsv[..., 1] < 45) & (hsv[..., 2] > 215)).astype(np.uint8) * 255
    m[:150] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    n, _, st, _ = cv2.connectedComponentsWithStats(m)
    out = []
    for i in range(1, n):
        x, y, w, h, a = (int(v) for v in st[i])
        if not (100 <= w <= 270 and 160 <= h <= 270 and a > 0.35 * w * h): continue
        if w > 160:   # 12/15 14:4x «2 A» 처럼 겹친 부채꼴(폭 213)을 기운 카드로 읽어 뒤 카드(2)를 놓으려 함 → 네 귀퉁이가 흰색이면 부채꼴(기운 카드는 귀퉁이가 배경)
            cn = sum(m[yy:yy + 14, xx:xx + 14].mean() > 150 for yy, xx in ((y + 4, x + 4), (y + 4, x + w - 18), (y + h - 18, x + 4), (y + h - 18, x + w - 18)))
            if cn >= 2: out.append((x + w - 125, y, 125, h)); continue
        out.append((x, y, w, h))
    for i in range(1, n):   # 12/15 14:4x 부채꼴로 겹친 카드(A K A)는 한 덩어리(폭 300+)로 잡혀 버려졌음 → 맨 앞(오른쪽 끝) 카드만 떼어 씀
        x, y, w, h, a = (int(v) for v in st[i])
        if 220 < w <= 1400 and 160 <= h <= 300 and a > 0.4 * w * h and (x, y, w, h) not in out:
            f = faces(m[y:y + h, x:x + w]); out = [c for c in out if not (x <= c[0] < x + w and y <= c[1] < y + h)]
            out += [(x + c[0], y + c[1], c[2], c[3]) for c in f]
        if 100 <= w <= 160 and 270 < h <= 700 and a > 0.4 * w * h:   # 12/15 16:4x 위아래로 겹친 카드(K 위 K)는 세로 한 덩어리 → 맨 아래(앞) 카드만
            out.append((x, y + h - 190, w, 190))
    ink = ((((hsv[..., 0] < 8) | (hsv[..., 0] > 170)) & (hsv[..., 1] > 90) & (hsv[..., 2] > 120)) | ((hsv[..., 1] < 120) & (hsv[..., 2] < 90))).astype(np.uint8) * 255; ink[:150] = 0; solid = cv2.morphologyEx(cv2.morphologyEx(m | ink, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)), cv2.MORPH_OPEN, np.ones((41, 41), np.uint8))
    for i in range(1, n):   # 12/15 20:0x 앞면이 뒷면 카드의 흰 테두리와 이어져 키 큰 덩어리(239x375)가 되면 통째로 버려졌음 → 테두리를 지운 덩어리에서 다시 찾음
        x, y, w, h, a = (int(v) for v in st[i])
        if a < 12000 or (w <= 270 and h <= 270) or any(c[0] < x + w and x < c[0] + c[2] and c[1] < y + h and y < c[1] + c[3] for c in out): continue
        nn, _, s2, _ = cv2.connectedComponentsWithStats(np.where(True, solid[y:y + h, x:x + w], 0).astype(np.uint8))
        for q in range(1, nn):
            x2, y2, w2, h2, a2 = (int(v) for v in s2[q])
            if 95 <= w2 <= 130 and 170 <= h2 <= 200: out.append((x + x2, y + y2, w2, h2))
            elif w2 >= 95 and h2 >= 165: out += [(x + x2 + c[0], y + y2 + c[1], c[2], c[3]) for c in faces(solid[y + y2:y + y2 + h2, x + x2:x + x2 + w2])]
    m2 = cv2.morphologyEx(cv2.morphologyEx(m | ink, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)), cv2.MORPH_OPEN, np.ones((15, 15), np.uint8))   # 12/15 19:4x 기운 빨강 10 은 큰 글자가 카드를 위아래 두 조각으로 갈라 안 보임 → 메운 뒤 남은 덩어리를 기운 카드로
    n, _, st, _ = cv2.connectedComponentsWithStats(m2)
    for i in range(1, n):
        x, y, w, h, a = (int(v) for v in st[i])
        if 120 <= w <= 240 and 165 <= h <= 250 and a > 0.5 * w * h and (m[y:y + h, x:x + w] > 0).mean() > 0.25 and not any(c[0] < x + w and x < c[0] + c[2] and c[1] < y + h and y < c[1] + c[3] for c in out): out.append((x, y, w, h))
    return out

RCACHE = {}
def rank(img, c):   # 12/15 02:5x 판 한 번 읽는 데 51초(CPU OCR, 기울어진 카드 4각도) → 자리+모양이 같은 카드는 캐시
    x, y, w, h = c
    sig = cv2.resize(cv2.cvtColor(img[y:y + h, x:x + w], cv2.COLOR_BGR2GRAY), (12, 16)).astype(int)
    k = (x // 8, y // 8)
    if k in RCACHE and abs(RCACHE[k][0] - sig).mean() < 3 and abs(RCACHE[k][0] - sig).max() < 40:   # 12/15 빨간 Q 를 같은 자리 옛 9 로 읽음 → 기준 강화
        return RCACHE[k][1]
    r = _rank(img, c)
    if len(RCACHE) > 200: RCACHE.clear()
    RCACHE[k] = (sig, r); return r

def _rank(img, c):
    x, y, w, h = c; card = img[y:y + h, x:x + w]
    if w > 135 and h < 260:   # 기운 카드: 실제 각도로 바로 세워 읽기
        hs = cv2.cvtColor(card, cv2.COLOR_BGR2HSV); q = cv2.morphologyEx(((hs[..., 1] < 45) & (hs[..., 2] > 215)).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((23, 23), np.uint8))
        (cx, cy), (rw, rh), an = cv2.minAreaRect(cv2.findNonZero(q)) if q.any() else ((0, 0), (1, 1), 0)
        if rw > rh: rw, rh, an = rh, rw, an - 90
        an = (an + 90) % 180 - 90
        if 1.3 < rh / max(rw, 1) < 1.9 and abs(an) > 4:
            M = cv2.getRotationMatrix2D((x + cx, y + cy), an, 1); u = cv2.warpAffine(img, M, (img.shape[1], img.shape[0]))
            a0, b0 = int(max(0, x + cx - rw / 2)), int(max(0, y + cy - rh / 2)); v = _rank(u, (a0, b0, min(int(rw), 130), int(rh)))
            if v is not None: return v
    if w > 0.85 * h:   # 45° 가까이 돌아간 카드(12/15 02:0x 기울어진 4 놓침) — ±45° 로 세워 가운데를 읽음
        votes = []
        for ang in (45, -45, 30, -30):
            M = cv2.getRotationMatrix2D((w / 2, h / 2), ang, 1); r = cv2.warpAffine(card, M, (w, h), borderValue=(0, 0, 0))
            cc = r[h // 2 - 70:h // 2 + 70, w // 2 - 50:w // 2 + 50]
            j = "".join(t.strip() for t in ocr.readtext(cc, allowlist="A0123456789JQK", detail=0))
            if "10" in j: votes.append(10); continue
            v = [RANK[ch] for ch in j if ch in RANK and ch not in ("1", "0")]
            if v: votes.append(v[-1])
        if not votes: return None
        best = max(set(votes), key=votes.count)   # 각도별 판독 다수결(+30° 에서 4 를 7 로 읽음)
        return best if votes.count(best) >= 2 else None
    for cc in (card[int(h * .2):int(h * .85), int(w * .1):int(w * .9)], card[0:int(h * .32), 0:int(w * .5)]):
        toks = [t.strip() for t in ocr.readtext(cc, allowlist="A0123456789JQK", detail=0)]
        j = "".join(toks)
        if "10" in j: return 10
        if j in ("0", "00", "O"): return 12   # Q 를 영문 OCR 이 0 으로 읽음(10 은 늘 «10»)
        vals = [RANK[t] for t in toks if t in RANK and t not in ("1", "0")]
        if vals: return vals[-1]
        if "0" in toks: return 12   # 기울어진 Q 는 «84»·«0» 으로 읽힘
    return None

def adj(a, b): return abs(a - b) == 1 or {a, b} == {1, 13}

DIG = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sg_digits.npz"))
def coins(img):   # 12/15 19:0x OCR 이 «77,141»을 7141 로 읽어(같은 숫자 연속이 합쳐짐) 1시간 가짜 저속 모드 → 글자 덩어리별 본 대조. 애매하면 None
    h = cv2.cvtColor(img[20:72, 120:330], cv2.COLOR_BGR2HSV); m = ((h[..., 1] < 60) & (h[..., 2] > 190)).astype(np.uint8)
    n, _, st, _ = cv2.connectedComponentsWithStats(m); t = ""
    for x, y, w, g in sorted(tuple(map(int, q[:4])) for q in st[1:] if 16 <= q[3] <= 30 and q[2] <= 24 and 14 <= q[1] <= 30):
        d = np.abs(DIG["T"] - np.append(cv2.resize(m[y:y + g, x:x + w] * 255, (12, 18)).astype(np.float32).ravel() / 255, w / g * 6)).sum(1)
        if d.min() > 45: return None
        t += str(DIG["L"][d.argmin()])
    return int(t) if t else None

def deck_left(img):   # 덱 자리(버린 카드 왼쪽) 파란 뒷면
    d = cv2.cvtColor(img[800:890, 900:1040], cv2.COLOR_BGR2HSV)
    return ((d[..., 0] > 95) & (d[..., 0] < 125) & (d[..., 1] > 100)).mean() > 0.3

def covers(img, c):   # 카드 위·아래·옆 40px 안 파란 뒷면 비율 → 이 카드를 치우면 열릴 덮인 카드가 있나
    x, y, w, h = c; H, W = img.shape[:2]
    r = cv2.cvtColor(img[max(0, y - 40):min(H, y + h + 40), max(0, x - 40):min(W, x + w + 40)], cv2.COLOR_BGR2HSV)
    return round(float(((r[..., 0] > 95) & (r[..., 0] < 125) & (r[..., 1] > 100) & (r[..., 2] > 120)).mean()), 2)

BAN = set(); HIST = []; BUY = [0]; COINBUY = True; WIN = [0]; LOWN = [0]; NOMV = [0]; CROP = [None]; HARV = [0]; PLAYS = [0]; ZERO = [0]; MOVES = [0]; SPUN = [os.path.getmtime(D + "/sg.spun") if os.path.exists(D + "/sg.spun") else 0]
LOW = D + "/sg.lowcoins"
FLOOR = D + "/sg.floor"   # 12/15 20:34 코디: 코인이 병목 → 이 값 위로 번 만큼만 판에 씀(수확·룰렛·승리 보상). 파일 없으면 제한 없음
def floor_():
    try: return int(open(FLOOR).read())
    except (OSError, ValueError): return 0
COST = [1500]; LOSSN = [0]
def coin_ok(c):   # 12/15 17:46 코디: 코인 40,000 밑이면 판 입장 중지(alt 가 5/25 로 고블린 위주), 60,000 회복하면 재도전
    if c is None: return not os.path.exists(LOW) and not floor_()   # 못 읽으면 그냥 플레이(12/15 19:14 코디), 예산 모드에선 다시 읽음
    if c - COST[0] < floor_(): return False
    LOWN[0] = LOWN[0] + 1 if c < 40000 else 0
    if c < 40000 and LOWN[0] < 3: return False   # 세 번 연속 낮게 읽혀야 저속 모드
    if c < 40000 and not os.path.exists(LOW): open(LOW, "w").write(str(c)); log(f"coins {c} < 40000 -> low-coin mode (no level entry)")
    if os.path.exists(LOW):
        if c >= 60000: os.remove(LOW); log(f"coins {c} >= 60000 -> low-coin mode off")
        else: return False
    return c >= 3000   # 12/15 16:1x 코디: 막히면 무료 실행 취소로 직전 갈림길에서 다른 수
def coin_icon(img, y0, y1, x0, x1):   # 가격 표시가 금화 아이콘(게임 코인)인지 — 보석·₩ 는 아님
    h = cv2.cvtColor(img[y0:y1, x0:x1], cv2.COLOR_BGR2HSV)
    return ((h[..., 0] > 15) & (h[..., 0] < 35) & (h[..., 1] > 150) & (h[..., 2] > 200)).mean() > 0.12

def left_on_board(img, tab):   # 남은 판 카드 = 앞면 + 파란 뒷면 덩어리
    b = cv2.cvtColor(img[150:700], cv2.COLOR_BGR2HSV)
    m = (((b[..., 0] > 95) & (b[..., 0] < 125) & (b[..., 1] > 100) & (b[..., 2] > 120)) * 255).astype(np.uint8)
    n, _, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8)))
    return len(tab) + sum(1 for i in range(1, n) if st[i][4] > 3000)

def white_area(img):
    b = cv2.cvtColor(img[150:700], cv2.COLOR_BGR2HSV); m = ((b[..., 1] < 45) & (b[..., 2] > 215)).astype(np.uint8)
    return int(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)).sum())

def undo_free(img):   # 실행 취소 버튼 오른쪽 위 파란 숫자 배지 = 무료 횟수 남음(코인 가격 표시면 배지 없음)
    h = cv2.cvtColor(img[775:825, 1365:1415], cv2.COLOR_BGR2HSV)
    return ((h[..., 0] > 95) & (h[..., 0] < 125) & (h[..., 1] > 120) & (h[..., 2] > 150)).mean() > 0.25

def plan(img, tr, wr):
    def chain(top, used, d):
        if d > 7: return 0
        return max([1 + chain(r, used | {i}, d + 1) for i, (c, r) in enumerate(tr) if i not in used and adj(r, top)] or [0])
    best = None
    for i, (c, r) in enumerate(tr):
        if not adj(r, wr) or (wr, c[0] // 40, c[1] // 40) in BAN: continue
        n = 1 + chain(r, {i}, 1); cov = covers(img, c)
        k = (n, cov > 0.08, cov, c[1])
        if best is None or k > best[0]: best = (k, (c, r, n, cov))
    alts = sum(1 for c, r in tr if adj(r, wr)) - 1 + (1 if deck_left(img) else 0)
    return None if best is None else best[1] + (alts,)

def board_step(img):
    cs = cards(img); H = img.shape[0]
    waste = [c for c in cs if c[1] > H * 0.62]
    tab = [c for c in cs if c[1] <= H * 0.62]
    if not waste:
        hw = cv2.cvtColor(img[751:937, 1083:1201], cv2.COLOR_BGR2HSV)   # 버린 카드 자리가 주황 WILD → 아무 앞면 카드나(아래 줄부터)
        if tab and ((hw[..., 0] > 8) & (hw[..., 0] < 25) & (hw[..., 1] > 150) & (hw[..., 2] > 180)).mean() > 0.4:
            tw = [(c, rank(img, c)) for c in tab]; sc = []   # 아무 카드나 낼 수 있으니 그다음 연쇄가 가장 긴 카드
            for c, r in tw:
                b = plan(img, [q for q in tw if q[0] != c and q[1] is not None], r) if r is not None else None
                sc.append(((b[2] if b else 0, covers(img, c), c[1]), c))
            for _, c in sorted(sc, key=lambda q: q[0], reverse=True):
                if tap(c[0] + c[2] / 2, c[1] + c[3] / 2, "play on WILD", prog=True): PLAYS[0] += 1; HIST.append(None); return "play"
        return None
    wst = max(waste, key=lambda c: c[0]); wr = rank(img, wst)
    if wr is None: return "waste unread"
    hy = cv2.cvtColor(img[150:700], cv2.COLOR_BGR2HSV)   # 12/15 13:4x 레벨 8 «쥐» 장애물: 노란 치즈 카드를 눌러야 쥐가 막은 카드가 풀림 — 흰 카드만 보던 봇이 8시간 레벨 8 패배 반복
    ym = cv2.morphologyEx((((hy[..., 0] > 18) & (hy[..., 0] < 35) & (hy[..., 1] > 120) & (hy[..., 2] > 180)) * 255).astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    n_, _, st_, _ = cv2.connectedComponentsWithStats(ym)
    for i in range(1, n_):
        x_, y_, w_, h_, a_ = st_[i]
        if 100 <= w_ <= 220 and 150 <= h_ <= 240 and a_ > 0.5 * w_ * h_:   # 다 드러난 치즈 카드(가려지면 폭 70 안팎)
            cy0 = 150 + y_
            if any(c[0] < x_ + w_ - 5 and x_ + 5 < c[0] + c[2] and c[1] < cy0 + h_ + 12 and cy0 - 12 < c[1] + c[3] for c in tab): continue   # 12/15 16:4x 앞면 카드(9)에 덮인 치즈 카드를 6분 헛탭 → 덮였으면 건너뜀
            if tap(x_ + w_ / 2, cy0 + h_ / 2, "cheese card", prog=True): return "play"
    tr = [(c, rank(img, c)) for c in tab]; tr = [(c, r) for c, r in tr if r is not None]
    for _ in range(4):   # 쿨다운·반복으로 막힌 수는 빼고 다음 수(12/15 18:33 못 내는 카드 하나에 5분 정지)
        best = plan(img, tr, wr)
        if best is None: break
        c, r, n, cov, alts = best
        if tap(c[0] + c[2] / 2, c[1] + c[3] / 2, f"play {r} on {wr} {'tilt ' if c[2] > 135 else ''}(chain {n}, opens {cov})", prog=True):
            PLAYS[0] += 1; HIST.append((wr, c[0] // 40, c[1] // 40) if alts > 0 else None); return "play"
        RCACHE.clear(); tr = [q for q in tr if q[0] != c]
    # 12/15 16:0x 코디(승률): 보이는 카드로 가장 긴 연쇄 + 덮인 카드 여는 수 우선
    hs = cv2.cvtColor(img[730:840, 126:376], cv2.COLOR_BGR2HSV)   # 덱 소진: 왼쪽 아래 빨간 «게임 종료»(덱 자리는 «+5» 구매 카드라 누르지 않음)
    if (((hs[..., 0] < 8) | (hs[..., 0] > 170)) & (hs[..., 1] > 150) & (hs[..., 2] > 150)).mean() > 0.3:
        hb = cv2.cvtColor(img[705:770, 950:1010], cv2.COLOR_BGR2HSV)   # 12/15 16:4x 덱 소진 자리 «+5» 카드에 파란 숫자 배지 = 무료 보유분 → 17판 내내 이걸 두고 게임 종료(K 2장 남기고 패배)
        if ((hb[..., 0] > 95) & (hb[..., 0] < 125) & (hb[..., 1] > 120) & (hb[..., 2] > 150)).mean() > 0.35:
            HIST.append(None); tap(920, 830, f"free +5 cards (waste {wr})", prog=True); return "plus5"
        fw = cv2.cvtColor(img[705:760, 1685:1735], cv2.COLOR_BGR2HSV)   # 12/15 19:5x 오른쪽 아래 WILD 에 파란 숫자 배지 = 보너스 통에서 받은 무료분
        if tab and ((fw[..., 0] > 95) & (fw[..., 0] < 125) & (fw[..., 1] > 120) & (fw[..., 2] > 150)).mean() > 0.3 and tap(1656, 830, f"free WILD (waste {wr})", prog=True):
            HIST.append(None); return "freewild"
        k = next((i for i in range(1, min(len(HIST), 3) + 1) if HIST[-i] is not None), 0)   # 최근 3수 안 마지막 갈림길(다른 카드·덱 뽑기 가능했던 수)
        nl = left_on_board(img, tab); c_ = None
        ok_buy = COINBUY and nl <= 2 and BUY[0] < 1   # 12/15 17:46 코디: 레벨 10 에서 중지했다가 19:14 재허용: 남은 카드 ≤2·한 판 1회·보유 40,000 초과·금화 가격일 때만
        if nl <= 2: cv2.imwrite(D + "/sg_lose.png", img)
        one = nl == 1 and len(tab) == 1 and white_area(img) < 1.25 * 117 * 186   # 뒤에 겹친 카드도 없는 진짜 마지막 1장
        if ok_buy and not os.path.exists(D + "/sg.nobuy"):   # 남은 1장 = WILD 500(확정 승리), 2장 = +5 500 (12/15 19:34 코디 승인)
            why, bx, by, ic, px = ("WILD", 1656, 830, (915, 965, 1590, 1640), (1632, 1725)) if one else ("+5", 920, 830, (915, 965, 870, 920), (905, 990))
            c_ = coins(img)
            pr = price(img, *px) if coin_icon(img, *ic) else None
            if pr is not None and 0 < pr <= (1000 if one else 500) and buys_today() < 10 and c_ is not None and c_ > 40000 and tap(bx, by, f"buy {why} with coins (left {nl}, price {pr}, coins {c_})", prog=True):
                buys_today(1)
                BUY[0] += 1; HIST.append(None); tg = time.strftime("%m%d_%H%M%S"); cv2.imwrite(f"{D}/sg_buy_{tg}_a.jpg", cv2.resize(img, (925, 483))); c2 = None
                for _ in range(4):
                    time.sleep(1.2); w_ = frame(); c2 = None if w_ is None else coins(w_)
                    if c2 is not None and c2 != c_: break
                if w_ is not None: cv2.imwrite(f"{D}/sg_buy_{tg}_b.jpg", cv2.resize(w_, (925, 483)))
                log(f"bought {why}: coins {c_} -> {c2}")
                if c2 is None or c_ - c2 != pr: open(D + "/sg.nobuy", "w").write(f"{c_}->{c2}"); log("buy mismatch -> coin buy OFF (sg.nobuy)")
                return "buy"
        paid_undo = bool(False and ok_buy and k == 1 and not undo_free(img) and coin_icon(img, 915, 965, 1280, 1320) and (c_ or coins(img) or 0) > 40000)
        if paid_undo: BUY[0] += 1; log(f"buy undo with coins (left {nl}, buy {BUY[0]})")
        if k and (undo_free(img) or paid_undo):   # 그 갈림길까지 실행 취소 k 번(무료, 또는 조건부 코인), 그 수는 금지하고 다른 수
            b = HIST[-k]; BAN.add(b); del HIST[-k:]
            for _ in range(k): sh("input tap %d %d" % (GX + 1330, GY + 865)); time.sleep(1.2)
            log(f"undo (free) x{k}, ban {b}"); PROG[0] = time.time(); return "undo"
        if tap(250, 785, f"end game (deck empty, waste {wr})", prog=True):
            if PLAYS[0] + MOVES[0] == 0: return "end"   # 같은 판의 종료 버튼 중복 탭은 패배로 안 셈(12/15 20:03 한 판을 2패로 세 sg.hold)
            log(f"lose (left {nl}, plays {PLAYS[0]})"); LOSSN[0] += 1; ZERO[0] = 0 if PLAYS[0] else ZERO[0] + 1 if MOVES[0] > 3 else ZERO[0]; PLAYS[0] = MOVES[0] = 0; BAN.clear(); HIST.clear(); BUY[0] = 0
            if LOSSN[0] >= 5 and floor_():   # 같은 레벨 5패 → 지금 코인에서 5,000(수확 2~3번 또는 룰렛) 더 벌 때까지 쉼
                cn = coins(img)
                if cn: open(FLOOR, "w").write(str(max(floor_(), cn + 5000 - COST[0]))); log(f"5 losses on this level -> floor {floor_()}"); LOSSN[0] = 0
            if ZERO[0] >= 2: cv2.imwrite(D + "/sg_stall.jpg", cv2.resize(img, (925, 483))); hold("2 games with 0 plays"); ZERO[0] = 0
        return "end"
    dx, dy = wst[0] - 170 + wst[2] // 2, wst[1] + wst[3] // 2   # 덱 = 버린 카드 왼쪽
    d = cv2.cvtColor(img[max(0, dy - 40):dy + 40, max(0, dx - 40):dx + 40], cv2.COLOR_BGR2HSV)
    if ((d[..., 0] > 95) & (d[..., 0] < 125) & (d[..., 1] > 100)).mean() > 0.3:
        rv = D + "/sgrev"; os.makedirs(rv, exist_ok=True); cv2.imwrite(f"{rv}/{time.strftime('%m%d_%H%M%S')}_w{wr}_{'-'.join(str(r) for _, r in tr) or 'none'}.jpg", cv2.resize(img, (925, 483)))   # 놓친 수 검토용(뽑기 직전 화면 + 읽은 카드)
        ol = sorted(os.listdir(rv)); [os.remove(f"{rv}/{q}") for q in ol[:-600]]
        HIST.append(None); MOVES[0] += 1; tap(dx, dy, f"draw (waste {wr})", prog=True); return "draw"
    NOMV[0] += 1   # 12/15 19:16 연속 보상 «WILD»(주황)가 덱 맨 위에 올라와 파란 뒷면만 찾던 봇이 8분 정지 → 종료 버튼이 없으면 덱 맨 위를 누름
    if NOMV[0] >= 2 and tap(dx, dy, f"draw deck top (not blue, waste {wr})", prog=False): NOMV[0] = 0; HIST.append(None); return "draw"
    return "no move, deck empty?"

def buys_today(add=0):
    f = f"{D}/sg.buys_{time.strftime('%m%d')}"; n = int(open(f).read()) if os.path.exists(f) else 0
    if add: open(f, "w").write(str(n + add))
    return n + add

ACCT = []
def acct(c):   # 판 입장마다 코인 증감 기록, 1시간에 1만 넘게 줄면 정지(12/15 19:51 코디)
    if c is None: return
    if ACCT: log(f"game coins {ACCT[-1][1]} -> {c} ({c - ACCT[-1][1]:+d}), buys today {buys_today()}")
    ACCT.append((time.time(), c)); ACCT[:] = [q for q in ACCT if time.time() - q[0] <= 3600]
    if max(q[1] for q in ACCT) - c > 10000: hold(f"coins -{max(q[1] for q in ACCT) - c} in 1h")

def hold(why): open(D + "/sg.hold", "w").write(why); log(f"STALL {why} -> sg.hold")   # alt.sh 도 이 파일이 있으면 고블린만. 풀려면 파일 삭제

def quit_popup(img):   # 왼쪽 빨간 «나가기» + 오른쪽 초록 버튼
    a = cv2.cvtColor(img[740:795, 480:600], cv2.COLOR_BGR2HSV); b = cv2.cvtColor(img[740:795, 1020:1060], cv2.COLOR_BGR2HSV)
    return (((a[..., 0] < 8) | (a[..., 0] > 170)) & (a[..., 1] > 150)).mean() > 0.6 and ((b[..., 0] > 40) & (b[..., 0] < 80) & (b[..., 1] > 120)).mean() > 0.4

def price(img, x0, x1):   # 버튼 아래 코인 가격 숫자
    t = "".join(ocr.readtext(cv2.resize(img[915:962, x0:x1], None, fx=2, fy=2), allowlist="0123456789,", detail=0)).replace(",", "")
    return int(t) if t.isdigit() else None

GOT = [0]; HTRY = [0]; CLN = [0]; BORN = time.time()
def harvest(img):   # 지도 오른쪽 아래 파란 «수확»: 1시간마다 무료 코인(12/15 20:38 실측 +2,100). 그동안 봇은 할인 창이 열리는 순간에 눌러 한 번도 못 받음 → 코인이 실제로 늘었는지 확인
    h = cv2.cvtColor(img[890:930, 1495:1620], cv2.COLOR_BGR2HSV)   # 글자 칸: 받을 수 있으면 파랑, 대기 중이면 갈색 시계
    if ((h[..., 0] > 95) & (h[..., 0] < 125) & (h[..., 1] > 120)).mean() < 0.4: return False
    if time.time() - HARV[0] < 6: return not GOT[0] and HTRY[0] < 6   # 12/16 03:08 할인 창에 막힌 뒤 바로 새 판을 열던 것 → 받을 때까지(6번) 새 판 안 열고 기다림
    HTRY[0] += 1
    c0 = coins(img); HARV[0] = time.time()
    if not tap(1556, 850, f"harvest (coins {c0})", prog=True): return False
    best = c0 or 0; same = 0
    for _ in range(8):   # 코인이 올라가는 중간값이 아니라 멈춘 값을 기록
        time.sleep(1.2); w = frame(); c1 = None if w is None else coins(w)
        if not (c0 and c1 and c1 > c0): continue
        same = same + 1 if c1 == best else 0; best = c1
        if same: break
    if c0 and best > c0: GOT[0] = 1; log(f"harvest got +{best - c0} ({c0} -> {best})")
    else: log("harvest: coins not up yet, retry")
    return True

def is_map(img):
    h = cv2.cvtColor(img[790:920, 1680:1800], cv2.COLOR_BGR2HSV)
    return ((h[..., 0] > 40) & (h[..., 0] < 80) & (h[..., 1] > 150) & (h[..., 2] > 120)).mean() > 0.4

IDLE = [0]
def screen_step(img):
    res = ocr.readtext(cv2.resize(img, None, fx=0.5, fy=0.5))
    texts = [(t, b) for b, t, c in res if c > 0.3]
    allt = " ".join(t for t, _ in texts); CURT[0] = " ".join(t for _, t, _ in res)
    if ("했어요" in allt or "레벨 완료" in allt) and time.time() - WIN[0] > 30: WIN[0] = time.time(); BAN.clear(); HIST.clear(); BUY[0] = 0; PLAYS[0] = ZERO[0] = 0; log(f"win (level done, coins {coins(img)})")
    m_ = re.search(r"[Cc]rop\s?(\d)(?!\d)", allt)
    if m_ and m_.group(1) != CROP[0]: CROP[0] = m_.group(1); log(f"map crop {m_.group(1)} | {allt[:80]}")
    if any(k in allt for k in ("포기하", "잃게", "나가기", "계속 플레이")) or ("Cost" in allt and "비용" not in allt) or quit_popup(img):   # 12/15 19:39~19:44 «포기하지 마세요 → 계속 플레이(+5, 코인 1,000)»를 «플레이»로 알고 8번 구매 → 항상 «나가기»(이어하기 금지)
        if tap(670, 766, "quit game (no paid continue)", prog=False): return "quit"
        return "quit popup"
    if "WHEEL" in allt or "LUCKY" in allt or "SPIN" in allt or "SPI" in allt.split():   # 12/15 20:13 무료 룰렛 직후 같은 자리에 유료 «SUPER LUCKY WHEEL ₩2,900» SPIN 이 뜸
        low = cv2.cvtColor(img[805:855, 1260:1530], cv2.COLOR_BGR2HSV); priced = ((low[..., 0] > 15) & (low[..., 0] < 40) & (low[..., 1] > 120) & (low[..., 2] > 180)).mean() > 0.04   # SPIN 아래 노란 가격 글자
        if "SUPER" in allt or "For" in allt or "₩" in allt or PAYRE.search(allt) or priced or SPUN[0]:   # 유료이거나 이미 한 번 돌렸으면 절대 SPIN 안 누르고 X 만
            return "wheel closed" if tap(1614, 474, "close paid wheel (X)", prog=False) else "unknown: wheel (no tap)"
        sp = [b for t, b in texts if t.strip() == "SPIN"]
        if sp and "LUCKY" in allt and "WHEEL" in allt:
            SPUN[0] = time.time(); open(D + "/sg.spun", "w").close(); tap(sum(q[0] for q in sp[0]) / 2, sum(q[1] for q in sp[0]) / 2, "spin free wheel (once)", prog=True); time.sleep(8); return "spin"
        return "unknown: wheel (no tap)"
    if SPUN[0] and time.time() - SPUN[0] > 3600: SPUN[0] = 0
    if any(k in allt for k in PAYW) or PAYRE.search(allt):   # 결제·가격 화면만 BACK(12/15 07:56 지도 말풍선 «친구와 함께 플레이»에 BACK → 게임 종료 확인 창 루프)
        if time.time() - BK[0] > 20: BK[0] = time.time(); sh("input keyevent KEYCODE_BACK"); log("PAY/offer -> BACK:", allt[:60])
        return "NEVER words: " + allt[:80]
    if "TRAIL" in allt and tap(1514, 206, "close trail (X)", prog=True): return "trail closed"
    mc = re.search(r"비용\D{0,4}(\d)[,.]?(\d{3})", allt)
    if mc: COST[0] = int(mc.group(1) + mc.group(2))
    if is_map(img):
        if harvest(img): return "harvest"
        c = coins(img)
        if coin_ok(c): return "map next level" if tap(1736, 856, "map next level", prog=True) else "unknown: map wait"
        PROG[0] = time.time()   # 예산 대기는 정체가 아님
        if time.time() - IDLE[0] > 300: IDLE[0] = time.time(); log(f"idle on map: coins {c}, cost {COST[0]}, floor {floor_()}")
        time.sleep(5); return "idle"
    if any(k in allt for k in NEVER):   # 친구·로그인·광고 등: 글자 버튼은 안 누르고 지도 «다음 레벨» 화살표만 허용
        h = cv2.cvtColor(img[790:920, 1680:1800], cv2.COLOR_BGR2HSV)
        if ((h[..., 0] > 40) & (h[..., 0] < 80) & (h[..., 1] > 150) & (h[..., 2] > 80)).mean() > 0.4 and harvest(img): return "harvest"
        if ((h[..., 0] > 40) & (h[..., 0] < 80) & (h[..., 1] > 150) & (h[..., 2] > 80)).mean() > 0.4 and tap(1736, 856, "map next level (NEVER text present)", prog=True): return "map next level"
        return "NEVER words: " + allt[:80]
    if "실행 취소" in allt or "취소하세요" in allt:   # «놓친 카드 — 여기를 탭하여 실행 취소» 튜토리얼은 실행 취소 전엔 판을 막음(무료 횟수 먼저, 다음은 게임 코인)
        if tap(1320, 850, "undo hint", prog=True): return "undo hint"
    if "계속 진행" in allt or "계속진행" in allt or "주목하세요" in allt:   # 12/15 14:5x «주목하세요! … 눌러서 계속 진행» 튜토리얼 7분 정지 → 가운데 빈 곳 탭(결제·가격 화면은 위에서 이미 BACK)
        if tap(924, 600, "tap to continue", prog=True): return "tap to continue"
    if "축하합" in allt and time.time() - WIN[0] > 120: WIN[0] = time.time(); log("win (level clear)")   # 12/15 17:46 코디: 승/패 판정 보강
    if "평가" in allt or "즐기고 계신가요" in allt:   # 12/15 17:00 레벨 클리어 뒤 «솔리테어를 즐기고 계신가요? 평가해 주세요» 별점 창 3분 정지 → 평가 안 하고 X
        if tap(1424, 200, "close rating popup (X)", prog=True): return "rating closed"
    if "어떤 카드든" in allt:   # 튜토리얼: 오른쪽 아래 WILD 부스터(무료 1회) 누르기
        if tap(1660, 830, "wild booster hint", prog=True): return "wild hint"
    if "새 카드" in allt or "카드를 받" in allt:   # 튜토리얼 «탭하여 새 카드를 받으세요»(어두운 덮개라 판 인식 안 됨) → 덱 기본 자리
        if tap(972, 844, "draw hint", prog=True): return "draw hint"
    for t, b in texts:
        cx = sum(p[0] for p in b) / 4 * 2; cy = sum(p[1] for p in b) / 4 * 2
        if t.strip() in ("플레이", "다시 시도", "다시시도", "튜토리얼 플레이") and abs(cx - 925) < 60:   # 입장·재도전 창의 가운데 버튼만(이어하기 창은 맨 앞에서 나가기)   # «튜토리얼 플레이»(무료)도   # «레벨 패배 → 다시 시도»도 판 입장(코인 확인)
            c = coins(img)
            if not GOT[0] and CLN[0] < 2 and time.time() - BORN < 150: CLN[0] += 1; tap(*((1366, 114) if "시도" in t else (1328, 84)), "close entry (harvest first)", prog=True); return "closed entry"   # 이번 차례 수확 전이면 판 창을 닫고 지도로
            if not coin_ok(c):
                if c is not None and floor_(): tap(*((1366, 114) if "시도" in t else (1328, 84)), "close entry (budget)", prog=True); return "closed entry"
                return f"play skipped (coins {c})"
            if tap(cx, cy, "play(level)", prog=True): t.strip() == "플레이" and acct(c); return "play"
        if any(k in t and (len(t.strip()) <= len(k) + 2 or t.strip().endswith(k)) for k in GO):   # «눕러서 수집»(OCR 오독)처럼 버튼 단어로 끝나면 인정   # 버튼 글자만(«…시작하세요» 같은 안내문 제외)
            if tap(cx, cy, f"go {t}", prog=True):
                if t.strip().endswith("수집") and time.time() - WIN[0] > 30: WIN[0] = time.time(); BAN.clear(); HIST.clear(); BUY[0] = 0; PLAYS[0] = ZERO[0] = 0; LOSSN[0] = 0; log("win (level done)")
                return "go " + t
    if len(allt) > 15 and re.search(r"[가-힣]{2,}요", allt):   # 12/15 04:3x 코디: 튜토리얼 안내문 덮개 → 위쪽 빈 풀밭 1회 탭으로 닫기(같은 자리 3회 무변화면 REPEAT→STALL)
        sp = cv2.cvtColor(img, cv2.COLOR_BGR2HSV); dark = np.median(sp[..., 2]) < 70   # 12/16 02:43 «카드 슬라이서를 만나보세요» 안내: 빈 곳 탭이 안 먹고 밝은 «무료» 칸을 눌러야 넘어감 → 어두운 화면에서 색 있는 밝은 덩어리 하나
        if dark and re.search("시도|만나|눌러|사용해", allt):
            m = cv2.morphologyEx(((sp[..., 2] > 170) & (sp[..., 1] > 90)).astype(np.uint8) * 255, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8)); n, _, st, _ = cv2.connectedComponentsWithStats(m)
            c_ = sorted([tuple(st[k]) for k in range(1, n) if 90 <= st[k][2] <= 260 and 90 <= st[k][3] <= 260], key=lambda q: -q[4])
            if c_ and tap(c_[0][0] + c_[0][2] * .45, c_[0][1] + c_[0][3] * .45, "tutorial highlight", prog=True): return "tutorial"
        if tap(900, 110, "close hint overlay (tap empty)", prog=False): return "hint closed"
    g = cv2.cvtColor(img[780:850, 700:1150], cv2.COLOR_BGR2HSV)   # 12/15 05:1x 레벨 팝업 초록 «플레이» 글자를 OCR 이 놓쳐 10분 STALL → 팝업 아래 초록 버튼 띠(오퍼 창 가격 버튼 y≈740 보다 아래)만, 코인 3,000 이상
    wz = cv2.cvtColor(img[751:937, 1083:1201], cv2.COLOR_BGR2HSV)   # 판이 떠 있으면(덱 파란 뒷면·버린 자리 주황 WILD) 풀밭 초록을 버튼으로 보지 않음
    if deck_left(img) or ((wz[..., 0] > 8) & (wz[..., 0] < 25) & (wz[..., 1] > 150) & (wz[..., 2] > 180)).mean() > 0.4: return "unknown: board visible " + allt[:60]
    if ((g[..., 0] > 35) & (g[..., 0] < 85) & (g[..., 1] > 120) & (g[..., 2] > 120)).mean() > 0.45:
        c = coins(img)
        if coin_ok(c) and tap(924, 815, f"green popup button (coins {c})", prog=True): return "play(green)"
    h = cv2.cvtColor(img[790:920, 1680:1800], cv2.COLOR_BGR2HSV)   # 지도: 오른쪽 아래 초록 «다음 레벨» 화살표(입장 비용은 다음 팝업의 «플레이»에서 코인 확인)
    if ((h[..., 0] > 40) & (h[..., 0] < 80) & (h[..., 1] > 150) & (h[..., 2] > 80)).mean() > 0.4:
        if harvest(img): return "harvest"
        if tap(1736, 856, "map next level", prog=True): return "map next level"
    return "unknown: " + allt[:80]

def main():
    t_end = time.time() + mins * 60; last_unk = 0
    log("start", X0, Y0, X1, Y1, mins)
    while time.time() < t_end:
        if os.path.exists(PAUSE) or os.path.exists(D + "/sg.hold"): easyocr.easyocr.torch.cuda.empty_cache(); time.sleep(3); PROG[0] = time.time(); continue
        fo = sh("dumpsys window | grep -m1 mCurrentFocus")
        if "com.android.vending" in fo:   # 플레이 결제·스토어가 앞: 우리 탭 직후면 뒤로 1회 + 정지 + 경보, 아니면 사용자가 연 것이라 손대지 않음
            if time.time() - LASTTAP[0] < 30: sh("input keyevent KEYCODE_BACK"); open(PAUSE, "w").close(); hold("Play 결제 창이 앞에 뜸 -> 뒤로 1회")
            time.sleep(5); continue
        if "device" not in subprocess.run(["adb", "get-state"], capture_output=True, timeout=20).stdout.decode():   # 12/15 15:29 adb 끊김(빈 출력)을 dozing 으로 오판해 4분 정지 → 끊김이면 재연결만
            log("adb lost -> reconnect"); subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", os.path.join(os.path.dirname(os.path.abspath(__file__)), "find-adb-port.ps1")], capture_output=True, timeout=120)
            time.sleep(5); continue
        if not focused():   # 12/15 02:1x Chrome 창이 앞을 덮어 16분 멈춤 → 60초 넘게 포커스가 없으면 자기 창 윗막대 왼쪽 탭
            if time.time() - FOC[0] > 60:
                FOC[0] = time.time()
                if "Awake" not in sh("dumpsys power | grep mWakefulness=") or "NotificationShade" in sh("dumpsys window | grep -m1 mCurrentFocus"):   # 12/15 02:4x 화면이 Dozing+잠금화면이라 포커스가 안 옴
                    sh("input keyevent KEYCODE_WAKEUP; sleep 1; wm dismiss-keyguard"); log("screen dozing/keyguard -> wakeup + dismiss-keyguard")
                sh(f"am start --windowingMode 5 -n {PKG}/com.playtika.unity.plugincomposition.CompositeActivity"); log("refocus via am start")
            time.sleep(5); continue
        FOC[0] = time.time()
        if time.time() - PROG[0] > 600:
            open(PAUSE, "w").close(); w = frame()
            if w is not None: cv2.imwrite(D + "/sg_stall.jpg", cv2.resize(w, (925, 483)))
            log("STALL no progress 10 min -> pause.sg"); continue
        if HONLY and GOT[0]: open(PAUSE, "w").close(); log("harvest only -> turn done"); continue
        img = frame()
        if img is None: time.sleep(1); continue
        CUR[0] = img; CURT[0] = None; r = board_step(img)
        if r in ("play", "draw", "end"): time.sleep(1.3); continue
        s = screen_step(img)
        if s.startswith("unknown") or s.startswith("NEVER") or s.startswith("play skipped"):
            if time.time() - last_unk > 60: last_unk = time.time(); log(s, "| board:", r); cv2.imwrite(D + "/sg_unknown.jpg", cv2.resize(img, (925, 483)))
            time.sleep(1.5)
        else:
            time.sleep(1.2)
    log("end")

if __name__ == "__main__": main()
