# 우와 모험단(com.yzlmkr.google) — 코디 12/11 10:1x 슬라임 칸 교체, 11:0x 1일 마감 보상(L20·L46) 때문에 전체 화면 메인.
# 튜토리얼 손가락(ww_hand.png) 이 보이면 그 손끝 자리를 탭, 아니면 대화 → 빈 곳 → 퀘스트 → 자동 순환. 가격 글자 근처 탭 금지.
# 10분마다 'ww Lv N' 기록(t1/ww_state.txt), 5분마다 스냅샷 t1/ww_now.jpg.
import subprocess, time, sys, os, re
import cv2, numpy as np
import priceguard, payguard

ADB = 'adb'
PKG = 'com.yzlmkr.google'
ACT = PKG + '/demo.MainActivity'
T = 'D:/Temp/freecash-work/t1/'
FULL = os.environ.get('WW_FULL', '1') == '1'
X0, Y0, W, H = (737, 0, 1470, 1840) if FULL else (5, 1180, 401, 650)
CYCLE = [(550, 640, 'dialog'), (90, 672, 'quest')]  # 11:5x 맵을 탭하면 그 자리로 걸어가 자동 탐색이 끊김 → 빈 곳 탭 제거, 대화는 흰 대화 상자가 보일 때만  # 11:4x 자동 버튼은 켜고 끄는 토글이라 뺌, 퀘스트는 '자동 탐색 중'이면 안 누름(누르면 탐색이 취소됨)  # 세로 화면 735x920 기준
HAND = cv2.imread(T + 'ww_hand.png')  # 전체 화면 기준 손가락(65x85), 손끝은 왼쪽 위 (-5,-55)

def P(cx, cy): return int(X0 + cx * W / 735), int(Y0 + cy * H / 920)

def shot():
    b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    return cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def in_stack():
    return PKG in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout

def relaunch():
    if FULL:
        subprocess.run([ADB, 'shell', f'am start --windowingMode 1 -n {ACT} >/dev/null 2>&1']); time.sleep(10); log('relaunch full'); return
    subprocess.run([ADB, 'shell', f'am start --windowingMode 5 -n {ACT} >/dev/null 2>&1']); time.sleep(8)
    for l in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines():
        if PKG in l and 'taskId=' in l:
            subprocess.run([ADB, 'shell', f'am task resize {l.split("taskId=")[1].split(":")[0]} {X0} {Y0} {X0 + W} {Y0 + H}']); break
    log('relaunch small window')

def hand(img):
    if HAND is None or not FULL: return None
    r = cv2.matchTemplate(img[:, X0:X0 + W], HAND, cv2.TM_CCOEFF_NORMED); _, v, _, p = cv2.minMaxLoc(r)
    return (X0 + p[0] - 5, max(5, p[1] - 55)) if v > 0.75 else None

OK = re.compile(r'착용|활성화|확인|받기|수령|장착|강화|모두|획득|시작|계속|입장|도전|레벨업|습득|배우기|선택|완료|닫기')

def yellow_button(img):  # 노란 큰 버튼 중 글자가 허용 목록이면 그 가운데(가격 글자는 tap 전 가드)
    hsv = cv2.cvtColor(img[Y0:Y0 + H, X0:X0 + W], cv2.COLOR_BGR2HSV)
    m = cv2.inRange(hsv, (15, 120, 190), (35, 255, 255))
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    for c in sorted(cs, key=cv2.contourArea, reverse=True)[:3]:
        x, y, w, h = cv2.boundingRect(c)
        if cv2.contourArea(c) < 9000 or not (1.6 < w / max(h, 1) < 6): continue
        cx, cy = X0 + x + w // 2, Y0 + y + h // 2
        t = priceguard.price_near(cx, cy, w // 2, h // 2, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''
        if OK.search(t) and not priceguard.PRICE.search(t): return cx, cy, t.strip()[:12]
    return None

def level(img):  # 아바타 아래 흰 레벨 숫자(검은 테두리): 흰 픽셀만 뽑아 검은 글자로, 6배 확대해 3번 이어 붙여 OCR(한 글자는 못 읽음), 가장 많이 나온 값
    d = img[125:160, 858:902]; got = []
    for t in (200, 215, 230):
        th = np.where(d.min(axis=2) > t, 0, 255).astype(np.uint8); th = cv2.resize(th, None, fx=6, fy=6, interpolation=cv2.INTER_CUBIC)
        h, w = th.shape; can = np.full((h + 200, w * 3 + 320), 255, np.uint8)
        for k in range(3): can[100:100 + h, 100 + k * (w + 60):100 + k * (w + 60) + w] = th
        c = cv2.cvtColor(can, cv2.COLOR_GRAY2BGR); H2, W2 = c.shape[:2]; priceguard._cache.clear()
        got += re.findall(r'\d+', priceguard.price_near(W2 // 2, H2 // 2, W2 // 2, H2 // 2, img=c, log=lambda *a: None, pat=re.compile(r'.+')) or '')
    got = [x[:3] for x in got if 0 < int(x[:3]) < 400]
    return max(set(got), key=got.count) if got else None

def main(dur):
    end = time.time() + dur; n = 0; snap = 0; lv_at = 0
    while time.time() < end:
        if os.path.exists(T + 'ww.pause'): time.sleep(5); continue  # 14:0x 토이 오토수익 수령(30분마다 5분) 동안 양보
        if payguard.vending_guard('wwbot', log=log): continue
        if not in_stack(): relaunch(); continue
        if FULL and PKG not in subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep topResumedActivity'], capture_output=True, text=True).stdout:
            subprocess.run([ADB, 'shell', f'am start -n {ACT} >/dev/null 2>&1']); time.sleep(3)
        img = shot()
        if img is None: time.sleep(5); continue
        if time.time() - snap > 300:
            snap = time.time(); cv2.imwrite(T + 'ww_now.jpg', cv2.resize(img[Y0:Y0 + H, X0:X0 + W], (W // 2, H // 2))); log('snapshot')
        if FULL and time.time() - lv_at > 600:
            lv = level(img)
            if lv: main.lv_now = lv; lv_at = time.time(); open(T + 'ww_state.txt', 'w', encoding='utf-8').write(time.strftime('%H:%M ') + f'ww Lv {lv}'); log('ww Lv', lv)
        if FULL and time.time() - getattr(main, 'st_at', 0) > 300:  # 13:4x(5분으로) 캐릭터가 울타리 앞에 끼어 1시간 경험 69% 고정(손으로 몇 걸음 옮기니 풀림) → 10분 동안 경험 막대가 그대로면 왼쪽 위로 두 번 걸어 빼고 퀘스트
            bar = img[104:116, 925:1120]; fill = ((bar[:, :, 1] > 150) & (bar[:, :, 2] < 170)).mean()
            if abs(fill - getattr(main, 'fill', -1)) < 0.01 and getattr(main, 'lv_prev', None) == getattr(main, 'lv_now', None):
                main.stk = getattr(main, 'stk', 0) + 1
                if main.stk % 2:  # 13:3x 오염 구역 앞에선 캐릭터 아래 금색 버튼(1473,1056)을 눌러야 보스가 나옴 — 먼저 그걸, 그래도 안 되면 다음번에 걸어 빼기
                    subprocess.run([ADB, 'shell', 'input tap 1473 1056']); log('stuck 10 min -> zone button')
                else:
                    for xy in ((1197, 700), (1197, 500)): subprocess.run([ADB, 'shell', f'input tap {xy[0]} {xy[1]}']); time.sleep(4)
                    subprocess.run([ADB, 'shell', 'input tap 917 1344']); log('stuck 10 min -> walk off + quest')
            main.fill = fill; main.st_at = time.time(); main.lv_prev = getattr(main, 'lv_now', None)
        if FULL and img[1500:1520, 1100:1850].mean() < 140 and re.search(r'절전', priceguard.price_near(1471, 1510, 300, 25, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''):  # 13:28 손 안 대면 절전 화면 → 오른쪽으로 끌어 해제(퀘스트·튜토리얼 진행용)
            subprocess.run([ADB, 'shell', 'input swipe 1227 1366 1800 1366 600']); log('power save -> unlock'); time.sleep(3); continue
        h = hand(img)
        if h and not priceguard.price_near(h[0], h[1], 160, 90, img=img, log=log):
            subprocess.run([ADB, 'shell', f'input tap {h[0]} {h[1]}']); log('hand', h); time.sleep(2.5); continue
        yb = yellow_button(img) if FULL else None
        if yb and not priceguard.price_near(yb[0], yb[1], 300, 160, img=img, log=log):
            subprocess.run([ADB, 'shell', f'input tap {yb[0]} {yb[1]}']); log('button', yb[2]); time.sleep(2.5); continue
        sm = cv2.resize(img, (48, 30)).astype(int)
        if getattr(main, 'last', None) is not None and np.abs(sm - main.last).mean() < 4: main.same = getattr(main, 'same', 0) + 1
        else: main.same = 0
        main.last = sm
        field = img[1300:1380, 760:860].reshape(-1, 3).mean(0)[2] > 100 and FULL and priceguard.price_near(1017, 1300, 200, 30, img=img, log=lambda *a: None, pat=re.compile(r'퀘스트|탐색|진행'))
        if main.same and main.same % 12 == 0 and not field:  # 13:2x 전장에서 뒤로 자리를 누르면 맵 이동이라 자동 탐색이 끊김 → 퀘스트 상자가 보이면 뒤로 금지
            subprocess.run([ADB, 'shell', f'input tap {P(65, 850)[0]} {P(65, 850)[1]}']); log('same screen -> back arrow'); time.sleep(2.5); continue
        n += 1; cx, cy, nm = CYCLE[n % len(CYCLE)]; x, y = P(cx, cy)
        if nm == 'dialog' and FULL:
            r_ = img[1180:1400, 900:2050]; wh = ((r_.min(axis=2) > 225)).mean()
            if wh < 0.35: time.sleep(2.5); continue
        if nm == 'quest' and FULL and re.search(r'탐색|진행 중', priceguard.price_near(1017, 1300, 200, 30, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''): time.sleep(2.5); continue
        if priceguard.price_near(x, y, 240 if FULL else 120, 160 if FULL else 80, img=img, log=log): time.sleep(3); continue
        subprocess.run([ADB, 'shell', f'input tap {x} {y}'])
        if nm != 'empty': log(nm)
        time.sleep(2.5)

if __name__ == '__main__':
    import botlock; botlock.take('wwbot'); main(int(sys.argv[1]))
