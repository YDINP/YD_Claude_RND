# memo.py - 머지 캠프 '만디와 짝 맞추기'(무료 뒤집기 표로 에너지·상자) 자동 풀이. 창이 열린 상태에서 실행.
# 표가 2장 미만이면 멈춤(표 구매 창 안 염). 결제·광고 버튼은 누르지 않음 — 누르는 곳은 카드·'받기'(청록)뿐.
import os, re, subprocess, sys, time
import cv2, numpy as np
import priceguard
os.environ.setdefault('ANDROID_SERIAL', '100.84.16.7:45045')  # 에뮬레이터가 같이 붙어 있어도 태블릿1 고정

def sh(c):  # 광고·스토어가 보이면 누르지 않고 끝냄
    g = "am stack list 2>/dev/null | grep -E 'puzzle.merge.camp|mergepeko|com.android.vending' | grep visible=true | grep -qE 'AdActivity|applovin|unity3d.ads|vungle|ironsource|com.android.vending' && echo BLOCKED || { " + c + "; }"
    if 'BLOCKED' in (subprocess.run(['adb', 'shell', g], capture_output=True, text=True, timeout=30).stdout or ''): log('ad in front -> stop'); raise SystemExit(0)

def shot():
    for _ in range(4):
        r = subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True, timeout=30).stdout
        im = cv2.imdecode(np.frombuffer(r, np.uint8), 1) if r else None
        if im is not None: return im
        time.sleep(0.5)
    return None

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def tokens(im):  # '×9' 처럼 한 자리는 OCR 이 못 읽음 → 숫자 칸을 2배·세 번 이어 붙여 읽고 가장 흔한 값
    c = cv2.resize(im[525:595, 1790:1890], None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC); gap = np.full((c.shape[0], 40, 3), 255, np.uint8)
    row = np.hstack([c, gap, c, gap, c]); pad = np.full((row.shape[0] + 200, row.shape[1] + 200, 3), 255, np.uint8); pad[100:100 + row.shape[0], 100:100 + row.shape[1]] = row
    priceguard._cache.clear(); t = priceguard.price_near(pad.shape[1] // 2, pad.shape[0] // 2, pad.shape[1] // 2, pad.shape[0] // 2, img=pad, log=lambda *a: None, pat=re.compile(r'.+')) or ''
    ns = re.findall(r'\d+', t)
    return max(set(ns), key=ns.count) and int(max(set(ns), key=ns.count)) if ns else None

def is_memo(im):  # 제목 OCR 이 안 돼 위쪽 청록 제목 띠 + 뒤집기 표 숫자로
    t = im[20:100, 1100:1840].reshape(-1, 3).mean(0)
    return bool(t[0] > 150 and t[1] > 170 and t[2] < 190)

def backs(im):  # 뒷면(주황 별무늬) 카드 위치
    h = cv2.cvtColor(im[700:1800, 1000:1950], cv2.COLOR_BGR2HSV); m = cv2.inRange(h, (12, 120, 200), (35, 255, 255))
    out = []
    for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        x, y, w, hh = cv2.boundingRect(c)
        if 125 < w < 300 and 165 < hh < 340 and (m[y + 30:y + 60, x + 30:x + 60] > 0).mean() > 0.5 and (m[y + hh - 60:y + hh - 30, x + w - 60:x + w - 30] > 0).mean() > 0.5: out.append((1000 + x + w // 2, 700 + y + hh // 2))  # 안쪽 모서리도 주황이어야 뒷면(에너지 카드는 테두리만 주황, 안은 연두)
    return sorted(out, key=lambda p: (p[1] // 50, p[0]))

def face(im, p):
    return cv2.cvtColor(im[p[1] - 70:p[1] + 70, p[0] - 70:p[0] + 70], cv2.COLOR_BGR2GRAY)

def same(a, b): return float(cv2.matchTemplate(a, b[20:120, 20:120], cv2.TM_CCOEFF_NORMED).max()) > 0.8

LIVE = 'D:/Temp/freecash-work/live/last.jpg'
def live_after(t_tap):  # 코디 18:1x: 전체 해상도 screencap 연속 호출이 adb 끊김 원인 추정 → 탭 뒤 새 스트림 프레임(1472x920 → 2배)
    t0 = time.time()
    while time.time() - t0 < 3:
        try:
            if os.path.getmtime(LIVE) > t_tap + 0.5:
                im = cv2.imread(LIVE)
                if im is not None: return cv2.resize(im, (2944, 1840))
        except OSError: pass
        time.sleep(0.15)
    return shot()

def flip(p):
    main.tk = (getattr(main, 'tk', 99) or 99) - 1
    t_ = time.time(); sh(f'input tap {p[0]} {p[1]}'); im = live_after(t_); return im, face(im, p)

def claim(im):  # 보상 창 청록 '받기'
    g = im[1520:1610, 1300:1640].reshape(-1, 3).mean(0)
    if g[0] > 150 and g[1] > 150 and g[2] < 140: sh('input tap 1472 1563'); log('reward claim'); time.sleep(3); return True
    return False

def main():
    stages = 0
    while stages < 10:
        im = shot()
        if im is not None and claim(im): continue
        if im is None or not is_memo(im):
            main.miss = getattr(main, 'miss', 0) + 1
            if main.miss >= 3: log('not memo window -> stop'); return
            time.sleep(1.5); continue
        main.miss = 0
        tk = tokens(im); tk = tk if tk is not None else getattr(main, 'tk', None)
        if tk is not None: main.tk = tk
        if tk is None or tk < 2: log('tokens', tk, '-> stop'); return
        cards = backs(im)
        if not cards: time.sleep(2); continue
        log('stage cards', len(cards), 'tokens', tk); known = {}; done = set(); guard_ = 0
        while len(done) < len(cards) and guard_ < 40:
            guard_ += 1
            un = [p for p in cards if p not in done]
            pair = next(((a, b) for i, a in enumerate(un) for b in un[i + 1:] if a in known and b in known and same(known[a], known[b])), None)
            if pair:
                flip(pair[0]); im, _ = flip(pair[1]); done |= set(pair); log('match known', pair); time.sleep(1.2)
            else:
                cand = [p for p in un if p not in known]
                if not cand: break
                im, f1 = flip(cand[0]); known[cand[0]] = f1
                k = next((p for p in un if p != cand[0] and p in known and same(known[p], f1)), None)
                if k is None and len(cand) > 1: im, f2 = flip(cand[1]); known[cand[1]] = f2; k2 = cand[1] if same(f1, f2) else None
                else:
                    if k is not None: im, _ = flip(k)
                    k2 = k
                if k2 is not None: done |= {cand[0], k2}; log('match', cand[0], k2)
                time.sleep(1.4)
            if claim(live_after(time.time() - 1) if im is None else im): break
            if getattr(main, 'tk', 0) < 1: log('tokens 0 -> stop'); return
        stages += 1; time.sleep(2)
        im = shot()
        if im is not None: claim(im)

if __name__ == '__main__':
    if len(sys.argv) > 1: main.tk = int(sys.argv[1])  # OCR 이 못 읽을 때 시작 표 수
    main()
