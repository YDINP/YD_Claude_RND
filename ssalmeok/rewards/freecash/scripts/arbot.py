# Arrows – Puzzle Escape(com.ecffri.arrows) — 이동식 창. 머리 앞이 판 끝까지 비어 있는 화살표만 누른다(막힌 걸 누르면 하트 −1).
# 슬라임 창과 포커스를 나눠 씀: 180초 중 60초만 이 게임 차례(pf.focus 갱신 → slbot 대기).
import subprocess, time, sys, os, gzip
import cv2, numpy as np
import payguard, arparse

ADB = 'adb'
PKG = 'com.ecffri.arrows'
ACT = 'games.lessmore.nativesplash.LessmoreUnityPlayerActivity'
WIN = (420, 30, 2940, 1835)  # am task resize 결과(창 위치) — 슬라임 창(x≤406) 옆 전부, 흰 바탕이 많아 캡처가 빠름
BOARD = (WIN[0], WIN[1] + 70, WIN[2], WIN[3])
PAUSE = 'D:/Temp/freecash-work/t1/ar.pause'
FOCUS = 'D:/Temp/freecash-work/t1/pf.focus'
LEVEL = 'D:/Temp/freecash-work/t1/ar_level.txt'
ARTURN = 150  # 180초 중 Arrows 몫(사용자 12/9 23:10: 슬라임 골드 벽 → 150/30)
BATCH = 6
CONTINUE_AD = False  # 하트 소진 시 보상 광고 '계속' — AppLovin 이 갇혀 꺼 둠(코디 12/9 23:58)
TAP_DY = 18  # 이동식 창에서 게임이 터치를 18px 위로 읽음(12/9 22:20 실측: 화살표 머리를 누르면 위쪽 화살표가 움직임)

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def shot():
    # PNG(3MB, 6.7초) 대신 raw+gzip(1.4MB, 1.3초) — 창이 넓고 흰 바탕이라 잘 눌림(12/9 23:33 실측)
    b = subprocess.run([ADB, 'exec-out', 'screencap | gzip -1'], capture_output=True).stdout
    if not b: return None
    try: b = gzip.decompress(b)
    except OSError: return None
    w, h = np.frombuffer(b[:8], np.uint32)
    hd = len(b) - int(w) * int(h) * 4
    if hd < 12: return None
    return np.ascontiguousarray(np.frombuffer(b[hd:], np.uint8).reshape(int(h), int(w), 4)[..., 2::-1])

def top_act():
    p = subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep topResumedActivity'], capture_output=True, text=True)
    acts = [l.split()[2] for l in p.stdout.splitlines() if 'slimeidle' not in l and 'launcher' not in l and len(l.split()) > 2]
    return acts[0] if acts else ''

def focused():
    p = subprocess.run([ADB, 'shell', 'dumpsys window | grep mFocusedWindow'], capture_output=True, text=True)
    return PKG in p.stdout

def tap(x, y): subprocess.run([ADB, 'shell', f'input tap {int(x)} {int(y)}'])

def task_id():
    p = subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True)
    for l in p.stdout.splitlines():
        if PKG in l and 'taskId=' in l: return l.split('taskId=')[1].split(':')[0]
    return None

def relaunch():
    subprocess.run([ADB, 'shell', f'am start --windowingMode 5 -n {PKG}/{ACT}'], capture_output=True); time.sleep(8)
    t = task_id()
    if t: subprocess.run([ADB, 'shell', f'am task resize {t} {WIN[0]} {WIN[1]} {WIN[2]} {WIN[3]}'])

def blue_button(img):
    x0, y0, x1, y1 = WIN
    w = img[y0:y1, x0:x1].astype(int)
    m = ((w[..., 0] > 200) & (w[..., 2] < 140) & (w[..., 1] > 80) & (w[..., 1] < 150)).astype(np.uint8)
    n, _, st, c = cv2.connectedComponentsWithStats(m)
    big = [i for i in range(1, n) if st[i][4] > 8000 and st[i][2] > 250]
    if not big: return None
    i = max(big, key=lambda i: st[i][4])
    return int(c[i][0]) + x0, int(c[i][1]) + y0

def green_button(img):
    # 하트 다 쓰면 «계속 플레이»(초록, 광고/생명) 아래 «다시 시작» → 초록 위치 기준 120px 아래를 누름
    x0, y0, x1, y1 = WIN
    w = img[y0:y1, x0:x1].astype(int)
    m = ((w[..., 1] > 190) & (w[..., 2] < 90) & (w[..., 0] < 150)).astype(np.uint8)
    n, _, st, c = cv2.connectedComponentsWithStats(m)
    big = [i for i in range(1, n) if st[i][4] > 8000 and st[i][2] > 250]
    if not big: return None
    i = max(big, key=lambda i: st[i][4])
    return int(c[i][0]) + x0, int(c[i][1]) + y0, int(st[i][3])

def hearts(img):
    x0, y0, x1, y1 = WIN
    w = img[y0 + 60:y0 + 200, x0:x1].astype(int)
    m = ((w[..., 2] > 200) & (w[..., 1] < 120) & (w[..., 0] < 140)).astype(np.uint8)
    n, _, st, _ = cv2.connectedComponentsWithStats(m)
    return sum(1 for i in range(1, n) if st[i][4] > 150)

def focus_spot(m):
    # 판 위 빈 곳(선에서 30px 이상 떨어진 점) — 포커스만 가져오고 화살표는 안 건드림
    H, W = m.shape
    d = cv2.distanceTransform((m == 0).astype(np.uint8), cv2.DIST_L2, 3)
    d[:H // 6] = 0; d[-H // 6:] = 0; d[:, :120] = 0; d[:, -120:] = 0  # 창 가장자리 금지(12/9 22:15 왼쪽 끝 탭이 바탕화면 마작 아이콘을 눌러 마작이 켜짐)
    y, x = np.unravel_index(np.argmax(d), d.shape)
    return (x + BOARD[0], y + BOARD[1]) if d[y, x] > 30 else None

def ray(h, W, H):
    x, y, k = h
    dx, dy = arparse.DIRS[k]
    ex = x if dx == 0 else (W if dx > 0 else 0); ey = y if dy == 0 else (H if dy > 0 else 0)
    return (min(x, ex), min(y, ey), max(x, ex), max(y, ey))

def cross(a, b, pad=6):
    return not (a[2] + pad < b[0] or b[2] + pad < a[0] or a[3] + pad < b[1] or b[3] + pad < a[1])

def main(dur):
    end = time.time() + dur; since = None; idle = 0; nofree = 0; tried = {}; level = 0; lvl_t = time.time(); hp = 3; mv_since = None; lp = 0; prev_bl = None; al_next = 0; last_pick = []; safe = False
    if os.path.exists(LEVEL): level = int(open(LEVEL).read().strip() or 0)
    while time.time() < end:
        if os.path.exists(PAUSE): since = None; time.sleep(10); continue
        lp += 1
        chk = lp % 4 == 1 or since is not None  # 결제 가드·맨 위 화면 확인은 4바퀴에 1번(바퀴마다 dumpsys 2번 = ~1초, 사용자 속도 요청 12/9 23:25)
        if chk and payguard.vending_guard('arbot', log): continue
        ph = time.time() % 180
        if ph >= ARTURN:
            if int(ph) // 10 in (15, 17): log('slime turn')
            time.sleep(min(10, 180 - ph)); continue
        open(FOCUS, 'w').write(str(time.time()))
        ta = top_act() if chk else PKG + ACT
        if PKG not in ta or ACT.split('.')[-1] not in ta:
            since = since or time.time(); log('not game screen', ta, int(time.time() - since))
            if PKG not in ta and not ta.startswith('com.android') and time.time() - since < 5:
                relaunch(); continue
            if 'applovin' in ta.lower() and time.time() - since > 120 and time.time() > al_next:
                # AppLovin 전면 광고: 뒤로 무시·X 없음 → 좌상단 '▶| Google Play' 한 번(스토어) → 뒤로 1번 → 끝 화면 우상단 X(12/9 23:55 실측, 설치·결제 버튼 금지)
                al_next = time.time() + 120
                open(payguard.FLAG, 'w').write(str(time.time()))  # payguard 가 이 스토어 열림은 정지 없이 넘기게
                tap(WIN[0] + 128, WIN[1] + 268); log('applovin: skip to store')
                for _ in range(10):  # 스토어가 늦게 뜸(12/10 00:01 4초 만에 확인해 놓침)
                    time.sleep(1)
                    if 'vending' in top_act(): break
                if 'vending' in top_act(): subprocess.run([ADB, 'shell', 'input keyevent 4']); time.sleep(4); log('applovin: back from store')
                if 'applovin' in top_act().lower(): tap(WIN[0] + 2452, WIN[1] + 278); time.sleep(3); log('applovin: end card X')
                continue
            if time.time() - since > 600:  # 강제 종료는 안 씀(코디 12/9 23:57) — 10분 넘으면 알림만
                log('STALL ad 10min -> pause (손으로 처리)'); open(PAUSE, 'w').write('ad stuck'); since = None
                open('D:/Temp/freecash-work/t1/decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M') + ' ⚠ arbot 광고 10분 갇힘 → 정지, 손으로 처리 필요' + chr(10))
            else:
                if not focused() and PKG in ta:  # 광고가 Arrows 창에 떴는데 포커스가 슬라임이면 뒤로가 슬라임으로 감 → 작업을 앞으로(탭 금지: 광고 탭은 스토어를 엶, 12/9 23:46)
                    subprocess.run([ADB, 'shell', f'am start -n {PKG}/{ACT}'], capture_output=True); time.sleep(1.5)
                if focused(): subprocess.run([ADB, 'shell', 'input keyevent 4']); log('back')
                time.sleep(30)
            continue
        since = None
        img = shot()
        if img is None: time.sleep(3); continue
        m = arparse.board_mask(img, BOARD)
        if not focused():
            fs = focus_spot(m)
            if fs: tap(*fs); time.sleep(0.6)
            if not focused(): time.sleep(2); continue  # 슬라임 봇이 아직 탭 중이면 포커스가 안 옴 → 화살표 탭 보류(포커스 없을 때 탭은 다른 데로 감)
            img = shot(); m = arparse.board_mask(img, BOARD)
        hp_now = hearts(img)
        hs = arparse.heads(m) if hp_now else []  # 하트 줄이 보일 때만 판(12/9 22:00 설정 화면 아이콘을 화살표로 보고 누름)
        if not hs:
            gb = green_button(img)
            if gb and CONTINUE_AD and time.time() - lvl_t > 60:  # 60초 넘게 푼 큰 판이면 '계속'(보상형 광고 ~30초)이 처음부터 다시보다 빠름(코디 12/9 23:45 허용). 광고 중엔 아래 not-game 분기가 30초마다 뒤로 1번
                tap(gb[0], gb[1]); log('out of hearts -> continue (rewarded ad), level time', int(time.time() - lvl_t)); time.sleep(5); continue
            if gb: tap(gb[0], gb[1] + int(gb[2] * 1.2)); log('out of hearts -> restart level (not ad continue)', gb); tried = {}; time.sleep(4); continue  # 버튼 높이 비례(넓은 창에서 120px 고정은 초록 '계속'=광고를 누름, 12/9 23:42)
            bb = blue_button(img)
            if bb and bb[1] > WIN[1] + (WIN[3] - WIN[1]) // 2:
                tap(*bb); log('play button', bb); tried = {}; nofree = 0; lvl_t = time.time(); safe = False; time.sleep(2.5); continue
            idle += 1
            if not hp_now and idle % 3 == 0: tap(WIN[0] + 300, WIN[3] - 85); log('home tab')  # 설정 등 다른 탭이면 홈으로
            if idle % 5 == 0: log('idle (no arrows, no button)', idle)
            if idle >= 30: log('STALL'); idle = 0
            time.sleep(2); continue
        idle = 0
        if hp_now < hp:
            log('HEART LOST', hp, '->', hp_now, 'last batch', last_pick)
            for a in last_pick: tried[a[:2]] = 99  # 하트 잃은 묶음은 다시 안 누름(12/9 23:57 같은 3개를 또 눌러 하트 소진)
            safe = True  # 이 판 남은 동안은 1개씩
            try: os.replace('D:/Temp/freecash-work/t1/ar_last.png', 'D:/Temp/freecash-work/t1/ar_heart_%s.png' % time.strftime('%H%M%S'))
            except OSError: pass
        hp = hp_now
        free = [x for x in hs if arparse.free(m, x) and tried.get(x[:2], 0) < 2]
        bl = arparse.blue_mask(img, BOARD)
        moved = prev_bl is not None and prev_bl.shape == bl.shape and int((bl ^ prev_bl).sum()) > 300
        prev_bl = bl
        if moved and time.time() - (mv_since or time.time()) < 15:  # 직전 캡처와 파란 선이 달라짐 = 화살표가 아직 움직이는 중(정지한 힌트는 안 변함, 12/9 23:49)
            mv_since = mv_since or time.time(); time.sleep(0.4); continue
        mv_since = None
        if not free:
            nofree += 1  # 찍어서 누르지 않음(12/9 22:12 찍기 탭으로 하트 2개 잃음)
            if nofree % 10 == 3: log('no free arrow', len(hs), 'heads')
            if nofree % 4 == 2:
                # 핀치 튜토리얼 손 그림이 화살표 머리를 가림(L6~) → 빈 곳에서 끌어 판을 옮김(손 그림은 화면에 고정, 12/9 22:42 실측)
                fs = focus_spot(m)
                if fs:
                    Hm = m.shape[0]; t, b = int(0.09 * Hm), int(0.95 * Hm)
                    top_cont, bot_cont = m[t:t + 40].any(), m[b - 40:b].any()  # 가장자리에 선·격자 점 = 판이 창 밖으로 이어짐
                    if bot_cont and not top_cont: dy = -300  # 아래가 잘림 → 위로 끌어 아래를 봄
                    elif top_cont and not bot_cont: dy = 300
                    else: dy = 300 if (nofree // 4) % 2 == 0 else -300
                    subprocess.run([ADB, 'shell', f'input swipe {fs[0]} {fs[1]} {fs[0]} {fs[1] + dy} 400']); log('pan board', dy)
            time.sleep(1.5); continue
        nofree = 0
        # 한 번 캡처로 빠질 수 있는 화살표를 여러 개(최대 4) 연속 탭 — 서로 나가는 길(머리→판 끝 직선)이 교차하지 않는 것만(사용자 12/9 23:10 속도 요청)
        H, W = m.shape
        pick = []
        for a in free:
            if len(pick) >= BATCH: break
            if all(not cross(ray(a, W, H), ray(b, W, H)) for b in pick): pick.append(a)
        if safe: pick = pick[:1]
        last_pick = list(pick)
        cv2.imwrite('D:/Temp/freecash-work/t1/ar_last.png', cv2.resize(img[BOARD[1]:BOARD[3], BOARD[0]:BOARD[2]], None, fx=0.5, fy=0.5))
        for x, y, k in pick: tried[(x, y)] = tried.get((x, y), 0) + 1
        # 묶음을 adb 한 번에(탭마다 adb 호출 ~0.2초 절약), 탭 사이 0.25초 — 흔들림 ±2px 는 botlock 이 각 탭에 적용
        subprocess.run([ADB, 'shell', '; sleep 0.25; '.join(f'input tap {x + BOARD[0]} {y + BOARD[1] + TAP_DY}' for x, y, k in pick)])
        log('tap', len(pick), '/', len(hs), pick)
        if len(hs) == len(pick):
            level += 1; open(LEVEL, 'w').write(str(level)); log('level clear?', level, int(time.time() - lvl_t), 's'); lvl_t = time.time()
            time.sleep(1.2); continue  # 끝 화면 «플레이»는 다음 바퀴에서 바로
        time.sleep(0.7)  # 0.4 에서 하트 잃어 한 단계 되돌림(12/9 23:42)

if __name__ == '__main__':
    import botlock; botlock.take('arbot', jitter=2, gap=0.25); main(int(sys.argv[1]))
