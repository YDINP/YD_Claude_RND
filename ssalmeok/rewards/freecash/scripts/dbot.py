# Disney Solitaire 판 보조(전체 화면). 앞면 카드 숫자를 읽어 버린 카드와 ±1(A-K 이어짐)이면 놓고, 없으면 덱을 넘긴다.
# 판이 없으면 한글 OCR 로 흔한 화면(터치해 수집·계속·받기·플레이·레벨 N·연결 팝업 닫기)만 넘기고, 모르면 5분 뒤 STALL.
# XP Hero 이동식 창 영역(XP_WIN, 기본 5 1100 455 = 왼쪽 아래)은 판정에서 뺀다.
# 사용: python dbot.py <초>
import cv2, numpy as np, subprocess, time, sys, os, re
import easyocr, payguard
ADB = 'adb'
WX, WY, WW = [int(v) for v in os.environ.get('XP_WIN', '5 1180 401').split()]
WH = int(WW * 1472 / 909)
DECK = (1380, 1620)   # 덱 맨 위 카드
RANK = {'A': 1, 'J': 11, 'Q': 12, 'K': 13, **{str(i): i for i in range(2, 11)}}
kocr = easyocr.Reader(['ko', 'en'], gpu=True, verbose=False)
ocr = kocr  # 영어 전용 모델을 따로 올리지 않음(PC 메모리 절약 12/8 23:35, 카드·코인 판독 결과 동일 확인)
NEVER = ('구매', '₩', '광고', '설치', '연결', '친구', '결제', '보석', '600', '+5')
GO = ('계속', '받기', '수집', '확인', '플레이')

def entry_coins(img):  # 18:3x: 11,597 을 1597 로 읽어 하한 멈춤 → 원본·2배·여백 세 번 읽어 가장 큰 값
    c = img[95:185, 235:700]; vals = []
    for v in (c, cv2.resize(c, None, fx=2, fy=2), cv2.copyMakeBorder(c, 20, 20, 40, 40, cv2.BORDER_REPLICATE)):
        t = ''.join(ocr.readtext(v, allowlist='0123456789,', detail=0)).replace(',', '')
        if t.isdigit() and int(t) < 10000000: vals.append(int(t))
    cv2.imwrite('D:/Temp/freecash-work/t1/ds_coin_crop.png', c)
    return str(max(vals)) if vals else ''


def screen_step(img):
    # 판이 없을 때: 흔한 화면만 넘긴다. 성공하면 무엇을 눌렀는지, 모르면 None
    sm = cv2.resize(img, None, fx=0.5, fy=0.5)
    sm[max(0, WY - 10) // 2:(WY + WH + 10) // 2, max(0, WX - 10) // 2:(WX + WW + 10) // 2] = 0
    res = kocr.readtext(sm)
    texts = [(t, b) for b, t, c in res if c > 0.3]
    allt = ' '.join(t for t, _ in texts)
    if '필요한가' in allt or ('별' in allt and '획득' in allt and '통과' in allt):
        tap(1472, 1404); return 'need stars -> play'  # «별이 필요한가요?» 창의 초록 플레이
    if '장면 진행' in allt or ('장면' in allt and '진행' in allt):
        tap(2300, 412); return 'close scene window (X)'  # 장면 창은 닫고 레벨로(12/9 00:20 루프 원인은 XP 앱 없이 돈 xpbot 이 왼쪽 아래 «장면» 버튼을 누른 것)
    if '행사' in allt or '훗날' in allt:  # «그 훗날의 길» 단계 상품 — 무료 칸은 세션이 받고, 봇은 닫기만
        tap(2800, 128); return 'close step offer (X)'
    if '₩' in allt:
        tap(2800, 128); return 'close paid offer popup (X)'  # 현금 결제 팝업은 닫기만
    if '연결' in allt and '저장' in allt:
        tap(2800, 240); return 'close connect popup'
    for t, b in texts:
        if '포기' in t or '레벨 종료' in t:  # 덱 소진 후 종료 확인
            x = sum(p[0] for p in b) / 4 * 2; y = sum(p[1] for p in b) / 4 * 2
            tap(x, y); return f'tap {t}'
    # 맵의 무료 보너스 «수집 1,600»(60분마다): '1,600' 이 금지어 '600' 에 걸리므로 먼저 처리(맵 = '레벨' 버튼 보임, 판 끝 «+5 600» 화면엔 '레벨 종료')
    if '레벨' in allt and '종료' not in allt and '구매' not in allt and '₩' not in allt:
        for t, b in texts:
            if '수집' in t:
                x = sum(p[0] for p in b) / 4 * 2; y = sum(p[1] for p in b) / 4 * 2
                tap(x, y, 2400, 1000); return 'claim map bonus (수집)'
    if '보물' in allt and '연속' in allt and '레벨' not in allt:
        tap(2630, 135); return 'close event popup (심해 챌린지 X)'
    if '레벨 40' in allt.replace('레벨40', '레벨 40') and '달성' in allt:
        tap(2630, 135); return 'close locked puzzle popup (X)'
    if '레벨' in allt and '종료' not in allt and '₩' not in allt and '보물' not in allt:
        g = img[1560:1700, 1300:1650].reshape(-1, 3).astype(int)  # 맵 아래 가운데 보라색 «수집 1,600» 알약 버튼(OCR 이 '수집'을 자주 놓침)
        if ((g[:, 2] > 170) & (g[:, 0] > 170) & (g[:, 1] < 110)).mean() > 0.3:
            tap(1470, 1625, 2400, 1000); return 'claim map bonus (보라 버튼)'
    if '다시 시도' in allt or '다시시도' in allt:
        tap(2204, 376); return 'close retry popup (X) -> map'  # 바로 재도전하면 맵 보너스(60분 1,600)를 못 받음 → 맵을 거쳐 보너스 먼저
    if '터치' in allt:
        tap(1470, 900); return 'touch to collect'
    if '레벨' in allt and '아이템' not in allt:
        # 판 입장 전 코인 확인(맵·레벨 팝업의 코인 칸은 판 화면보다 왼쪽) — 3,000 밑이면 입장 안 함
        t = entry_coins(img)
        if t.isdigit() and int(t) < 3000 and '수집' not in allt:
            return 'COIN FLOOR at entry ' + t
    for t, b in texts:
        if any(k in t for k in GO) and not any(k in allt for k in NEVER):
            x = sum(p[0] for p in b) / 4 * 2; y = sum(p[1] for p in b) / 4 * 2
            if '플레이' in t: tap(x, y, 1470, 700)  # 「레벨 N」 팝업 제목 칸
            else: tap(x, y)
            return f'tap {t}'
    # 장면 화면 아래 가운데 «다음 보너스 MM:SS» — 타이머 숫자가 없으면 받을 수 있는 상태 → 무료 코인 수령
    if '다음' in allt and '보너스' in allt and '연속' not in allt and not re.search(r'\d+\s*[:;.]\s*\d+', allt):
        tm = ''.join(ocr.readtext(img[1620:1760, 1300:1700], allowlist='0123456789:', detail=0))
        if sum(ch.isdigit() for ch in tm) < 3:  # 타이머 칸에 숫자가 정말 없을 때만(OCR 이 타이머를 놓쳐 헛탭하던 것 방지)
            tap(1470, 1690, 2400, 1000); return 'claim map bonus'
    # 장면 화면: 오른쪽 아래 초록 「레벨 N」 버튼
    if '레벨' in allt:
        lv = [(sum(p[0] for p in b) / 4 * 2, sum(p[1] for p in b) / 4 * 2) for t, b in texts if '레벨' in t]
        lv = [c for c in lv if c[0] > 2550]  # 오른쪽 아래 초록 버튼만(왼쪽 «레벨 40» 퍼즐 잠금 아이콘 제외)
        if lv:
            x, y = max(lv); tap(x, y + 60, 2400, 1000); return 'tap level button'
    # 글자를 못 읽어도: 오른쪽 아래 큰 초록 삼각형(레벨 시작 버튼)
    g = img[1480:1720, 2600:2820].reshape(-1, 3).astype(int)
    if ((g[:, 1] > 170) & (g[:, 0] < 90) & (g[:, 2] < 150)).mean() > 0.5:
        # 맵(초록 삼각형)이면 글자 인식과 무관하게: 보라 «수집» 보너스 먼저, 그다음 코인 하한
        p = img[1560:1700, 1300:1650].reshape(-1, 3).astype(int)
        if ((p[:, 2] > 170) & (p[:, 0] > 170) & (p[:, 1] < 110)).mean() > 0.3:
            tap(1470, 1625, 2400, 1000); return 'claim map bonus (보라 버튼)'
        t = entry_coins(img)
        if t.isdigit() and int(t) < 3000:
            return 'COIN FLOOR at entry ' + t
        tap(2700, 1600, 2400, 1000); return 'tap green level button'  # 맵 포커스 회수는 오른쪽 바다 배경(1470,230 은 «심해 챌린지» 막대)
    return None

def shot():
    p = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True)
    return cv2.imdecode(np.frombuffer(p.stdout, np.uint8), 1)

def focused():
    p = subprocess.run([ADB, 'shell', 'dumpsys window | grep mCurrentFocus'], capture_output=True, text=True)
    return 'disneysolitaire' in p.stdout

def tap(x, y, fx=1470, fy=230):
    # XP 창이 포커스를 쥐고 있을 때만 빈 탁자(1470,230)로 회수. 팝업 버튼은 팝업 안쪽(fx,fy)으로 회수해야 팝업이 안 닫힘
    # 12/16 코디 규칙: 기기 안에서 MC·페코·Disney 맨 위 화면을 확인해 하나라도 광고·스토어이거나 Disney 가 앞이 아니면 안 누름
    g = "am stack list 2>/dev/null | grep -E 'puzzle.merge.camp|mergepeko|disneysolitaire|com.android.vending' | grep visible=true | grep -qE 'AdActivity|applovin|unity3d.ads|vungle|ironsource|mbridge|bytedance|vending'"
    f = 'dumpsys activity activities | grep -m1 topResumedActivity | grep -q disneysolitaire'
    r = subprocess.run([ADB, 'shell', f'if {g} || ! {f}; then echo BLOCKED; else input tap {int(x)} {int(y)}; fi'], capture_output=True, timeout=60).stdout
    if b'BLOCKED' in r: log('ad/other app in front -> tap refused'); time.sleep(3)

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def cards(img):
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    m = ((hsv[..., 1] < 40) & (hsv[..., 2] > 225)).astype(np.uint8) * 255
    m[:200] = 0
    m[max(0, WY - 10):WY + WH + 10, max(0, WX - 10):WX + WW + 10] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    n, _, st, _ = cv2.connectedComponentsWithStats(m)
    out = []
    for i in range(1, n):
        x, y, w, h, ar = st[i]
        if 190 <= w <= 235 and 300 <= h <= 390 and ar > 0.6 * w * h:  # +5 표식 판은 카드가 표식만큼 길게 잡힘(360~383)
            out.append((x, y, w, h))
        elif 230 <= w <= 340 and 330 <= h <= 390 and ar > 0.4 * w * h:  # 부채꼴로 기울어진 카드
            out.append((x, y, w, h))
        elif 190 <= w <= 225 and 230 <= h < 300 and ar > 0.6 * w * h:  # 보라 «+5» 표식에 위·아래가 가려진 카드
            out.append((x, y, w, h))
    return out

def binar(c):
    hsv = cv2.cvtColor(c, cv2.COLOR_BGR2HSV)
    return 255 - (((hsv[..., 1] > 80) | (hsv[..., 2] < 120)).astype(np.uint8) * 255)

def read2(b):
    got = []
    for cc in (b[5:95, 5:110], b[90:300, 20:190]):  # 귀퉁이 우선(가운데 큰 글자는 빨간 7 을 4 로 읽은 적 있음)
        t = ''.join(ocr.readtext(cc, allowlist='A0123456789JQK', detail=0)).strip()
        got.append(RANK.get(t))
    return got

def rank(img, x, y, w=206, h=320):
    if w <= 225:
        g = read2(binar(img[y:y + 320, x:x + 206]))
        if g[0] is None and g[1] is None:
            g = read2(img[y:y + 320, x:x + 206])  # ko 모델은 이진화한 Q 를 못 읽음 → 원본으로 한 번 더
        return g[0] if g[0] is not None else g[1]
    # 기울어진 카드: ±12도로 바로 세워 흰 면이 더 넓은 쪽을 쓰고, 귀퉁이·가운데가 같을 때만 인정
    c = img[y:y + h, x:x + w]; best = None
    for ang in (-12, -7, 7, 12):
        M = cv2.getRotationMatrix2D((w / 2, h / 2), ang, 1)
        r = cv2.warpAffine(c, M, (w, h))
        cc = r[h // 2 - 160:h // 2 + 160, w // 2 - 103:w // 2 + 103]
        wh = (cc.min(2) > 225).mean()
        if best is None or wh > best[0]: best = (wh, cc)
    # 이진화·원본 × 귀퉁이·가운데 4번 읽어 2번 이상 나온 값이 하나뿐일 때 인정(12/9: 일치만 인정하면 기울어진 J 를 놓쳐 덱만 넘김)
    vals = [v for v in read2(binar(best[1])) + read2(best[1]) if v is not None]
    cnt = {v: vals.count(v) for v in set(vals)}
    top = [v for v, n in cnt.items() if n >= 2]
    return top[0] if len(top) == 1 else None

def coins(img):
    t = ''.join(ocr.readtext(img[95:185, 480:800], allowlist='0123456789,', detail=0)).replace(',', '')
    return int(t) if t.isdigit() else None

def end_screen(img):
    # 덱 소진 화면: 왼쪽 아래 빨간 「레벨 종료」 버튼(+5 카드 600코인 옆)
    g = img[1630:1730, 700:1080].reshape(-1, 3).astype(int)
    return ((g[:, 2] > 200) & (g[:, 1] < 90) & (g[:, 0] < 90)).mean() > 0.3

def facedown(img):
    hsv = cv2.cvtColor(img[300:1350, 470:2944], cv2.COLOR_BGR2HSV)
    m = ((hsv[..., 0] > 95) & (hsv[..., 0] < 115) & (hsv[..., 1] > 120) & (hsv[..., 2] > 150)).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    n, _, st, _ = cv2.connectedComponentsWithStats(m)
    return sum(1 for i in range(1, n) if st[i, 4] > 6000)

def adj(a, b): return abs(a - b) == 1 or {a, b} == {1, 13}

def main(dur):
    end = time.time() + dur; idle_since = None; plays = draws = 0; same = 0; prev = None; nodraw = 0; buys = int(os.environ.get("D_BUYS", "0"))  # 재시작한 판에서 이미 산 횟수
    while time.time() < end:
        if payguard.vending_guard('dbot', log): continue  # 코디 17:2x: Disney 턴 결제 가드
        img = shot()
        cs = cards(img)
        waste = [c for c in cs if c[1] > 1350 and c[2] <= 225]
        tab = [c for c in cs if c[1] <= 1350]
        if not waste and tab:
            g = img[1480:1760, 1600:1770].reshape(-1, 3).astype(int)
            if ((g[:, 2] > 220) & (g[:, 1] > 120) & (g[:, 1] < 210) & (g[:, 0] < 90)).mean() > 0.4:
                # 버린 카드 자리가 WILD → 아무 앞면 카드나 놓을 수 있음(아래 줄부터)
                x, y, cw, ch = sorted(tab, key=lambda c: -c[1])[0]
                log('play on WILD', (int(x), int(y))); tap(x + cw // 2, y + ch // 2); plays += 1; time.sleep(1.4); continue
        if not waste:
            did = screen_step(img)
            if did and did.startswith('COIN FLOOR'):
                cv2.imwrite('D:/Temp/freecash-work/t1/ds_floor.jpg', cv2.resize(img, None, fx=0.4, fy=0.4))  # 코인 판독 검증용
                open('D:/Temp/freecash-work/t1/ds_floor_at', 'w').write(str(time.time())); log(did, '— stop until map bonus'); return
            if did:
                if 'touch' in did or '수집' in did: buys = 0; log('CLEAR level'); end = min(end, time.time() + 20) if os.environ.get('D_ONE') else end  # 판 클리어 → 다음 판은 다시 2번
                log('screen', did); idle_since = None; time.sleep(4); continue
            if idle_since is None: idle_since = time.time(); log('no board')
            elif time.time() - idle_since > 300: log('STALL no board'); idle_since = time.time()
            time.sleep(8); continue
        idle_since = None
        if not getattr(main, 'saved', False): main.saved = True; cv2.imwrite('D:/Temp/freecash-work/t1/ds_board.png', img)  # 19:1x: 와일드·되돌리기 버튼 위치 확인용
        w = max(waste, key=lambda c: c[0])
        wr = rank(img, w[0], w[1])
        if wr is None:
            log('waste unknown'); time.sleep(5); continue
        moved = False
        ranks = []
        for x, y, cw, ch in sorted(tab, key=lambda c: -c[1]):
            if same >= 2 and prev and prev[2] and (int(x), int(y)) == prev[3]: continue  # 같은 수가 안 먹히면 건너뜀
            ranks.append(((x, y, cw, ch), rank(img, x, y, cw, ch)))
        cands = [(c, r) for c, r in ranks if r is not None and adj(r, wr)]
        if cands:
            # 놓은 뒤 다른 앞면 카드로 이어질 수 있는 수를 먼저(연쇄가 길수록 덱을 덜 씀 — 레벨 18 연속 실패 대응)
            def chain(cr):
                return sum(1 for c2, r2 in ranks if c2 is not cr[0] and r2 is not None and adj(r2, cr[1]))
            def run(cur, left, depth=0):  # 코디 19:1x: 앞면 카드들로 이어지는 가장 긴 연쇄 길이(깊이 8 제한)
                if depth >= 8: return 0
                best = 0
                for i, (c2, r2) in enumerate(left):
                    if r2 is not None and adj(r2, cur): best = max(best, 1 + run(r2, left[:i] + left[i + 1:], depth + 1))
                return best
            known = [(c, r) for c, r in ranks if r is not None]
            (x, y, cw, ch), r = max(cands, key=lambda cr: (run(cr[1], [k for k in known if k[0] is not cr[0]]), chain(cr), cr[0][1]))  # 가장 긴 연쇄 → 다음 수 많은 것 → 아래 줄(가린 카드를 여는 쪽)
            log('play', r, 'on', wr, (int(x), int(y))); tap(x + cw // 2, y + ch // 2); plays += 1; moved = (int(x), int(y))
        if not moved and end_screen(img):
            left = len(tab) + facedown(img)
            c = coins(img)
            if left <= 2 and c and c >= (1000 if left == 1 else 3000) and buys < 2:  # 2장 이하·코인 3,000 이상, 1장 남으면 1,000 이상(06:49 1장 남기고 포기 → 입장료 1,200 손해), 한 판 최대 2번
                buys += 1; log('end screen: buy +5 (left', left, 'coins', c, 'buys', buys, ')'); tap(1360, 1600); time.sleep(3); continue
            # 규칙(12/8 코디네이터): 남은 카드 3장 이상이면 +5(600) 사지 말고 레벨 종료 후 재도전
            log('end screen: quit level (left', left, 'coins', c, ')'); tap(880, 1680); time.sleep(4)
            if c and c < 3000:
                # 코인 하한(코디네이터 23:15): 맵 무료 보너스(60분마다 1,600)를 받을 때까지 쉬었다가 자동 재개
                # 기다리는 동안 화면을 다른 게임에 쓰도록 봇은 종료(관리 세션이 맵 보너스 시각에 다시 띄움). 뒤로가기 금지 — 앱이 닫힘(12/8 23:46)
                open('D:/Temp/freecash-work/t1/ds_floor_at', 'w').write(str(time.time())); log('COIN FLOOR stop (coins', c, ') — rest Disney until map bonus'); return
            continue
        if not moved:
            nodraw += 1
            if nodraw > 20:
                # 놓을 카드 없이 덱만 8번 넘김 → 덱이 비면 덱 탭이 코인 구매가 됨(12/8 20:45~ 131번 넘겨 코인 9,600 소모). 멈추고 사람 확인
                log('STALL draw cap (no play in 20 draws)'); time.sleep(60); nodraw = 0; continue
            c0 = coins(img)
            log('draw', 'waste', wr, 'tab', len(tab), 'coins', c0); tap(*DECK); draws += 1
            time.sleep(1.5); c1 = coins(shot())
            if c0 and c1 and c0 < 1000000 and 400 <= c0 - c1 <= 1500 and coins(shot()) == c1:  # 코인 OCR 오독(47807708 등) 거르기: 실제 구매 폭(600~900)이고 다시 읽어도 같을 때만
                # 덱이 비어 덱 탭이 코인 구매(600코인에 5장)로 넘어감 → 즉시 멈춤
                log('STALL deck empty — draw cost coins', c0, '->', c1); return
        else:
            nodraw = 0
        sig = (wr, len(tab), bool(moved), moved)
        same = same + 1 if sig == prev else 0; prev = sig
        if same >= 6: log('STALL same move'); same = 0; time.sleep(20)
        time.sleep(1.4)
    log('end plays', plays, 'draws', draws)

if __name__ == '__main__':
    import botlock; botlock.take('dbot')
    main(float(sys.argv[1]) if len(sys.argv) > 1 else 3600)
