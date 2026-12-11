# 헌터W 리버스(com.lmdl4399kr.google) — 코디 12/11 14:3x 우와 대신. 자동 퀘스트형 MMO 간단 루프:
# 왼쪽 메인 퀘스트 줄을 20초마다 탭(자동 이동·사냥), 허용 글자 노란 버튼만 탭, 가격 글자 근처 금지, 10분마다 'hw Lv N'(t1/hw_state.txt).
import subprocess, time, sys, os, re
import cv2, numpy as np
import priceguard, payguard

ADB = 'adb'
PKG = 'com.lmdl4399kr.google'
ACT = PKG + '/com.sy4399.yf5lib.MainActivity'
T = 'D:/Temp/freecash-work/t1/'
X0, W = 737, 1470
QUEST = (877, 1140)
OK = re.compile(r'확인|받기|수령|장착|착용|획득|시작|계속|입장|완료|닫기|스킵|건너뛰기|다음')

def shot():
    b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    return cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def level(img):  # 아바타 아래 흰 레벨 숫자: 흰 글자만 뽑아 6배 확대·3번 이어 붙여 OCR(한 글자는 못 읽음)
    d = img[192:216, 786:832]; got = []
    for t in (190, 215):
        th = np.where(d.min(axis=2) > t, 0, 255).astype(np.uint8); th = cv2.resize(th, None, fx=6, fy=6, interpolation=cv2.INTER_CUBIC)
        h, w = th.shape; can = np.full((h + 200, w * 3 + 320), 255, np.uint8)
        for k in range(3): can[100:100 + h, 100 + k * (w + 60):100 + k * (w + 60) + w] = th
        c = cv2.cvtColor(can, cv2.COLOR_GRAY2BGR); H2, W2 = c.shape[:2]; priceguard._cache.clear()
        got += re.findall(r'\d+', priceguard.price_near(W2 // 2, H2 // 2, W2 // 2, H2 // 2, img=c, log=lambda *a: None, pat=re.compile(r'.+')) or '')
    got = [x[:3] for x in got if 0 < int(x[:3]) < 400]
    return max(set(got), key=got.count) if got else None

def yellow_button(img):
    hsv = cv2.cvtColor(img[:, X0:X0 + W], cv2.COLOR_BGR2HSV)
    m = cv2.inRange(hsv, (12, 110, 170), (35, 255, 255))
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    for c in sorted(cs, key=cv2.contourArea, reverse=True)[:3]:
        x, y, w, h = cv2.boundingRect(c)
        if cv2.contourArea(c) < 8000 or not (1.8 < w / max(h, 1) < 7): continue
        cx, cy = X0 + x + w // 2, y + h // 2
        t = priceguard.price_near(cx, cy, w // 2, h // 2, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''
        if OK.search(t) and not priceguard.PRICE.search(t): return cx, cy, t.strip()[:12]
    return None

def main(dur):
    end = time.time() + dur; snap = 0; lv_at = 0; q_at = 0
    while time.time() < end:
        if os.path.exists(T + 'hw.pause'): time.sleep(5); continue
        if payguard.vending_guard('hwbot', log=log): continue
        if PKG not in subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep topResumedActivity'], capture_output=True, text=True).stdout:
            subprocess.run([ADB, 'shell', f'am start -n {ACT} >/dev/null 2>&1']); time.sleep(4)
        img = shot()
        if img is None: time.sleep(5); continue
        if time.time() - snap > 300: snap = time.time(); cv2.imwrite(T + 'hw_now.jpg', cv2.resize(img[:, X0:X0 + W], (W // 2, 920))); log('snapshot')
        if time.time() - lv_at > 600:
            lv = level(img)
            if lv: lv_at = time.time(); open(T + 'hw_state.txt', 'w', encoding='utf-8').write(time.strftime('%H:%M ') + f'hw Lv {lv}'); log('hw Lv', lv)
        yb = yellow_button(img)
        if yb and not priceguard.price_near(yb[0], yb[1], 300, 160, img=img, log=log):
            subprocess.run([ADB, 'shell', f'input tap {yb[0]} {yb[1]}']); log('button', yb[2]); time.sleep(2.5); continue
        if time.time() - q_at > 20 and not priceguard.price_near(QUEST[0], QUEST[1], 200, 60, img=img, log=log):
            q_at = time.time(); subprocess.run([ADB, 'shell', f'input tap {QUEST[0]} {QUEST[1]}']); log('quest')
        time.sleep(3)

if __name__ == '__main__':
    import botlock; botlock.take('hwbot'); main(int(sys.argv[1]))
