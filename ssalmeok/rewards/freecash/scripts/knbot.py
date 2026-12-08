# Knock Out: Physics Puzzle(com.combo.knockout) 자동 플레이 — 전체 화면 전용
# 블록 = 테두리가 정사각(60~130px)인 윤곽, 이웃 블록(약 90px 간격)이 있는 것만(나무·아치 오인 제거).
# 맨 위 줄부터, 가운데에서 먼 블록부터 쏜다. 판이 끝나면 초록 «Play Level N» 버튼.
import subprocess, time, sys, os
import cv2, numpy as np

ADB = 'adb'
PKG = 'com.combo.knockout'

def shot():
    b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    return cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def focused():
    p = subprocess.run([ADB, 'shell', 'dumpsys window | grep mCurrentFocus'], capture_output=True, text=True)
    return 'knockout' in p.stdout

def tap(x, y):
    pre = '' if focused() else 'input tap 2500 300; sleep 0.3; '  # 오른쪽 바깥 여백으로 포커스 회수
    subprocess.run([ADB, 'shell', pre + f'input tap {int(x)} {int(y)}'])

def blocks(img):
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    e = cv2.dilate(cv2.Canny(g, 60, 160), np.ones((3, 3), np.uint8))
    cs, _ = cv2.findContours(e, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    pts = []
    for c in cs:
        x, y, w, h = cv2.boundingRect(c)
        if 60 < w < 130 and 60 < h < 130 and 0.8 < w / h < 1.25 and 740 < x < 2200 and 120 < y < 1350:
            p = (x + w // 2, y + h // 2)
            if all(abs(p[0] - q[0]) > 40 or abs(p[1] - q[1]) > 40 for q in pts): pts.append(p)
    # 이웃(가로·세로 70~115px)이 있는 점만
    keep = [p for p in pts if any(q != p and ((70 < abs(p[0] - q[0]) < 115 and abs(p[1] - q[1]) < 30) or (70 < abs(p[1] - q[1]) < 115 and abs(p[0] - q[0]) < 30)) for q in pts)]
    return keep

def platform(img):
    # 받침대 = 가운데 파란 기둥(x 1462~1482) 꼭대기 바로 위의 주황·빨강 가로 막대 → (y, x0, x1)
    h = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    col = h[900:1400, 1462:1482]
    blue = ((col[..., 0] > 95) & (col[..., 0] < 125) & (col[..., 1] > 120)).mean(axis=1) > 0.6
    ys = np.where(blue)[0]
    if not len(ys): return None
    k = len(ys) - 1
    while k > 0 and ys[k - 1] == ys[k] - 1: k -= 1  # 맨 아래 연속 구간(기둥)의 시작
    top = 900 + int(ys[k])
    m = (((h[..., 0] <= 30) | (h[..., 0] >= 165)) & (h[..., 1] > 120) & (h[..., 2] > 140))
    for y in range(top - 6, top - 40, -3):
        row = m[y, 740:2200].astype(np.int8)
        d = np.diff(np.concatenate(([0], row, [0])))
        st, en = np.where(d == 1)[0], np.where(d == -1)[0]
        if len(st):
            q = int(np.argmax(en - st))
            if en[q] - st[q] > 120: return top - 32, 740 + int(st[q]), 740 + int(en[q])
    return None

def present(img, x, py):
    # 받침대 바로 위(py-70~py-20)에 무엇이 있나: 윤곽 밀도 또는 풀·하늘이 아닌 색
    box = img[py - 70:py - 20, x - 22:x + 22]
    if box.size == 0: return False
    e = cv2.Canny(cv2.cvtColor(box, cv2.COLOR_BGR2GRAY), 60, 160).mean()
    h = cv2.cvtColor(box, cv2.COLOR_BGR2HSV)
    col = (((h[..., 0] < 30) | (h[..., 0] > 95)) & (h[..., 1] > 110)).mean()
    return e > 18 or col > 0.5

def green_button(img):
    r = img[1300:1750, 900:2050]
    m = ((r[..., 1] > 170) & (r[..., 0] < 100) & (r[..., 2] < 150)).astype(np.uint8)
    n, _, st, c = cv2.connectedComponentsWithStats(m)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if w > 300 and 80 < h < 260: return int(c[i][0]) + 900, int(c[i][1]) + 1300
    return None

def main(dur):
    end = time.time() + dur; idle = 0; shots = 0; level_start = time.time()
    while time.time() < end:
        img = shot()
        if img is None: time.sleep(2); continue
        gb = green_button(img)
        if gb:
            log('level end -> next', gb, 'shots', shots); tap(*gb); shots = 0; idle = 0; level_start = time.time(); time.sleep(5); continue
        pf = platform(img)
        if pf:
            py, x0, x1 = pf; cx = (x0 + x1) // 2
            xs = [x for x in range(x0 + 40, x1 - 39, 45) if present(img, x, py)]
            if xs:
                t = (min(xs, key=lambda x: abs(x - cx)), py - 45)
                tap(*t); shots += 1; idle = 0; log('shoot base', t, 'cols', len(xs)); time.sleep(2.8); continue
        pts = [p for p in blocks(img) if ((pf[1] - 60 < p[0] < pf[2] + 60) if pf else (1050 < p[0] < 1900 and p[1] > 600))]  # 받침대 못 찾으면 나무(왼쪽)·아치(오른쪽)·하늘 오인 제외
        if pts:
            cx = 1472
            top = min(p[1] for p in pts)
            row = [p for p in pts if p[1] < top + 40]
            t = max(row, key=lambda p: abs(p[0] - cx))
            tap(*t); shots += 1; idle = 0; log('shoot', t, 'blocks', len(pts)); time.sleep(2.6); continue
        idle += 1
        if idle % 5 == 0: log('idle', idle)
        if idle >= 30: log('STALL no blocks/button'); idle = 0
        time.sleep(2)

if __name__ == '__main__':
    import botlock; botlock.take('knbot'); main(int(sys.argv[1]))
