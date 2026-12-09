"""기적의 검 보조: 왼쪽 퀘스트 칸(두루마리+«퀘스트» 아이콘)이 보일 때만 그 칸을 눌러 자동 퀘스트를 잇는다.
usage: t2.sh python ssalmeok/rewards/tablet2/mbot.py <분> [간격초] [x0 y0]
x0,y0 = 떠 있는 창 안 게임 화면 왼쪽 위(스크린샷 픽셀). 기본 430 284 (창 폭 846)."""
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
    while os.path.exists(os.environ.get("T2_PAUSE", "D:/Temp/freecash-work/t2/pause")) or os.path.exists("D:/Temp/freecash-work/t2/pause.mbot"): _orig_sleep(2)   # 광고 시청 중엔 탭 멈춤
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
gap = float(sys.argv[2]) if len(sys.argv) > 2 else 15
x0 = int(sys.argv[3]) if len(sys.argv) > 4 else 430
y0 = int(sys.argv[4]) if len(sys.argv) > 4 else 284
REF = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "miracle_quest_icon.png"), np.uint8), 1)
AUTO = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "miracle_autoenhance.png"), np.uint8), 1)
AUTO_AT, AUTO_TAP, BACK_TAP = (485, 876), (552, 898), (50, 1306)   # 강화 화면 «자동강화» 버튼, 왼쪽 아래 «뒤로»
ICON = (0, 876)        # icon top-left relative to game origin
TAP = (116, 911)       # quest text, relative
_rg.EXEMPT.add((x0 + TAP[0], y0 + TAP[1]))   # 퀘스트 칸 탭은 원래 계속 같은 자리


def adb(*a, out=False):
    r = subprocess.run(["adb", *a], capture_output=True)
    return r.stdout if out else None


end = time.time() + mins * 60
n = 0
last_ok = time.time()
warned = False
prev_loop = time.time()
while time.time() < end:
    _rg.paywall(_orig_run, _orig_sleep)   # 탭과 무관하게 매 바퀴 Play 결제 시트·스토어가 앞이면 즉시 뒤로 + STALL
    if time.time() - prev_loop > 90 or os.path.exists("D:/Temp/freecash-work/t2/pause.mbot"): last_ok = time.time()   # 손 조작 일시정지 중·직후엔 퀘스트 칸 없음을 세지 않음
    prev_loop = time.time()
    img = _grab(LIVE)
    noq = time.time() - last_ok
    if noq >= 300:   # 퀘스트 칸이 5분째 안 보임 = 보스 패배·던전 끝 화면에 갇힘 → 오른쪽 «나가기» → «확인»
        adb("shell", "input", "tap", str(x0 + 800), str(y0 + 878)); time.sleep(2.5)
        adb("shell", "input", "tap", str(x0 + 533), str(y0 + 986))
        print(time.strftime("%H:%M:%S"), "STALL no-quest 5min -> exit/confirm", flush=True); last_ok = time.time(); warned = False
    elif noq >= 60 and not warned:   # 던전·월드보스 자동 전투 중엔 퀘스트 칸이 없음 → 기다림
        print(time.strftime("%H:%M:%S"), "no quest panel (dungeon/boss?) - wait", flush=True); warned = True
    if img is not None and img.shape[1] > img.shape[0]:
        ay, ax = y0 + AUTO_AT[1], x0 + AUTO_AT[0]
        sub = img[ay - 30:ay + AUTO.shape[0] + 30, ax - 30:ax + AUTO.shape[1] + 30]
        if sub.shape[0] >= AUTO.shape[0] and cv2.matchTemplate(sub, AUTO, cv2.TM_CCOEFF_NORMED).max() > 0.7:
            adb("shell", "input", "tap", str(x0 + AUTO_TAP[0]), str(y0 + AUTO_TAP[1]))
            time.sleep(4)
            adb("shell", "input", "tap", str(x0 + BACK_TAP[0]), str(y0 + BACK_TAP[1]))
            print(time.strftime("%H:%M:%S"), "auto enhance", flush=True)
            last_ok = time.time()
            time.sleep(gap)
            continue
        y, x = y0 + ICON[1], x0 + ICON[0]
        area = img[y - 30:y + REF.shape[0] + 30, x - 30:x + REF.shape[1] + 30]
        if area.shape[0] >= REF.shape[0] and area.shape[1] >= REF.shape[1]:
            score = cv2.matchTemplate(area, REF, cv2.TM_CCOEFF_NORMED).max()
            if score > 0.55:
                adb("shell", "input", "tap", str(x0 + TAP[0]), str(y0 + TAP[1]))
                n += 1
                print(time.strftime("%H:%M:%S"), "quest tap", n, round(float(score), 2), flush=True)
                last_ok = time.time(); warned = False
    time.sleep(gap)
print("done", n)
