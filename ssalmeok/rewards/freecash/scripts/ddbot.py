# Drop Merge : Number Puzzle(com.superbox.aos.drop2048) 자동 플레이 — 전체 화면 전용(TimeBucks 오퍼)
# 5열에 숫자 블록을 떨어뜨려 같은 수끼리 합침. 숫자는 색으로 구분: 지금 블록 색 = 어느 열 맨 위 블록 색이면 그 열, 아니면 가장 낮은 열.
# 탭은 판 안(y 700~1200)만 — 아래 배너광고(y>1650)·광고 화면은 절대 누르지 않음. 게임 화면이 아니면 대기, 5분 넘으면 앱 재시작.
import subprocess, time, sys
import cv2, numpy as np

ADB = 'adb'
PKG = 'com.superbox.aos.drop2048'
COLS = [1165, 1320, 1472, 1627, 1781]
ROW0, ROWH, NROW = 1379, 153, 7  # 맨 아래 줄 가운데 y, 줄 높이
CUR = (1472, 290)                # 지금 떨어뜨릴 블록
import os
_REF = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref')
def _ld(n): return cv2.imdecode(np.fromfile(os.path.join(_REF, n), np.uint8), 1)
T_RESTART, T_X, T_GOAL, T_NO = _ld('dd_restart.png'), _ld('dd_x.png'), _ld('dd_goal.png'), _ld('dd_nothanks.png')  # «목표 512 — 게임 시작» 포함  # 게임 결과의 «게임 시작», 팝업 닫기 X
T_MENU = _ld('dd_menu.png')  # 메인 메뉴 Arcade 버튼
T_PRESS = _ld('dd_press.png')  # 판 시작 «목표 2048 — 눌러서 시작»

def find(img, t, region, th=0.85):
    x0, y0, x1, y1 = region
    r = cv2.matchTemplate(img[y0:y1, x0:x1], t, cv2.TM_CCOEFF_NORMED)
    _, mx, _, loc = cv2.minMaxLoc(r)
    return (x0 + loc[0] + t.shape[1] // 2, y0 + loc[1] + t.shape[0] // 2) if mx > th else None

def shot():
    b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    return cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None

PAUSE = 'D:/Temp/freecash-work/t1/dd.pause'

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

def cell(img, col, k):
    c = color(img, COLS[col], ROW0 - k * ROWH)
    return c if is_tile(c) else None

def board(img):
    grid = [[cell(img, x, k) for k in range(NROW)] for x in range(5)]
    heights = []
    for col in grid:
        h = 0
        while h < NROW and col[h] is not None: h += 1
        heights.append(h)
    return grid, heights

def same(a, b): return a is not None and b is not None and np.abs(a - b).max() < 28

def choose(cur, grid, heights):
    # 점수: 바로 아래 같은 수 +3, 떨어질 자리 좌우에 같은 수 +2씩, 낮은 열일수록 조금 더(쌓임 방지), 꽉 찬 열 제외
    best = None
    for i in range(5):
        h = heights[i]
        if h >= NROW: continue
        sc = 0
        if h > 0 and same(grid[i][h - 1], cur): sc += 3
        for j in (i - 1, i + 1):
            if 0 <= j < 5 and h < NROW and same(grid[j][h], cur): sc += 2
        sc -= h * 0.3 + abs(i - 2) * 0.05
        if best is None or sc > best[0]: best = (sc, i)
    if best is None: return None, 'full'
    return best[1], 'score %.1f' % best[0]

def main(dur):
    end = time.time() + dur; since = None; drops = 0; idle = 0
    while time.time() < end:
        if os.path.exists(PAUSE): since = None; time.sleep(10); continue  # 다른 게임 손작업 중(12/9 슬라임 스킬 창 위로 Drop Merge 를 다시 켬)
        ta = top_act()
        # 게임은 UnityPlayerActivity 하나뿐. 12/9 15:10 Moloco 플레이어블 광고(FullscreenWebviewActivity)를 게임으로 읽고 광고 속을 탭함
        if PKG not in ta or 'UnityPlayerActivity' not in ta:
            since = since or time.time(); log('not game screen', ta, int(time.time() - since))
            if time.time() - since > (300 if '.ads.' in ta or PKG not in ta else 60):  # Moloco·AppLovin 등은 BACK·X 없음 → 1분 뒤 재시작
                subprocess.run([ADB, 'shell', f'am force-stop {PKG}']); time.sleep(2)
                subprocess.run([ADB, 'shell', f'monkey -p {PKG} -c android.intent.category.LAUNCHER 1'], capture_output=True)
                log('restart app'); since = None; time.sleep(20)
            else:
                # 12/9 14:55 판 중간 AdMob 전면 광고(gms.ads.AdActivity)를 게임으로 읽고 «no current tile» 헛돌이 → 40초 뒤 BACK
                # BACK 은 포커스 쥔 슬라임 창으로 감 → 광고 왼쪽 위 «>|» 건너뛰기 버튼(가운데 아님)
                if '.ads.' in ta and time.time() - since > 40: subprocess.run([ADB, 'shell', 'input tap 827 85']); log('ad -> skip')
                time.sleep(8)
            continue
        since = None
        img = shot()
        if img is None: time.sleep(2); continue
        # 게임 끝 화면을 먼저 확인(12/9 14:27 결과 화면 파란 제목을 블록으로 읽고 y900 을 눌러 다른 게임 광고 «Unbolt it» 스토어가 열림)
        b = find(img, T_RESTART, (1100, 1150, 1850, 1600))
        if b: tap(*b); log('game result -> restart', b); time.sleep(4); continue
        nb = find(img, T_NO, (1100, 1150, 1850, 1550))  # «큰 숫자를 만드셨어요!» — 광고 «받기 x2» 말고 «20 괜찮아요»
        if nb: tap(*nb); log('big number popup -> no thanks', nb); time.sleep(3); continue
        m = find(img, T_MENU, (1150, 1150, 1800, 1400))  # 메인 메뉴(Arcade 버튼) → 위쪽 «게임 시작»
        if m: tap(1472, 907); log('menu -> game start'); time.sleep(5); continue
        gy = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)  # «눌러서 시작» 글자는 커졌다 작아져 템플릿이 0.5 로 떨어짐 → 화면을 가로지르는 흰 선 두 줄(y672·1166)로 판별
        ps = find(img, T_PRESS, (1200, 1200, 1750, 1500)) or ((gy[660:690, 800:2150] > 180).mean(1).max() > 0.95 and (gy[1150:1180, 800:2150] > 180).mean(1).max() > 0.95)
        if ps: tap(1472, 1350); log('press to start'); time.sleep(3); continue
        g = find(img, T_GOAL, (1100, 950, 1850, 1250))
        if g: tap(*g); log('goal -> start', g); time.sleep(3); continue
        xb = find(img, T_X, (1600, 150, 2000, 600))
        if xb: tap(*xb); log('close popup (X)', xb); time.sleep(3); continue
        # 다음 블록은 마지막으로 떨어뜨린 열 위로 옮겨 다님(12/9 15:04 x1573 에 있어 가운데만 보다 헛돌이) → y290 줄에서 색 덩어리 찾기
        row = img[CUR[1], 1100:1860].astype(int); xs = np.where(row.max(1) - row.min(1) > 45)[0]
        cur = color(img, 1100 + int(xs.mean()), CUR[1], r=22) if len(xs) > 15 else color(img, *CUR, r=22)
        if not is_tile(cur):
            # 게임 끝: «게임 오버»(망치 100코인·₩ 할인 팝업) → 회색 X 만, «게임 결과» → 파란 «게임 시작» 만. ₩·광고 제거·다른 게임 «플레이» 는 안 누름
            idle += 1
            if idle % 5 == 0: log('no current tile (menu/popup?)', idle); subprocess.run([ADB, 'shell', 'input tap 2650 900'])  # 광고 닫힌 뒤 검은 화면 = 포커스 없음
            time.sleep(3); continue
        idle = 0
        grid, hs = board(img)
        i, why = choose(cur, grid, hs)
        if i is None:  # 빨간 시작 화면(SUPERBOX)도 '가득'으로 읽힘 — 포커스가 슬라임에 있으면 Unity 가 멈춰 안 넘어감 → 빈 가장자리 포커스 탭
            log('board full', hs); subprocess.run([ADB, 'shell', 'input tap 2650 900']); time.sleep(5); continue
        tap(COLS[i], 900); drops += 1
        log('drop', i, why, 'heights', hs)
        time.sleep(1.6)

if __name__ == '__main__':
    import botlock; botlock.take('ddbot'); main(int(sys.argv[1]))
