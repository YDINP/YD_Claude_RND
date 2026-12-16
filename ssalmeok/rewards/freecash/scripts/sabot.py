# Supermarket Affairs – Merge(com.potatoplay.supermarketaffairs) — 코디 12/15 08:3x: MC 에너지 고갈 구간 턴용.
# 세로 게임이 가로 화면 가운데(x 736~2208). 판 7x9, 칸 중심 (1126+114i, 504+115.2j). 아래 배너 광고(y>1650)는 절대 안 누름.
# 한 루프: 가드(광고·스토어·결제) → 창(권한 Deny·계속) → 납품(손님 초록 버튼) → 같은 그림 합치기 → 생산기 탭(에너지 있을 때).
# 끝: 에너지 0·시간 초과·sa.stop 파일. 끌기는 motionevent 만 먹음.
import os, re, subprocess, sys, time
import cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import priceguard

ADB = 'adb'; PKG = 'com.potatoplay.supermarketaffairs'
T = 'D:/Temp/freecash-work/t1/'; REF = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref')
XS = [1126 + 114 * i for i in range(7)]; YS = [504 + int(115.2 * j) for j in range(9)]
BAD = re.compile(r'₩|\d\s*원|KRW|\$\s*\d|구매|결제|패키지|광고|설치|다운로드|Install|Play')  # 10:2x: 판 위 깨진 OCR 의 '원' 한 글자로 BACK → 판 밖으로 나가던 것


def log(*a):
    print(time.strftime('%H:%M:%S'), *a, flush=True)


ADRE = 'AdActivity|applovin|unity3d.ads|vungle|ironsource|mbridge|bytedance|vending'
AG = f"ag() {{ am stack list 2>/dev/null | grep -E 'puzzle.merge.camp|mergepeko|supermarketaffairs|com.android.vending' | grep visible=true | grep -qE '{ADRE}'; }}; "


def sh(c):  # 12/16 코디 규칙: 탭·끌기 직전에 기기 안에서 MC·페코·SA 맨 위 화면을 확인해 하나라도 광고·스토어면 안 누름(뒤로 키만 통과), SA 가 앞이 아니어도 안 누름
    if c.startswith(('input tap', 'input motionevent')): c = AG + f"if ag || ! dumpsys activity activities | grep -m1 topResumedActivity | grep -q {PKG}; then echo BLOCKED; else {c}; fi"
    r = subprocess.run([ADB, 'shell', c], capture_output=True, timeout=60).stdout
    if b'BLOCKED' in r: log('ad/other app in front -> tap refused')


def top():
    return subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep -m1 topResumedActivity'], capture_output=True, text=True, timeout=15).stdout


def shot():
    b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True, timeout=30).stdout
    im = cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None
    return im if im is not None and im.shape[:2] == (1840, 2944) else None


def ocr(im, x, y, rx, ry):
    priceguard._cache.clear()
    return priceguard.price_near(x, y, rx, ry, img=im, log=lambda *a: None, pat=re.compile(r'.+')) or ''


def ref(name):
    return cv2.imdecode(np.fromfile(os.path.join(REF, name), np.uint8), 1)


GEN = ref('sa_gen.png')


def cell(im, i, j):
    return im[YS[j] - 40:YS[j] + 40, XS[i] - 40:XS[i] + 40]


def kind(c):  # 빈칸(완전 평평) / 상자(갈색 잠금 상자, 무늬 약함) / 생산기(번개 상자) / 물건
    g = cv2.cvtColor(c, cv2.COLOR_BGR2GRAY); lap = cv2.Laplacian(g, cv2.CV_64F).var()
    if lap < 50: return 'empty'
    if float(cv2.matchTemplate(c, GEN, cv2.TM_CCOEFF_NORMED).max()) > 0.65: return 'gen'  # 반짝임 연출 중엔 0.72 까지 떨어짐(11:1x)  # 생산기 왼쪽 위 1/4(손가락 안내가 가리지 않는 부분)
    if lap < 1400 and cv2.cvtColor(c, cv2.COLOR_BGR2HSV)[..., 1].mean() < 100: return 'crate'
    return 'item'


def sim(a, b):  # 가운데 40x40 만 비교(손가락 안내가 칸 오른쪽 아래를 가려도 짝을 찾게)
    return float(cv2.matchTemplate(a[10:70, 10:70], b[20:60, 20:60], cv2.TM_CCOEFF_NORMED).max())


def drag(a, b):
    (x1, y1), (x2, y2) = (XS[a[0]], YS[a[1]]), (XS[b[0]], YS[b[1]])
    cmd = f'input motionevent DOWN {x1} {y1}; sleep 0.4'
    for k in range(1, 7): cmd += f'; input motionevent MOVE {x1 + (x2 - x1) * k // 6} {y1 + (y2 - y1) * k // 6}; sleep 0.08'
    sh(cmd + f'; sleep 0.5; input motionevent UP {x2} {y2}')


def energy(im):  # 위 '98/100' 의 앞 숫자(세 번 이어 붙여 읽기)
    c = cv2.resize(im[25:70, 1000:1140], None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC); row = np.hstack([c, c, c])
    pad = np.full((300, 1400, 3), int(im[27, 1002].mean()), np.uint8); h, w = row.shape[:2]; pad[80:80 + h, 80:80 + w] = row
    v = re.findall(r'(\d+)\s*/\s*100', ocr(pad, 80 + w // 2, 80 + h // 2, w // 2 + 30, h // 2 + 20))
    return int(max(set(v), key=v.count)) if v else None


def guard(im):  # 광고·스토어·결제 화면이면 손 안 대고 뒤로(광고는 끝날 때까지 기다림)
    t = top()
    if re.search(r'vending', t): sh('input keyevent 4'); log('guard: Play store -> BACK'); time.sleep(2); return True
    if re.search(r'applovin|AdActivity|unity3d.ads|vungle|ironsource|mbridge|bytedance', t, re.I):
        guard.ad_at = getattr(guard, 'ad_at', 0) or time.time()
        if time.time() - guard.ad_at > 30:  # 코디 13:5x: 광고 끝 카드(검은 배경+앱 카드+오른쪽 위 'Reward granted ✕')에서 158초 정지 → 오른쪽 위 ✕ 만(설치·열기 버튼 금지)
            sh('input keyevent 4'); log('guard: ad over 30s -> BACK'); time.sleep(5); return True
        log('guard: ad on top -> wait'); time.sleep(5); return True
    guard.ad_at = 0
    if PKG not in t: sh(f'monkey -p {PKG} -c android.intent.category.LAUNCHER 1'); log('guard: SA not front -> start'); time.sleep(8); return True
    return False


def dialogs(im):
    t = ocr(im, 1472, 900, 520, 300)
    if re.search(r'installed|TryingRead|Allow', t): sh('input tap 1258 1128'); log('dialog: read installed apps -> Deny'); time.sleep(1.5); return True  # 선택 권한은 거부
    if BAD.search(t): sh('input keyevent 4'); log('dialog: price/ad text -> BACK', t[:30]); time.sleep(1.5); return True
    if re.search(r'계속하려면|클릭하세요|Tap', t): sh('input tap 1472 1130'); log('dialog: continue'); time.sleep(1.5); return True
    return False


def on_board(im):  # 판 화면 = 아래 밝은 정보 줄 + 판 왼쪽 주황 테두리(가게 화면엔 없음)
    bar = im[1540:1580, 1300:1700].reshape(-1, 3).mean(0); fr = im[700:900, 1062:1072].reshape(-1, 3).mean(0)
    return bool((bar > 190).all() and fr[0] > 150 and fr[2] < 120)  # 판 바깥 진한 파랑


def finger(im):  # 튜토리얼 손가락 = 빨간 손톱 + 오른쪽 아래 살색 → 손톱 끝(왼쪽 위) 좌표
    h = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); m = cv2.inRange(h, (0, 170, 150), (8, 255, 255)) | cv2.inRange(h, (172, 170, 150), (180, 255, 255)); m[1650:] = 0
    best = None
    for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        a = cv2.contourArea(c)
        if 150 < a < 1200:
            x, y, w, hh = cv2.boundingRect(c)
            if cv2.inRange(h[y:y + 120, x:x + 120], (5, 40, 170), (25, 160, 255)).mean() / 255 > 0.25 and (best is None or a > best[0]): best = (a, x + w // 2 - 15, y + hh // 2 - 15)  # 어두운 화면에선 살색 0.33
    return best[1:] if best else None


def deliver(im):  # 손님 머리 위 초록 납품 버튼(손님 줄 y 150~340, x 740~1700 — 오른쪽 위 우편·설정 아이콘 제외)
    h = cv2.cvtColor(im[150:340, 740:1700], cv2.COLOR_BGR2HSV); m = cv2.inRange(h, (45, 120, 120), (75, 255, 255))
    cs = [cv2.boundingRect(c) for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0] if 1500 < cv2.contourArea(c) < 20000]
    for x, y, w, hh in cs:
        if 1.1 < w / hh < 3.5:
            if BAD.search(ocr(im, 740 + x + w // 2, 150 + y + hh // 2, w // 2 + 20, hh // 2 + 10)): continue
            sh(f'input tap {740 + x + w // 2} {150 + y + hh // 2}'); log('deliver', 740 + x + w // 2, 150 + y + hh // 2); time.sleep(2.5); return True
    return False


def level(im):  # 왼쪽 위 꽃 안 흰 숫자 — 흰 글씨만 검게 뽑아 띄워 세 번 이어 읽기. 한 자리 '1' 은 Windows OCR 이 못 읽어 None 일 수 있음(Freecash 오퍼 화면이 정본)
    g = cv2.cvtColor(im[35:85, 785:835], cv2.COLOR_BGR2GRAY); b = cv2.cvtColor(np.where(g > 200, 0, 255).astype(np.uint8), cv2.COLOR_GRAY2BGR)
    b = cv2.resize(b, None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST); gap = np.full((b.shape[0], 60, 3), 255, np.uint8); row = np.hstack([b, gap, b, gap, b])
    pad = np.full((300, 1400, 3), 255, np.uint8); h, w = row.shape[:2]; pad[80:80 + h, 80:80 + w] = row
    v = re.findall(r'\d+', ocr(pad, 80 + w // 2, 80 + h // 2, w // 2 + 30, h // 2 + 20))
    return int(max(set(v), key=v.count)) if len(v) >= 2 and len(set(v)) == 1 else None


def order_icon(im):  # 첫 손님 말풍선 그림(주문 품목) — 판에 같은 물건이 있는지 로그용
    return im[285:365, 856:936]


def main(secs):
    t0 = time.time(); tried = {}; n_m = n_p = n_d = 0; e_last = None; stuck_since = None; main.prog = -1; main.prog_at = time.time()
    while time.time() - t0 < secs and not os.path.exists(T + 'sa.stop'):
        open(T + 'sa_state.txt', 'w', encoding='utf-8').write(time.strftime('%m/%d_%H:%M:%S ') + f'running merges {n_m} produce {n_p} deliver {n_d} energy {e_last}\n')  # 코디 10:3x: 살아 있음 신호(mcbot 이 2분 안 갱신이면 턴 취소)
        im = shot()
        if im is None: time.sleep(2); continue
        prog = n_m + n_p + n_d
        if prog != getattr(main, 'prog', -1): main.prog = prog; main.prog_at = time.time()
        if time.time() - main.prog_at > 180: log('no progress 3min -> end'); break  # 코디 12:5x·13:5x: 광고·판 아닌 화면 포함 어느 분기든 합치기·생산·납품 합이 3분 그대로면 턴 끝
        if guard(im) or dialogs(im): continue
        if not on_board(im):  # 가게 화면·우편 등 → 계산대 아이콘으로 판 들어가기, 2번 안 되면 뒤로
            fr = im[700:900, 1062:1072].reshape(-1, 3).mean(0)
            g = cv2.inRange(cv2.cvtColor(im[1550:1610, 1930:2010], cv2.COLOR_BGR2HSV), (40, 120, 120), (80, 255, 255)).mean() / 255
            if fr[0] > 60 and fr[0] > fr[2] * 1.5 and g > 0.3:  # 어두운 판 + 튜토리얼 손가락이 '무료' 새로고침(생산기 대기 넘기기) 가리킴 → 누르기(12:5x 10분 갇힘)
                sh('input tap 1970 1580'); log('tutorial free refresh tap', round(g, 2)); time.sleep(3); continue
            fp = finger(im)
            if fp and getattr(main, 'fg', 0) < 6:  # 판 아님 + 튜토리얼 손가락(납품 뒤 리모델링 안내 등) → 손톱 끝 누르기, 6번까지
                main.fg = getattr(main, 'fg', 0) + 1; sh(f'input tap {fp[0]} {fp[1]}'); log('tutorial finger tap', fp); time.sleep(3); continue
            nb = getattr(main, 'nb', 0) + 1; main.nb = nb
            if nb % 3 == 0: sh('input keyevent 4'); log('not board -> BACK')
            else: sh('input tap 2124 1556'); log('not board -> register icon')
            time.sleep(3); continue
        main.nb = 0
        if deliver(im): n_d += 1; continue
        ks = {(i, j): kind(cell(im, i, j)) for i in range(7) for j in range(9)}
        items = [k for k, v in ks.items() if v == 'item']; done = False
        cs = {k: cell(im, *k) for k in items}
        prs = [(sim(cs[a], cs[b]), a, b) for a_i, a in enumerate(items) for b in items[a_i + 1:] if tried.get((a, b), 0) <= time.time()]
        prs = [p for p in prs if p[0] >= 0.7]
        prs.sort(key=lambda p: (p[0] >= 0.8, -p[0]))  # 코디 12:5x: 먼지 풀기 1순위 — 깨끗한 것↔먼지 낀 같은 물건은 0.7~0.8(대형 스낵백 0.78)이라 이 구간을 일반 합치기보다 먼저
        for sv, a, b in prs:  # 같은 그림 두 칸 → 끌어 합치기(30분 안에 실패한 쌍은 건너뜀)
            drag(a, b); time.sleep(1.5); im2 = shot()
            ok = im2 is not None and kind(cell(im2, *a)) == 'empty'
            if not ok and im2 is not None:  # 먼지 낀 칸은 깨끗한 쪽을 그 위로 끌어야 함 → 반대 방향도
                drag(b, a); time.sleep(1.5); im2 = shot(); ok = im2 is not None and kind(cell(im2, *b)) == 'empty'
            tried[(a, b)] = time.time() + (5 if ok else 1800); n_m += ok; log('merge', a, '->', b, round(sv, 2), 'ok' if ok else 'no'); done = True; break
        if done: stuck_since = None; continue
        e = energy(im); e_last = e if e is not None else e_last
        free = sum(1 for v in ks.values() if v == 'empty'); gens = [k for k, v in ks.items() if v == 'gen']
        if gens: open(T + 'sa_gens.txt', 'w').write(' '.join(f'{i},{j}' for i, j in gens))
        else:  # 생산 연출·손가락 안내가 생산기를 가리면 마지막으로 본 위치(파일, 턴 사이에도 유지)
            try: gens = [tuple(int(v) for v in t.split(',')) for t in open(T + 'sa_gens.txt').read().split()]
            except (OSError, ValueError): gens = []
            gens = [g for g in gens if ks.get(g) != 'empty']
        if e_last == 0: log('energy 0 -> end'); break
        if gens and free > 0:
            gcool = getattr(main, 'gcool', {}); main.gcool = gcool; gs_ = [x for x in gens if gcool.get(x, 0) < time.time()]
            if not gs_: stuck_since = stuck_since or time.time(); log('gens cooling', len(gens)); time.sleep(5); continue  # 코디 13:5x: 대기 중 생산기를 연달아 누르면 보상형 광고(MISTPLAY)가 뜸 → 효과 없던 생산기는 3분 안 누름
            g = gs_[n_p % len(gs_)]; sh(f'input tap {XS[g[0]]} {YS[g[1]]}'); time.sleep(1.5)
            im3 = shot(); e3 = energy(im3) if im3 is not None else None
            if e3 is not None and e_last is not None and e3 < e_last: n_p += 1; stuck_since = None; log('produce', g, 'energy', e_last, '->', e3, 'free', free); getattr(main, 'gnf', {}).pop(g, None)  # 에너지가 줄었을 때만 생산으로 셈(판이 차면 탭해도 안 나옴)
            else:
                log('produce tap no effect', g, 'free', free); stuck_since = stuck_since or time.time()
                it = ocr(im3, 1472, 1580, 420, 40) if im3 is not None else ''  # 코디 14:0x: 대기 중 생산기는 첫 탭에 정보 줄 'Nm Ns은 나중에 보충' — 보이면 그 시간 동안 다시 안 누름(두 번째 탭이 광고)
                if re.search(r'나중|보충|\d+\s*[ms]\b', it):
                    mm_ = re.search(r'(?:(\d+)\s*m)?\s*(\d+)\s*s', it); w_ = (int(mm_.group(1) or 0) * 60 + int(mm_.group(2)) + 5) if mm_ else 300
                    main.gcool[g] = time.time() + min(w_, 3600); log('gen', g, 'cooling', it[:30], '-> skip', w_, 's'); continue
                main.gnf = getattr(main, 'gnf', {}); main.gnf[g] = main.gnf.get(g, 0) + 1
                if main.gnf[g] >= 2: main.gcool[g] = time.time() + 180; main.gnf[g] = 0; log('gen', g, 'no effect x2 -> cool 3min (ad risk)')  # 코디 13:5x: 연달아 두 번 헛탭 뒤 셋째 탭에 광고
            e_last = e3 if e3 is not None else e_last
            if time.time() - getattr(main, 'oi_at', 0) > 300 and im3 is not None:
                main.oi_at = time.time(); oi = order_icon(im3); hits = [(i, j) for i in range(7) for j in range(9) if kind(cell(im3, i, j)) == 'item' and sim(cell(im3, i, j), oi) > 0.7]
                log('order item on board', hits, 'level', level(im3))
            continue
        stuck_since = stuck_since or time.time()
        if time.time() - stuck_since > 180: log('stuck 3min (free', free, ') -> end'); break  # 코디 10:3x: 판이 꽉 차 할 일 없으면 턴 끝(30분 헛돌던 것)
        log('idle: free', free, 'gens', len(gens), 'energy', e_last); time.sleep(5)
    log('end merges', n_m, 'produce', n_p, 'deliver', n_d, 'energy', e_last)
    im = shot(); lv = level(im) if im is not None else None
    open(T + 'sa_state.txt', 'w', encoding='utf-8').write(time.strftime('%m/%d_%H:%M ') + f'level {lv} merges {n_m} produce {n_p} deliver {n_d} energy {e_last}\n')


if __name__ == '__main__':
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 1200)
