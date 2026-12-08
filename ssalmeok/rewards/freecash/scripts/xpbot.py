# XP Hero 이동식 창 보조: 가방 MAX → 모닥불로 걸어가 판매 → 거미밭 복귀. 미션 완료 버튼 수령. 5분 화면 변화 없으면 STALL.
# 좌표는 기준 창 (2000,200) 폭 909 에서 잰 값. 실제 창은 XP_WIN="x0 y0 폭" 환경변수(기본 5 1180 401 = Disney 와 같이 쓸 때 왼쪽 아래 작은 창, 왼쪽 열 카드를 안 가리게).
# 사용: python xpbot.py <초>
import cv2, numpy as np, subprocess, time, sys, os
ADB = 'adb'
WX, WY, WW = [int(v) for v in os.environ.get('XP_WIN', '5 1180 401').split()]
K = WW / 909
def T(x, y): return int(WX + (x - 2000) * K), int(WY + (y - 200) * K)
CX, CY = T(2455, 900)          # 캐릭터 위치(창 가운데)
JX, JY = T(2455, 1150)         # 조이스틱 시작점
MAP = T(2090, 330) + T(2840, 1500)  # 지도 판정 영역 x0 y0 x1 y1
BAG = T(2340, 1190) + T(2570, 1215) # 가방 막대
MIS = T(2770, 345) + T(2840, 410)   # 미션 완료 버튼(우상단 첫 칸)
MISTAP = T(2800, 376)
PANEL = T(2690, 560)
LEFTUI = T(2170, 640)  # 왼쪽 위 메뉴·PASS(보라)·광고 아이콘 영역

def shot():
    import livegrab  # stream.sh 의 last.jpg(절반 크기 → 2배) 우선, 3초 정지면 screencap
    return livegrab.grab('D:/Temp/freecash-work/live')

def sh(c):
    # 다른 앱(Disney)이 포커스면 첫 입력이 먹히므로 영웅 자리(빈 땅) 탭으로 포커스부터 가져옴
    f = subprocess.run([ADB, 'shell', 'dumpsys window | grep mCurrentFocus'], capture_output=True, text=True).stdout
    pre = '' if 'weaponrpg' in f else f'input tap {CX} {CY}; sleep 0.3; '
    subprocess.run([ADB, 'shell', pre + c])

def walk(dx, dy, ms):
    n = max(1e-6, (dx * dx + dy * dy) ** .5)
    ex, ey = int(JX + 150 * K * dx / n), int(JY + 150 * K * dy / n)
    sh(f"input swipe {JX} {JY} {ex} {ey} {int(ms)}")

def bag_full(img):
    x0, y0, x1, y1 = BAG
    r = img[y0:y1, x0:x1].reshape(-1, 3).astype(int)
    return ((abs(r[:, 0] - 0) < 15) & (abs(r[:, 1] - 138) < 20) & (r[:, 2] > 235)).mean() > 0.3

def blob(mask, min_area):
    k = max(3, int(15 * K)); mask = cv2.dilate(mask, np.ones((k, k), np.uint8))
    n, lab, st, cen = cv2.connectedComponentsWithStats(mask)
    best = None
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] >= min_area * K * K and (best is None or st[i, cv2.CC_STAT_AREA] > st[best, cv2.CC_STAT_AREA]):
            best = i
    if best is None: return None
    x0, y0 = MAP[0], MAP[1]
    return (cen[best][0] + x0, cen[best][1] + y0, st[best, cv2.CC_STAT_AREA])

def crop(img):
    x0, y0, x1, y1 = MAP
    c = img[y0:y1, x0:x1].astype(int)
    c[BAG[1] - int(20 * K) - y0:BAG[3] + int(45 * K) - y0, BAG[0] - x0:BAG[2] - x0] = 0  # 가방 막대·숫자 제외
    c[:PANEL[1] - y0, PANEL[0] - x0:] = 0  # 우상단 미션 칸 제외
    c[:LEFTUI[1] - y0, :LEFTUI[0] - x0] = 0  # 왼쪽 위 PASS 아이콘(보라)을 거미로 착각하던 문제
    return c

def fire(img):
    c = crop(img); B, G, R = c[..., 0], c[..., 1], c[..., 2]
    yy, xx = np.ogrid[:c.shape[0], :c.shape[1]]
    c[(xx - (CX - MAP[0])) ** 2 + (yy - (CY - MAP[1])) ** 2 < (130 * K) ** 2] = 0  # 주인공 망토(주황) 제외
    m = ((R > 240) & (G > 90) & (G < 185) & (B < 80)).astype(np.uint8) * 255
    f = blob(m, 4000)
    if not f: return None
    # 사막 주황 바위와 구분: 진짜 불꽃은 가운데 밝은 노란 심지(G>235, B 90~180)가 있다
    r = int(90 * K); fx, fy = int(f[0]) - MAP[0], int(f[1]) - MAP[1]
    w = c[max(0, fy - r):fy + r, max(0, fx - r):fx + r]
    core = ((w[..., 2] > 240) & (w[..., 1] > 235) & (w[..., 0] > 90) & (w[..., 0] < 180)).sum()
    return f if core >= 600 * K * K else None

def home(img):
    # 주인공 둘레에 뜨는 「⌂▷」 기지 방향 표시(색 BGR 223,235,247). 기지 쪽 방향 벡터
    R = int(240 * K)
    c = img[CY - R:CY + R, CX - R:CX + R].astype(int)
    yy, xx = np.mgrid[-R:R, -R:R]; rr = np.hypot(xx, yy)
    w = (abs(c[..., 0] - 223) < 14) & (abs(c[..., 1] - 235) < 12) & (abs(c[..., 2] - 247) < 9) & (rr > 100 * K) & (rr < R)
    n, _, st, cen = cv2.connectedComponentsWithStats(w.astype(np.uint8) * 255)
    best = None
    for i in range(1, n):
        if st[i, 4] >= 200 * K * K and (best is None or st[i, 4] > st[best, 4]): best = i
    return None if best is None else (cen[best][0] - R, cen[best][1] - R)

def sand(img):
    c = crop(img); B, G, R = c[..., 0], c[..., 1], c[..., 2]
    m = ((B > 90) & (B < 160) & (G > 165) & (G < 220) & (R > 235)).astype(np.uint8) * 255
    return blob(m, 12000)

def spiders(img):
    c = crop(img); B, G, R = c[..., 0], c[..., 1], c[..., 2]
    m = ((B > 180) & (G < 130) & (R > 90) & (R < 210) & (B - G > 90)).astype(np.uint8) * 255
    return blob(m, 500)

def panel_open(img):
    # 강화 창 오른쪽 위 빨간 X 버튼
    (x0, y0), (x1, y1) = T(2830, 215), T(2895, 285)
    r = img[y0:y1, x0:x1].reshape(-1, 3).astype(int)
    return ((r[:, 2] > 150) & (r[:, 1] < 110) & (r[:, 0] < 110)).mean() > 0.15  # livegrab JPEG 은 색이 바래서 느슨하게

def mission(img):
    r = img[MIS[1]:MIS[3], MIS[0]:MIS[2]].reshape(-1, 3).astype(int)  # 우상단 「미션 완료 보상 획득」 노란 버튼
    return ((r[:, 2] > 230) & (r[:, 1] > 200) & (r[:, 0] < 90)).mean() > 0.35

REP = {'last': None, 'n': 0}
def log(*a):
    msg = ' '.join(str(x) for x in a)
    ws = msg.split(' ')
    words = [w for w in ws if not w.lstrip('-').replace('.', '').isdigit()]
    nums = [float(w) for w in ws if w.lstrip('-').replace('.', '').isdigit()][-2:]
    key = words + [round(v / 30) for v in nums]  # 단계 번호는 빼고, 이동 방향은 30px 단위로 비교
    if key == REP['last']: REP['n'] += 1
    else: REP['last'], REP['n'] = key, 1
    print(time.strftime('%H:%M:%S'), msg, flush=True)
    if REP['n'] == 10: print(time.strftime('%H:%M:%S'), 'STALL same action 10x', msg, flush=True)

def main(dur):
    end = time.time() + dur; last = None; last_t = time.time(); seek = 0; hunt_steps = 0; sold = 0; full_prev = False; leave = 0; ignore_sp = 0
    while time.time() < end:
        vis = subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep -E "Task.*weaponrpg.*visible=true"'], capture_output=True, text=True).stdout
        if 'visible=true' not in vis:
            # XP 창이 없으면 누르지 않음(12/9 00:20 XP 종료 뒤 봇 탭이 Disney «장면» 버튼을 눌러 루프)
            log('XP not visible — wait'); time.sleep(60); continue
        img = shot()
        if img is None: time.sleep(5); continue
        win = cv2.resize(img[WY:WY + int(1472 * K), WX:WX + WW], (91, 147)).astype(int)
        if last is not None and abs(win - last).mean() > 4: last_t = time.time()
        if last is None: last_t = time.time()
        last = win
        if time.time() - last_t > 300: log('STALL'); last_t = time.time()
        if mission(img):
            log('mission claim'); sh(f'input tap {MISTAP[0]} {MISTAP[1]}'); time.sleep(2); continue
        full = bag_full(img)
        if REP['n'] >= 3 and REP['last'] and REP['last'][0] == 'to' and 'camp' not in REP['last']:
            # 같은 방향으로 3번 걸어도 그대로 = 막힘(바위·장식) → 옆으로 비켜 걷고 거미 판정 잠시 끔
            dx, dy = [(1, 0), (0, 1), (-1, 0), (0, -1)][REP['n'] % 4]
            log('escape', REP['n'], dx, dy); walk(dx, dy, 1800); ignore_sp = 4; time.sleep(3); continue
        if full:
            f = fire(img)
            if f:
                dx, dy = f[0] - CX, f[1] - CY; d = (dx * dx + dy * dy) ** .5
                log('to fire', int(dx), int(dy))
                walk(dx, dy, min(3000, max(600, d * 4 / K)))
            else:
                hm = home(img)
                sd = sand(img)
                seek += 1
                if hm:
                    log('to home mark', seek, int(hm[0]), int(hm[1])); walk(hm[0], hm[1], 2500)
                elif sd and ((sd[0] - CX) ** 2 + (sd[1] - CY) ** 2) ** .5 > 200 * K:
                    # 캠프 모래밭(모닥불 둘레)이 보이면 그쪽으로
                    dx, dy = sd[0] - CX, sd[1] - CY
                    log('to sand', seek, int(dx), int(dy)); walk(dx, dy, 1500)
                else:
                    dx, dy = [(1, -1.3), (0, 1), (1, 0), (0, -1), (-1, 0)][(seek - 1) % 5]
                    log('seek base', seek, dx, dy); walk(dx, dy, 1500)
                if seek % 12 == 0: log('STALL seek base')
            full_prev = True; hunt_steps = 0
        else:
            if full_prev:
                sold += 1; seek = 0; leave = 0; log('sold', sold); full_prev = False
                # 판 골드로 강화: 공격력 2번 + 체력 1번(골드 모자라면 버튼이 회색이라 안 눌림), 닫기
                for px, py in ((2236, 1580), (2644, 860), (2644, 860), (2644, 1224), (2854, 264)):
                    X, Y = T(px, py); sh(f'input tap {X} {Y}'); time.sleep(1.8)
                log('upgrade attack x2 hp x1')
            sd = sand(img)
            if leave < 3 and (fire(img) or (sd and sd[2] >= 100000 * K * K)):
                # 기지(모닥불)가 보이면 사냥터는 남서쪽: 고정 경로로 벗어남(북쪽 보라 안개를 거미로 착각하지 않게)
                leave += 1; log('leave camp SW', leave); walk(-0.6, 1, 2500); hunt_steps = 0; time.sleep(3); continue
            s = spiders(img) if ignore_sp <= 0 else None
            ignore_sp -= 1
            if s:
                dx, dy = s[0] - CX, s[1] - CY; d = (dx * dx + dy * dy) ** .5
                if d > 260 * K:
                    log('to spiders', int(dx), int(dy)); walk(dx, dy, min(2500, d * 3 / K)); hunt_steps = 0
            elif hunt_steps >= 2 and home(img):
                # 거미가 안 보이면 기지 쪽으로 돌아가 남서 고정 경로로 거미밭에 다시 들어감
                hm = home(img); hunt_steps += 1; leave = 0
                log('back to base for spiders', int(hm[0]), int(hm[1])); walk(hm[0], hm[1], 2500)
            elif hunt_steps < 8:
                # 못 보면 남서 → 북동 되돌리기 → 서 → 동 순으로 짧게 훑기(멀리 헤매지 않게)
                hunt_steps += 1
                dx, dy = [(-0.6, 1), (0.6, -1), (-1, 0), (1, 0)][(hunt_steps - 1) % 4]
                log('seek spiders', hunt_steps, dx, dy); walk(dx, dy, 1200)
            else:
                # 8번 훑어도 없으면 조용히 멈춰 있지 말고 강화 창 닫기(열려 있으면 화면을 가림) 후 처음부터
                hunt_steps = 0
                if panel_open(img):
                    X, Y = T(2860, 250); sh(f'input tap {X} {Y}'); log('close upgrade panel')
                else:
                    log('reset hunt')
        time.sleep(4)
    log('end sold', sold)

if __name__ == '__main__':
    import botlock; botlock.take('xpbot')
    main(float(sys.argv[1]) if len(sys.argv) > 1 else 3600)
