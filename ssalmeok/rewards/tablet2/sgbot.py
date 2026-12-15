"""Solitaire Grand Harvest(net.supertreat.solitaire) 트라이픽스 봇 — 태블릿2 떠 있는 가로 창(1050,320-2900,1360).
판: 앞면 카드(흰 카드) 숫자를 OCR 로 읽어 버린 카드와 ±1(K-A 이어짐)이면 놓고, 없으면 덱을 넘긴다.
판 밖: 흔한 화면 글자(눌러서 수집·계속·받기·플레이 …)만 누르고, 금지어(구매·₩·광고·결제·로그인 …)가 보이면 누르지 않는다.
판 입장(플레이 비용)은 코인 3,000 이상일 때만. 같은 탭 3회 화면 무변화 → 그 규칙 2분 쉼, 10분 진행 없음 → pause.sg + STALL.
usage: t2.sh python ssalmeok/rewards/tablet2/sgbot.py <분> [x0 y0 x1 y1]"""
import os, sys, re, time, subprocess, cv2, numpy as np, easyocr
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "freecash", "scripts"))
from livegrab import grab
import payguard
D = "D:/Temp/freecash-work/t2"; LIVE = D + "/live"; PAUSE = D + "/pause.sg"
mins = float(sys.argv[1]) if len(sys.argv) > 1 else 30
X0, Y0, X1, Y1 = (int(v) for v in sys.argv[2:6]) if len(sys.argv) > 5 else (1050, 320, 2900, 1360)
GX, GY = X0, Y0 + 74
PKG = "net.supertreat.solitaire"
RANK = {"A": 1, "J": 11, "Q": 12, "K": 13, **{str(i): i for i in range(2, 11)}}
NEVER = ("구매", "₩", "KRW", "원", "광고", "설치", "결제", "보석", "로그인", "Facebook", "페이스북", "친구", "구독", "무료 체험")
PAYW = ("구매", "₩", "KRW", "결제", "보석")
PAYRE = re.compile(r"[₩wW]\s*\d{1,3}[,.][\doO]{3}|OFFER|Offer|SALE|할인|패키지|\d+\s*%")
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
def tap(x, y, why, prog=False):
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
    sh(f"input tap {GX + int(x)} {GY + int(y)}"); log("tap", why, (int(x), int(y)))
    if prog: PROG[0] = time.time()
    return True

def cards(img):
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    m = ((hsv[..., 1] < 45) & (hsv[..., 2] > 215)).astype(np.uint8) * 255
    m[:150] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    n, _, st, _ = cv2.connectedComponentsWithStats(m)
    return [tuple(int(v) for v in st[i][:4]) for i in range(1, n) if 100 <= st[i, 2] <= 270 and 160 <= st[i, 3] <= 270 and st[i, 4] > 0.35 * st[i, 2] * st[i, 3]]   # 기울어진 10 은 0.39

RCACHE = {}
def rank(img, c):   # 12/15 02:5x 판 한 번 읽는 데 51초(CPU OCR, 기울어진 카드 4각도) → 자리+모양이 같은 카드는 캐시
    x, y, w, h = c
    sig = cv2.resize(cv2.cvtColor(img[y:y + h, x:x + w], cv2.COLOR_BGR2GRAY), (12, 16)).astype(int)
    k = (x // 8, y // 8)
    if k in RCACHE and abs(RCACHE[k][0] - sig).mean() < 6: return RCACHE[k][1]
    r = _rank(img, c)
    if len(RCACHE) > 200: RCACHE.clear()
    RCACHE[k] = (sig, r); return r

def _rank(img, c):
    x, y, w, h = c; card = img[y:y + h, x:x + w]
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

def coins(img):
    t = "".join(ocr.readtext(img[20:80, 120:320], allowlist="0123456789,", detail=0)).replace(",", "")
    return int(t) if t.isdigit() else None

def board_step(img):
    cs = cards(img); H = img.shape[0]
    waste = [c for c in cs if c[1] > H * 0.62]
    tab = [c for c in cs if c[1] <= H * 0.62]
    if not waste:
        hw = cv2.cvtColor(img[751:937, 1083:1201], cv2.COLOR_BGR2HSV)   # 버린 카드 자리가 주황 WILD → 아무 앞면 카드나(아래 줄부터)
        if tab and ((hw[..., 0] > 8) & (hw[..., 0] < 25) & (hw[..., 1] > 150) & (hw[..., 2] > 180)).mean() > 0.4:
            c = max(tab, key=lambda c: c[1]); tap(c[0] + c[2] / 2, c[1] + c[3] / 2, "play on WILD", prog=True); return "play"
        return None
    wst = max(waste, key=lambda c: c[0]); wr = rank(img, wst)
    if wr is None: return "waste unread"
    for c in sorted(tab, key=lambda c: -c[1]):   # 아래 줄(먼저 열린 카드)부터
        r = rank(img, c)
        if r is not None and adj(r, wr):
            tap(c[0] + c[2] / 2, c[1] + c[3] / 2, f"play {r} on {wr}", prog=True); return "play"
    hs = cv2.cvtColor(img[730:840, 126:376], cv2.COLOR_BGR2HSV)   # 덱 소진: 왼쪽 아래 빨간 «게임 종료»(덱 자리는 «+5» 구매 카드라 누르지 않음)
    if (((hs[..., 0] < 8) | (hs[..., 0] > 170)) & (hs[..., 1] > 150) & (hs[..., 2] > 150)).mean() > 0.3:
        tap(250, 785, f"end game (deck empty, waste {wr})", prog=True); return "end"
    dx, dy = wst[0] - 170 + wst[2] // 2, wst[1] + wst[3] // 2   # 덱 = 버린 카드 왼쪽
    d = cv2.cvtColor(img[max(0, dy - 40):dy + 40, max(0, dx - 40):dx + 40], cv2.COLOR_BGR2HSV)
    if ((d[..., 0] > 95) & (d[..., 0] < 125) & (d[..., 1] > 100)).mean() > 0.3:
        tap(dx, dy, f"draw (waste {wr})", prog=True); return "draw"
    return "no move, deck empty?"

def screen_step(img):
    res = ocr.readtext(cv2.resize(img, None, fx=0.5, fy=0.5))
    texts = [(t, b) for b, t, c in res if c > 0.3]
    allt = " ".join(t for t, _ in texts)
    if any(k in allt for k in PAYW) or PAYRE.search(allt):   # 결제·가격 화면만 BACK(12/15 07:56 지도 말풍선 «친구와 함께 플레이»에 BACK → 게임 종료 확인 창 루프)
        if time.time() - BK[0] > 20: BK[0] = time.time(); sh("input keyevent KEYCODE_BACK"); log("PAY/offer -> BACK:", allt[:60])
        return "NEVER words: " + allt[:80]
    if any(k in allt for k in NEVER):   # 친구·로그인·광고 등: 글자 버튼은 안 누르고 지도 «다음 레벨» 화살표만 허용
        h = cv2.cvtColor(img[790:920, 1680:1800], cv2.COLOR_BGR2HSV)
        if ((h[..., 0] > 40) & (h[..., 0] < 80) & (h[..., 1] > 150) & (h[..., 2] > 80)).mean() > 0.4 and tap(1736, 856, "map next level (NEVER text present)", prog=True): return "map next level"
        return "NEVER words: " + allt[:80]
    if "실행 취소" in allt or "취소하세요" in allt:   # «놓친 카드 — 여기를 탭하여 실행 취소» 튜토리얼은 실행 취소 전엔 판을 막음(무료 횟수 먼저, 다음은 게임 코인)
        if tap(1320, 850, "undo hint", prog=True): return "undo hint"
    if "어떤 카드든" in allt:   # 튜토리얼: 오른쪽 아래 WILD 부스터(무료 1회) 누르기
        if tap(1660, 830, "wild booster hint", prog=True): return "wild hint"
    if "새 카드" in allt or "카드를 받" in allt:   # 튜토리얼 «탭하여 새 카드를 받으세요»(어두운 덮개라 판 인식 안 됨) → 덱 기본 자리
        if tap(972, 844, "draw hint", prog=True): return "draw hint"
    for t, b in texts:
        cx = sum(p[0] for p in b) / 4 * 2; cy = sum(p[1] for p in b) / 4 * 2
        if t.strip() in ("플레이", "다시 시도", "다시시도") or t.strip().endswith("플레이"):   # «튜토리얼 플레이»(무료)도   # «레벨 패배 → 다시 시도»도 판 입장(코인 확인)
            c = coins(img)
            if c is None or c < 3000: return f"play skipped (coins {c})"
            if tap(cx, cy, "play(level)", prog=True): return "play"
        if any(k in t and (len(t.strip()) <= len(k) + 2 or t.strip().endswith(k)) for k in GO):   # «눕러서 수집»(OCR 오독)처럼 버튼 단어로 끝나면 인정   # 버튼 글자만(«…시작하세요» 같은 안내문 제외)
            if tap(cx, cy, f"go {t}", prog=True): return "go " + t
    if len(allt) > 15 and re.search(r"[가-힣]{2,}요", allt):   # 12/15 04:3x 코디: 튜토리얼 안내문 덮개 → 위쪽 빈 풀밭 1회 탭으로 닫기(같은 자리 3회 무변화면 REPEAT→STALL)
        if tap(900, 110, "close hint overlay (tap empty)", prog=False): return "hint closed"
    g = cv2.cvtColor(img[780:850, 700:1150], cv2.COLOR_BGR2HSV)   # 12/15 05:1x 레벨 팝업 초록 «플레이» 글자를 OCR 이 놓쳐 10분 STALL → 팝업 아래 초록 버튼 띠(오퍼 창 가격 버튼 y≈740 보다 아래)만, 코인 3,000 이상
    if ((g[..., 0] > 35) & (g[..., 0] < 85) & (g[..., 1] > 120) & (g[..., 2] > 120)).mean() > 0.45:
        c = coins(img)
        if c is not None and c >= 3000 and tap(924, 815, f"green popup button (coins {c})", prog=True): return "play(green)"
    h = cv2.cvtColor(img[790:920, 1680:1800], cv2.COLOR_BGR2HSV)   # 지도: 오른쪽 아래 초록 «다음 레벨» 화살표(입장 비용은 다음 팝업의 «플레이»에서 코인 확인)
    if ((h[..., 0] > 40) & (h[..., 0] < 80) & (h[..., 1] > 150) & (h[..., 2] > 80)).mean() > 0.4:
        if tap(1736, 856, "map next level", prog=True): return "map next level"
    return "unknown: " + allt[:80]

def main():
    t_end = time.time() + mins * 60; last_unk = 0
    log("start", X0, Y0, X1, Y1, mins)
    while time.time() < t_end:
        if os.path.exists(PAUSE): time.sleep(3); PROG[0] = time.time(); continue
        if payguard.vending_guard("sgbot", log): continue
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
        img = frame()
        if img is None: time.sleep(2); continue
        r = board_step(img)
        if r in ("play", "draw", "end"): time.sleep(1.3); continue
        s = screen_step(img)
        if s.startswith("unknown") or s.startswith("NEVER") or s.startswith("play skipped"):
            if time.time() - last_unk > 60: last_unk = time.time(); log(s, "| board:", r); cv2.imwrite(D + "/sg_unknown.jpg", cv2.resize(img, (925, 483)))
            time.sleep(4)
        else:
            time.sleep(2)
    log("end")

if __name__ == "__main__": main()
