# 우와 모험단(com.yzlmkr.google) — 코디 12/11 10:1x 슬라임 칸 교체. 슬라임 자리 작은 창(5,1180-406,1830)에서 간단 루프:
# 대화 넘기기 → 왼쪽 퀘스트 → 자동 → 빈 곳. 가격·구매 글자가 근처면 탭하지 않음. 5분마다 창 스냅샷 t1/ww_now.png.
import subprocess, time, sys
import cv2, numpy as np
import priceguard

ADB = 'adb'
PKG = 'com.yzlmkr.google'
ACT = PKG + '/demo.MainActivity'
T = 'D:/Temp/freecash-work/t1/'
X0, Y0, W, H = 5, 1180, 401, 650
CYCLE = [(550, 640, 'dialog'), (90, 672, 'quest'), (680, 772, 'auto'), (367, 300, 'empty'), (90, 672, 'quest'), (550, 640, 'dialog')]  # 세로 화면 735x920 기준 좌표

def P(cx, cy): return int(X0 + cx * W / 735), int(Y0 + cy * H / 920)

def shot():
    b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    return cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def in_stack():
    return PKG in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout

def relaunch():
    subprocess.run([ADB, 'shell', f'am start --windowingMode 5 -n {ACT} >/dev/null 2>&1']); time.sleep(8)
    for l in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines():
        if PKG in l and 'taskId=' in l:
            subprocess.run([ADB, 'shell', f'am task resize {l.split("taskId=")[1].split(":")[0]} {X0} {Y0} {X0 + W} {Y0 + H}']); break
    log('relaunch small window')

def main(dur):
    end = time.time() + dur; n = 0; snap = 0
    while time.time() < end:
        if not in_stack(): relaunch(); continue
        img = shot()
        if img is None: time.sleep(5); continue
        if time.time() - snap > 300:
            snap = time.time(); cv2.imwrite(T + 'ww_now.png', img[Y0 - 10:Y0 + H + 10, 0:X0 + W + 10]); log('snapshot')
        n += 1; cx, cy, nm = CYCLE[n % len(CYCLE)]; x, y = P(cx, cy)
        if priceguard.price_near(x, y, 120, 80, img=img, log=log): time.sleep(3); continue
        subprocess.run([ADB, 'shell', f'input tap {x} {y}'])
        if nm != 'empty': log(nm)
        time.sleep(3)

if __name__ == '__main__':
    import botlock; botlock.take('wwbot'); main(int(sys.argv[1]))
