import os, subprocess, sys, time, numpy as np, cv2

import os, sys  # livegrab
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
    while os.path.exists(os.environ.get("T2_PAUSE", "D:/Temp/freecash-work/t2/pause")) or os.path.exists("D:/Temp/freecash-work/t2/pause.sobot"): _orig_sleep(2)   # 광고 시청 중엔 탭 멈춤
    if isinstance(cmd, list) and len(cmd) >= 6 and cmd[-3:-2] == ["tap"]:
        if _rg.paywall(_orig_run, _orig_sleep):   # Play 결제 시트·스토어가 앞이면 탭 안 함
            return subprocess.CompletedProcess(cmd, 1, b"", b"")
        _rg.check(int(float(cmd[-2])), int(float(cmd[-1])), _orig_sleep)
        cmd = cmd[:-2] + [str(int(float(cmd[-2])) + _r.randint(-4, 4)), str(int(float(cmd[-1])) + _r.randint(-4, 4))]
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
mins = float(sys.argv[1]) if len(sys.argv) > 1 else 60
X0, Y0, W, H = 1960, 211, 850, 1417
DONE = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "screw_complete.png"), np.uint8), 1)   # 한글 경로라 imread 불가


def nextbtn(win):   # 허용 목록: «LEVEL COMPLETED» 글자가 보일 때만 그 아래 초록 «다음» (다른 초록 버튼은 안 누름)
    if cv2.matchTemplate(win[300:600, 150:700], DONE, cv2.TM_CCOEFF_NORMED).max() < 0.75: return None
    m = cv2.inRange(cv2.cvtColor(win, cv2.COLOR_BGR2HSV), (40, 120, 150), (75, 255, 255)); m[:850] = 0; m[1100:] = 0
    _, _, st, c = cv2.connectedComponentsWithStats(m)
    for k, (x, y, w, h, a) in enumerate(st[1:], 1):
        if 180 <= w <= 300 and 50 <= h <= 110: return int(c[k][0]), int(c[k][1])
    return None


def tap(x, y):
    subprocess.run(["adb", "shell", "input", "tap", str(int(X0 + x)), str(int(Y0 + y))], capture_output=True)


def hdist(a, b):
    if BROWN in (a, b): return 0 if a == b else 99
    d = abs(int(a) - int(b)) % 180
    return min(d, 180 - d)


def blobs(hsv, y0, y1, amin, amax, smin=140, vmin=120):
    m = cv2.inRange(hsv[y0:y1], (0, smin, vmin), (180, 255, 255))
    _, lab, st, cen = cv2.connectedComponentsWithStats(m)
    out = []
    for k, (x, y, w, h, a) in enumerate(st[1:], 1):
        if amin <= a <= amax:
            hue = int(np.median(hsv[y0:y1][lab == k][:, 0]))
            out.append((int(cen[k][0]), int(cen[k][1]) + y0, w, h, a, hue))
    return out


BROWN = 200   # 갈색은 색조가 주황과 같아 채도·밝기로 따로 구분(가상 색 코드)


def boxes(hsv):   # 위쪽 색 상자(잠긴 회색 «더 놓다» 칸은 채도 낮아 제외 — 광고 칸이라 절대 안 누름). 상자 아래 띠만 잡혀도 인정
    out = [b for b in blobs(hsv, 150, 320, 900, 30000) if b[2] > 80 and b[3] >= 16]   # 스트림(jpeg)에선 띠가 더 얇게 잡힘
    m = cv2.inRange(hsv[150:320], (5, 35, 50), (35, 150, 145))
    _, _, st, c = cv2.connectedComponentsWithStats(m)
    out += [(int(c[k][0]), int(c[k][1]) + 150, w, h, a, BROWN) for k, (x, y, w, h, a) in enumerate(st[1:], 1) if a >= 900 and w > 80 and h >= 16]
    return out


BANDS = [(0, 8, 150, 255, 130, 255, 4), (172, 180, 150, 255, 130, 255, 176), (22, 34, 150, 255, 130, 255, 28), (38, 85, 150, 255, 130, 255, 61),
         (90, 128, 150, 255, 130, 255, 109), (130, 171, 150, 255, 130, 255, 150), (5, 35, 35, 150, 50, 145, BROWN)]


def screws(hsv):  # 색 띠별로 나눠 찾음(노란 나사가 주황 콘에, 빨간 나사가 체리에 붙어도 따로 잡히게) — 작은 동그라미만
    out = []
    sub = hsv[380:1080]   # 아래 도구 줄(드릴 등) 제외
    for lo, hi, s0, s1, v0, v1, code in BANDS:
        m = cv2.inRange(sub, (lo, s0, v0), (hi, s1, v1))
        _, _, st, cen = cv2.connectedComponentsWithStats(m)
        for k, (x, y, w, h, a) in enumerate(st[1:], 1):
            if 150 <= a <= 1600 and 10 <= w <= 50 and 10 <= h <= 50 and abs(w - h) <= 20 and a > 0.45 * w * h:
                if 90 < cen[k][0] < 760: out.append((int(cen[k][0]), int(cen[k][1]) + 380, code))   # 왼쪽 코인·슬라이더 UI 제외
    return out


def holding(hsv):  # 상자 아래 대기 칸(회색 점 5개)에 들어간 나사 수
    return len([b for b in blobs(hsv, 300, 370, 120, 2000) if b[2] < 60])


end = time.time() + mins * 60
prev, still, rot, last_act = None, 0, 0, time.time()
tried, ban = [], []   # 같은 자리 두 번 눌러도 그대로면(체리 반사광 등) 2분간 제외
while time.time() < end:
    _rg.paywall(_orig_run, _orig_sleep)
    img = _grab(LIVE)
    if img is None or img.shape[1] < img.shape[0]:
        time.sleep(2); continue
    win = img[Y0:Y0 + H, X0:X0 + W]
    hsv = cv2.cvtColor(win, cv2.COLOR_BGR2HSV)
    nb = nextbtn(win)
    if nb:
        tap(*nb); last_act = time.time(); rot = 0; print(time.strftime("%H:%M:%S"), "level done -> next", flush=True); time.sleep(5); continue
    bx, sc, hold = boxes(hsv), screws(hsv), holding(hsv)
    ban = [b for b in ban if time.time() - b[2] < 120]
    sc = [q for q in sc if not any(abs(q[0] - b[0]) < 20 and abs(q[1] - b[1]) < 20 for b in ban)]
    want = [s for s in sc if any(hdist(s[2], b[5]) <= 8 for b in bx)]
    if want:
        s = min(want, key=lambda s: s[1])
        tried = [t for t in tried if abs(t[0] - s[0]) < 20 and abs(t[1] - s[1]) < 20] + [s]
        if len(tried) >= 3: ban.append((s[0], s[1], time.time())); tried = []; print(time.strftime("%H:%M:%S"), "ban", s, flush=True); continue
        tap(s[0], s[1]); last_act = time.time(); rot = 0
        print(time.strftime("%H:%M:%S"), "screw", s, "boxes", [b[5] for b in bx], "hold", hold, flush=True)
        time.sleep(1.2)
    elif sc and bx and hold <= 2:   # 맞는 색이 안 보이면 대기 칸에 하나(5칸 중 3칸 이상 남을 때만)
        s = sc[0]; tap(s[0], s[1]); last_act = time.time()
        print(time.strftime("%H:%M:%S"), "screw->hold", s, "hold", hold, flush=True)
        time.sleep(1.2)
    elif bx:   # 맞는 나사가 안 보임 → 모형 돌리기
        rot += 1; d = 1 if rot % 8 < 4 else -1
        if rot % 2:   # 가로 회전
            a, b = (X0 + 425 - 220 * d, Y0 + 900), (X0 + 425 + 220 * d, Y0 + 900)
        else:         # 세로 회전(밑면·윗면 나사)
            a, b = (X0 + 425, Y0 + 900 - 200 * d), (X0 + 425, Y0 + 900 + 200 * d)
        subprocess.run(["adb", "shell", "input", "swipe", str(a[0]), str(a[1]), str(b[0]), str(b[1]), "500"], capture_output=True)
        if rot % 20 == 0: print(time.strftime("%H:%M:%S"), "STALL rotate 20x no matching screw", "boxes", [b_[5] for b_ in bx], "hold", hold, flush=True)
        else: print(time.strftime("%H:%M:%S"), "rotate", d, "boxes", [b_[5] for b_ in bx], "screws", len(sc), flush=True)
        last_act = time.time()
        time.sleep(1.5)
    else:
        time.sleep(2)
    if time.time() - last_act > 60:   # 상자도 나사도 없는 화면(판 끝·팝업) 1분 → 총괄이 보고 버튼 허용 목록에 추가
        print(time.strftime("%H:%M:%S"), "STALL no boxes/screws 60s", flush=True); last_act = time.time()
    time.sleep(0.5)
print("done")
