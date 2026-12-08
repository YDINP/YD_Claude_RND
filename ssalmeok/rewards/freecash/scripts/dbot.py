# Disney Solitaire 판 보조(전체 화면). 앞면 카드 숫자를 읽어 버린 카드와 ±1(A-K 이어짐)이면 놓고, 없으면 덱을 넘긴다.
# 판이 없으면 한글 OCR 로 흔한 화면(터치해 수집·계속·받기·플레이·레벨 N·연결 팝업 닫기)만 넘기고, 모르면 5분 뒤 STALL.
# XP Hero 이동식 창 영역(XP_WIN, 기본 5 1100 455 = 왼쪽 아래)은 판정에서 뺀다.
# 사용: python dbot.py <초>
import cv2, numpy as np, subprocess, time, sys, os
import easyocr
ADB = 'adb'
WX, WY, WW = [int(v) for v in os.environ.get('XP_WIN', '5 1100 455').split()]
WH = int(WW * 1472 / 909)
DECK = (1380, 1620)   # 덱 맨 위 카드
RANK = {'A': 1, 'J': 11, 'Q': 12, 'K': 13, **{str(i): i for i in range(2, 11)}}
ocr = easyocr.Reader(['en'], gpu=True, verbose=False)
kocr = easyocr.Reader(['ko', 'en'], gpu=True, verbose=False)
NEVER = ('구매', '₩', '광고', '설치', '연결', '친구', '결제', '보석')
GO = ('계속', '받기', '수집', '확인', '플레이')

def screen_step(img):
    # 판이 없을 때: 흔한 화면만 넘긴다. 성공하면 무엇을 눌렀는지, 모르면 None
    sm = cv2.resize(img, None, fx=0.5, fy=0.5)
    sm[max(0, WY - 10) // 2:(WY + WH + 10) // 2, max(0, WX - 10) // 2:(WX + WW + 10) // 2] = 0
    res = kocr.readtext(sm)
    texts = [(t, b) for b, t, c in res if c > 0.3]
    allt = ' '.join(t for t, _ in texts)
    if '연결' in allt and '저장' in allt:
        tap(2800, 240); return 'close connect popup'
    if '터치' in allt:
        tap(1470, 900); return 'touch to collect'
    for t, b in texts:
        if any(k in t for k in GO) and not any(k in allt for k in NEVER):
            x = sum(p[0] for p in b) / 4 * 2; y = sum(p[1] for p in b) / 4 * 2
            tap(x, y); return f'tap {t}'
    # 장면 화면: 오른쪽 아래 초록 「레벨 N」 버튼
    if '레벨' in allt:
        for t, b in texts:
            if '레벨' in t:
                x = sum(p[0] for p in b) / 4 * 2; y = sum(p[1] for p in b) / 4 * 2
                tap(x, y + 60); return 'tap level button'
    return None

def shot():
    p = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True)
    return cv2.imdecode(np.frombuffer(p.stdout, np.uint8), 1)

def tap(x, y): subprocess.run([ADB, 'shell', f'input tap {int(x)} {int(y)}'])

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
        if 190 <= w <= 225 and 300 <= h <= 345 and ar > 0.6 * w * h:
            out.append((x, y))
    return out

def rank(img, x, y):
    c = img[y:y + 320, x:x + 206]
    hsv = cv2.cvtColor(c, cv2.COLOR_BGR2HSV)
    b = 255 - (((hsv[..., 1] > 80) | (hsv[..., 2] < 120)).astype(np.uint8) * 255)
    for cc in (b[90:300, 20:190], b[5:95, 5:110]):
        t = ocr.readtext(cc, allowlist='A0123456789JQK', detail=0)
        t = ''.join(t).strip()
        if t in RANK: return RANK[t]
    return None

def adj(a, b): return abs(a - b) == 1 or {a, b} == {1, 13}

def main(dur):
    end = time.time() + dur; idle_since = None; plays = draws = 0; same = 0; prev = None
    while time.time() < end:
        img = shot()
        cs = cards(img)
        waste = [c for c in cs if c[1] > 1350]
        tab = [c for c in cs if c[1] <= 1350]
        if not waste:
            did = screen_step(img)
            if did:
                log('screen', did); idle_since = None; time.sleep(4); continue
            if idle_since is None: idle_since = time.time(); log('no board')
            elif time.time() - idle_since > 300: log('STALL no board'); idle_since = time.time()
            time.sleep(8); continue
        idle_since = None
        w = max(waste, key=lambda c: c[0])
        wr = rank(img, *w)
        if wr is None:
            log('waste unknown'); time.sleep(5); continue
        moved = False
        for x, y in sorted(tab, key=lambda c: -c[1]):
            r = rank(img, x, y)
            if r is not None and adj(r, wr):
                log('play', r, 'on', wr, (x, y)); tap(x + 103, y + 160); plays += 1; moved = True; break
        if not moved:
            log('draw', 'waste', wr, 'tab', len(tab)); tap(*DECK); draws += 1
        sig = (wr, len(tab), moved)
        same = same + 1 if sig == prev else 0; prev = sig
        if same >= 6: log('STALL same move'); same = 0; time.sleep(20)
        time.sleep(1.4)
    log('end plays', plays, 'draws', draws)

if __name__ == '__main__':
    main(float(sys.argv[1]) if len(sys.argv) > 1 else 3600)
