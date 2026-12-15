"""후더덕 서바이벌(Duck Survival, com.mrtgd2kr.google) 1차 봇 — 떠 있는 창(오른쪽 칸).
스킬 선택이면 Hot 카드(없으면 가운데), 노란 «획득»·«건설» 버튼, 보라 «전투» 버튼만 누른다. 그 외엔 조이스틱을 짧게 돌려 회피.
결제·광고·상점 버튼은 누를 좌표가 없음. 포커스가 다른 앱이면 아무것도 안 함. pause.duck 있으면 멈춤.
usage: t2.sh python ssalmeok/rewards/tablet2/dkbot.py <분> [x0 y0]"""
import os, sys, time, math, subprocess, cv2, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "freecash", "scripts"))
from livegrab import grab
LIVE = "D:/Temp/freecash-work/t2/live"; PAUSE = "D:/Temp/freecash-work/t2/pause.duck"
mins = float(sys.argv[1]) if len(sys.argv) > 1 else 30
X0, Y0 = (int(v) for v in sys.argv[2:4]) if len(sys.argv) > 3 else (1960, 211)
GX, GY = X0, Y0 + 74          # 게임 영역(캡션 74px 아래), 850x1343
JX, JY = GX + 424, GY + 1115  # 조이스틱 중심
PKG = "com.mrtgd2kr.google"

def log(*a): print(time.strftime("%m/%d %H:%M:%S"), *a, flush=True)
def sh(c): return subprocess.run(["adb", "shell", c], capture_output=True, timeout=20).stdout.decode("utf-8", "replace")
LAST = {"k": None, "n": 0, "img": None}; COOL = {}; PROG = [time.time()]
def tap(x, y, why):
    k = why.split()[0]
    if time.time() < COOL.get(k, 0): return
    w = frame(); same = w is not None and LAST["img"] is not None and cv2.absdiff(cv2.resize(w, (85, 134)), LAST["img"]).mean() < 6
    LAST["n"] = LAST["n"] + 1 if (k == LAST["k"] and same) else 1; LAST["k"] = k
    if w is not None: LAST["img"] = cv2.resize(w, (85, 134))
    if LAST["n"] >= 3:   # 같은 탭 3번에도 화면 그대로면 그 규칙 2분 쉼
        COOL[k] = time.time() + 120; LAST["n"] = 0; log("REPEAT", k, "3x no change -> cooldown 120s"); return
    sh(f"input tap {GX + x} {GY + y}"); log("tap", why, (x, y))
    if k in ("skill", "get", "start(lobby)"): PROG[0] = time.time()   # 진행 지표: 스킬 선택·획득·판 시작
def focused(): return PKG + "/com.yinhan.xsdk.SActivity" in sh("dumpsys window | grep -m1 mCurrentFocus")   # 같은 패키지의 AdActivity(광고) 위에서는 아무것도 안 누름
def frame():
    im = grab(LIVE)
    return None if im is None else im[GY:GY + 1343, GX:GX + 850]
def ratio(hsv, x0, y0, x1, y1, lo, hi): return (cv2.inRange(hsv[y0:y1, x0:x1], lo, hi) > 0).mean()

YEL = ((15, 120, 170), (35, 255, 255)); RED = ((0, 150, 150), (8, 255, 255)); PUR = ((120, 60, 80), (160, 255, 255))
CARDS = (190, 424, 660)
DK = [0]

def step(w):
    hsv = cv2.cvtColor(w, cv2.COLOR_BGR2HSV); v = hsv[..., 2]
    dark = v[0:120].mean() < 60
    # 스킬 선택: 어두운 배경 + 세 카드 윗부분 노랑
    if dark and all(ratio(hsv, cx - 80, 400, cx + 80, 430, *YEL) > 0.3 for cx in CARDS):
        hot = [ratio(hsv, cx + 20, 330, cx + 130, 400, *RED) for cx in CARDS]
        i = int(np.argmax(hot)) if max(hot) > 0.05 else 1
        tap(CARDS[i], 620, f"skill card {i} hot={[round(h, 2) for h in hot]}"); return 2.5
    # 노란 큰 버튼(획득 1216 / 건설 1040) — 화면 가운데 아래
    ov = v[200:1250, 0:40].mean() < 45   # 덮개 창(건설 패널·획득 창)일 때만 노란 버튼 — 12/15 00:52 맵의 주황 흙길을 건설 버튼으로 오인해 9초마다 헛탭
    for by, name, need_ov in ((1216, "get", True), (1040, "build", True), (1000, "start(lobby)", False)):
        if (ov or not need_ov) and ratio(hsv, 330, by - 30, 520, by + 30, *YEL) > 0.55:
            tap(424, by, name); return 2.5
    # «빈 곳을 눌러 닫기» 창(레벨 증가 등): 어두운 화면 + 아래 가운데 노란 화살표 원
    if v[200:1250, 0:40].mean() < 45 and v[0:150].mean() < 50:   # 덮개 창(왼쪽 띠·윗부분이 어두움, 게임·로비는 145+) 두 번 연속이면 왼쪽 빈 곳 탭
        DK[0] += 1
        if DK[0] >= 2: DK[0] = 0; tap(80, 800, "close dark overlay (tap empty)"); return 2
        return 1
    DK[0] = 0
    # 전투 버튼(오른쪽 아래 보라 원)
    if ratio(hsv, 700, 1010, 830, 1110, *PUR) > 0.25 and not dark:
        tap(770, 1070, "battle"); return 3
    return 0

def main():
    t_end = time.time() + mins * 60; ang = 0; n = 0
    log("start", X0, Y0, mins)
    while time.time() < t_end:
        if os.path.exists(PAUSE): time.sleep(3); PROG[0] = time.time(); continue
        if time.time() - PROG[0] > 600:   # 10분 동안 스킬 선택·획득·판 시작이 없으면 정체 → 멈추고 STALL(stall-watch 가 잡음)
            open(PAUSE, "w").close(); cv2.imwrite("D:/Temp/freecash-work/t2/duck_stall.jpg", cv2.resize(frame(), (425, 672))); log("STALL no progress 10 min -> pause.duck"); continue
        if not focused(): time.sleep(5); continue
        w = frame()
        if w is None: time.sleep(2); continue
        d = step(w)
        if d: time.sleep(d); continue
        ang = (ang + 60) % 360; r = 120
        x, y = int(JX + r * math.cos(math.radians(ang))), int(JY - r * math.sin(math.radians(ang)))
        sh(f"input swipe {JX} {JY} {x} {y} 900"); n += 1
        if n % 40 == 0: cv2.imwrite("D:/Temp/freecash-work/t2/duck_last.jpg", cv2.resize(w, (425, 672)))
    log("end")

if __name__ == "__main__": main()
