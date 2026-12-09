# Pixel Flow!(com.loomgames.pixelflow) 봇: 판 바깥쪽에 드러난 색이 가장 많은 돼지를 탭(대기 칸 돼지 먼저).
# 탭만 씀(드래그 없음). 아래 배너·광고 가운데는 안 누름, 게임 외 화면은 1분 뒤 재시작.
import subprocess, time, sys, os
import cv2, numpy as np

ADB = 'adb'
PKG = 'com.loomgames.pixelflow'
BOARD = (1150, 340, 1800, 920)   # 픽셀 판(x0,y0,x1,y1)
SLOT = (1080, 1180, 1870, 1345)  # 대기 칸 5개 줄
FRONT = (1080, 1350, 1870, 1470)  # 맨 앞 돼지 줄
PAUSE = 'D:/Temp/freecash-work/t1/pf.pause'

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def shot():
    b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    return cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None

def top_act():
    p = subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep topResumedActivity'], capture_output=True, text=True)
    acts = [l.split()[2] for l in p.stdout.splitlines() if 'slimeidle' not in l and len(l.split()) > 2]
    return acts[0] if acts else ''

def tap(x, y): subprocess.run([ADB, 'shell', f'input tap {int(x)} {int(y)}'])

def hue_of(hsv_px):
    h, s, v = (int(t) for t in hsv_px)
    return h // 15 if s > 120 and v > 150 else None   # 15씩 묶음(분홍≈10, 하늘≈6)

def exposed(hsv):
    x0, y0, x1, y1 = BOARD; reg = hsv[y0:y1, x0:x1]
    ok = (reg[..., 1] > 120) & (reg[..., 2] > 150)
    cnt = {}
    def add(px):
        h = hue_of(px)
        if h is not None: cnt[h] = cnt.get(h, 0) + 1
    for y in range(0, reg.shape[0], 14):
        xs = np.where(ok[y])[0]
        if len(xs): add(reg[y, xs[0]]); add(reg[y, xs[-1]])
    for x in range(0, reg.shape[1], 14):
        ys = np.where(ok[:, x])[0]
        if len(ys): add(reg[ys[0], x]); add(reg[ys[-1], x])
    return cnt

def blobs(hsv, region):
    x0, y0, x1, y1 = region; reg = hsv[y0:y1, x0:x1]
    ok = ((reg[..., 1] > 120) & (reg[..., 2] > 150)).astype(np.uint8)
    n, lab, st, cen = cv2.connectedComponentsWithStats(ok)
    out = []
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] > 2500:
            cx, cy = int(cen[i][0]) + x0, int(cen[i][1]) + y0
            m = (lab == i)  # 숫자 글자(흰색) 빼고 몸통 색
            out.append((cx, cy, int(np.median(reg[..., 0][m])) // 15))
    return out

def front_pigs(hsv): return blobs(hsv, FRONT)

def slot_pigs(hsv): return blobs(hsv, SLOT)  # 대기 칸 돼지는 칸 위로 솟아 있어 한 점 샘플은 빗나감

def main(dur):
    end = time.time() + dur; since = None; idle = 0
    while time.time() < end:
        if os.path.exists(PAUSE): since = None; time.sleep(10); continue
        ta = top_act()
        if PKG not in ta or 'UnityActivity' not in ta:
            since = since or time.time(); log('not game screen', ta, int(time.time() - since))
            if time.time() - since > 60:
                subprocess.run([ADB, 'shell', f'am force-stop {PKG}']); time.sleep(2)
                subprocess.run([ADB, 'shell', f'monkey -p {PKG} -c android.intent.category.LAUNCHER 1'], capture_output=True)
                log('restart app'); since = None; time.sleep(25)
            else: time.sleep(8)
            continue
        since = None
        tap(2100, 1000)  # 판 오른쪽 빈 곳 = 포커스 되찾기(슬라임 창이 포커스를 쥐면 이 게임이 멈춤)
        time.sleep(0.8)
        img = shot()
        if img is None: time.sleep(3); continue
        hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
        cnt = exposed(hsv)
        cands = [(cnt.get(h, 0) + 0.5, 'slot', x, y) for x, y, h in slot_pigs(hsv)] + [(cnt.get(h, 0), 'front', x, y) for x, y, h in front_pigs(hsv)]
        fr = front_pigs(hsv); sl = slot_pigs(hsv)
        cands = [c for c in cands if c[0] > 0]
        if not cands and fr and len(sl) < 4:
            # 드러난 색과 맞는 돼지가 없으면 맨 앞 돼지 하나를 내보내 대기 칸으로 돌리고 뒤 돼지를 앞으로(대기 칸 4개 차면 멈춤)
            cands = [(0.1, 'front-unblock', fr[0][0], fr[0][1])]
        if cands:
            sc, kind, x, y = max(cands); tap(x, y); idle = 0
            log('tap', kind, (x, y), 'exposed', round(sc, 1), cnt)
            time.sleep(2.5)
        else:
            idle += 1
            if idle % 5 == 0: log('idle', idle, cnt)
            time.sleep(3)

if __name__ == '__main__':
    import botlock; botlock.take('pfbot'); main(int(sys.argv[1]))
