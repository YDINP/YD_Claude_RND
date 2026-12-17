# 머지 페코(com.spcomes.mergepeko) 작은 창 봇 — MC 옆 창(1901,184)-(2810,1656). 한 번 실행 = 한 차례(기본 180초).
# 결제·광고·보석 사용 없음: 누르는 곳은 판 칸, 초록 '완료!', 노란 '건너뛰기', 망치·재생 버튼, 꾸미기 골드 500 동그라미뿐.
# 탭하는 동안 t1/pk.busy 를 만들어 mcbot 탭을 기다리게 하고, 끝나면 MC 빈 풀밭을 눌러 포커스를 돌려준다.
import sys, os, re, time, subprocess
import cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mcbot as mc  # 숫자 읽기(num_ocr)만 씀

T = 'D:/Temp/freecash-work/t1/'
X0, Y0, X1, Y1 = 1901, 184, 2810, 1656
CX = [int(116 + 112.6 * i) for i in range(7)]
CY = {j: int(593 + 112.5 * j) for j in range(-2, 6)}
NEUTRAL = (454, 1290)  # 판 아래 빈 안내 줄
import serial1
ENV = dict(os.environ, ANDROID_SERIAL=serial1.load())


def log(*a):
    s = time.strftime('%H:%M:%S ') + ' '.join(map(str, a)); print(s, flush=True)
    open(T + 'pkbot.log', 'a', encoding='utf-8').write(s + '\n')


def adb(*a, t=40): return subprocess.run(['adb', *a], capture_output=True, timeout=t, env=ENV).stdout


def cap():
    for _ in range(4):  # 12/16 21:54: 빈 화면 한 장에 차례가 죽음 → 다시 받기, 계속 비면 None(그 단계만 건너뜀)
        b_ = adb('exec-out', 'screencap', '-p'); im = cv2.imdecode(np.frombuffer(b_, np.uint8), 1) if len(b_) > 1000 else None
        if im is not None and im.shape[:2] == (1840, 2944): return im[Y0:Y1, X0:X1].copy()
        time.sleep(1)
    return None


import adcheck
# 12/16 14:58 코디: 보이는 두 창(MC·페코)과 Play 스토어의 맨 위 화면을 탭마다 태블릿 안에서 확인, 하나라도 광고·스토어면 그 탭과 뒤의 탭을 모두 버림
AG = f"ag() {{ {adcheck.SH}; }}; t() {{ ag && {{ echo BLOCKED; exit; }}; input \"$@\"; }}; "


def tap_sh(c, t=60):
    r = adb('shell', AG + c.replace('input tap', 't tap').replace('input swipe', 't swipe'), t=t).decode('utf-8', 'ignore')
    if 'BLOCKED' in r: log('ad in front -> tap refused'); return False
    return True


def ad_any(): return 'YES' in adb('shell', AG + 'ag && echo YES').decode('utf-8', 'ignore')


def clear_ad():  # 광고가 떠 있는 동안 페코는 아무것도 안 누름. MC 광고면 MC 를 앞으로 내 MC 봇이 닫게 하고(뒤로 키가 페코로 가지 않게), 닫히면 페코 창을 다시 띄움
    t0 = time.time(); own = adcheck.front(only='mergepeko'); log('ad: wait', 'peko' if own else 'mc'); back = 0
    if not own: adb('shell', f'input keyevent 3; sleep 2; am start --windowingMode 1 -n {MCACT}')  # 페코 창을 홈으로 치워야 뒤로 키가 MC 광고로 감.  12/16 18:47: am start -n 은 광고를 1~2초 가렸다 다시 띄워 '닫힘'으로 오인, 1분 넘게 되풀이 → 작업을 그대로 앞으로
    clean = 0
    while time.time() - t0 < (75 if own else 250):  # MC 광고는 MC 봇의 순서(3분 홈 왕복)까지 기다림
        if ad_any(): clean = 0
        else:
            clean = clean or time.time()
            if time.time() - clean >= 5: break  # 5초 연속 없어야 닫힌 것
            time.sleep(1); continue
        if own and time.time() - t0 > 8 and time.time() - back > 6: back = time.time(); adb('shell', 'input keyevent 4')
        time.sleep(2)
    ok = not ad_any(); log('ad: closed' if ok else 'ad: still open', f'{time.time() - t0:.0f}s')
    if ok and not own: edge(); adb('shell', 'am start --windowingMode 5 -n com.spcomes.mergepeko/com.unity3d.player.UnityPlayerActivity'); time.sleep(4)
    return ok


def act(cmds, gap=0.9):  # cmds: ('t', x, y) / ('d', x, y, x2, y2) 창 안 좌표
    open(T + 'pk.busy', 'w').close(); time.sleep(0.5)
    c = f'input tap {X0 + NEUTRAL[0]} {Y0 + NEUTRAL[1]}; sleep 0.5; '
    for k, *p in cmds:
        if k == 'h': c += f'input swipe {X0 + p[0]} {Y0 + p[1]} {X0 + p[0]} {Y0 + p[1]} {p[2]}; sleep {gap}; '; continue
        q = [p[i] + (X0 if i % 2 == 0 else Y0) for i in range(len(p))]
        c += (f'input tap {q[0]} {q[1]}' if k == 't' else f'input swipe {q[0]} {q[1]} {q[2]} {q[3]} 600') + f'; sleep {gap}; '
    try: tap_sh(c)
    finally:
        time.sleep(0.5)


def edge(): open(T + 'pk.edge', 'w').close()  # mcbot 이 이 시각부터 5초 쉼


def release():
    edge(); tap_sh('input tap 300 1100')  # 12/16 13:18: 광고가 떠 있으면 안 누름
    if os.path.exists(T + 'pk.busy'): os.remove(T + 'pk.busy')


def window():  # 페코 작은 창이 제자리에 보이나. MC 재시작(메모리 정리) 뒤엔 창이 뒤로 숨어 MC 화면을 눌렀음(12/16 03:43)
    t = adb('shell', 'am stack list').decode('utf-8', 'ignore')
    return any('mergepeko' in l and f'bounds=[{X0},{Y0}][{X1},{Y1}]' in l and 'visible=true' in l for l in t.splitlines() if 'taskId=' in l)


def mc_busy():  # MC 봇 로그 마지막 60초 안에 납품·건설 진행 줄이 있나
    W = os.path.dirname(os.path.dirname(T)) + '/'; f = [x for x in os.listdir(W) if re.fullmatch(r'mc_r\d+\.log', x)]
    if not f: return False
    now = time.localtime(); now = now.tm_hour * 3600 + now.tm_min * 60 + now.tm_sec
    for l in open(W + max(f, key=lambda x: int(x[4:-4])), encoding='utf-8', errors='ignore').read().splitlines()[-40:]:
        t = re.match(r'(\d\d):(\d\d):(\d\d) (.*)', l)
        if t and (now - int(t[1]) * 3600 - int(t[2]) * 60 - int(t[3])) % 86400 < 60 and re.match(r'sell |build', t[4]) and 'short' not in t[4] and 'missing' not in t[4]: return True
    return False


MCACT = 'puzzle.merge.camp.high/com.singular.unitybridge.SingularUnityActivity'


def memfree():
    m = re.search(r'MemAvailable:\s+(\d+)', adb('shell', 'cat /proc/meminfo').decode()); return int(m.group(1)) // 1024 if m else 0


def mc_stuck(): return os.path.exists(T + 'mc_stuck.on')  # MC 가 안 닫히는 광고에 막힌 동안: MC 를 앞으로 부르지 않고 홈 화면 위에서 페코만


def park():  # 12/16 09:46 코디: 차례가 끝나면 홈으로 보내 백그라운드가 된 뒤 am kill(강제 중지 아님) → 여유 1,289 → 2,651MB. MC 는 4~5초만 화면에서 빠지고 안 죽음
    if mc_stuck(): adb('shell', 'input keyevent 3'); time.sleep(1)
    if ad_any() and not clear_ad(): log('park skipped: ad still open (kill 금지)'); return
    a = memfree(); t0 = time.time(); edge()
    adb('shell', f'input keyevent 3; sleep 2; am kill com.spcomes.mergepeko; sleep 1' + ('' if mc_stuck() else f'; am start -n {MCACT}'), t=60); time.sleep(2); edge()
    if os.path.exists(T + 'pk.win'): os.remove(T + 'pk.win')  # 창이 없는 동안 MC 봇이 오른쪽도 보고 누르게
    log('park: free', a, '->', memfree(), 'MB', f'{time.time() - t0:.0f}s')


def mc_hide():
    if mc_stuck() and adcheck.front(only='puzzle.merge.camp'): adb('shell', 'input keyevent 3'); time.sleep(2); log('mc stuck -> HOME')


def ensure_window():  # 숨었으면 작은 창으로 다시 띄움(여유 메모리 800MB 이상일 때만)
    open(T + 'pk.win', 'w').close(); t0 = time.time()
    if window(): return True
    m = re.search(r'MemAvailable:\s+(\d+)', adb('shell', 'cat /proc/meminfo').decode()); free = int(m.group(1)) // 1024 if m else 0
    if free < 800: log('window hidden, free', free, 'MB -> skip'); return False
    adb('shell', 'am start --windowingMode 5 -n com.spcomes.mergepeko/com.unity3d.player.UnityPlayerActivity'); log('window reopen, free', free, 'MB')
    for _ in range(8):
        time.sleep(5)
        w = cap() if window() else None
        if w is not None and scene(w) != 'dim': log(f'window ready {time.time() - t0:.0f}s free', memfree()); return True
    log('window ok' if window() else 'window not back'); return window()


def hsv(p): return cv2.cvtColor(p, cv2.COLOR_BGR2HSV)


def yellow(p): h = hsv(p); return float((cv2.inRange(h, (18, 140, 200), (32, 255, 255)) > 0).mean())


def scene(w):
    if yellow(w[45:105, 45:75]) > 0.6 and yellow(w[45:105, 230:258]) > 0.6: return 'story'
    if np.abs(w[1335:1365, 775:800].reshape(-1, 3).mean(0) - (0, 147, 254)).max() < 14: return 'town'  # 오른쪽 아래 재생 단추의 주황 세모(덮개 창이면 어두워짐)
    b = w[1270:1310, 100:800].reshape(-1, 3).mean(0)
    if b.min() > 185 and abs(float(b[0]) - float(b[2])) < 30: return 'board'
    return 'dim'


def feat(w, i, j): return w[CY[j] - 44:CY[j] + 6, CX[i] - 40:CX[i] + 40]


BOX = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', 'pk_box.png'), np.uint8), 1)

GEN = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', 'pk_gen2.png'), np.uint8), 1)

GOLD = [cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', n_), np.uint8), 1) for n_ in ('pk_crate.png', 'pk_coin.png', 'pk_ebox.png', 'pk_bolt.png')]  # 탭하면 골드가 되는 물건(무료)


def box(p): return same(BOX, p) > 0.7


def web(w, i, j):  # 잠긴 칸: 아래 양쪽 모서리에 거미줄
    a = cv2.cvtColor(w[CY[j] + 30:CY[j] + 54, CX[i] - 55:CX[i] - 42], cv2.COLOR_BGR2GRAY); b = cv2.cvtColor(w[CY[j] + 30:CY[j] + 54, CX[i] + 42:CX[i] + 55], cv2.COLOR_BGR2GRAY)
    return min(a.std(), b.std()) > 10


def same(a, b):
    if min(a.std(), b.std()) < 8: return 0.0  # 민무늬(빈칸)는 아무 그림과도 1.0 이 나옴
    s = cv2.matchTemplate(cv2.copyMakeBorder(a, 5, 5, 5, 5, cv2.BORDER_REPLICATE), b, cv2.TM_CCOEFF_NORMED).max()
    return float(s) if np.abs(a.reshape(-1, 3).mean(0) - b.reshape(-1, 3).mean(0)).max() < 40 else 0.0


def isgen(w, i, j):  # 포스기 파란 화면 부분만 비교(배터리 색·선택 테두리·번쩍임이 바뀌어도 맞도록)
    p = feat(w, i, j); return p.std() > 8 and float(cv2.matchTemplate(p, GEN[12:48, 24:74], cv2.TM_CCOEFF_NORMED).max()) > 0.6


def battery(w, i, j):  # 생산기: 오른쪽 아래 빨간 배터리
    h = hsv(w[CY[j] + 5:CY[j] + 55, CX[i] + 22:CX[i] + 62]); return float((cv2.inRange(h, (0, 130, 130), (8, 255, 255)) > 0).mean()) > 0.15


def board(w):
    c = {}
    for j in CY:
        for i in range(7):
            p = w[CY[j] - 44:CY[j] + 44, CX[i] - 44:CX[i] + 44]; e = w[CY[j] - 50:CY[j] - 46, CX[i] - 30:CX[i] + 30].reshape(-1, 3).mean(0)
            if max(same(q, feat(w, i, j)) for q in GOLD) > 0.75: c[i, j] = ('item', feat(w, i, j))
            elif e[2] - e[0] > 25 and e[2] > 235: c[i, j] = ('panel', None)  # 레벨로 열리는 크림색 구역
            elif box(feat(w, i, j)): c[i, j] = ('box', None)
            elif cv2.cvtColor(p, cv2.COLOR_BGR2GRAY).std() < 8: c[i, j] = ('empty', None)
            elif battery(w, i, j) or isgen(w, i, j): c[i, j] = ('gen', feat(w, i, j))
            else: c[i, j] = ('web' if web(w, i, j) else 'item', feat(w, i, j))
    return c


def pairs(c):  # 자유 물건 + 같은 잠긴 물건 먼저, 다음 자유끼리. 한 칸은 한 번만
    used, out = set(), []
    free = [k for k, v in c.items() if v[0] == 'item']
    for kind in ('web', 'item'):
        for k in free:
            if k in used: continue
            cand = [(same(c[k][1], c[q][1]), q) for q, v in c.items() if v[0] == kind and q != k and q not in used]
            if cand and max(cand)[0] > 0.72: q = max(cand)[1]; used |= {k, q}; out.append((k, q, round(max(cand)[0], 2)))
    return out


def greens(w):  # 주문 '완료!' 초록 버튼 가운데
    h = hsv(w[222:290, :]); m = cv2.inRange(h, (38, 110, 120), (55, 255, 255)); r = []
    for k in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        x, y, a, b = cv2.boundingRect(k)
        if a > 140 and b > 30: r.append((x + a // 2, 222 + y + b // 2))
    return sorted(r)


def coins(w):  # 마을 꾸미기 값표(분홍 바탕 흰 숫자) → [(값, 동그라미 가운데 x, y)] 싼 것부터
    h = hsv(w[150:1200, :]); m = cv2.inRange(h, (172, 90, 200), (180, 190, 255)) | cv2.inRange(h, (0, 90, 200), (3, 190, 255)); r = []; m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 1), np.uint8))  # 값표에 붙은 가는 층 경계선(높이 1~4px) 떼기
    for k in cv2.findContours(cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)), cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)[0]:
        x, y, a, b = cv2.boundingRect(k)
        if 70 < a < 130 and 24 < b < 44:
            q = [mc.num_ocr(w, x + 4, 150 + y, x + a - 4, 150 + y + b, white=True) or 0] + [int(z) for z in re.findall(r'\d+', mc.ocr(w, x + a // 2, 150 + y + b // 2, a // 2 + 10, b // 2 + 10) or '')]
            v = max(q); v = v * 100 if 0 < v < 10 else v // 10 * 100 if 10 < v < 100 and v % 10 == 0 else v  # '500' 이 '5'·'50' 으로 잘려 읽힘
            if v >= 100: r.append((v, x + a // 2, 150 + y - 45))
    return sorted(r)


PILE = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', 'pk_pile.png'), np.uint8), 1)


TBOLT = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', 'pk_townbolt.png'), np.uint8), 1)


def bolts(w):  # 마을 건물 옆 흰 테 번개 = 6시간마다 무료 에너지(12/16 07:40 손으로 확인, 광고 아님)
    r = []
    for k in (0.94, 1.0, 1.06):
        f = cv2.matchTemplate(w[150:1300, 560:880], cv2.resize(TBOLT, None, fx=k, fy=k), cv2.TM_CCOEFF_NORMED)
        for _ in range(3):
            _, v, _, (x, y) = cv2.minMaxLoc(f)
            if v < 0.72: break
            q = (560 + x + int(38 * k), 150 + y + int(40 * k)); f[max(0, y - 50):y + 50, max(0, x - 50):x + 50] = 0
            if all(abs(q[0] - a) + abs(q[1] - b) > 60 for a, b in r): r.append(q)
    return r


def piles(w):  # 매니저 앞 골드 더미(무료) 가운데
    f = cv2.matchTemplate(w[150:1230], PILE, cv2.TM_CCOEFF_NORMED); r = []
    for _ in range(3):
        _, v, _, (x, y) = cv2.minMaxLoc(f)
        if v < 0.5: break
        r.append((x + 43, 150 + y + 31)); f[max(0, y - 40):y + 40, max(0, x - 60):x + 60] = 0
    return r


OKT = re.compile(r'획득|확인|받기|게임하기|수령|계속|다음|좋아|닫기|시작')
NOT = re.compile(r'₩|KRW|\d *원|구매|결제|광고|영상|시청|로그인|Google|연동|평가')


def button(w):  # 덮개 창의 넓은 노랑·초록 버튼 중 글자가 무료 확인류인 것. 값(숫자)·결제·광고·로그인 글자가 있으면 안 누름
    h = hsv(w); m = cv2.inRange(h, (18, 130, 215), (30, 255, 255)) | cv2.inRange(h, (38, 110, 120), (60, 255, 255))
    for k in cv2.findContours(cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        x, y, a, b = cv2.boundingRect(k)
        if 220 < a < 820 and 60 < b < 160:
            t = mc.ocr(w, x + a // 2, y + b // 2, a // 2, b // 2) or ''; t = re.sub(r'[|,.·\s]', '', t)
            if '고용' in t:  # 무료 첫 고용(120 에 빨간 줄 + '무료'): 보석이 120 미만이라 빠져나갈 수 없을 때만
                g_ = mc.num_ocr(w, 830, 33, 893, 70)
                if g_ is not None and g_ < 120: return x + a // 2 + 100, y + b // 2, t
            if OKT.search(t) and not NOT.search(t) and not re.search(r'\d|초대|공유|친구|진구', t): return x + a // 2, y + b // 2, t
            if t: log('button not pressed', t[:30])
    return None


def mission_rows(w):  # '일일 미션' 창(어두운 배경)의 노란 '완료!' 줄 가운데들. 줄 전체가 단추(무료). 12/16: 글자 목록에 '완료' 가 없고 act 가 빈 곳을 먼저 눌러 창이 닫혀 저녁 내내 못 받음
    if not re.search(r'미션', mc.ocr(w, 454, 266, 150, 40) or ''): return []
    m = cv2.inRange(hsv(w[670:1150]), (18, 130, 215), (30, 255, 255)); r = []
    for k in cv2.findContours(cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        x, y, a, b = cv2.boundingRect(k)
        if 540 < a < 680 and 55 < b < 110: r.append((x + a // 2, 670 + y + b // 2))
    return r


KEEP = re.compile(r'조각|기기|간식|상자|별|보석|에너지|시계|망치|가위|열쇠|생산|탭')


def low_item(t):  # 정보줄 '요거트/Lv.1 : 합쳐서 …' → (이름, 레벨). 생산기 부품·재료·보상류는 제외
    m = re.match(r'\s*([가-힣 ]{2,10})\s*/\s*[LlⅥVv1I|.\s]*?(\d+)\s*[:：]', t or '')
    return (m.group(1).strip(), int(m.group(2))) if m and not KEEP.search(m.group(1)) else None


def make_room(w, c, want=5):  # 빈칸 2 이하이고 합칠 짝이 없을 때: 값 6 이하·Lv2 이하 물건만 판매(골드). 이름과 값을 둘 다 읽었을 때만
    sold = 0; keep = open(T + 'pk_keep.txt', encoding='utf-8').read().split() if os.path.exists(T + 'pk_keep.txt') else []  # 지금 주문에 쓰는 계열 이름
    for k in [k for k, v in c.items() if v[0] == 'item']:
        if sum(v[0] == 'empty' for v in c.values()) + sold >= want: break
        if time.time() < make_room.no.get(k, 0): continue
        if not tap_sh(f'input tap {X0 + CX[k[0]]} {Y0 + CY[k[1]]}'): break
        time.sleep(1.2); w = cap()
        if w is None or scene(w) != 'board': break
        t = mc.ocr(w, 390, 1390, 260, 60) or ''; it = low_item(t); pr = mc.num_ocr(w, 685, 1345, 765, 1388)
        if not it or it[1] > 2 or pr is None or pr > 6 or any(q in it[0] for q in keep): make_room.no[k] = time.time() + 1200; continue
        g0 = nums(w)[1]; tap_sh(f'input tap {X0 + 712} {Y0 + 1419}'); time.sleep(1.4); w = cap(); ok = w is not None and board(w).get(k, ('?',))[0] == 'empty'
        sold += ok; log('make room: sell', it, pr, 'gold', g0, 'ok' if ok else 'no')
        if not ok: make_room.no[k] = time.time() + 1200
    return sold
make_room.no = {}


def zone(w):  # 레벨이 돼서 열 수 있는 크림색 구역의 노란 '열기' 단추(무료, 보석 보상)
    for x, y in ((172, 462), (398, 462), (680, 462), (286, 1140), (680, 1140)):
        if min(yellow(w[y - 14:y + 14, x - 75:x - 45]), yellow(w[y - 14:y + 14, x + 45:x + 75])) > 0.6: return x, y  # 손가락 안내가 글자를 가려 색으로만
    return None


def hammer(w): return float((cv2.inRange(hsv(w[254:264, 45:130]), (15, 100, 215), (25, 255, 255)) > 0).mean()) > 0.6  # 골드가 꾸미기 값만큼 모이면 왼쪽 위에 뜨는 망치 칸


def nums(w):  # (에너지, 골드). 골드는 크기 3가지 × 원본·흑백으로 읽어 다수결(2,512 → 512 처럼 앞자리를 놓치거나 끝에 헛자리가 붙음)
    v = []
    for k in (2, 3, 4):
        for bw in (0, 1):
            c = cv2.resize(w[30:72, 612:728], None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
            if bw: c = cv2.cvtColor(((cv2.cvtColor(c, cv2.COLOR_BGR2GRAY) > 150) * 255).astype(np.uint8), cv2.COLOR_GRAY2BGR)
            z = cv2.copyMakeBorder(c, 80, 80, 80, 80, cv2.BORDER_CONSTANT if bw else cv2.BORDER_REPLICATE, value=(255, 255, 255)); mc.priceguard._cache.clear()
            t = (mc.ocr(z, 80 + 58 * k, 80 + 21 * k, 58 * k + 14, 21 * k + 8) or '').strip()
            if re.fullmatch(r'\d{1,3}(,\d{3})*', t): v.append(int(t.replace(',', '')))
    g = max(set(v), key=v.count) if v else None
    if len(set(v)) > 1: log('gold reads', v, g)
    return mc.num_ocr(w, 440, 33, 525, 70), g


CHEST = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', 'pk_chest.png'), np.uint8), 1)
CHAT = {}  # 보물상자 칸 → 다음에 볼 시각


def ischest(w, i, j): return float(cv2.matchTemplate(feat(w, i, j), CHEST[10:46, 14:46], cv2.TM_CCOEFF_NORMED).max()) > 0.6


def chest(w, c):  # 보물상자: 잠겼으면 무료 시간 해제 시작, 풀렸으면 눌러 꺼냄. 보석 즉시 해제는 안 누름
    for k, v in c.items():
        if v[0] not in ('item', 'gen') or CHAT.get(k, 0) > time.time() or not ischest(w, *k): continue
        CHAT[k] = time.time() + 120; act([('t', CX[k[0]], CY[k[1]])], 1.2); w2 = cap()
        if w2 is None: return True
        t = re.sub(r'\s', '', mc.ocr(w2, 400, 1405, 235, 60) or ''); b = re.sub(r'\s', '', mc.ocr(w2, 715, 1400, 70, 50) or ''); log('chest', k, t[:50], '|', b)
        if '상자' not in t: return True
        if re.search(r'해제 *중', t): CHAT[k] = time.time() + 600; return True
        if re.search(r'[잠장]김', t):
            bl_ = float((cv2.inRange(hsv(w2[1405:1440, 665:765]), (95, 90, 150), (112, 255, 255)) > 0).mean())  # 파란 단추 = 무료 타이머 시작(보석 단추는 초록·보석 그림)
            if '해제' in b and bl_ > 0.25 and not re.search(r'중', b): tap_sh(f'input tap {X0 + 712} {Y0 + 1420}'); time.sleep(1.5); CHAT[k] = time.time() + 900; log('chest unlock start (free)')
            return True
        n = min(8, sum(x[0] == 'empty' for x in c.values()) - 2)
        if n > 0: act([('t', CX[k[0]], CY[k[1]])] * n, 0.6); CHAT[k] = 0; log('chest open tap', n)
        return True
    return False


def energy_shop():  # 에너지 10 미만일 때: 무료·보석 20(첫 할인)은 하루 1번, 보석 30은 t1/pk_gem30.ok 가 있을 때 1번(코디 승인). 광고 줄은 안 누름
    f = T + 'pk_shop.txt'; day = time.strftime('%m/%d'); done = open(f).read().split() if os.path.exists(f) else []; ok30 = os.path.exists(T + 'pk_gem30.ok')
    if day in done and not ok30: return False
    if time.time() < getattr(energy_shop, 'next', 0): return False
    energy_shop.next = time.time() + 900; act([('t', 431, 60)], 2.5); w = cap()
    if w is None or '상점' not in (mc.ocr(w, 454, 172, 130, 35) or ''): log('energy shop not open'); return True
    t = re.sub(r'\s', '', mc.ocr(w, 620, 725, 110, 60) or ''); pr = mc.num_ocr(w, 585, 692, 690, 748, white=True); g0 = mc.num_ocr(w, 830, 33, 893, 70); free = bool(re.search(r'무[료로]', t)) and '광고' not in t
    log('energy shop', repr(t), 'price', pr, 'gems', g0, 'free', free)
    if free or pr == 20 or (pr == 30 and ok30):
        act([('t', 300, 720)], 3); w = cap(); e = mc.num_ocr(w, 440, 33, 525, 70) if w is not None else None; g1 = mc.num_ocr(w, 830, 33, 893, 70) if w is not None else None
        log('energy bought' if e and e >= 90 else 'energy buy?', 'energy', e, 'gems', g0, '->', g1)
        if pr == 30 and not free and g1 != g0: os.remove(T + 'pk_gem30.ok')
    if day not in done: open(f, 'a').write(day + '\n')
    act([('t', 454, 1430)], 1.5); return True


def pick_tag(tags, gold, bad):  # 살 수 있는 가격표 중 안쪽(x 150~760) 먼저. 12/16 09:45: 왼쪽 끝 가격표(113,346)가 패스 아이콘과 겹쳐 패스 화면만 열림
    g = [q for q in tags if q[0] <= (gold or 0) and (q[1] // 60, q[2] // 100) not in bad]
    return min(g, key=lambda q: (not 150 <= q[1] <= 760, q[0])) if g else None


def red(w, x0, y0, x1, y1): return float((cv2.inRange(hsv(w[y0:y1, x0:x1]), (0, 150, 180), (10, 255, 255)) > 0).mean())


def att_btn(w):  # 매일매일 출석 창의 초록 '획득하기' 가운데 (무료). 없으면 None
    if '출석' not in (mc.ocr(w, 454, 400, 260, 45) or ''): return None
    m = cv2.morphologyEx(cv2.inRange(hsv(w[650:1010, 60:860]), (30, 110, 120), (60, 255, 255)), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    for k in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        x, y, a, b = cv2.boundingRect(k)
        if 110 < a < 330 and 35 < b < 80 and any(re.search('획득|득하', mc.ocr(w, 60 + x + a // 2, 650 + y + b // 2 + d_, r_, 24) or '') for r_, d_ in ((75, -3), (75, 0), (90, -3))): return 60 + x + a // 2, 650 + y + b // 2
    return None


PROC0 = time.time()


def turn(dur):
    dur0 = dur
    for _ in range(6):  # 코디 03:48: MC 건설·납품 중이면 최대 2분 기다림
        if not mc_busy(): break
        time.sleep(20)
    m = re.search(r'MemAvailable:\s+(\d+)', adb('shell', 'cat /proc/meminfo').decode()); free = int(m.group(1)) // 1024 if m else 0
    if free < 700: log('turn end', f'여유 {free}MB < 700 → 건너뜀'); return {}
    edge()
    mc_hide()
    if not ensure_window(): log('turn end', 'no window'); return {}
    try: me = int(open(T + 'mc_energy.txt').read().split()[0])
    except Exception: me = 99
    if me < 15: dur = max(dur, 280)  # 코디 10:12: MC 가 에너지 회복을 기다리는 구간이면 페코 차례를 길게(바깥 제한 360초 안)
    end = min(time.time() + dur, PROC0 + max(290, dur0 + 60)); unk = 0;  # 12/16 14:48: 창 띄우기 75초 + 280초가 바깥 제한 360초를 넘어, 페코를 못 내리고 끊김
    roomed = 0; n = dict(merge=0, gen=0, order=0, deco=0); last = None; stuck = 0; tried = {}; deco_at = 0; lvup = False; golds = 0; idle = 0; bad = set(); buy = None; moved = 0; npass = 0; bag = False; nbag = 0; att = False
    while (time.time() < end or (buy and time.time() < end + 30)) and not os.path.exists(T + 'pk.stop'):  # 12/16 13:22: 장식을 누른 직후 시간이 끝나 샀는지 확인 못 함 → 확인까지 하고 끝냄
        if ad_any():
            if not clear_ad(): break
            continue
        w = cap()
        if w is None: log('cap fail'); break
        s = scene(w)
        if s == 'story': act([('t', 150, 73)], 1.5); unk = 0; continue
        if s == 'town':
            en, gold = nums(w)
            pl = piles(w)
            if pl and stuck < 2: act([('t', x, y) for x, y in pl[:3]], 1.2); stuck += 1; log('manager gold', pl, en, gold); continue
            bo = bolts(w) if time.time() > getattr(bolts, 'next', 0) else []
            if bo: bolts.next = time.time() + 120; act([('t', x, y) for x, y in bo], 1.2); log('town bolt (free energy)', bo, en); continue
            if buy and gold is not None:  # 골드가 실제로 줄었을 때만 구매로 셈, 아니면 같은 자리 다시 안 누름
                if gold < buy[0]: n['deco'] += 1; log('deco bought', buy[1], 'gold', buy[0], '->', gold)
                else: bad.add((buy[1][1] // 60, buy[1][2] // 100)); log('deco not bought', buy[1], 'gold', gold)
                buy = None
            tg = coins(w); g = pick_tag(tg, gold, bad)
            if g and not 150 <= g[1] <= 760 and moved < 4 and not 600 <= g[2] <= 1000:  # 12/16 12:0x: 세로로만 끌어 가격표를 화면 밖으로 보냈음 → 가로로 먼저, 가로가 안 움직이는 마을이면 패스 아이콘 없는 높이(600~1000)로 내려 누름
                moved += 1; dy = max(-400, min(400, 800 - g[2]))
                if moved == 1: act([('d', 380, 700, 380 + (150 if g[1] < 150 else -150), 700)], 1.5)
                else: act([('d', 600, 700 - dy // 2, 600, 700 + dy // 2)], 1.8)
                cv2.imwrite(T + f'pk_edge{moved}.png', w); w2 = cap(); log('edge tag -> drag', 'x' if moved == 1 else f'y{dy:+d}', g, '->', coins(w2) if w2 is not None else None); continue
            if g and stuck < 6: act([('t', g[1], g[2])], 3); buy = (gold, g); stuck += 1; log('deco tap', g, 'gold', gold, 'tags', tg); continue
            if not coins(w) and (gold or 0) >= 900 and time.time() > getattr(coins, 'up', 0): coins.up = time.time() + 90; act([('d', 454, 520, 454, 1180)], 1.5); log('town scroll up'); continue  # 아래로 밀려 새 층 값표가 안 보일 때
            cv2.imwrite(T + 'pk_town_last.png', w); open(T + 'pk_town.txt', 'w').write(f"{time.time():.0f} {min([q[0] for q in coins(w)] or [0])}"); log('town: no buy', coins(w), 'gold', gold)
            stuck = 0; deco_at = time.time(); act([('t', 790, 1350)], 2); continue
        if s == 'dim':
            if not window(): log('stop: window hidden'); break
            if re.search(r'평가|리뷰', (mc.ocr(w, 454, 352, 130, 35) or '') + (mc.ocr(w, 454, 500, 200, 35) or '')): act([('t', 766, 438)], 1.5); unk += 1; log('review window -> X'); continue  # 리뷰는 남기지 않음(05:19 이 창에 네 차례 막힘)
            if not bag and re.search(r'이\s*곳을.*열', mc.ocr(w, 535, 952, 220, 70) or ''): bag = True; act([('t', 845, 1401)], 2.5); cv2.imwrite(T + 'pk_bag.png', w); w2 = cap(); w2 is not None and cv2.imwrite(T + 'pk_bag2.png', w2); log('bag guide -> tap bag once'); continue  # 마을 다녀올 때마다 뜨는 가방 안내
            if '패스' in (mc.ocr(w, 454, 215, 180, 45) or '') and unk < 8: unk += 1; act([('t', 454, 1102)], 2.5); log('pass intro -> start'); continue  # 레벨 보상 안내(가격 없음)
            if '상점' in (mc.ocr(w, 454, 172, 130, 35) or '') and unk < 8: unk += 1; act([('t', 454, 1430)] * 3, 1.0); log('energy shop open -> close'); continue  # 12/16 08:26: 에너지보다 오래 꾹 눌러 상점 창이 겹겹이 쌓임
            if '패스' in (mc.ocr(w, 454, 410, 180, 45) or '') and npass < 5: npass += 1; act([('t', 65, 1404)], 2); log('pass screen -> back arrow'); continue  # 패스 구매 버튼은 안 누름, 모르는 화면으로 안 셈
            ab = att_btn(w)
            if ab: tap_sh(f'input tap {X0 + ab[0]} {Y0 + ab[1]}'); time.sleep(2.5); log('attendance claim (free)', ab); unk += 1; continue  # 12/16 14:27: 무료 출석(보석 50)을 닫기만 하던 것. act 는 빈 곳을 먼저 눌러 창이 닫히므로 바로 누름
            mr = mission_rows(w)
            if mr and unk < 12: unk += 1; tap_sh(f'input tap {X0 + mr[0][0]} {Y0 + mr[0][1]}'); time.sleep(2.8); log('daily mission claim', mr[0]); continue
            if re.search(r'미션', mc.ocr(w, 454, 266, 150, 40) or '') and unk < 12: unk += 1; tap_sh(f'input tap {X0 + 454} {Y0 + 1330}'); time.sleep(2); log('daily mission close'); continue
            b = button(w)
            if b and unk < 12: unk += 1; act([('t', b[0], b[1])], 2); log('button', b[2]); continue
            unk += 1; cv2.imwrite(T + f'pk_unk{unk % 10}.png', w); log('unknown screen', unk)
            if unk >= 4: log('stop: unknown x4'); break
            act([('t', 65, 1404) if unk == 3 else ('t', 454, 1430)], 1.5); continue  # 세 번째는 왼쪽 아래 뒤로 화살표
        unk = 0; g = greens(w)
        if not att and red(w, 172, 16, 198, 40) > 0.27: att = True; act([('t', 155, 48)], 2.5); log('calendar red dot -> open'); continue
        if nbag < 12 and red(w, 110, 155, 148, 190) > 0.3 and not greens(w): nbag += 1; act([('t', 87, 222)], 1.3); log('reward bag -> board', nbag); continue  # 왼쪽 위 가방(빨간 숫자)에 쌓인 보상: 에너지 상자·보물상자
        if g: act([('t', *g[0])], 1.8); n['order'] += 1; log('order', g[0]); continue
        if time.time() - deco_at > 60 and town_due(nums(w)[1]): deco_at = time.time(); act([('t', 65, 1404)], 3); log('to town'); continue  # 12/16 21:49: (88,218) 은 Lv6 부터 '일일 미션' 단추 → 왼쪽 아래 화살표
        if not lvup and float((cv2.inRange(hsv(w[22:50, 84:112]), (0, 150, 200), (10, 255, 255)) > 0).mean()) > 0.4: lvup = True; act([('t', 55, 75)], 2.5); log('level badge'); continue  # 레벨 원의 빨간 숫자 = 받을 레벨업 보상
        z_ = zone(w)
        if z_ and time.time() > getattr(zone, 'next', 0): zone.next = time.time() + 30; act([('t', *z_)], 2.5); log('zone open', z_); continue
        c = board(w); gd = [k for k, v in c.items() if v[0] == 'item' and max(same(q, v[1]) for q in GOLD) > 0.72]
        if gd and golds < 4: golds += 1; act([('t', CX[k[0]], CY[k[1]]) for k in gd for _ in (0, 1)], 0.8); log('gold item', gd); continue
        for k in gd: c[k] = ('gold', None)
        if chest(w, c): continue
        ps = [p for p in pairs(c) if tried.get(p[:2], 0) < time.time()]
        if ps:
            act([('d', CX[a[0]], CY[a[1]], CX[b[0]], CY[b[1]]) for a, b, _ in ps[:10]], 1.0); n['merge'] += len(ps[:10]); log('merge', ps[:10])
            w2 = cap(); c2 = board(w2) if w2 is not None and scene(w2) == 'board' else {}
            for a, b, _ in ps[:10]:
                if c2 and c2.get(a, ('?',))[0] == 'item' and same(c[a][1], c2[a][1]) > 0.95: tried[a, b] = time.time() + 600; n['merge'] -= 1; log('merge no', a, b)
            continue
        free = sum(v[0] == 'empty' for v in c.values()); gs = [k for k, v in c.items() if v[0] == 'gen']
        if free <= 2 and roomed < 2: roomed += 1; sold_ = make_room(w, c); log('make room', sold_, 'free was', free); continue
        sig = (free, round(float(w[40:65, 455:530].mean()), 1))
        if gs and (nums(w)[0] or 0) < 5 and energy_shop(): continue
        if (nums(w)[0] if nums(w)[0] is not None else 99) < 3: log('peko energy low -> end turn'); break  # 납품·합치기는 위에서 다 했음 → 바로 MC 로
        if not gs and not idle: idle = 1; time.sleep(2); continue  # 물건이 날아가는 중이면 생산기가 가려짐 → 한 번 더
        if not gs or free < 2 or sig == last: log('idle', 'gens', gs, 'free', free); break
        last = sig; k = gs[0]; m = max(1, min(free - 1, 20, nums(w)[0] or 20)); x, y = CX[k[0]], CY[k[1]]; act([('t', x, y), ('h', x, y, 350 * m)], 0.7); n['gen'] += m; log('gen hold', k, 'free', free, 'nums', nums(w))  # 꾹 누르면 연속 생산
    for _ in range(4):  # 12/16 10:11: 시간이 다 돼 '완료!' 주문 2건(1,140 골드)을 남기고 끝남 → 완료 주문은 마저 받음
        w = cap(); g = greens(w) if w is not None and scene(w) == 'board' else []
        if not g: break
        act([('t', *g[0])], 1.8); n['order'] += 1; log('order (end)', g[0])
    w = cap()
    if w is not None: cv2.imwrite(T + time.strftime('pk_end_%H%M.png'), w)
    release(); park(); log('turn end', n); return n


def town_due(gold):  # 12/16 08:0x: 골드가 값표보다 모자란데 차례마다 마을을 들러 30초씩 버림 → 살 수 있거나 30분 지났을 때만
    try: t, price = map(float, open(T + 'pk_town.txt').read().split())
    except Exception: return True
    return time.time() - t > 1800 or not price or (gold or 0) >= price


def zero_guard(n):  # 코디 06:02: 헛차례(아무것도 못 함) 2번 이어지면 스스로 멈추고 기록
    if not n: return
    f = T + 'pk_zero.txt'; z = int(open(f).read() or 0) if os.path.exists(f) else 0; z = 0 if sum(n.values()) else z + 1; open(f, 'w').write(str(z))
    if z >= 2: open(T + 'pk.stop', 'w').close(); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + '⚠ 페코 헛차례 2번 → 자동 차례 멈춤(t1/pk.stop, 화면 t1/pk_unk*.png)\n'); log('zero turns x2 -> pk.stop')


if __name__ == '__main__':
    import botlock; botlock.only('pkbot')  # 12/16 17:0x: 일정이 두 벌 돌아 페코 봇 2개가 같은 화면을 누름
    try: zero_guard(turn(float(sys.argv[1]) if len(sys.argv) > 1 else 180))
    except Exception as e: release(); log('turn end CRASH', repr(e)[:200]); raise
