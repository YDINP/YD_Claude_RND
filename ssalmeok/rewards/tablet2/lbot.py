"""Legendale 보조(떠 있는 창, 왼쪽 자리 x0=150 y0=285): 주황 화살표가 보이면 그 아래(가리키는 물건)를 탭,
아래 대사 상자가 떠 있으면 탭해 넘김, 그 밖엔 가만히. 화면 60초 그대로면 STALL.
usage: t2.sh python ssalmeok/rewards/tablet2/lbot.py <분> [간격초] [x0 y0]"""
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
    while os.path.exists(os.environ.get("T2_PAUSE", "D:/Temp/freecash-work/t2/pause")) or os.path.exists("D:/Temp/freecash-work/t2/pause.lbot"): _orig_sleep(2)   # 광고 시청 중엔 탭 멈춤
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
        r = _orig_run(cmd, *a, **k); _rg.giveback(_orig_run, cmd); return r
    except subprocess.TimeoutExpired:
        print(time.strftime("%H:%M:%S"), "adb timeout", flush=True)
        return subprocess.CompletedProcess(cmd, 1, b"", b"")
subprocess.run = _hrun

mins = float(sys.argv[1]) if len(sys.argv) > 1 else 60
gap = float(sys.argv[2]) if len(sys.argv) > 2 else 3
X0, Y0 = (int(v) for v in sys.argv[3:5]) if len(sys.argv) > 4 else (150, 285)
W, H = 850, 1343
ARROW = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "legend_arrow.png"), np.uint8), 1)


AMASK = cv2.inRange(cv2.cvtColor(ARROW, cv2.COLOR_BGR2HSV), (8, 150, 200), (30, 255, 255))


last_act = time.time()


def tap(x, y):
    global last_act
    last_act = time.time()
    x, y = min(max(x, 20), W - 20), min(max(y, 20), H - 20)
    subprocess.run(["adb", "shell", "input", "tap", str(int(X0 + x)), str(int(Y0 + y))], capture_output=True)


ENERGY = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "legend_energy.png"), np.uint8), 1)


def energy(win):   # 밝은 파랑 말풍선 덩어리(폭·높이 30~130, 꽉 찬 사각형에 가까움) — 배경·확대와 무관
    m = cv2.inRange(cv2.cvtColor(win, cv2.COLOR_BGR2HSV), (88, 150, 200), (110, 255, 255)); m[:100] = 0; m[H - 150:] = 0
    _, _, st, _ = cv2.connectedComponentsWithStats(m)
    for x, y, w, h, a in st[1:]:
        if 30 <= w <= 130 and 30 <= h <= 130 and 0.6 < w / h < 1.6 and 800 < a < 12000 and a > 0.5 * w * h:
            r = win[y:y + h, x:x + w]
            if 0.04 < (r.min(axis=2) > 225).mean() < 0.5:   # 말풍선 안 흰 번개·숫자가 있어야 함(폭포·물 오인 방지)
                return int(x + w / 2), int(y + h / 2)
    return None


def ready(win):   # 생산 건물 아래 다 만든 물건(노란 테두리 동그라미) → 눌러 거두기. 보석 근처는 제외
    hsv = cv2.cvtColor(win, cv2.COLOR_BGR2HSV); m = cv2.inRange(hsv, (18, 150, 180), (35, 255, 255)); m[:850] = 0; m[1050:] = 0
    _, _, st, _ = cv2.connectedComponentsWithStats(m)
    for x, y, w, h, a in st[1:]:
        if 90 <= w <= 170 and abs(w - h) < 25 and 0.2 * w * h < a < 0.75 * w * h:
            if (cv2.inRange(hsv[max(0, y - 40):y + h + 40, max(0, x - 40):x + w + 40], (135, 120, 120), (165, 255, 255)) > 0).mean() > 0.01: continue
            return int(x + w / 2), int(y + h / 2)
    return None


def greenbtn(win):   # 아래쪽 초록 버튼(폭 70~400, 높이 35~120) — «적용» 같은 작은 버튼 포함
    m = cv2.inRange(cv2.cvtColor(win, cv2.COLOR_BGR2HSV), (40, 150, 100), (75, 255, 255)); m[:700] = 0
    _, _, st, _ = cv2.connectedComponentsWithStats(m)
    for x, y, w, h, a in st[1:]:
        if 70 <= w <= 400 and 35 <= h <= 120 and a > 0.6 * w * h:
            r = win[y:y + h, x:x + w]
            nb = cv2.cvtColor(win[max(0, y - 60):y + h + 60, max(0, x - 60):x + w + 60], cv2.COLOR_BGR2HSV)
            if (cv2.inRange(nb, (135, 120, 120), (165, 255, 255)) > 0).mean() > 0.01: continue   # 근처에 보석(보라) = 보석 쓰는 버튼(칸 열기·가속) → 절대 안 누름
            if (r.min(axis=2) > 185).mean() > 0.02:   # 버튼 글씨(밝은 흰색)가 있어야 버튼. 덤불·잔디 오인 방지
                return int(x + w / 2), int(y + h / 2)
    return None


gtaps, gblock = [], []
skip_off, skips = 0, []
qn = 1
mq, sw = 0, 0
end = time.time() + mins * 60
prev, still, n, last_obj, last_full, same, last_arrow, last_quest = None, 0, 0, 0, 0, 0, None, 0
while time.time() < end:
    _rg.paywall(_orig_run, _orig_sleep)   # 탭과 무관하게 매 바퀴 Play 결제 시트·스토어가 앞이면 즉시 뒤로 + STALL
    img = _grab(LIVE)
    if time.time() - last_full > 90:   # 화살표는 스트림 화질로 안 잡혀 90초마다 한 번 원본 캡처(네트워크로 ~20초 걸림)
        last_full = time.time()
        try:
            r = subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True, timeout=40)
            full = cv2.imdecode(np.frombuffer(r.stdout, np.uint8), 1) if r.stdout else None
            if full is not None and (img is None or full.shape == img.shape): img = full
        except subprocess.TimeoutExpired:
            print(time.strftime("%H:%M:%S"), "screencap timeout", flush=True)
    if img is None or img.shape[1] < img.shape[0]:
        time.sleep(gap); continue
    win = img[Y0:Y0 + H, X0:X0 + W]
    wm = cv2.inRange(cv2.cvtColor(win, cv2.COLOR_BGR2HSV), (8, 150, 180), (30, 255, 255))   # 주황 부분만 모양으로 비교(배경 무관)
    _, sc, _, loc = cv2.minMaxLoc(cv2.matchTemplate(wm, AMASK, cv2.TM_CCOEFF_NORMED))
    box = win[H - 105:H - 60, 130:500].reshape(-1, 3).mean(0)      # 아래 흰 대사 상자
    box2 = win[H - 105:H - 60, 300:700].reshape(-1, 3).mean(0)     # 말하는 사람이 왼쪽이면 상자는 오른쪽
    dark = (cv2.cvtColor(win[H - 110:H - 55, 130:700], cv2.COLOR_BGR2GRAY) < 110).mean()
    if sc > 0.7:
        same = same + 1 if last_arrow and abs(loc[0] - last_arrow[0]) + abs(loc[1] - last_arrow[1]) < 30 else 0
        last_arrow = loc
        if same >= 10:   # 같은 자리 화살표를 10번 눌러도 안 넘어감 → 손이 필요(쓸기·끌기·작은 버튼 등)
            print(time.strftime("%H:%M:%S"), "STALL arrow repeat", loc, flush=True); same = 0; time.sleep(60); continue
        tap(loc[0] + 40, loc[1] + 170); n += 1; mq = 0   # 화살표 끝(+120) 바로 아래. 너무 멀면 배치 중 물건을 밀어냄
        print(time.strftime("%H:%M:%S"), "arrow", n, round(float(sc), 2), flush=True)
    elif ready(win):
        mq = 0; tap(*ready(win)); print(time.strftime("%H:%M:%S"), "collect", flush=True)
    elif greenbtn(win) and not any(abs(greenbtn(win)[0] - b[0]) < 40 and abs(greenbtn(win)[1] - b[1]) < 40 and time.time() < b[2] for b in gblock):
        mq = 0; tap(*greenbtn(win)); print(time.strftime("%H:%M:%S"), "green button", flush=True)   # 레벨업 «대단해요» 등
        g = greenbtn(win); gtaps = [t for t in gtaps if time.time() - t[2] < 20 and abs(t[0] - g[0]) < 40 and abs(t[1] - g[1]) < 40] + [(g[0], g[1], time.time())]
        if len(gtaps) >= 4: gblock.append((g[0], g[1], time.time() + 180)); gtaps = []; print(time.strftime("%H:%M:%S"), "green block 3min + close window", g, flush=True); time.sleep(1); tap(812, 40)   # 재료 부족 «주기»·가득 찬 «생산» → 오른쪽 위 빨간 X 로 창 닫고 다른 일   # 같은 초록 버튼 4번 눌러도 그대로(생산 칸 가득 등) → 3분 무시
    elif time.time() - last_obj > 6 and energy(win):     # 번개 말풍선 붙은 물건(나무·바위) = 에너지로 치울 수 있음
        mq = 0; x, y = energy(win); tap(x, y + 150); last_obj = time.time(); print(time.strftime("%H:%M:%S"), "clear", (x, y), flush=True)
    elif time.time() > skip_off and (lambda c: abs(c[0] - 174) < 20 and abs(c[1] - 214) < 20 and abs(c[2] - 232) < 20)(win[36:42, 700:780].reshape(-1, 3).mean(0)) and (cv2.cvtColor(win[28:68, 700:790], cv2.COLOR_BGR2GRAY) < 120).mean() > 0.03:   # 글씨(어두운 픽셀) 있어야 — 크림색 기둥 오인 방지
        tap(745, 48); print(time.strftime("%H:%M:%S"), "skip", flush=True)   # 오른쪽 위 «건너뛰기»(컷신)
        skips = [t for t in skips if time.time() - t < 20] + [time.time()]
        if len(skips) >= 3: skip_off = time.time() + 300; skips = []; print(time.strftime("%H:%M:%S"), "skip off 5min (오인)", flush=True)
    elif (box.min() > 195 or box2.min() > 195) and dark > 0.02:   # 대사 상자 = 밝은 크림색 + 어두운 글씨. 안개는 글씨가 없음
        mq = 0; tap(500, H - 80); print(time.strftime("%H:%M:%S"), "dialog", flush=True)
    elif time.time() - max(last_act, last_quest) > 40 and mq >= 3:   # 돋보기 3번 연속 헛걸음 = 대상이 화면 밖·잠금 → 지도를 돌아가며 끌어 새 할 일(번개·수확물) 찾기
        last_quest = time.time(); mq = 1
        dx, dy = [(300, 0), (0, 300), (-300, 0), (0, -300)][sw % 4]; sw += 1
        cx, cy = X0 + W // 2, Y0 + H // 2
        tap(796, 48); time.sleep(1.5)   # 돋보기가 연 창(재료 부족 등)이 떠 있으면 끌기가 안 먹음 → 오른쪽 위 X 먼저
        sx, sy = cx - dx // 2, cy - dy // 2   # input swipe 는 이 창에서 무효(프레임 차 0.08) → motionevent 로 끌기(차 50)
        mv = "; ".join(f"input motionevent MOVE {sx + dx * i // 4} {sy + dy * i // 4}; sleep 0.1" for i in range(1, 5))
        subprocess.run(["adb", "shell", f"input motionevent DOWN {sx} {sy}; sleep 0.1; {mv}; sleep 0.3; input motionevent UP {sx + dx} {sy + dy}"], capture_output=True)
        print(time.strftime("%H:%M:%S"), "explore pan", (dx, dy), flush=True)
    elif time.time() - max(last_act, last_quest) > 40:   # 40초 넘게 아무 동작도 없으면(물결 애니메이션 때문에 화면 정지로는 못 잡음)   # 30초 넘게 할 일이 없으면 왼쪽 위 임무 → 돋보기(화면이 할 일로 이동)
        last_quest = time.time()
        qn = (qn + 1) % 2   # 임무 둘을 번갈아(첫 임무가 재료 부족으로 막혀도 둘째 진행)
        tap(94, 99 + 64 * qn); time.sleep(2.5); tap(422, 147 + 62 * qn); time.sleep(3)
        tap(W // 2, H // 2); time.sleep(0.8); tap(W // 2, H // 2)   # 돋보기가 가운데로 옮긴 대상(수리할 건물 등)을 눌러 창 열기 → 다음 바퀴에 연두 «적용»·«주기»
        mq += 1; print(time.strftime("%H:%M:%S"), "quest magnifier", qn, flush=True)
    small = cv2.resize(win, (85, 134)).astype(np.int16)
    if prev is not None and np.abs(small - prev).mean() < 1.5:
        still += 1
        if still * gap >= 60:
            print(time.strftime("%H:%M:%S"), "STALL", flush=True); still = 0
    else:
        still = 0
    prev = small
    time.sleep(gap)
print("done", n)
