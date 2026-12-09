# Pixel Flow!(com.loomgames.pixelflow) 봇: 판 바깥쪽에 드러난 색이 가장 많은 돼지를 탭(대기 칸 돼지 먼저).
# 탭만 씀(드래그 없음). 아래 배너·광고 가운데는 안 누름, 게임 외 화면은 1분 뒤 재시작.
import subprocess, time, sys, os
import cv2, numpy as np
import payguard

ADB = 'adb'
PKG = 'com.loomgames.pixelflow'
BOARD = (1185, 355, 1770, 895)   # 픽셀 판(x0,y0,x1,y1) — 밖의 연한 컨베이어를 흰색으로 읽지 않게 안쪽만
SLOT = (1080, 1090, 1870, 1345)  # 대기 칸 5개 줄 + 그 위 대기열(12/9 L16 여기 돼지를 눌러야 나감)
FRONT = (1080, 1350, 1870, 1470)  # 맨 앞 돼지 줄
PAUSE = 'D:/Temp/freecash-work/t1/pf.pause'
FOCUS = 'D:/Temp/freecash-work/t1/pf.focus'

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def shot():
    b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    return cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None

def top_act():
    p = subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep topResumedActivity'], capture_output=True, text=True)
    acts = [l.split()[2] for l in p.stdout.splitlines() if 'slimeidle' not in l and len(l.split()) > 2]
    return acts[0] if acts else ''

def tap(x, y): subprocess.run([ADB, 'shell', f'input tap {int(x)} {int(y)}'])

def cls(reg):
    # 색 코드: 채도 있는 색 = 색상값(0~179), 흰색 = 200, 검정 = 201, 나머지(배경·컨베이어) = -1
    h, sa, v = reg[..., 0].astype(int), reg[..., 1].astype(int), reg[..., 2].astype(int)
    out = np.full(h.shape, -1)
    col = ((sa > 120) & (v > 90)) | ((sa > 60) & (v > 200)); out[col] = h[col]  # 연보라 돼지(채도 70~130)도 색으로
    out[(sa < 45) & (v > 215)] = 200
    out[(v > 15) & (v < 70) & (sa < 80)] = 201  # 완전 검정(0)은 칸 테두리선이라 제외
    return out

def near(a, b):
    # 같은 색인가: 흰/검은 같은 코드끼리, 색은 색상 차 8 이하(원형)
    if a >= 200 or b >= 200: return a == b
    d = abs(a - b); return min(d, 180 - d) <= 8

def score(cnt, code): return sum(v for k, v in cnt.items() if near(k, code))

def hue_of(hsv_px):
    c = int(cls(hsv_px.reshape(1, 1, 3))[0, 0])
    return None if c < 0 else c

def exposed(hsv):
    x0, y0, x1, y1 = BOARD; c = cls(hsv[y0:y1, x0:x1]); ok = c >= 0
    cnt = {}
    def add(v): v = int(v); v = v if v >= 200 else v // 2 * 2; cnt[v] = cnt.get(v, 0) + 1
    for y in range(0, c.shape[0], 14):
        xs = np.where(ok[y])[0]
        if len(xs): add(c[y, xs[0]]); add(c[y, xs[-1]])
    for x in range(0, c.shape[1], 14):
        ys = np.where(ok[:, x])[0]
        if len(ys): add(c[ys[0], x]); add(c[ys[-1], x])
    return cnt

def blobs(hsv, region):
    x0, y0, x1, y1 = region; c = cls(hsv[y0:y1, x0:x1])
    n, lab, st, cen = cv2.connectedComponentsWithStats((c >= 0).astype(np.uint8))
    out = []
    for i in range(1, n):
        w = st[i, cv2.CC_STAT_WIDTH]
        if st[i, cv2.CC_STAT_AREA] > 2500 and w < 450:
            vals = c[lab == i]; wb = (vals >= 200)
            code = int(np.bincount(vals[wb] - 200).argmax()) + 200 if wb.mean() > 0.5 else int(np.median(vals[~wb]))
            # 사슬로 묶인 두 돼지는 한 덩어리(폭 ~300)로 잡힘 → 왼쪽 돼지 몸통을 탭
            cx = int(cen[i][0]) if w < 200 else int(st[i, cv2.CC_STAT_LEFT] + w * 0.22)
            out.append((cx + x0, int(cen[i][1]) + y0, code))
    return out

def front_pigs(hsv): return blobs(hsv, FRONT)

def slot_pigs(hsv): return blobs(hsv, SLOT)  # 대기 칸 돼지는 칸 위로 솟아 있어 한 점 샘플은 빗나감

def main(dur):
    end = time.time() + dur; since = None; idle = 0; last = None; rep = 0; block = {}  # 사슬로 묶인 돼지 등 눌러도 안 나가는 자리 → 10턴 건너뜀
    while time.time() < end:
        if os.path.exists(PAUSE): since = None; time.sleep(10); continue
        if payguard.vending_guard('pfbot', log): continue  # Play 스토어·결제 시트가 위면 뒤로+5분 정지
        # 포커스 교대: 슬라임(slbot) 탭이 포커스를 가져가면 이 게임이 멈춤 → 60초 내 차례(pf.focus 갱신 = slbot 대기), 120초 슬라임 차례
        ph = time.time() % 180
        if ph >= 60:
            if int(ph) // 10 in (6, 12): log('slime turn')  # 120초 쉬는 동안 로그가 멈춰 stallwatch 오경보 → 60초마다 한 줄
            time.sleep(min(10, 180 - ph)); continue
        open(FOCUS, 'w').write(str(time.time()))
        ta = top_act()
        if PKG not in ta or 'UnityActivity' not in ta:
            since = since or time.time(); log('not game screen', ta, int(time.time() - since))
            if time.time() - since > 300:  # 광고 위 force-stop 은 Unity 흰 화면을 부름(태블릿2) → 5분 넘을 때만
                subprocess.run([ADB, 'shell', f'am force-stop {PKG}']); time.sleep(2)
                subprocess.run([ADB, 'shell', f'monkey -p {PKG} -c android.intent.category.LAUNCHER 1'], capture_output=True)
                log('restart app'); since = None; time.sleep(25)
            else: subprocess.run([ADB, 'shell', 'input keyevent 4']); log('back'); time.sleep(30)
            continue
        since = None
        tap(2100, 1000)  # 판 오른쪽 빈 곳 = 포커스 되찾기(슬라임 창이 포커스를 쥐면 이 게임이 멈춤)
        time.sleep(0.8)
        img = shot()
        if img is None: time.sleep(3); continue
        hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
        g = hsv[1050:1620, 1200:1750]  # 레벨 완료(초록)·새 기능(노랑) «계속하기» = 가로로 긴 초록/노랑 덩어리
        gm = (((g[..., 0] > 40) & (g[..., 0] < 80)) | ((g[..., 0] > 15) & (g[..., 0] < 35))) & (g[..., 1] > 120) & (g[..., 2] > 150)
        n, lab, st, cen = cv2.connectedComponentsWithStats(gm.astype(np.uint8))
        btn = [(int(cen[i][0]) + 1200, int(cen[i][1]) + 1050) for i in range(1, n) if st[i, cv2.CC_STAT_WIDTH] > 250 and 60 < st[i, cv2.CC_STAT_HEIGHT] < 180]
        # 초록은 레벨 완료 «계속하기» 자리(y1180~1300)만 — 12/9 19:21 실패 창 초록 «900 코인 이어하기»(y≈1067)를 눌러 코인 부족 → 상점 → KRW 가격 탭 → 결제 시트(뒤로로 취소됨)
        btn = [(bx, by) for bx, by in btn if (40 < hsv[by, bx][0] < 80 and 1180 <= by <= 1300) or (not 40 < hsv[by, bx][0] < 80 and by >= 1380)]  # 노란 버튼은 아래쪽(새 기능·플레이)만 — 12/9 17:54 y1221 노란 '코인으로 이어하기'를 눌러 코인 860 소모
        if btn:
            bx, by = btn[0]; green = 40 < hsv[by, bx][0] < 80
            tap(bx, by); log('continue', btn[0], 'level clear' if green else 'notice'); time.sleep(3)
            if green:  # 초록 = 레벨 완료 → progress.log 용 현재 레벨 +1
                f = 'D:/Temp/freecash-work/t1/pf_level.txt'
                try: n = int(open(f).read().strip())
                except Exception: n = 0
                open(f, 'w').write(str(n + 1))
            continue
        # 판 화면 확인: 아래 파워업 줄의 밝은 하늘색(팝업·상점·로딩이면 없거나 어두워짐) — 아니면 돼지 탭 금지
        bar = hsv[1790:1830, 760:1000].reshape(-1, 3)
        if ((bar[:, 0] > 85) & (bar[:, 0] < 105) & (bar[:, 1] > 100) & (bar[:, 2] > 230)).mean() < 0.8:
            idle += 1
            if idle % 5 == 0: log('not board (popup/shop?)', idle)
            time.sleep(3); continue
        cnt = exposed(hsv)
        cands = [(score(cnt, h) + 0.5, 'slot', x, y) for x, y, h in slot_pigs(hsv) if score(cnt, h) > 0] + [(score(cnt, h), 'front', x, y) for x, y, h in front_pigs(hsv)]
        fr = front_pigs(hsv); sl = slot_pigs(hsv)
        block = {k: v - 1 for k, v in block.items() if v > 1}
        cands = [c for c in cands if c[0] > 0 and (c[2] // 60, c[3] // 60) not in block]
        if not cands and fr and len(sl) < 4:
            # 드러난 색과 맞는 돼지가 없으면 맨 앞 돼지 하나를 내보내 대기 칸으로 돌리고 뒤 돼지를 앞으로(대기 칸 4개 차면 멈춤)
            cands = [(0.1, 'front-unblock', fr[0][0], fr[0][1])]
        if cands:
            sc, kind, x, y = max(cands)
            key = (x // 60, y // 60); state = (key, tuple(sorted(cnt.items())))
            rep = rep + 1 if state == last else 0; last = state
            if rep >= 2: block[key] = 10; log('blocked (no effect)', (x, y)); rep = 0; continue
            tap(x, y); idle = 0
            log('tap', kind, (x, y), 'exposed', round(sc, 1), cnt)
            time.sleep(2.5)
        else:
            idle += 1
            if idle % 5 == 0: log('idle', idle, cnt)
            time.sleep(3)

if __name__ == '__main__':
    import botlock; botlock.take('pfbot'); main(int(sys.argv[1]))
