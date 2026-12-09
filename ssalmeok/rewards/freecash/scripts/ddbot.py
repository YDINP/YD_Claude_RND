# Drop Merge : Number Puzzle(com.superbox.aos.drop2048) 자동 플레이 — 전체 화면 전용(TimeBucks 오퍼)
# 5열에 숫자 블록을 떨어뜨려 같은 수끼리 합침. 숫자는 색으로 구분: 지금 블록 색 = 어느 열 맨 위 블록 색이면 그 열, 아니면 가장 낮은 열.
# 탭은 판 안(y 700~1200)만 — 아래 배너광고(y>1650)·광고 화면은 절대 누르지 않음. 게임 화면이 아니면 대기, 5분 넘으면 앱 재시작.
import subprocess, time, sys
import cv2, numpy as np

ADB = 'adb'
PKG = 'com.superbox.aos.drop2048'
COLS = [1165, 1320, 1472, 1627, 1781]
ROW0, ROWH, NROW = 1379, 147, 7  # 맨 아래 줄 가운데 y, 줄 높이
CUR = (1472, 290)                # 지금 떨어뜨릴 블록

def shot():
    b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    return cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def top_act():
    p = subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep topResumedActivity'], capture_output=True, text=True)
    acts = [l.split()[2] for l in p.stdout.splitlines() if 'slimeidle' not in l and len(l.split()) > 2]
    return acts[0] if acts else ''

def tap(x, y):
    # input tap 은 미리보기만 뜨고 안 떨어짐 → 누름·0.15초·뗌
    subprocess.run([ADB, 'shell', f'input tap 2650 900; sleep 0.4; input motionevent DOWN {int(x)} {int(y)}; sleep 0.15; input motionevent UP {int(x)} {int(y)}'])

def color(img, x, y, r=18):
    return img[y - r:y + r, x - r:x + r].reshape(-1, 3).mean(0)

def is_tile(c):
    return c.max() - c.min() > 45 or c.mean() > 170  # 칸 바탕은 짙은 회색(채도 낮음)

def board(img):
    tops, heights = [], []
    for x in COLS:
        h = 0; top = None
        for k in range(NROW):
            c = color(img, x, ROW0 - k * ROWH)
            if is_tile(c): h = k + 1; top = c
            else: break
        tops.append(top); heights.append(h)
    return tops, heights

def choose(cur, tops, heights):
    same = [i for i, t in enumerate(tops) if t is not None and np.abs(t - cur).max() < 28]
    if same: return min(same, key=lambda i: heights[i]), 'merge'
    ok = [i for i in range(5) if heights[i] < NROW]
    if not ok: return None, 'full'
    return min(ok, key=lambda i: (heights[i], abs(i - 2))), 'low'

def main(dur):
    end = time.time() + dur; since = None; drops = 0; idle = 0
    while time.time() < end:
        ta = top_act()
        if PKG not in ta or 'Unity' not in ta and 'Main' not in ta and 'Activity' not in ta.split('/')[-1]:
            since = since or time.time(); log('not game screen', ta, int(time.time() - since))
            if time.time() - since > 300:
                subprocess.run([ADB, 'shell', f'am force-stop {PKG}']); time.sleep(2)
                subprocess.run([ADB, 'shell', f'monkey -p {PKG} -c android.intent.category.LAUNCHER 1'], capture_output=True)
                log('restart app'); since = None; time.sleep(20)
            else: time.sleep(8)
            continue
        since = None
        img = shot()
        if img is None: time.sleep(2); continue
        cur = color(img, *CUR, r=22)
        if not is_tile(cur):
            idle += 1
            if idle % 5 == 0: log('no current tile (menu/popup?)', idle)
            time.sleep(3); continue
        idle = 0
        tops, hs = board(img)
        i, why = choose(cur, tops, hs)
        if i is None: log('board full', hs); time.sleep(5); continue
        tap(COLS[i], 900); drops += 1
        log('drop', i, why, 'heights', hs)
        time.sleep(1.6)

if __name__ == '__main__':
    import botlock; botlock.take('ddbot'); main(int(sys.argv[1]))
