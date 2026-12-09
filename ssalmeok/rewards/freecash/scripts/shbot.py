# Superheroes Idle RPG(games.midnite.sid) 방치 보조: 초록이 된 강화 버튼(체력·공격·특수 공격·수입)만 누름.
# 아래 배너(y>1650)·광고 화면 가운데는 안 누름. 게임 화면 = SingularUnityActivity 만, 그 밖은 1분 뒤 재시작.
import subprocess, time, sys
import cv2, numpy as np

ADB = 'adb'
PKG = 'games.midnite.sid'
UPG = [1181, 1379, 1576, 1773]  # 강화 버튼 x, 가격 줄 y=1515
UPG_Y = 1515
PAUSE = 'D:/Temp/freecash-work/t1/sh.pause'

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def shot():
    b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    return cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None

def top_act():
    p = subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep topResumedActivity'], capture_output=True, text=True)
    acts = [l.split()[2] for l in p.stdout.splitlines() if 'slimeidle' not in l and len(l.split()) > 2]
    return acts[0] if acts else ''

def tap(x, y):
    subprocess.run([ADB, 'shell', f'input tap 2650 900; sleep 0.3; input tap {int(x)} {int(y)}'])

def green(px):
    b, g, r = (int(v) for v in px)
    return g > 170 and g - r > 80 and g - b > 80

def main(dur):
    import os
    end = time.time() + dur; since = None; n = 0; idle = 0
    while time.time() < end:
        if os.path.exists(PAUSE): since = None; time.sleep(10); continue
        ta = top_act()
        if PKG not in ta or 'SingularUnityActivity' not in ta:
            since = since or time.time(); log('not game screen', ta, int(time.time() - since))
            if time.time() - since > 60:
                subprocess.run([ADB, 'shell', f'am force-stop {PKG}']); time.sleep(2)
                subprocess.run([ADB, 'shell', f'monkey -p {PKG} -c android.intent.category.LAUNCHER 1'], capture_output=True)
                log('restart app'); since = None; time.sleep(25)
            else: time.sleep(8)
            continue
        since = None
        img = shot()
        if img is None: time.sleep(3); continue
        tap(1472, 1200)  # 영웅 카드 = 특수 공격(차 있을 때만 발동, 아니면 무해)
        hit = [x for x in UPG if green(img[UPG_Y, x])]
        if hit:
            x = hit[n % len(hit)]; tap(x, UPG_Y - 40); n += 1; idle = 0
            log('upgrade', UPG.index(x), 'green', len(hit))
            time.sleep(1.5)
        else:
            idle += 1
            if idle % 20 == 0: log('idle', idle)
            if idle % 5 == 0: subprocess.run([ADB, 'shell', 'input tap 2650 900'])
            time.sleep(4)

if __name__ == '__main__':
    import botlock; botlock.take('shbot'); main(int(sys.argv[1]))
