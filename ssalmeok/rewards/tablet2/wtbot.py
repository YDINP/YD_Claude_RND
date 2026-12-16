import random
# wtbot.py <분> [x0 y0] — Wasteland Trade(com.rockbite.idlezombie) 떠 있는 창 850x1417 자동 업그레이드 (12/15 20:5x)
# 누르는 것: 금화 아이콘이 든 초록 버튼, 빨간 «위 화살표» 배지가 붙은 물건·메뉴, 상자, 튜토리얼 밝은 칸, 받기/확인류 글자, X.
# 안 누르는 것: 화면에 ₩·￦·KRW·구매·SUPER·OFFER 가 있으면 X/뒤로만. 금화 없는 초록 버튼(광고·무료 영상)은 안 누름. Play 앱이 앞이면(우리 탭 30초 안) 뒤로 1회 + wt.hold + STALL.
# 멈춤: D:/Temp/freecash-work/t2/pause.wt (alt 가 관리) / wt.hold (자동 정지, 지워야 풀림)
import os, sys, re, time, subprocess, cv2, numpy as np, winocr, tapcrop, wt_price_glyph
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "freecash", "scripts"))
from livegrab import grab
D = "D:/Temp/freecash-work/t2"; PKG = "com.rockbite.idlezombie"; ACT = PKG + "/com.rockbite.engine.AndroidLauncher"
X0, Y0 = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (1960, 211)
W, H = 850, 1417; TOP = 76
PAUSE, HOLD = D + "/pause.wt", D + "/wt.hold"
PAY = re.compile(r"[₩￦]|KRW|구매|결제|SUPER|OFFER|(?<![A-Za-z])[WwVv]{1,2}\s?[\diIlO]{1,3}[,.]\s?[\doOU]{3}|\d+\s?%\s?할인|\d[,，][\doOU]{3}")
GO = ("받기", "수집", "확인", "계속", "수령", "모두 받기", "좋아요", "시작", "이동", "여행", "출발", "다음", "동의", "Accept", "OK")
EZ = [None]
def easy(w):
    if EZ[0] is None: import easyocr; EZ[0] = easyocr.Reader(["ko", "en"], gpu=True, verbose=False)
    return " ".join(t for _, t, c in EZ[0].readtext(cv2.resize(w, None, fx=0.6, fy=0.6)) if c > 0.25)
class _Ocr:   # 12/16 00:5x Windows 내장 인식(codex winocr.py): CPU 100% 때도 0.2~0.5초, 그래픽 메모리 안 씀. 서버가 죽으면 다시 띄움
    rd = None
    def readtext(self, im, allowlist=None, detail=1):
        for k in (0, 1):
            try:
                self.rd = self.rd or winocr.Reader(); o = self.rd.readtext(im, scale=1.5 if max(im.shape[:2]) < 2000 else 1.0); break
            except Exception as e:
                print(time.strftime("%m/%d %H:%M:%S"), "winocr error", repr(e)[:80], flush=True); self.rd = None
                if k: raise
        o = [(b, "".join(c for c in t if not allowlist or c in allowlist), 1.0) for b, t, _ in o]
        return o if detail else [t for _, t, _ in o]
ocr = _Ocr()
LAST = [0]; BTN = {"xy": None, "t": 0, "img": None, "n": 0}; COOL = {}; HIS = {}; PROG = [time.time()]

def log(*a): print(time.strftime("%m/%d %H:%M:%S"), *a, flush=True)
def sh(c): return subprocess.run(["adb", "shell", c], capture_output=True, timeout=25).stdout.decode("utf-8", "replace")
def frame():
    im = grab(D + "/live"); return None if im is None else im[Y0:Y0 + H, X0:X0 + W].copy()
def th(i): return cv2.resize(cv2.cvtColor(i, cv2.COLOR_BGR2GRAY), (34, 56)).astype(int)
def read(i, f=1.0): return [(t, [int(sum(p[0] for p in b) / 4 / f), int(sum(p[1] for p in b) / 4 / f)]) for b, t, c in ocr.readtext(cv2.resize(i, None, fx=f, fy=f)) if c > 0.25]
def mask(i, lo, hi): return cv2.inRange(cv2.cvtColor(i, cv2.COLOR_BGR2HSV), np.array(lo), np.array(hi))
def blobs(m, k=5):
    n, _, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((k, k), np.uint8)))
    return [tuple(int(v) for v in st[j]) for j in range(1, n)]
def coin(i, x, y, w, h): return mask(i[y:y + h, x:x + w], (10, 130, 190), (30, 255, 255)).mean() / 255 > 0.015   # 금화 아이콘
def gem(i, x, y, w, h):   # 파란 보석 아이콘이 든 버튼(보석 소비) — 12/16 00:23 금고 30보석 버튼을 주황 배지 때문에 금화로 착각
    return w > 0 and h > 0 and mask(i[max(0, y):y + h, max(0, x):x + w], (98, 170, 150), (114, 255, 255)).mean() / 255 > 0.03
def greens(i):   # 금화가 든 초록 버튼만
    return sorted([(x, y, w, h) for x, y, w, h, a in blobs(mask(i, (42, 90, 150), (78, 255, 255)), 9) if 90 <= w <= 420 and 45 <= h <= 130 and a > 0.45 * w * h and TOP < y < 1130 and coin(i, x, y, w, h) and not gem(i, x, y, w, h)], key=lambda q: q[1])
def badges(i):   # 빨간 동그라미(안에 흰 화살표)
    m = cv2.bitwise_or(mask(i, (0, 150, 170), (6, 255, 255)), mask(i, (172, 150, 170), (180, 255, 255))); out = []
    for x, y, w, h, a in blobs(m, 3):
        if 24 <= w <= 48 and 24 <= h <= 48 and abs(w - h) <= 8 and 0.45 * w * h < a < 0.9 * w * h and y > 170 and mask(i[y:y + h, x:x + w], (0, 0, 200), (180, 70, 255)).mean() / 255 > 0.06: out.append((x + w // 2, y + h // 2))
    return out

CR = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "wt_crate.png"), np.uint8), cv2.IMREAD_COLOR)   # cv2.imread 는 한글 경로를 못 읽음
CR2 = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "wt_staff.png"), np.uint8), cv2.IMREAD_COLOR)
CR3 = [(CR2, 0.7)] + [(cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", f), np.uint8), cv2.IMREAD_COLOR), 0.74) for f in ("wt_staff2.png", "wt_staff3.png")]   # 뚜껑이 출렁여 모양 3가지(12/16 11:4x: 상자 0.77 이상, 다른 것 0.69 이하)
CC = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "wt_coin.png"), np.uint8), cv2.IMREAD_COLOR)
CX = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "wt_goldx.png"), np.uint8), cv2.IMREAD_COLOR)
def crates(i):   # 배달된 상자(나무+파란 테이프): 눌러야 설비·일꾼이 나옴
    r = cv2.matchTemplate(i[TOP:], CR, cv2.TM_CCOEFF_NORMED); out = []
    for _ in range(8):
        _, v, _, p = cv2.minMaxLoc(r)
        if v < (0.6 if norm(i) else 0.72): break
        y_ = TOP + p[1] + CR.shape[0] // 2; (y_ >= 390 or not norm(i)) and out.append((p[0] + CR.shape[1] // 2, y_)); r[max(0, p[1] - 60):p[1] + 60, max(0, p[0] - 50):p[0] + 50] = 0
    if norm(i):   # 주황 줄무늬 상자 = 목록에서 고용한 직원(깜박임). 12/16 04:50 4구역에서 6개를 5시간 못 열었음 → 열면 코인 속도 몇 배
        for t2, th2 in CR3:
            r = cv2.matchTemplate(i[TOP:], t2, cv2.TM_CCOEFF_NORMED)
            for _ in range(8):
                _, v, _, p = cv2.minMaxLoc(r)
                if v < th2: break
                x, y = p[0] + t2.shape[1] // 2, TOP + p[1] + t2.shape[0] // 2
                if 130 < x < 720 and 330 < y < 1230 and not any(abs(a - x) < 40 and abs(b_ - y - 20) < 50 for a, b_ in out): out.append((x, y + 20))
                r[max(0, p[1] - 40):p[1] + 40, max(0, p[0] - 40):p[0] + 40] = 0
    return out

SCR = {"t": 0, "k": 0, "until": 0}
def scroll(i, why=""):   # 설비가 화면 위·아래 밖에 있을 수 있음(4구역 «가스» 5시간 놓침) → 위 2번·아래 3번·위 1번 차례로 훑기
    if time.time() - SCR["t"] < (4 if time.time() < SCR["until"] else 25) or PS["on"] or not norm(i) or red_x(i): return False
    down = (1, 1, 0, 0, 0, 1)[SCR["k"] % 6]; a, b = (Y0 + 560, Y0 + 1120) if down else (Y0 + 1120, Y0 + 560)
    fo = sh("dumpsys window | grep -m1 mCurrentFocus")
    if PKG not in fo: return False
    sh(f"input swipe {X0 + 620} {a} {X0 + 620} {b} 500"); SCR["k"] += 1; SCR["t"] = time.time(); time.sleep(0.8); return True

def list_top():   # 수익 목록은 지난번(앞 구역) 스크롤 위치 그대로 열림 → 맨 위 값싼 항목을 못 봄(12/16 05:58: 14·453·566·1.13k·3.39k 등 8개를 1시간 못 삼). 열 때마다 맨 위로
    time.sleep(1); p = None
    for k in range(12):
        w = frame(); rx = red_x(w) if w is not None else None
        if not rx or rx[0] < 700 or rx[1] > 700 or PKG not in sh("dumpsys window | grep -m1 mCurrentFocus"): return
        c = w[rx[1] + 80:rx[1] + 540, 90:560]
        if p is not None and abs(c.astype(int) - p.astype(int)).mean() < 3: break
        p = c; sh(f"input swipe {X0 + 340} {Y0 + rx[1] + 130} {X0 + 340} {Y0 + rx[1] + 520} 300"); time.sleep(0.8)
    if k > 1: log("list scrolled to top", k)

PIL = {"t": 0, "n": 0, "log": 0}
def piles():   # 손님 탁자에 쌓인 동전(위에 흰 숫자): 눌러야 들어옴(12/16 05:22 실측 145 → +145, 193+60+66 → +320). 평소 화면에서만, 흰 말풍선(광고 주인공)·초록 버튼 근처는 제외
    if PS["on"] or time.time() - PIL["t"] < 10: return
    i = frame()
    if i is None or not norm(i) or red_x(i): return
    r = cv2.matchTemplate(i[330:1150], CC, cv2.TM_CCOEFF_NORMED); out = []; PIL["t"] = time.time()
    for _ in range(24):
        _, v, _, p = cv2.minMaxLoc(r)
        if v < 0.64: break
        x, y = p[0] + 15, 345 + p[1]; r[max(0, p[1] - 18):p[1] + 18, max(0, p[0] - 18):p[0] + 18] = 0
        if not 135 < x < 735: continue
        a = i[y - 28:y + 28, x - 28:x + 28]
        if mask(i[y - 46:y - 22, x - 22:x + 22], (0, 0, 215), (180, 110, 255)).mean() / 255 >= 0.25 and mask(a, (0, 0, 200), (180, 50, 255)).mean() / 255 < 0.1 and mask(a, (42, 80, 130), (80, 255, 255)).mean() / 255 < 0.1: out.append((x, y))
    w = frame()
    if w is None or not norm(w) or red_x(w) or abs(th(w) - th(i)).mean() > 10: return
    out = [q for q in out if not ad_blue(w, *q)]
    if not out or PAY.search(" ".join(t for t, _ in read(i))) or PKG not in sh("dumpsys window | grep -m1 mCurrentFocus"): return
    sh("; ".join(f"input tap {X0 + x} {Y0 + y}" for x, y in out[:6])); LAST[0] = time.time(); PIL["n"] += len(out[:6])
    if time.time() - PIL["log"] > 60: PIL["log"] = time.time(); log("collect coin piles", out[:6], "total", PIL["n"])

BRIGHT = False   # «밝은 칸» 탭(코디 12/16 07:2x: 끔). 켜더라도 화살표 안내 직후 + X 없는 화면 + 10분 안 가격 없음일 때만
PS = {"on": False, "t": 0}   # 닫기만 상태: 가격이 보인 순간 켜짐 → 평소 화면(핀 보임) + 가격 없음을 새로 읽어 확인할 때까지 X·뒤로 외 탭·스와이프 금지
CLOSERS = ("close offer", "close popup", "close full", "close vault", "close daily", "close loot", "close bag")
def price_seen(w, what):
    if not PS["on"]: log("CLOSE-ONLY on:", what)
    PS.update(on=True, t=time.time()); SAFE.clear(); BAD.append((th(w), time.time()))
def gold_x(i):
    _, v, _, p = cv2.minMaxLoc(cv2.matchTemplate(i[230:800, 560:], CX, cv2.TM_CCOEFF_NORMED))
    return (560 + p[0] + 30, 230 + p[1] + 31) if v > 0.9 else None
def close_only(i):
    if norm(i) and not red_x(i) and not gold_x(i) and not PAY.search(" ".join(t for t, _ in read(i))): PS["on"] = False; log("CLOSE-ONLY off (normal screen, no price)"); return "idle released", 0.5
    for p, why in ((gold_x(i), "close offer (gold X)"), (red_x(i), "close popup (red X)")):
        if p and tap(p[0], p[1], why, i, pay=False, prog=False): return "x", 2
    p = find_x(i)
    if p and tap(*p[0], "close offer (X)", i, pay=False, prog=False): return "x", 2
    if not norm(i) and time.time() - PS.get("back", 0) > 15: PS["back"] = time.time(); sh("input keyevent KEYCODE_BACK"); log("close-only -> BACK"); return "offer back", 3
    return "idle close-only", 2

SAFE = []; BAD = []   # BAD: 가격이 한 번이라도 보인 화면(10분) → 다음에 못 읽어도 안 누름(12/16 07:13 ₩2,900 창을 한 번 못 읽어 90초 «안전»으로 기억, 그림 부분을 24번 누름. 구매 버튼은 안 닿음)
LISTNAME = re.compile(r"1\s?\+\s?1\s?구매")   # 업그레이드 이름에 든 글자만(코인 값 확인된 목록 창 안 버튼에 한함). 같은 성격이 또 나오면 여기에 이름만 추가하고 사후 보고(코디 02:3x)
def ad_blue(w, x, y, g=8):
    m = mask(w, (95, 110, 150), (115, 255, 255)); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
    return any(bw >= 170 and 50 <= bh <= 150 and bx - g <= x <= bx + bw + g and by - g <= y <= by + bh + g for bx, by, bw, bh, _ in blobs(m, 5))
def tap(x, y, why, img, pay=True, prog=True, top=230, hold=0):
    if PS["on"] and not why.startswith(CLOSERS): return False
    for bx, by, bw, bh, ba in blobs(mask(img, (42, 90, 140), (80, 255, 255)), 9):
        if 90 <= bw <= 420 and 45 <= bh <= 130 and bx - 10 <= x <= bx + bw + 10 and by - 10 <= y <= by + bh + 10 and gem(img, bx, by, bw, bh): log("GUARD gem button -> no tap:", why, (int(x), int(y))); tapcrop.save("wt", img, x, y, why, True); return False
    k = f"{why.split()[0]}@{int(x) // 30},{int(y) // 30}"
    if time.time() < COOL.get(k, 0): return False
    w = frame()
    if w is not None and why == "close menu":   # 창이 왼쪽에 떠 빈자리(34,940)가 창 위·광고 버튼 바로 옆이면(12/16 10:03 13px) 떨어진 빈자리로
        for x, y in ((34, 940), (425, 1240), (640, 1240), (200, 1240)):
            if not ad_blue(w, x, y, 60) and mask(w[y - 15:y + 15, max(0, x - 15):x + 15], (0, 0, 215), (40, 40, 255)).mean() / 255 < 0.3: break
        else: return False
    if w is not None and not why.startswith(CLOSERS):   # 누르기 직전 새 화면에서 그 자리가 큰 파란 버튼(«▶ 무료 +5 레벨» 광고·보석)이면 안 누름(12/16 09:47 상자를 찾은 뒤 설비 창이 위에 떠 광고 버튼을 누름)
        if ad_blue(w, x, y): log("GUARD blue (ad/gem) button -> no tap:", why, (int(x), int(y))); tapcrop.save("wt", w, x, y, "blue | " + why, True); return False
        if why == "crate":
            for _ in range(4):   # 깜박임·출렁임 때문에 한 장으로는 놓침 → 1초 안에 다시 보이면 누름
                if any(abs(cx - x) < 45 and abs(cy - y) < 60 for cx, cy in crates(w)): break
                time.sleep(0.3); w = frame()
                if w is None or not norm(w) or ad_blue(w, x, y): return False
            else: return False   # 새 화면에도 상자가 그 자리에 있어야
    if w is not None and not norm(w):   # 수익 목록 창 위의 돼지 저금통(500 이 차면 주황 «열기» = 현금 상품)·주황 버튼은 이유를 막론하고 안 누름
        r_ = red_x(w)
        if r_ and r_[0] > 700 and y < r_[1] - 45: log("GUARD piggy bank area -> no tap:", why, (int(x), int(y))); return False
        o_ = w[max(0, int(y) - 12):int(y) + 12, max(0, int(x) - 45):int(x) + 45]
        if r_ and not why.startswith(CLOSERS) and o_.size and mask(o_, (12, 130, 190), (24, 255, 255)).mean() / 255 > 0.6: log("GUARD orange button -> no tap:", why, (int(x), int(y))); return False
    if w is None or y < top: return False   # 위 정보줄(보석 + 상점, 메뉴)은 절대 안 누름
    if pay and abs(th(w) - th(img)).mean() > 14: return False   # 읽은 뒤 화면이 바뀜
    if BTN["xy"] == k and abs(th(w) - BTN["img"]).mean() < 1.5:
        BTN["n"] += 1
        if BTN["n"] >= (8 if why.startswith("buy") else 3): COOL[k] = time.time() + (15 if why.startswith("buy") else 90); BTN["n"] = 0; log("REPEAT", k, "-> cooldown"); return False
    else: BTN["n"] = 0
    SAFE[:] = [q for q in SAFE if time.time() - q[1] < 90]
    BAD[:] = [q for q in BAD if time.time() - q[1] < 600]
    if pay and not norm(w) and any(abs(th(w) - q[0]).mean() < 7 for q in BAD): log("GUARD known price screen -> no tap:", why); return False
    if pay and not (norm(w) and any(abs(th(w) - q[0]).mean() < 4 for q in SAFE)):   # 창이 떠 있으면 기억을 안 쓰고 매번 다시 읽음
          # 90초 안에 가격 없음이 확인된 같은 화면은 다시 안 읽음(CPU 로 내려갔을 때 탭당 30초)
        txt = " ".join(t for t, _ in read(w))
        rp = red_x(w) if why == "buy green" else None
        if rp and rp[0] > 700 and y > rp[1] + 40 and 560 < x < 760 and any(gx <= x <= gx + gw and gy <= y <= gy + gh for gx, gy, gw, gh in greens(w)) and re.search("업그레이드", " ".join(t for t, _ in read(w[max(0, rp[1] - 60):rp[1] + 80, 100:700]))): txt = LISTNAME.sub("", txt)   # 게임 안 업그레이드 이름 «1+1 구매»(코인 450m, 12/16 02:2x 코디 승인분)
        m = PAY.search(txt)
        if not m and not why.startswith(("buy", "badge", "crate", "upgrade list", "check list", "quest", "travel", "close", "tutorial")): m = PAY.search(easy(w))   # 코디 01:02: 애매한 탭은 기존 easyocr 판정도 통과해야 함(금화 아이콘 확인된 구매·X·상자·배지는 winocr 만)
        if m: price_seen(w, m.group(0)); log(f"GUARD price «{m.group(0)}» -> no tap: {why}"); tapcrop.save("wt", w, x, y, why, True); os.makedirs(D + "/payshots", exist_ok=True); cv2.imwrite(D + time.strftime("/payshots/wt_%m%d_%H%M%S.png"), w); return False
        SAFE.append((th(w), time.time()))
    if not why.startswith("buy"):   # 화면이 움직여도 같은 자리 6번이면 쉼
        h = HIS.setdefault(k, []); h[:] = [q for q in h if time.time() - q < 60] + [time.time()]
        if len(h) > 6 and why not in ("close menu", "travel button"): COOL[k] = time.time() + 120; h.clear(); log("REPEAT", k, "6x/min -> cooldown 120s"); return False
    BTN.update(xy=k, t=time.time(), img=th(w)); LAST[0] = time.time(); tapcrop.save("wt", w, x, y, why)
    sh(f"input swipe {X0 + int(x)} {Y0 + int(y)} {X0 + int(x)} {Y0 + int(y)} {hold}" if hold else f"input tap {X0 + int(x)} {Y0 + int(y)}"); log("tap", why + (f" (hold {hold}ms)" if hold else ""), (int(x), int(y)))
    if prog: PROG[0] = time.time()
    return True

AD = re.compile(r"광고|무료|영상|[xX×*]\s?[23]\b|오프라인|수령")
def red_x(i):   # 창 오른쪽 위 빨간 네모 X 버튼
    m = cv2.bitwise_or(mask(i, (0, 120, 150), (8, 255, 255)), mask(i, (170, 120, 150), (180, 255, 255)))
    for x, y, w, h, a in blobs(m, 5):
        if 50 <= w <= 85 and 50 <= h <= 90 and x > 400 and y > 230 and mask(i[y:y + h, x:x + w], (0, 0, 200), (180, 60, 255)).mean() / 255 > 0.08: return x + w // 2, y + h // 2
    return None

ADT = [0, 0]   # 광고 시작, X 누른 시각
def ad_relaunch(why, i):   # 광고는 누르지 않고 게임만 새로 띄워 이어감(코디 12/16 09:5x: 고블린으로 넘기지 말 것, 손실 5분 → 1분). 10분 안 3번째면 멈춤
    if i is not None: cv2.imwrite(D + time.strftime("/wt_ad_%m%d_%H%M%S.jpg"), cv2.resize(i, (425, 708)))
    ADR[:] = [t for t in ADR if time.time() - t < 600] + [time.time()]
    if len(ADR) > 2: soft("3 ads in 10 min: " + why, i); return
    log("AD relaunch:", why); sh(f"input keyevent KEYCODE_HOME; sleep 3; am kill {PKG}; sleep 1; am start --windowingMode 5 -n {ACT}"); time.sleep(16); ADT[:] = [0, 0]; NORM[0] = time.time()
ADR = []
def ad_screen():   # 앞이 광고 화면: 35초 넘고 «Reward granted/닫기» 가 읽히면 그 옆 X 만 1회, 30초 뒤에도 그대로면 정지+경보(12/15 21:34 코디)
    n = time.time(); ADT[0] = ADT[0] or n
    if n - ADT[0] < 35: return
    i = frame()
    if i is None: return
    if ADT[1]:
        if n - ADT[1] > 30: ad_relaunch("not closed 30s after X", i)
        return
    top = i[70:330]
    for b, t, c in ocr.readtext(top):
        if re.search(r"granted|닫기|Close|지급", t, re.I):
            xr = max(p[0] for p in b); cy = 70 + sum(p[1] for p in b) / 4; px = min(W - 20, xr + 52) if re.search("granted|지급", t, re.I) else sum(p[0] for p in b) / 4
            ADT[1] = n; LAST[0] = n; sh(f"input tap {X0 + int(px)} {Y0 + int(cy)}"); log("ad finished -> X", t, (int(px), int(cy))); return
    if n - ADT[0] > 60: ad_relaunch("no close text in 60s", i)

def find_x(i):   # 창 오른쪽 위 X: 빨강/회색 동그라미 대신 글자 X 를 OCR 로
    return [p for t, p in read(i) if t.strip() in ("X", "x", "×", "✕") and p[1] < H * 0.6 and p[0] > W * 0.55]

ARN = [0]; ARN_T = [0]
def arrow(i):   # 튜토리얼 흰 아래 화살표(위는 가는 대, 아래는 넓은 머리) → 그 아래 아이콘 자리
    for x, y, w, h, a in blobs(mask(i, (0, 0, 222), (180, 40, 255)), 5):
        if 70 <= w <= 130 and 112 <= h <= 175 and 0.4 * w * h < a < 0.75 * w * h:
            _, lb = cv2.connectedComponents(cv2.morphologyEx(mask(i[y:y + h, x:x + w], (0, 0, 222), (180, 40, 255)), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))); r = (lb == lb[h // 2, w // 2]).sum(1) / w; k = max(3, h // 12); up, dn = r[:k].mean(), r[-k:].mean()   # 뾰족한 끝이 좁음
            if r.max() < 0.85 or abs(up - dn) < 0.08: continue
            tx, ty = x + w // 2, (y + h + (82, 60, 110)[ARN[0] % 3] if dn < up else y - (82, 45, 105)[ARN[0] % 3])
            if ty < H - 20 and not (290 < tx < 560 and ty > 1240): return tx, ty   # 가운데 아래 «부스트 x2» = 광고는 제외
        if 112 <= w <= 175 and 70 <= h <= 130 and 0.4 * w * h < a < 0.75 * w * h:   # 옆 화살표(12/16 왼쪽 아이콘 줄 안내)
            _, lb = cv2.connectedComponents(cv2.morphologyEx(mask(i[y:y + h, x:x + w], (0, 0, 222), (180, 40, 255)), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))); r = (lb == lb[h // 2, w // 2]).sum(0) / h; k = max(3, w // 12); l_, r_ = r[:k].mean(), r[-k:].mean()
            if r.max() < 0.85 or abs(l_ - r_) < 0.08 or l_ > r_: continue
            return max(24, x - (105, 85, 125)[ARN[0] % 3]), y + h // 2
    return None

RXT = [""]
def norm(i):   # 왼쪽 위 파란 핀이 밝게 보임 = 평소 화면(창·안내가 안 덮음)
    hv = cv2.cvtColor(i[248:312, 22:132], cv2.COLOR_BGR2HSV); return (hv[..., 2] > 200).mean() > 0.5 and ((hv[..., 0] > 95) & (hv[..., 0] < 118) & (hv[..., 1] > 110) & (hv[..., 2] > 120)).mean() > 0.1
LIST = {"p": None, "t": 0}; SAVE = {"t": 0}
UNIT = r"(?:a[a-p68]|[kmbt])"   # k m b t 다음은 aa(1e15) ab(1e18) ac …(5구역 이동 값 13ab)
TRAVEL = {"1-4": 6e12, "1-5": 1.3e19, "1-6": 3.24e22}; HL = set()   # 이동 값: 목록 최저가가 이 값의 1/3 을 넘으면 목록은 그만 사고 레벨·저축만
def money(t):   # «7.62k» «1.5m» «13ab» → 수
    m = re.search(r"(\d+(?:\.\d+)?)\s*(" + UNIT + ")?", t.replace(" ", "").replace("O", "0").replace("o", "0").lower())
    if not m: return None
    u = (m.group(2) or "").replace("6", "b").replace("8", "b"); return float(m.group(1)) * (10.0 ** (15 + 3 * (ord(u[1]) - 97)) if len(u) == 2 else {"": 1, "k": 1e3, "m": 1e6, "b": 1e9, "t": 1e12}[u])
def num(d, small=False):   # 숫자 조각 → 수. 컬러 3배 두 번 이어붙임·흑백 4배 두 번·흑백 3배 한 번 다수결(12/16 08:1x: 전 방식은 5.99k → 99k)
    d = cv2.copyMakeBorder(d, 4, 4, 24, 24, cv2.BORDER_CONSTANT, value=[int(q) for q in np.median(d.reshape(-1, 3), axis=0)])   # 첫 글자가 가장자리에 붙으면 46.6m → 44|6m
    g = cv2.cvtColor(d, cv2.COLOR_BGR2GRAY); v = []; z = []
    def gr(k): return cv2.cvtColor(cv2.copyMakeBorder(cv2.resize(g, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC), 40, 40, 60, 60, cv2.BORDER_REPLICATE), cv2.COLOR_GRAY2BGR)
    c3 = cv2.resize(d, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)
    f = np.abs(d.astype(int) - np.median(d.reshape(-1, 3), axis=0)).max(2); f = 255 - np.clip(f * 3, 0, 255).astype(np.uint8)   # 바탕과 다른 색만(빨간 값 글씨용)
    def bw(k): q = cv2.cvtColor(cv2.copyMakeBorder(cv2.resize(f, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC), 50, 50, 80, 80, cv2.BORDER_CONSTANT, value=255), cv2.COLOR_GRAY2BGR); return np.hstack([q, q])
    for q in (np.hstack([c3, c3]), np.hstack([gr(4), gr(4)]), gr(3), bw(2), bw(3), bw(4)):
        ts = [re.sub(r"\s", "", t).replace("•", ".").replace("·", ".").replace(",", ".").replace("O", "0").lower().replace("l", "1").replace("i", "1").replace("|", "1").replace("g", "6").replace("s", "5") for t in ocr.readtext(q, detail=0)]
        o = [t for k, t in enumerate(ts) if not (k and re.search(r"\d$", ts[k - 1])) and re.fullmatch(r"\d{1,3}(?:\.\d{1,2})?" + UNIT, t)]
        if o: v.append(max(set(o), key=o.count))
        z += [max(set(n), key=n.count) for n in [[t for t in ts if re.fullmatch(r"\d{1,3}", t)]] if n]
    if len(v) > 1:
        b = max(set(v), key=v.count); return money(b) if v.count(b) >= 2 else None
    if small and len(v) < 2 and z and z.count(max(set(z), key=z.count)) >= 2: return float(max(set(z), key=z.count))   # 1,000 미만은 단위 없음
def btn_price(i, x, y, w, h):   # 금화 아이콘 뒤 글자만
    c = i[y + 8:y + h - 12, x + 10:x + w - 8]; co = [q for q in blobs(mask(c, (10, 110, 150), (32, 255, 255)), 5) if 18 <= q[2] <= 60 and 18 <= q[3] <= 60 and q[0] < c.shape[1] * 0.6]; co.sort(key=lambda q: -q[4]); c = c[:, co[0][0] + co[0][2] + 3:] if co else c   # 금화 동그라미 한 덩어리만 잘라 냄(전에는 빨간 글씨 가장자리까지 금화로 보여 46.6m → 6m)
    return None if c.shape[1] < 30 else num(c, small=CN[0] < 1e5)
def level(i, x, y, w):   # 설비 창 제목 «레벨 72»의 숫자만: 글자 덩어리 사이 가장 넓은 틈 오른쪽(글자째 읽으면 4172·41118 로 오독)
    c = i[max(0, y - 262):max(1, y - 182), x + 40:x + w - 40] if y >= 190 else None
    if c is None or c.size == 0: return None
    g = cv2.cvtColor(c, cv2.COLOR_BGR2GRAY); d = (g < 150).astype(np.uint8); rows = np.where(d.sum(1) > 2)[0]
    if not len(rows): return None
    r0 = rows[0]; r1 = r0
    while r1 + 1 < len(d) and d[r1 + 1].sum() > 1: r1 += 1   # 첫 줄(제목)만
    cols = np.where(d[r0:r1 + 1].sum(0) > 0)[0]; gaps = np.diff(cols)
    if not len(gaps) or gaps.max() < 7: return None
    k = int(gaps.argmax()); q = c[max(0, r0 - 4):r1 + 5, max(0, cols[k + 1] - 4):cols[-1] + 5]; v = []
    for f in (3, 4, 5):
        p = cv2.copyMakeBorder(cv2.resize(q, None, fx=f, fy=f, interpolation=cv2.INTER_CUBIC), 40, 40, 60, 60, cv2.BORDER_REPLICATE)
        for t in ocr.readtext(np.hstack([p, p]), detail=0) + ocr.readtext(p, detail=0):
            t = re.sub(r"\s", "", t).replace("l", "1").replace("I", "1").replace("O", "0")
            if re.fullmatch(r"\d{1,3}", t) and 1 <= int(t) <= 250: v.append(int(t))
    b = max(set(v), key=v.count) if v else None; return b if b and v.count(b) >= 2 else None
def star_log(i, x, y, w, lv, c):   # 별 보너스 배수가 설비마다 같은지 보기: wt_star.csv(시각, 구역, 설비 이름 읽은 것, 레벨, 1회 수입, 레벨 값)
    r = num(i[max(0, y - 76):max(1, y - 34), x + 46:x + 140]); nm = "".join(t for t, _ in read(i[max(0, y - 225):max(1, y - 185), x:x + w]))[:12].replace(",", "")
    with open(D + "/wt_star.csv", "a", encoding="utf-8") as f: f.write(f"{time.strftime('%m/%d %H:%M:%S')},{AREA['n']},{nm},{lv},{r or ''},{c or ''}\n")
    return r
STARS = (10, 25, 50, 75, 100)
def level_worth(c, lv, p):   # 같은 코인으로 목록 업그레이드보다 나은 레벨업인지(회수 시간 비교). 12/16 실측 42건: 목록 1개 뒤 수입 중앙값 2.1배(그 사이 레벨업 몫 포함이라 +80% 로 낮춰 잡음), 레벨당 1회 수입 +8%·별에서 2배, 값 1.17배, 설비 몫 약 1/5(새 설비 0.3)
    if c <= 0.02 * p: return "cheap"
    n = next((k - lv for k in STARS if k > lv), None) if lv else None
    if not n: return None
    sc = c * (1.17 ** n - 1) / 0.17; sh = 0.8 if lv < 10 else 0.3 if lv < 25 else 0.2   # 첫 별 = 기계 +1·수익 2배(라디오 레벨 8: 2.3t/40초 1대뿐이라 손님이 막힘)
    return f"star {lv}->{lv + n} cost {sc:.3g}" if sc / (sh * (2 * 1.08 ** n - 1)) <= p / (3 if WANT["p"] else 0.8) else None

def list_prices(i, xr):   # 수익 목록 창: 오른쪽 X 아래 회색 버튼들의 값 중 가장 싼 것
    g = [q for q in blobs(mask(i, (0, 0, 130), (180, 30, 185)), 9) if 160 <= q[2] <= 230 and 65 <= q[3] <= 110 and q[0] > 520 and q[1] > xr]; g.sort(key=lambda q: q[1])   # 값 오름차순 목록: 맨 위를 못 읽으면 최저가 모름
    return (row_price(i, *g[0][:4]) or btn_price(i, *g[0][:4])) if g else None

WANT = {"p": None, "t": 0}
def prep(g, k, n=1, f=2.4):   # 바탕보다 어두운 글씨만 검게, k배 키워 n번 이어붙임
    g = g.astype(int); q = np.clip(255 - (np.median(g) - g) * f, 0, 255).astype(np.uint8); q = cv2.copyMakeBorder(cv2.resize(q, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC), 40, 40, 50, 50, cv2.BORDER_CONSTANT, value=255); return np.hstack([q] * n)
def most(v): b = max(set(v), key=v.count) if v else None; return b if v and v.count(b) * 2 > len(v) else None
def row_price(i, x, y, w, h):
    B = i[y + 14:y + h - 26, x + 10:x + w - 8].copy(); c = np.where(mask(B, (10, 110, 150), (32, 255, 255)).mean(0) > 60)[0]; gr = (mask(B, (42, 90, 130), (80, 255, 255)) > 0).mean() > 0.4
    if gr: B[:24, -32:] = np.median(B.reshape(-1, 3), axis=0)   # 초록 버튼 오른쪽 위 빨간 배지 지움
    G = cv2.cvtColor(B, cv2.COLOR_BGR2GRAY)[:, (c.max() + 5 if len(c) else 70):]; v = []
    q = None if gr else wt_price_glyph.read_price(cv2.cvtColor(B, cv2.COLOR_BGR2GRAY)[:, (c.max() + 4 if len(c) else 70):])   # 글자 본보기 먼저(Windows 인식은 aa 를 빠뜨림)
    if q: return money(q)
    for k in (3, 2, 1.5):
        t = [t for t in ocr.readtext(prep(G, k, 2, 4 if gr else 2.4), detail=0, allowlist="0123456789.kmbta") if re.fullmatch(r"\d{1,3}(?:\.\d{1,2})?" + UNIT, t)]
        if k == 3 and len(t) == 2 and t[0] == t[1]: return money(t[0])   # 저장 화면 8줄에서 3배·두 번 이어붙임이 모두 맞음
        v += t
    b = most(v); return money(b) if b and v.count(b) >= 2 else None
def gnorm(g):   # 글자 한 개 → 위아래 여백 자르고 12x20
    g = np.clip(np.median(g[:3]) - g.astype(int), 0, 255); ys = np.where((g > 40).any(1))[0]
    if len(ys) < 10: return None
    g = cv2.resize(g[ys[0]:ys[-1] + 1].astype(np.float32), (12, 20)); return (g - g.mean()) / (g.std() + 1e-6)
GLY = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref/wt_mult_digits.npz")) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref/wt_mult_digits.npz")) else {}
def glyph(g):
    q = gnorm(g)
    if q is None: return None
    sc = {}
    for k in GLY: sc[k[0]] = max(sc.get(k[0], -1), float((q * GLY[k]).mean()))
    o = sorted(sc.items(), key=lambda t: -t[1]); return o[0][0] if o and o[0][1] > 0.8 and (len(o) < 2 or o[0][1] - o[1][1] > 0.06) else None
def row_text(i, x, y, w, h):   # «x50에서 나침반의 수익» → (배수, 속도인지, 무전기인지)
    T = cv2.cvtColor(i[y + 46:y + h - 2, 196:x - 50], cv2.COLOR_BGR2GRAY); col = ((np.median(T) - T.astype(int)) > 40).any(0); seg = []; s = None
    for k, v in enumerate(list(col) + [False]):
        if v and s is None: s = k
        if not v and s is not None: seg.append((s, k)); s = None
    n = next((k for k, q in enumerate(seg[1:5]) if q[1] - q[0] >= 17), 0); m = None   # x 다음 좁은 글자들 = 숫자, 처음 넓은 글자 = «에»
    if n and n <= 3:
        z = [glyph(T[:, q[0]:q[1]]) for q in seg[1:n + 1]]; m = "".join(z) if all(z) else None
        if not m: cv2.imwrite(D + f"/wt_mult_{time.strftime('%H%M%S')}.png", T)   # 처음 보는 숫자(3·4·6~9)
    t = ["".join(ocr.readtext(prep(T, k), detail=0)).replace(" ", "") for k in (2, 3)]; return int(m) if m else None, all(re.search("도.?$", q) for q in t), any(re.search("무전|라디|디오", q) for q in t)
def list_rows(i, xr):   # 목록 창의 줄들: (버튼 x,y,w,h, 값, 배수, 속도인지, 초록인지, 무전기인지). 주황 «즉시 업데이트» 아래(▶ 무료)는 안 봄
    org = [q for q in blobs(mask(i, (8, 170, 200), (20, 255, 255)), 9) if q[2] > 200 and q[1] > xr + 200]; lim = min([q[1] for q in org] + [1112]); R = []
    for lo, hi, gr in (((0, 0, 130), (180, 30, 185), False), ((42, 90, 130), (80, 255, 255), True)):
        for x, y, w, h, *_ in blobs(mask(i, lo, hi), 9):
            if 160 <= w <= 230 and 65 <= h <= 110 and x > 520 and xr < y and y + h < lim + (70 if not org else 0): m, sp, rd = row_text(i, x, y, w, h); R.append((x, y, w, h, None if gr else row_price(i, x, y, w, h), m, sp, gr, rd))   # 초록 글씨는 흐려 오독(18.8t → 1t)이라 안 읽음
    return sorted(R, key=lambda q: q[1])
KG = [None, 0]   # 회색일 때 읽은 맨 위 값, 다시 읽은 횟수
def list_pick(R):   # 12/16 17:0x 7구역: 최저가 54t 는 «나침반 속도 2배», 86.4t 는 «나침반 수익 50배» → 값 3배 안에서 수익 배수 10 이상(최저가 줄의 4배 이상)이나 무전기 줄을 먼저, 속도 줄은 수익 줄 뒤로. 확실히 못 읽으면 None(전처럼 싼 것부터)
    ok = [q for q in R if q[4] is not None]
    v = [q[4] for q in R]   # 값 오름차순: 앞보다 작은 값은 오독으로 버리고, 못 읽은 회색 줄은 앞뒤 값의 가운데로
    for k in range(1, len(v)):
        if v[k] and any(u and u > v[k] for u in v[:k]): v[k] = None
    for k in range(1, len(v) - 1):
        if not v[k] and not R[k][7] and v[k - 1] and v[k + 1]: v[k] = (v[k - 1] + v[k + 1]) / 2
    R = [q[:4] + (p,) + q[5:] for q, p in zip(R, v)]
    ok = [q[4] for q in R if q[4]]
    if len(R) < 2 or R[0][8]: return None
    g = [q for q in R if q[7] and q[5]]; c = [q for q in g if q[8]] or [q for q in g if not q[6] and q[5] >= 10]
    if c: return None if c[0][1] == R[0][1] and c[0][7] and (R[0][5] or 0) >= 10 else max(c, key=lambda q: q[5])   # 이미 살 수 있는 큰 배수
    if R[0][7]: p0 = None if not ok else KG[0] if KG[0] and KG[0] <= ok[0] else ok[0] / 1.5   # 초록 맨 위 = 회색일 때 읽어 둔 값
    else: p0 = KG[0] = R[0][4] or KG[0]
    if not p0: return None
    b = 1.3 if R[0][6] else R[0][5] or 3; near = [q for q in R[1:] if q[4] and q[5] and q[4] <= 3 * p0]
    c = [q for q in near if q[8]] or [q for q in near if not q[6] and q[5] >= max(10, 4 * b)]
    if not c and R[0][6]: c = [q for q in near if not q[6] and q[4] <= 1.5 * p0]   # 속도가 맨 위면 값이 비슷한 수익 줄 먼저
    return max(c, key=lambda q: (q[5] / q[4], -q[4])) if c else None

def station(i, x, y, w, h):   # 설비 레벨·값 기록(wt_lv.csv: 시각, 창 x, 레벨, 값) — 다음 구역 조건 «전 설비 100» 예상용
    t = "".join(ocr.readtext(cv2.resize(i[max(0, y - 250):max(0, y - 190) or 1, x:x + w], None, fx=2, fy=2), detail=0)); m = re.search(r"(\d{1,3})\D*$", t)
    with open(D + "/wt_lv.csv", "a") as f: f.write(f"{time.strftime('%m/%d %H:%M:%S')},{x},{m.group(1)[-2:] if m and int(m.group(1)) > 250 else m.group(1) if m else ''},{btn_price(i, x, y, w, h) or ''}\n")
CN = [0, 0]   # 마지막으로 읽은 코인, 시각
def coins_now(i):
    c = _coins(i)
    if c: CN[:] = [c, time.time()]
    return c
def _coins(i):   # 왼쪽 위 코인
    return num(i[116:144, 78:160])

def empty_cell(i, q):   # 빨간 배지 옆이 안 연 설비 칸(흰 점선 테두리)인지: 빈 칸 0.27~0.31, 다른 것 0.1 이하(12/16 09:2x 실측)
    best = 0
    for dx in range(-4, 20, 3):
        for dy in range(-4, 20, 3):
            a = i[q[1] + dy:q[1] + dy + 70, q[0] + dx:q[0] + dx + 70]
            if a.shape[:2] != (70, 70): continue
            m = mask(a, (0, 0, 205), (180, 70, 255)) > 0; best = max(best, m[RING].mean() - m[20:50, 20:50].mean())
    return best > 0.2
RING = np.ones((70, 70), bool); RING[6:-6, 6:-6] = False; RING[:30, :30] = False

def step(i):
    if PS["on"]: return close_only(i)
    if all(mask(i[y:y + 60, x:x + 60], (0, 0, 215), (60, 130, 255)).mean() / 255 > 0.9 for x, y in ((20, 120), (770, 900), (20, 1300), (770, 1300))):   # 화면 전체가 밝은 권유 창(«무료 현금 받기» 초록 획득 ▶ = 광고) → «괜찮습니다» 글자만 누름
        for t, p in read(i):
            if re.search(r"괜찮|찮습|아니요|닫기", t) and tap(*p, "decline ad offer", i, pay=False, prog=False): return "decline", 2
        return "idle full offer", 2
    if mask(i[250:310, 20:130], (35, 60, 120), (85, 255, 255)).mean() / 255 > 0.45 and np.median(cv2.cvtColor(i[TOP:], cv2.COLOR_BGR2HSV)[..., 2]) > 130:   # 왼쪽 위 핀이 초록 = 구역 완료, 다음 구역으로
        if tap(76, 290, "travel button", i): log("area complete -> travel"); return "travel", 3
    if mask(i[1215:1385, 30:820], (0, 0, 235), (180, 25, 255)).mean() / 255 > 0.6:   # 아래 흰 대화 상자 → 빈 곳 눌러 넘김(상자 자리엔 나중에 광고 부스트가 나오므로 안 누름)
        if tap(425, 1165, "dialog next", i, pay=False): return "dialog", 1.3
    ar = arrow(i)
    if ar and tap(*ar, "tutorial arrow", i): ARN[0] += 1; ARN_T[0] = time.time(); return "arrow", 2
    qb = [q for q in blobs(mask(i[225:325, 180:665], (42, 90, 130), (80, 255, 255)), 9) if q[2] >= 150 and q[3] >= 70]   # 위쪽 과제 줄이 초록 = 끝난 과제 무료 보상
    if qb and tap(180 + qb[0][0] + min(60, qb[0][2] // 2), 225 + qb[0][1] + qb[0][3] // 2, "quest reward", i): return "quest", 1.5
    if mask(i[215:300, 135:205], (98, 130, 150), (114, 255, 255)).mean() / 255 > 0.4 and (mask(i[235:290, 650:710], (0, 120, 130), (8, 255, 255)) | mask(i[235:290, 650:710], (170, 120, 130), (180, 255, 255))).mean() / 255 > 0.3:   # «금고»(보석으로만 사는 곳, 왼쪽 위 파란 ? + 오른쪽 위 빨간 X) → 닫기만
        if tap(680, 262, "close vault", i, pay=False): return "x", 1.5
    gx = None if norm(i) else gold_x(i)   # 금색 네모 안 흰 X(«x4 수익» 결제 권유 창)
    if gx: price_seen(i, "gold X offer"); return close_only(i)
    for q in crates(i):
        if tap(*q, "crate", i): return "crate", 1.5
    if (mask(i[105:155, 772:828], (0, 120, 130), (8, 255, 255)) | mask(i[105:155, 772:828], (170, 120, 130), (180, 255, 255))).mean() / 255 > 0.4:   # 화면 전체 창(룰렛=광고, 지도)의 오른쪽 위 빨간 X → 닫기
        if tap(800, 130, "close full screen", i, pay=False, top=100): return "x", 1.5
    g = greens(i); bg = badges(i); lit = norm(i)
    if lit:   # 12/16 00:4x 다음 구역을 빨리 열기: 수익 배수 목록(오른쪽 아래) → 새 설비(점선 칸) → 설비 레벨 순
        for q in bg:   # 살 수 있는 새 설비가 최우선(저축 중 쉬는 시간에도)
            if 130 < q[0] < 745 and 330 < q[1] < 1180 and not g and empty_cell(i, q) and tap(q[0] + 32, q[1] + 34, "badge new station", i): return "badge", 1.2
        up = [q for q in bg if q[0] > 745 and 1150 < q[1] < 1255]
        if up and time.time() - LIST["t"] < 25: up = []   # 빨간 배지 = 지금 살 수 있는 항목이 있음(5구역에서 늘 붙어 있던 것은 목록이 밀려 못 산 것이 있어서). 코인 비교는 오독이 많아 뺌
        if (LIST.get("p") or 0) >= TRAVEL.get(AREA["n"], 9e99) / 3 and AREA["n"] not in HL: HL.add(AREA["n"]); log("list too dear -> save for travel", LIST["p"])
        if AREA["n"] in HL: up = []; LIST.update(p=None, t=time.time()); SAVE["t"] = 0
        if not up and time.time() - LIST["t"] > 600 and tap(794, 1200, "check list price", i): LIST["t"] = time.time() - 540; list_top(); return "badge", 1.5   # 10분마다 목록 최저가 확인
        if up and WANT["p"] and time.time() - WANT["t"] < 900 and time.time() - LIST["t"] < 240 and (coins_now(i) or 0) < WANT["p"]: up = []   # 큰 배수를 살 돈을 모으는 중(4분마다는 다시 봄, 15분 넘으면 풀림)
        if up and tap(up[0][0] + 28, up[0][1] + 34, "upgrade list", i): list_top(); return "badge", 1.2
    if not lit:
        rx = red_x(i)
        if rx and rx[0] > 700 and re.search("업그|그레|레이드", " ".join(t for t, _ in read(i[rx[1] - 60:rx[1] + 80, 100:700]))):
            time.sleep(1); w_ = frame(); r_ = red_x(w_) if w_ is not None else None   # 창이 올라오는 중이면 값이 안 읽힘
            if not r_ or r_[0] <= 700: return "idle list moving", 1
            i, rx = w_, r_; g = greens(i); R = list_rows(i, rx[1]); pk = list_pick(R); log('list rows', [(f'{q[4]:.3g}' if q[4] else None, q[5], 'speed' if q[6] else 'profit', 'G' if q[7] else '-', 'radio' if q[8] else '') for q in R], '->', pk and pk[5]); cv2.imwrite(D + '/wt_listlast.png', i)
            if not pk and KG[1] < 2 and any(not q[5] or (not q[4] and not q[7]) for q in R[:3]): KG[1] += 1; return "idle list reread", 1
            KG[1] = 0
            if pk and WANT["p"] and time.time() - WANT["t"] > 900: pk = None; WANT["p"] = None
            if pk:
                if pk[7]:
                    if tap(pk[0] + pk[2] / 2, pk[1] + pk[3] / 2, "buy green", i): log(f"list bought {pk[4] or WANT['p'] or 0:.3g} x{pk[5]} (big first)"); WANT["p"] = None; CN[:] = [0, 0]; return "buy", 0.9
                elif tap(*rx, "close popup (red X)", i, pay=False):
                    if not WANT["p"]: WANT["t"] = time.time()
                    WANT["p"] = pk[4]; LIST.update(p=pk[4], t=time.time()); SAVE["t"] = 0; log(f"list want x{pk[5]} {pk[4]:.3g} (skip {R[0][4] or KG[0] or 0:.3g})"); return "x", 1.5
    if g:
        x, y, w, h = g[0]; stp = w > 230 and (lit or x < 80)   # 왼쪽 위 설비 창은 핀을 가려 lit 이 아님(12/16 05:43 핫도그 70k 새어 나감)
        if stp and LIST["p"] and time.time() - LIST["t"] < 900:   # 12/16 01:0x 수익 배수 목록을 살 돈 모으기: 레벨 값이 목록 최저가의 12% 넘으면 안 삼(25레벨 별 직전 6레벨은 예외, 4분 넘게 못 사면 풀림)
            c = btn_price(i, x, y, w, h); cn = coins_now(i) or (CN[0] if time.time() - CN[1] < 60 else 0); c = None if c and cn and c > cn * 1.5 else c; c or cv2.imwrite(D + "/wt_unread.png", i); c = c or cn or None; lv = next((int(m.group(1)) for m in [re.search(r"(\d{1,3})", "".join(ocr.readtext(cv2.resize(i[max(0, y - 250):max(0, y - 190) or 1, x:x + w], None, fx=2, fy=2), detail=0)))] if m), None)
            L_ = level(i, x, y, w) or lv; ok_ = level_worth(c, L_, LIST["p"]) if c else (None if LIST["p"] > 2e4 else "small")
            if ok_ and ok_ != "cheap" and time.time() - SAVE.get("slog", 0) > 20: SAVE["slog"] = time.time(); log(f"level first: {ok_} (price {c or 0:.3g}) vs list {LIST['p']:.3g}")
            if not ok_:
                SAVE["t"] = SAVE["t"] or time.time()
                if time.time() - SAVE["t"] < 900:
                    if time.time() - SAVE.get("log", 0) > 30: SAVE["log"] = time.time(); log(f"saving: level {L_} cost {c or 0:.3g} vs list {LIST['p']:.3g}")
                    SAVE["mute"] = time.time() + 25   # 12/16 06:12 열고 닫기를 되풀이하다 «1분 6회»에 걸려 창이 핀을 가린 채 멈춤 → 저축 중엔 45초에 한 번만, 설비는 무작위로 확인
                    if tap(34, 940, "close menu", i, pay=False, prog=False): return "close", 2
                    return "idle saving", 4
                LIST["p"] = None
            else: SAVE["t"] = 0
        if stp:   # 설비 창의 넓은 초록 버튼: 길게 눌러 연속 구매(2.5초에 4레벨 실측)
            if tap(x + w / 2, y + h / 2, "buy green", i, hold=1500): station(i, x, y, w, h); return "buy", 0.6
            return "idle buy blocked", 1
        pr = btn_price(i, x, y, w, h) if not lit and not stp else None
        if tap(x + w / 2, y + h / 2, "buy green", i):
            if pr: log(f"list bought {pr:.3g} (coins {coins_now(i)})"); CN[:] = [0, 0]   # 사기 전 코인과 비교해 다음 최저가를 오독으로 버리던 것(17:30)
            return "buy", 0.9
    day = [q for q in blobs(mask(i, (42, 90, 140), (80, 255, 255)), 9) if 160 <= q[2] <= 240 and 150 <= q[3] <= 280 and 330 < q[1] < 900]   # 출석 창의 초록 날짜 칸(무료 수령, 버튼 모양 아님)
    if day:
        x, y, w, h, _ = day[0]; t = " ".join(q for q, _ in read(i))
        if re.search("연속|보상|일", t) and mask(i[250:320, 560:700], (95, 90, 120), (115, 255, 255)).mean() / 255 > 0.7 and not mask(i[y:y + h, x:x + w], (98, 150, 150), (112, 255, 255)).mean() / 255 > 0.2 and tap(x + w / 2, y + h / 2, "daily claim", i): return "daily", 2.5
    if cv2.bitwise_or(mask(i[185:235, 718:770], (0, 120, 150), (8, 255, 255)), mask(i[185:235, 718:770], (170, 120, 150), (180, 255, 255))).mean() / 255 > 0.5 and mask(i[250:320, 560:700], (95, 90, 120), (115, 255, 255)).mean() / 255 > 0.7:   # 출석 창(파란 머리줄)의 X: 받은 뒤 닫기
        if tap(744, 208, "close daily", i, pay=False, top=200): return "x", 1.5
    rx = red_x(i)
    if rx and not lit and rx[0] > 700: RXT[0] = " ".join(t for t, _ in read(i[rx[1] - 60:rx[1] + 80, 100:700]))
    if rx and not lit and rx[0] > 700 and not re.search("업그|그레|레이드", RXT[0]): log("panel title", RXT[0][:40])
    if rx and not lit and rx[0] > 700 and re.search("업그|그레|레이드", RXT[0]):   # 목록에서 살 것을 다 산 뒤: 남은 최저가 기억
        time.sleep(1); w = frame(); rw = red_x(w) if w is not None else None; v = list_prices(w, rw[1]) if rw else None   # 창이 올라오는 중이면 값이 안 읽힘 → 멈춘 뒤 다시
        if v and time.time() - CN[1] < 120 and v < CN[0] * 0.9:   # 살 초록 버튼이 없는데 최저가 < 보유 코인 = 오독(12/16 06:52 839m → 9m, 레벨업까지 막힘) → 버리고 1분 뒤 다시
            log(f"list price {v:.3g} < coins {CN[0]:.3g} -> misread"); LIST.update(p=None, t=time.time() - 540); SAVE["t"] = 0; cv2.imwrite(D + "/wt_listfail.png", w)
        elif v: LIST.update(p=v, t=time.time()); SAVE["t"] = 0; log(f"list cheapest {v:.3g}")
        else: LIST.update(t=time.time() - 540); log("list price unread"); cv2.imwrite(D + "/wt_listfail.png", w if w is not None else i)
    if rx:   # 오프라인 수입 창(초록 «▶ x2 수령»=광고, 파랑=보석) 등 X 있는 창은 X 로만 닫음
        if tap(*rx, "close popup (red X)", i, pay=False): return "x", 1.5
        return "idle popup X cooling", 3
    if cv2.bitwise_or(mask(i[1320:1380, 85:155], (0, 120, 150), (8, 255, 255)), mask(i[1320:1380, 85:155], (170, 120, 150), (180, 255, 255))).mean() / 255 > 0.5:   # 가방 화면: 왼쪽 아래 아이콘이 빨간 X
        if tap(118, 1350, "close bag", i, pay=False): return "bag", 1.5
    if cv2.bitwise_or(mask(i[1320:1380, 205:270], (0, 120, 150), (8, 255, 255)), mask(i[1320:1380, 205:270], (170, 120, 150), (180, 255, 255))).mean() / 255 > 0.5:   # 노획(삽) 화면: 두 번째 아이콘이 빨간 X — 안내 화살표가 없으면 닫음
        if tap(238, 1350, "close loot", i, pay=False): return "loot", 1.5
    v = cv2.cvtColor(i[TOP:], cv2.COLOR_BGR2HSV)[..., 2]; dark = np.median(v) < 95
    b = [q for q in badges(i) if q[1] < 1255 and q[0] < 790 and not (q[0] < 150 and q[1] < 330) and not (q[0] < 130 and (q[1] > 1040 or 600 < q[1] < 900)) and not (norm(i) and q[0] > 745 and 1150 < q[1])]   # 820~900 = 설문 아이콘, 오른쪽 아래 = 수익 목록(위에서 처리)
      # 왼쪽 아래 보라 아이콘 = 시즌 패스(₩7,500·₩15,000) → 안 엶
    menu = mask(i[280:330, 100:750], (0, 0, 215), (40, 40, 255)).mean() / 255 > 0.5
    if menu:   # 업그레이드 창인데 살 것이 없음 → 바깥 눌러 닫기
        if tap(34, 940, "close menu", i, pay=False, prog=False): return "close", 1.0
    if time.time() < SAVE.get("mute", 0) and norm(i): b = []
    elif norm(i): random.shuffle(b)
    if b:
        corner = [q for q in b if q[0] > 700 and q[1] > 1080]
        q = (corner or (b if norm(i) else sorted(b, key=lambda q: q[1])))[0] if int(time.time()) % 3 or not dark else b[0]
        go = []   # 왼쪽 위 초록 «지도 이동» 버튼(구역 완료)
        if go and tap(76, 290, "travel button", i): log("area complete -> travel"); return "travel", 3
        side = [q for q in b if q[0] < 130 and 320 < q[1] < 600 and q not in go and mask(i[q[1]:q[1] + 50, 20:90], (95, 90, 120), (115, 255, 255)).mean() / 255 > 0.15]   # 왼쪽 아이콘 줄(건물 등): 배지가 오른쪽 위에 붙음
        if side and tap(56, side[0][1] + 24, "side icon", i): return "side", 2
        for q in ([q] + b):
            if q not in go and tap(q[0] + 32, q[1] + 34, "badge", i): return "badge", 1.2
    ts = read(i); allt = " ".join(t for t, _ in ts)
    if PAY.search(allt): price_seen(i, PAY.search(allt).group(0)); return close_only(i)
    if re.search(r"획득", allt) and re.search(r"닫으", allt) and not AD.search(allt):   # «보상 획득 … 탭하여 닫으세요»(구역 이동 무료 보상)
        if tap(425, 1330, "close reward notice", i): return "x", 1.5
    if "선택하세" in allt:   # 무료 캐릭터 고르기(기본값 그대로)
        if tap(425, 1004, "choose character", i): return "choose", 2
    for t, p in ts:
        if any(t.strip() == k or (len(t.strip()) <= len(k) + 1 and k in t) for k in GO) and not AD.search(allt):
            if tap(*p, f"go {t}", i): return "go", 1.5
    if BRIGHT and time.time() - ARN_T[0] < 20 and not red_x(i) and not find_x(i) and time.time() - PS["t"] > 600 and dark and not AD.search(allt) and "알려" not in allt:   # 튜토리얼: 어두운 화면에서 밝은 칸
        br = [q for q in blobs((v > 200).astype(np.uint8) * 255, 9) if 50 <= q[2] <= 200 and 40 <= q[3] <= 200 and TOP + q[1] + q[3] / 2 < 1255]   # 아래 막대(부스트=광고)·큰 창은 제외
        br.sort(key=lambda q: -q[4])
        for q in br[:3]:
            if tap(q[0] + q[2] / 2, TOP + q[1] + q[3] / 2, "bright spot", i): return "bright", 1.5
    return "idle " + allt[:90], 2.5

AREA = {"n": None, "act": 0.0, "t": 0, "hr": time.time(), "bar": 0}
def area(i, dt):   # 왼쪽 위 핀 «1-2» 로 구역 번호, 구역마다 봇이 실제로 돈 분, 1시간마다 progress.log
    if AREA["n"] is None and os.path.exists(D + "/wt.area"):
        o = open(D + "/wt.area").read().split()
        if len(o) == 2: AREA["n"], AREA["act"] = o[0], float(o[1])
    AREA["act"] += dt
    if time.time() - AREA["t"] < 45: return
    AREA["t"] = time.time()
    if AREA["n"]: open(D + "/wt.area", "w").write(f"{AREA['n']} {AREA['act']:.0f}")
    if not norm(i): AREA["t"] = time.time() - 40; return   # 창이 핀을 가린 순간이면 5초 뒤 다시(17:16~17:24 코인 기록 빠짐)
    if norm(i):
        c = coins_now(i)
        if c: open(D + "/wt_coin.csv", "a").write(f"{time.strftime('%m/%d %H:%M:%S')},{c:.4g}\n")
    v = cv2.cvtColor(i[180:200, 18:832], cv2.COLOR_BGR2HSV); AREA["bar"] = round(float(cv2.inRange(v, (95, 120, 150), (115, 255, 255)).mean() / 255) * 100)
    t = "".join(ocr.readtext(cv2.resize(i[255:325, 72:136], None, fx=3, fy=3), allowlist="0123456789-", detail=0)); m = re.fullmatch(r"(\d)-?(\d{1,2})", t)
    if m:
        w_ = "1" if m.group(1) in "47" and (AREA["n"] or "1-").startswith("1-") else m.group(1); n = f"{w_}-{m.group(2)}"; st = D + "/wt.area"; old = open(st).read().split() if os.path.exists(st) else []
        if AREA["n"] is None and len(old) == 2: AREA["n"], AREA["act"] = old[0], float(old[1])
        if AREA["n"] and n != AREA["n"] and n != "{}-{}".format(AREA["n"].split("-")[0], int(AREA["n"].split("-")[1]) + 1) and not (n.endswith("-1") and AREA["n"] == "1-7"): return   # 같은 구역 아니면 바로 다음 구역만(1-33 오독)
        if n != AREA.get("c"): AREA["c"] = n; return   # 두 번 연속 같아야 인정(4-2 오독)
        if n != AREA["n"]: SCR.update(k=0, until=time.time() + 60); LIST["p"] = None; log(f"AREA {AREA['n']} -> {n}, {AREA['act'] / 60:.0f} min active"); AREA.update(n=n, act=0.0)
        open(st, "w").write(f"{AREA['n']} {AREA['act']:.0f}")
    if time.time() - AREA["hr"] > 3600 and AREA["n"]:
        AREA["hr"] = time.time()
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "progress.log"), "a", encoding="utf-8") as f: f.write(time.strftime("%m-%d %H:%M") + f" [자동][WT] 구역 {AREA['n']} 진행 {AREA['bar']}%, 이 구역 가동 {AREA['act'] / 60:.0f}분\n")

NORM = [time.time()]; RE = [0]; GP = [0]
def soft(why, i):   # 막힘: 화면 저장 → 이번 차례만 넘김(alt 가 다음 게임으로), 다음 차례는 새로 띄움
    if i is not None: cv2.imwrite(D + time.strftime("/wt_stuck_%m%d_%H%M.jpg"), cv2.resize(i, (425, 708)))
    open(D + "/wt.fresh", "w").close(); open(PAUSE, "w").close(); ADT[:] = [0, 0]; log("STALL", why, "-> pause.wt, fresh start next turn")

def main():
    end = time.time() + float(sys.argv[1]) * 60 if len(sys.argv) > 1 else time.time() + 3600; foc = time.time(); lu = 0; lhb = 0
    away = time.time(); log("start", X0, Y0)
    while time.time() < end:
        if os.path.exists(PAUSE) or os.path.exists(HOLD): time.sleep(3); foc = PROG[0] = NORM[0] = time.time(); away = time.time(); continue
        fo = sh("dumpsys window | grep -m1 mCurrentFocus")
        if "com.android.vending" in fo or (PKG not in fo and time.time() - LAST[0] < 10 and "null" not in fo and fo.strip() and not re.search("goblins|supertreat|launcher|NotificationShade", fo)):   # 결제·스토어·광고 이탈
            if time.time() - LAST[0] < 30:
                sh("input keyevent KEYCODE_BACK"); open(HOLD, "w").write(time.strftime("%m-%d %H:%M:%S ") + fo); log("STALL left game after our tap -> back, wt.hold:", fo.strip()[-90:])
            time.sleep(5); continue
        if PKG not in fo:
            if time.time() - away > 120: soft("game not in front 2 min", None); continue
            if time.time() - foc > 20: foc = time.time(); sh(f"am start --windowingMode 5 -n {ACT}"); log("refocus")
            time.sleep(2); continue
        away = time.time()
        if "Activity" in fo and "AndroidLauncher" not in fo: NORM[0] = time.time(); ad_screen(); time.sleep(3); continue
        if ADT[0]: log(f"back from ad ({int(time.time() - ADT[0])}s)"); ADT[:] = [0, 0]
        foc = time.time(); i = frame()
        if i is None: time.sleep(1); continue
        if time.time() - PROG[0] > 900: soft("no progress 15 min", i); continue
        ok = norm(i)
        if ok: NORM[0] = time.time()   # 왼쪽 위 파란 핀이 밝게 보임 = 평소 화면(창·안내가 안 덮음)
        elif time.time() - NORM[0] > 90:   # 12/15 23:10 룰렛(광고) 안내가 화면을 덮어 2분 정지 → 새로 띄우면 사라짐: 첫 번째는 제자리에서 새로 띄우고 10분 안 두 번째면 다음 게임
            if time.time() - RE[0] < 600: soft("covered again within 10 min", i); continue
            RE[0] = time.time(); cv2.imwrite(D + time.strftime("/wt_stuck_%m%d_%H%M.jpg"), cv2.resize(i, (425, 708))); log("covered 90s -> relaunch in place")
            sh(f"input keyevent KEYCODE_HOME; sleep 3; am kill {PKG}; sleep 1; am start --windowingMode 5 -n {ACT}"); time.sleep(18); NORM[0] = away = time.time(); continue
        t1 = time.time(); s, wait = step(i); area(i, time.time() - t1 + wait)
        if s in ("arrow", "dialog", "choose", "daily", "bright", "buy", "x", "close", "quest") and abs(th(i) - GP[0]).mean() > 3: GP[0] = th(i); NORM[0] = time.time()   # 안내를 따라 화면이 바뀌는 중 = 막힘 아님(PC 가 느리면 한 동작 20초)
        if s.startswith("idle") and ok: open(D + "/wt.idle", "w").close()   # 살 것이 없어 기다리는 중 → alt5 가 고블린에 포커스를 줌
        if s.startswith("idle") and time.time() - lu > 60: lu = time.time(); log(s); cv2.imwrite(D + "/wt_idle.jpg", cv2.resize(i, (425, 708)))
        if ok: piles()
        if ok and (s.startswith("idle") or s == "close" or time.time() - SCR["t"] > 90 or time.time() < SCR["until"]): scroll(i)
        time.sleep(wait)
    log("end")

if __name__ == "__main__":
    import msvcrt   # 같은 봇이 두 개 뜨면 나중 것은 바로 끝냄(12/16 01:03 교대 스크립트와 손으로 켠 것이 겹쳐 10분 동시 탭)
    _lk = open(D + "/wt.lock", "a+")
    try: _lk.seek(0); msvcrt.locking(_lk.fileno(), msvcrt.LK_NBLCK, 1)
    except OSError: log("another wtbot is running -> exit"); sys.exit(0)
    try: main()
    except BaseException as e:   # 스스로 죽으면 시각·마지막 오류를 남김(밖에서 강제 종료한 것은 안 남음 → 둘을 구분)
        import traceback
        log("CRASH", type(e).__name__, str(e)[:200]); print(traceback.format_exc(), flush=True); raise
