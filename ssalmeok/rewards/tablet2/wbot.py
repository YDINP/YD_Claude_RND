# Wood Block Jam(net.happywit.wood.block.jam) 봇 — 오른쪽 칸. 판을 읽어 BFS 로 풀고 motionevent 드래그(input swipe 은 안 먹음)
# 누르는 것: 블록 드래그, «LEVEL COMPLETED» 아래 «다음», 홈 화면 «수준 N»(같은 자리) 뿐. 코인·광고·하트 충전·부스터는 안 누름
import os, subprocess, sys, time, random, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "freecash", "scripts"))
import repeatguard as _rg, wbparse as wp
from livegrab import grab as _grab
LIVE = os.environ.get("T2_LIVE", "D:/Temp/freecash-work/t2/live")
X0, Y0, W, H = 1960, 211, 850, 1417
PKG = "net.happywit.wood.block.jam"
DONE = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "wood_complete.png"), np.uint8), 1)
_rf = lambda n: cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", n), np.uint8), 1)
TIMEOUT, FAIL, UNLOCK, PACK = _rf("wood_timeout.png"), _rf("wood_fail.png"), _rf("wood_unlock.png"), _rf("wood_pack.png")   # UNLOCK = «터놓다» 무료 도구 받기   # 시간 연장 창(코인·광고·₩팩 — X만), 실패 창(무료 «다시 시도»)
NEWEL = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "wood_newelem.png"), np.uint8), 1)
_hp = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "wood_home.png")
HOME = cv2.imdecode(np.fromfile(_hp, np.uint8), 1) if os.path.exists(_hp) else None
log = lambda *a: print(time.strftime("%H:%M:%S"), *a, flush=True)


def paused():
    return os.path.exists("D:/Temp/freecash-work/t2/pause") or os.path.exists("D:/Temp/freecash-work/t2/pause.wbot")


def sh(cmd, t=60):
    while paused(): time.sleep(2)
    try: return subprocess.run(["adb", "shell", cmd], capture_output=True, timeout=t).stdout.decode(errors="ignore")
    except subprocess.TimeoutExpired: log("adb timeout"); return ""


def tap(x, y):
    if _rg.paywall(subprocess.run, time.sleep): return
    _rg.check(int(x), int(y))
    x, y = X0 + int(x) + random.randint(-4, 4), Y0 + int(y) + random.randint(-4, 4)
    sh(f"input motionevent DOWN {x} {y}; sleep 0.12; input motionevent UP {x} {y}")


def drag(a, b):
    if _rg.paywall(subprocess.run, time.sleep): return
    x1, y1, x2, y2 = X0 + a[0], Y0 + a[1], X0 + b[0], Y0 + b[1]
    c = f"input motionevent DOWN {x1} {y1}; sleep 0.3"
    for i in range(1, 7): c += f"; input motionevent MOVE {x1 + (x2 - x1) * i // 6} {y1 + (y2 - y1) * i // 6}; sleep 0.04"
    sh(c + f"; sleep 0.3; input motionevent UP {x2} {y2}")


def greenbtn(win):   # 화면 아래쪽 넓은 초록 버튼(다음 / 수준 N)
    m = cv2.inRange(cv2.cvtColor(win, cv2.COLOR_BGR2HSV), (40, 120, 150), (75, 255, 255)); m[:850] = 0; m[1200:] = 0
    _, _, st, c = cv2.connectedComponentsWithStats(m)
    for k, (x, y, w, h, a) in enumerate(st[1:], 1):
        if 180 <= w <= 380 and 45 <= h <= 130: return int(c[k][0]), int(c[k][1])
    return None


def run_plan(b, path):
    bl = wp.blocks(b); off = [(0, 0)] * len(bl)
    for i, side, k, ex in path:
        y, x = min(bl[i][1]); y += off[i][0]; x += off[i][1]
        dy, dx = wp.DIRS[side]
        a = b["P"](x + .5, y + .5); z = b["P"](x + .5 + dx * k, y + .5 + dy * k)
        drag((int(a[0]), int(a[1]) - 8), (int(z[0]), int(z[1]) - 8))
        off[i] = (off[i][0] + dy * k, off[i][1] + dx * k)
        time.sleep(0.6 if ex else 0.2)


CAP = "D:/Temp/freecash-work/t2/wcap.raw"
mins = float(sys.argv[1]) if len(sys.argv) > 1 else 60
end = time.time() + mins * 60
last_act, ad_since, fails, lastsig, dims = time.time(), 0, 0, None, None
while time.time() < end:
    top = sh("dumpsys activity activities | grep topResumedActivity", 30)
    if "com.android.vending" in top: _rg.paywall(subprocess.run, time.sleep); continue
    ad = PKG in top and "BlockJamActivity" not in top
    if ad:
        ad_since = ad_since or time.time()
        if 40 < time.time() - ad_since < 300 and int(time.time() - ad_since) % 30 < 4:   # 광고 정지: 강제 종료하면 이후 흰 화면이 몇 시간 감 → 뒤로 가기만, 5분 넘으면 재실행
            subprocess.run(["adb", "shell", f"input tap {X0 + 425} {Y0 + 25}; sleep 0.4; input keyevent 4"], capture_output=True)   # 12/11 이 창 윗막대로 포커스 먼저(안 하면 뒤로가기가 Goblin 으로 감)
        if time.time() - ad_since > 300:
            sh(f"t0=$(cmd activity stack list | grep wood.block | grep -o taskId=[0-9]* | cut -d= -f2); am stack remove $t0; sleep 3; am start --windowingMode 5 -n {PKG}/.BlockJamActivity >/dev/null; sleep 1; t=$(cmd activity stack list | grep wood.block | grep -o taskId=[0-9]* | cut -d= -f2); cmd activity task resize $t 1960 211 2810 1628")
            log("STALL ad stuck -> recents remove + relaunch (no force-stop)"); ad_since = 0; time.sleep(25)
        time.sleep(3); continue
    ad_since = 0
    while paused(): time.sleep(2)
    try:   # 오른쪽 칸 행만 원시(RGBA)로 받기 — PNG 전체(~20초) 대신 ~9초. 라이브 JPEG 는 흐려서 판 인식 실패
        with open(CAP, "wb") as f: subprocess.run(["adb", "exec-out", f"screencap | tail -c +{16 + Y0 * 2944 * 4 + 1} | head -c {H * 2944 * 4}"], stdout=f, timeout=60)
        a = np.fromfile(CAP, np.uint8)
        win = np.ascontiguousarray(a.reshape(H, 2944, 4)[:, X0:X0 + W, 2::-1]) if a.size == H * 2944 * 4 else None
    except subprocess.TimeoutExpired: win = None
    if win is None or win.mean() < 3: time.sleep(2); continue
    if cv2.matchTemplate(win[300:560, 150:700], DONE, cv2.TM_CCOEFF_NORMED).max() > 0.7:
        g = greenbtn(win)
        if g: tap(*g); log("level done -> next"); dims = None; last_act = time.time(); fails = 0; time.sleep(6); continue
    if cv2.matchTemplate(win[300:460, 200:650], PACK, cv2.TM_CCOEFF_NORMED).max() > 0.75:   # «첫 입금 선물 패키지» ₩ 결제창 → X만
        tap(662, 403); log("paid pack popup -> X"); time.sleep(3); continue
    if cv2.matchTemplate(win[230:400, 150:700], TIMEOUT, cv2.TM_CCOEFF_NORMED).max() > 0.75:
        tap(660, 309); log("STALL time-out popup -> X (no coins/ad/pack)"); time.sleep(3); continue
    if cv2.matchTemplate(win[760:920, 180:680], FAIL, cv2.TM_CCOEFF_NORMED).max() > 0.75:
        tap(424, 936); log("level failed -> retry (free)"); dims = None; last_act = time.time(); fails = 0; time.sleep(5); continue
    if cv2.matchTemplate(win[400:560, 250:600], UNLOCK, cv2.TM_CCOEFF_NORMED).max() > 0.8:
        g = greenbtn(win)
        if g: tap(*g); log("free tool unlock -> 받기"); last_act = time.time(); time.sleep(4); continue
    if cv2.matchTemplate(win[740:900, 200:650], NEWEL, cv2.TM_CCOEFF_NORMED).max() > 0.75:   # «새로운 요소 잠금 해제» 안내 → 무료 «계속하기»
        g = greenbtn(win)
        if g: tap(*g); log("new element popup -> continue"); last_act = time.time(); time.sleep(4); continue
    if HOME is not None and cv2.matchTemplate(win[250:560, 150:700], HOME, cv2.TM_CCOEFF_NORMED).max() > 0.75:   # 홈(WOOD BLOCK JAM 로고) 일 때만 «수준 N»
        g = greenbtn(win)
        if g: tap(*g); log("home -> level button", g); dims = None; last_act = time.time(); time.sleep(6); continue
    try: b = wp.parse(win, dims)
    except Exception as e: log('parse error', repr(e)); b = None
    if b is None:
        if time.time() - last_act > 60: log("STALL no board/button 60s"); cv2.imwrite("D:/Temp/freecash-work/t2/wbot_stall.png", win); last_act = time.time()
        time.sleep(2); continue
    bl = wp.blocks(b)
    if not bl: time.sleep(2); continue
    if dims is None: dims = (b["C"], b["R"])
    sig = (b["C"], b["R"], tuple(bl))
    t0 = time.time(); path = wp.solve(b, limit=150000)
    if not path:   # 위 변 보정 없이 다시 읽어 봄(판마다 맞는 쪽이 다름)
        try:
            b2 = wp.parse(win, dims, shift=False)
            p2 = wp.solve(b2, limit=150000) if b2 else None
            if p2: b, path, bl = b2, p2, wp.blocks(b2)
        except Exception as e: log("parse2 error", repr(e))
    if not path:
        fails += 1
        if fails in (3, 30): log("STALL no solution", b["C"], b["R"], [(h, len(c)) for h, c in bl], b["gate"]); cv2.imwrite("D:/Temp/freecash-work/t2/wbot_stall.png", win)
        time.sleep(3); continue
    if sig == lastsig: fails += 1
    if fails >= 4: log("STALL same board after plan x4"); cv2.imwrite("D:/Temp/freecash-work/t2/wbot_stall.png", win); fails = 0; time.sleep(30)
    lastsig = sig
    log("board", b["C"], "x", b["R"], "blocks", len(bl), "moves", len(path), "solve %.1fs" % (time.time() - t0))
    run_plan(b, path); last_act = time.time(); time.sleep(2)
log("done")
