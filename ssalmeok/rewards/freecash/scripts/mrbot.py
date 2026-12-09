# Merge Restaurant: Makeover(com.potatoplay.mergerestaurant) — 이동식 창(420,30,2940,1835). 슬라임 창과 포커스를 나눔(pf.focus).
# 판에서: 작업 «시작»이 뜨면 누름 → 같은 아이템 둘 합치기 → 합칠 게 없고 에너지가 있으면 생성기 탭.
# 누르는 버튼은 초록 버튼 중 OCR 허용 글자(완료·계속·수령·받기·다음·시작·확인)만. 가격·광고·구매 글자가 보이면 안 누름. 보석 쓰는 «잠금 해제»는 절대 안 누름.
import subprocess, time, sys, os, gzip
import cv2, numpy as np
import payguard, mrparse as mp

ADB = 'adb'
PKG = 'com.potatoplay.mergerestaurant'
ACT = 'com.potatoplay.unitysdk.MainActivity'
WIN = (420, 30, 2940, 1835)
PAUSE = 'D:/Temp/freecash-work/t1/mr.pause'
FOCUS = 'D:/Temp/freecash-work/t1/pf.focus'
LEVEL = 'D:/Temp/freecash-work/t1/mr_level.txt'
GEN_POS = 'D:/Temp/freecash-work/t1/mr_gen.txt'  # 생성기 자리(재시작해도 기억 — 번개 깜빡임 때 못 알아봄, 02:11)
MRTURN = 150
BOARD_BTN = (488, 1745)
LEVEL_BTN = (486, 172)   # 왼쪽 위 요리사 모자(레벨) → 레벨 패스
PASS_X = (2880, 245)     # 레벨 패스 닫기   # 홈 화면 왼쪽 아래 초록 요리사 모자
TASK_BTN = (562, 392)     # 판 왼쪽 위 작업 카드 위 «시작»
GEN_REF = os.path.join(os.path.dirname(__file__), 'ref', 'mr_gen')
OK = ('완료', '계속', '수령', '받기', '다음', '시작', '확인', '닫기')
BAD = ('광고', '구매', '₩', 'KRW', '$', '원', '잠금', '보석', '결제')

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def shot():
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
def drag(a, b):
    (x0, y0), (x1, y1) = mp.center(*a), mp.center(*b)
    subprocess.run([ADB, 'shell', f'input swipe {x0} {y0} {x1} {y1} 450'])

def task_id():
    p = subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True)
    for l in p.stdout.splitlines():
        if PKG in l and 'taskId=' in l: return l.split('taskId=')[1].split(':')[0]
    return None

def relaunch():
    subprocess.run([ADB, 'shell', f'am start --windowingMode 5 -n {PKG}/{ACT}'], capture_output=True); time.sleep(8)
    t = task_id()
    if t: subprocess.run([ADB, 'shell', f'am task resize {t} {WIN[0]} {WIN[1]} {WIN[2]} {WIN[3]}'])

def greens(img):
    x0, y0, x1, y1 = WIN
    w = img[y0:y1, x0:x1].astype(int)
    m = ((w[..., 1] > 170) & (w[..., 2] < 150) & (w[..., 0] < 110) & (w[..., 1] > w[..., 2] + 40)).astype(np.uint8)
    n, _, st, c = cv2.connectedComponentsWithStats(m)
    out = [(int(c[i][0]) + x0, int(c[i][1]) + y0, int(st[i][2]), int(st[i][3])) for i in range(1, n) if st[i][4] > 2500 and 120 < st[i][2] <= 600 and 40 <= st[i][3] <= 120 and st[i][2] > st[i][3] * 1.6 and st[i][4] > 0.35 * st[i][2] * st[i][3]]  # 잔디 같은 큰 초록은 버튼 아님
    return sorted(out, key=lambda b: -b[2] * b[3])

def btn_text(img, b, ocr):
    x, y, w, h = b
    sub = img[max(0, y - h // 2 - 10):y + h // 2 + 10, max(0, x - w // 2 - 20):x + w // 2 + 20]
    return ''.join(ocr.readtext(cv2.resize(sub, None, fx=1.5, fy=1.5), detail=0)).replace(' ', '')

def energy(img, ocr):
    sub = img[148:200, 600:750]
    t = ''.join(ocr.readtext(cv2.resize(sub, None, fx=2, fy=2), detail=0, allowlist='0123456789'))
    return int(t) if t.isdigit() and len(t) <= 3 else None

def board_btn(img):
    # 왼쪽 아래 초록 요리사 모자 버튼 — 배너 광고 없을 때 (488,1745), 있을 때 (495,1671). 덤불을 잡지 않게 두 자리만 봄
    best = BOARD_BTN; sc = 0
    for x, y in ((488, 1745), (495, 1671)):
        w = img[y - 30:y + 30, x - 40:x + 40].astype(int)
        g = ((w[..., 1] > 150) & (w[..., 2] < 140) & (w[..., 1] > w[..., 2] + 40)).mean()
        wh = (w.min(axis=2) > 220).mean()
        if g + wh > sc: sc, best = g + wh, (x, y)
    return best

def red_x(img):
    # 팝업 닫기: 빨간 동그라미 안 흰 X(아래 배너 광고 줄 y>1690 제외)
    x0, y0, x1, y1 = WIN
    w = img[y0:1690, x0:x1].astype(int)
    m = ((w[..., 2] > 190) & (w[..., 1] < 90) & (w[..., 0] < 100)).astype(np.uint8)
    n, _, st, c = cv2.connectedComponentsWithStats(m)
    for i in range(1, n):
        bw, bh, a = st[i][2], st[i][3], st[i][4]
        if 45 <= bw <= 130 and 0.75 < bw / bh < 1.33 and a < 0.8 * bw * bh:
            cx, cy = int(c[i][0]) + x0, int(c[i][1]) + y0
            core = img[cy - 8:cy + 8, cx - 8:cx + 8].astype(int)
            if (core.min(axis=2) > 200).mean() > 0.2: return cx, cy
    return None

def reward_waiting(img):
    # 왼쪽 위 작업 카드 앞 노란 보상 칸 빨간 숫자 배지(판에 놓을 보상, 02:29)
    w = img[420:490, 490:580].astype(int)
    return ((w[..., 2] > 200) & (w[..., 1] < 80) & (w[..., 0] < 80)).mean() > 0.05

LOCKED = set()  # 포장(젬 잠금) 칸 — 판매 후보에서 다시 안 봄
def sell_one(g, gen, ocr):
    # 판 꽉 참: 풀린 아이템을 하나씩 눌러 정보줄을 읽고, «판매» 가능한 것 중 레벨 가장 낮은 것을 판다(«잠금»·젬은 절대 안 누름)
    import re
    f = mp.frame(shot())
    if f is None: return False
    by = f[1] + f[3]
    best = None
    for p, v in g.items():
        if v['k'] != 'item' or p == gen or v['chk'] or p in LOCKED: continue
        tap(*mp.center(*p)); time.sleep(1.0)
        im = shot()
        if im is None: continue
        bar = im[by - 20:by + 200, 1250:2150]
        res = ocr.readtext(bar)
        txt = ''.join(t for _, t, _ in res).replace(' ', '')
        if '잠금' in txt or '젬' in txt: LOCKED.add(p); continue
        if '판매' not in txt: continue
        m = re.search(r'레벨(\d+)/', txt)
        lv = int(m.group(1)) if m else 99
        lab = [bb for bb, t, _ in res if t.replace(' ', '') == '판매']
        if not lab: continue
        bx = int(sum(q[0] for q in lab[0]) / 4) + 1250; byy = int(sum(q[1] for q in lab[0]) / 4) + by - 20
        if best is None or lv < best[0]: best = (lv, p, (bx, byy + 70))
        if lv == 1: break
    if not best: return False
    tap(*mp.center(*best[1])); time.sleep(1.0); tap(*best[2]); log('sell', best[1], 'lv', best[0]); time.sleep(1.5)
    return True

def task_ready(img):
    x, y = TASK_BTN
    w = img[y - 25:y + 25, x - 70:x + 70].astype(int)
    g = (w[..., 1] > 170) & (w[..., 2] < 150) & (w[..., 0] < 110)
    return g.mean() > 0.25

_refs = None
def gen_cells(img, g):
    global _refs
    if _refs is None:  # cv2.imread 는 한글 경로(쌀먹)를 못 읽어 None → fromfile+imdecode
        _refs = [mp.feat(cv2.imdecode(np.fromfile(os.path.join(GEN_REF, f), np.uint8), cv2.IMREAD_COLOR)) for f in sorted(os.listdir(GEN_REF))] if os.path.isdir(GEN_REF) else []
    out = []
    for p, v in g.items():
        if v['k'] != 'item': continue
        f = v['f']
        if any(np.abs(f[:15, :15] - r[:15, :15]).mean() < 17 for r in _refs): out.append(p)  # 튜토리얼 손가락이 오른쪽 아래를 가림
    return out

def main(dur):
    import easyocr
    ocr = easyocr.Reader(['ko', 'en'], gpu=False, verbose=False)
    end = time.time() + dur; since = None; bad = set(); lp = 0; nowork = 0; e_last = None; merges = 0; gens = 0; last_gen = tuple(map(int, open(GEN_POS).read().split(','))) if os.path.exists(GEN_POS) else None; open_fail = 0; nb = 0; full_n = 0; pass_t = time.time() + 600; tasks = 0; t0 = time.time()
    while time.time() < end:
        if os.path.exists(PAUSE): time.sleep(10); continue
        lp += 1
        if payguard.vending_guard('mrbot', log): continue
        ph = time.time() % 180
        turn = 172 if e_last and e_last > 20 else MRTURN  # 에너지 있으면 슬라임 턴 최소(8초)
        if ph >= turn or nowork > 0 and time.time() < nowork:
            time.sleep(min(10, max(1, 180 - ph) if ph >= turn else nowork - time.time())); continue
        open(FOCUS, 'w').write(str(time.time()))
        ta = top_act() if lp % 4 == 1 or since else PKG
        if PKG not in ta:
            since = since or time.time(); log('not game screen', ta, int(time.time() - since))
            if not ta.startswith('com.android') and 'vending' not in ta and time.time() - since < 5: relaunch(); continue
            if time.time() - since > 600:
                log('STALL ad 10min -> pause'); open(PAUSE, 'w').write('ad stuck'); since = None
                open('D:/Temp/freecash-work/t1/decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M') + ' ⚠ mrbot 광고 10분 갇힘 → 정지' + chr(10))
            else:
                if not focused(): subprocess.run([ADB, 'shell', f'am start -n {PKG}/{ACT}'], capture_output=True); time.sleep(1.5)
                if focused(): subprocess.run([ADB, 'shell', 'input keyevent 4']); log('back')
                time.sleep(30)
            continue
        if lp % 4 == 1 and not focused():
            subprocess.run([ADB, 'shell', f'am start -n {PKG}/{ACT}'], capture_output=True); time.sleep(1.5)
        since = None
        img = shot()
        if img is None: time.sleep(3); continue
        # 대화(건너뛰기)·팝업 초록 버튼
        gb = greens(img)
        if not mp.board_open(img):
            done = False
            for b in gb[:3]:
                t = btn_text(img, b, ocr)
                if any(k in t for k in OK) and not any(k in t for k in BAD) and sum(ch.isdigit() for ch in t) < 2:
                    tap(b[0], b[1]); log('button', t); done = True; time.sleep(3); break
            if done: continue
            rx = red_x(img)
            if rx: tap(*rx); log('close red X', rx); time.sleep(2.5); continue
            sk = img[1745:1815, 470:690]
            if (sk[..., 2].astype(int) > 150).mean() > 0.5 and '건너' in ''.join(ocr.readtext(cv2.resize(sk, None, fx=1.5, fy=1.5), detail=0)):
                tap(580, 1782); log('skip dialog'); time.sleep(3); continue
            if open_fail >= 3 or time.time() > pass_t:
                # 레벨업 튜토리얼·보상: 레벨 패스의 무료 «레벨업»만(오른쪽 «활성화»는 유료 패스 — 안 누름)
                pass_t = time.time() + 600; open_fail = 0
                tap(*LEVEL_BTN); log('level pass check'); time.sleep(3); im = shot()
                for b in (greens(im) if im is not None else [])[:4]:
                    t = btn_text(im, b, ocr)
                    if b[0] < 1700 and '활성' not in t and ('업' in t or '레벨' in t) and not any(k in t for k in BAD): tap(b[0], b[1]); log('level up claim', t); time.sleep(3); break  # 왼쪽 열=무료, OCR 이 '테델업'으로도 읽음
                tap(*PASS_X); time.sleep(2); continue
            if nb >= 6 and focused():
                subprocess.run([ADB, 'shell', 'input keyevent 4']); log('repeat guard: back'); nb = 0; time.sleep(3); continue  # 같은 동작 반복 가드(코디 01:45)
            tap(*board_btn(img)); log('open board', board_btn(img)); open_fail += 1; nb += 1; time.sleep(3)
            img2 = shot()
            if img2 is not None and not mp.board_open(img2):
                tap(2700, 1500); time.sleep(2)  # 안내 말풍선·정보 창 닫기(빈 바닥)
            continue
        if task_ready(img):
            tap(*TASK_BTN); log('task start'); tasks += 1; time.sleep(4)
            img = shot()
            for b in greens(img)[:3]:
                t = btn_text(img, b, ocr)
                if '완료' in t and not any(k in t for k in BAD): tap(b[0], b[1]); log('task done', t); time.sleep(5); break
            continue
        open_fail = 0; nb = 0
        g = mp.read(img)
        if any(v['k'] == 'empty' for v in g.values()): full_n = 0
        pr = [p for p in mp.pairs(g, 6.5) if (p[1], p[2]) not in bad]
        if pr:
            # 겹치지 않는 쌍을 한 캡처로 묶어 연속 끌기(코디 01:35) → 한 번 캡처로 확인, 안 합쳐진 쌍만 반대로 한 번 더, 그래도면 제외
            used, batch = set(), []
            for _, a, b in pr:
                if a in used or b in used: continue
                used |= {a, b}; batch.append((a, b))
            def run(ps):
                cmds = []
                for a, b in ps:
                    (x0, y0), (x1, y1) = mp.center(*a), mp.center(*b)
                    cmds.append(f'input swipe {x0} {y0} {x1} {y1} 400')
                subprocess.run([ADB, 'shell', '; sleep 0.5; '.join(cmds)]); time.sleep(1.3)
                im = shot()
                if im is None: return ps
                g2 = mp.read(im)
                return [(a, b) for a, b in ps if g2[a]['k'] == 'item' and g2[b]['k'] == 'item' and mp.dist(g2[a]['f'], g2[b]['f']) < 6]
            left = run(batch)
            if left: left = run([(b, a) for a, b in left])
            for a, b in left: bad.add((a, b)); bad.add((b, a)); log('merge failed', a, b)
            ok = len(batch) - len(left); merges += ok
            if ok: log('merge x', ok)
            continue
        empt = sum(1 for v in g.values() if v['k'] == 'empty')
        if empt >= 1 and reward_waiting(img):
            tap(500, 492); log('place reward'); time.sleep(2); continue
        gc = gen_cells(img, g)
        if gc and gc[0] != last_gen: last_gen = gc[0]; open(GEN_POS, 'w').write('%d,%d' % last_gen)
        elif last_gen and g[last_gen]['k'] == 'item': gc = [last_gen]  # 선택 테두리·손가락에 가려 못 알아봐도 생성기는 제자리
        e = energy(img, ocr) if lp % 3 == 1 or e_last is None else e_last
        e_last = e
        if gc and empt >= 1 and e is not None and e >= 2:
            k = min(empt, e - 20) if e > 20 else 1  # 에너지 넉넉하면 빈 칸만큼 연속(0.3초), 20 이하면 한 번씩
            x, y = mp.center(*gc[0])
            subprocess.run([ADB, 'shell', '; sleep 0.3; '.join([f'input tap {x} {y}'] * (k + 1))])  # 첫 탭은 선택일 수 있음
            gens += k; e_last = e - k
            log('gen', gc[0], 'x', k, 'energy', e, 'empty', empt); time.sleep(1.0); continue
        why = 'no energy' if gc and (e is None or e < 2) else 'board full' if gc else 'no generator'
        log('idle', why, 'energy', e, 'empty', empt, f'merges {merges} gens {gens} tasks {tasks} {int((time.time()-t0)/60)}m')
        if why == 'board full' and full_n >= 3 and sell_one(g, last_gen, ocr):
            full_n = 0; continue
        if why == 'board full' and full_n < 3:
            full_n += 1; time.sleep(2); continue  # 포장 쌍 실패 목록은 유지(지우면 1분씩 헛시도, 02:34)  # 새로 나온 아이템 반짝임이 끝나면 짝이 보임(02:07)
        if why == 'board full':
            open('D:/Temp/freecash-work/t1/decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M') + ' mrbot 판 가득·합칠 것 없음 → 손 확인 필요' + chr(10))
            log('STALL board full'); open(PAUSE, 'w').write('board full'); continue
        nowork = time.time() + 240  # 에너지 차는 동안 슬라임에 양보
        bad.clear()

if __name__ == '__main__':
    import botlock; botlock.take('mrbot', jitter=3, gap=0.35); main(int(sys.argv[1]))
