# XP Hero 감시: 이동은 게임 자동 사냥에 맡기고, 미션 완료 보상·강화만 누른다. 사용: python watch.py 초 [left]
# left = 화면 분할 왼쪽에 XP Hero 가 있을 때 (표시 좌표 x -607)
import subprocess, sys, time, numpy as np, cv2
END = time.time() + float(sys.argv[1] if len(sys.argv) > 1 else 1800)
k = 2944/2420
XO = -607 if len(sys.argv) > 2 and sys.argv[2] == 'left' else 0
def tap(x, y, w=1.2):
    subprocess.run(['adb','shell','input','tap',str(int((x+XO)*k)),str(int(y*k))]); time.sleep(w)
def shot():
    b = subprocess.run(['adb','exec-out','screencap','-p'], capture_output=True).stdout
    return cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_COLOR)
def is_green(im, x, y):  # 강화 버튼이 초록(살 수 있음)인지
    b, g, r = im[int(y*k), int((x+XO)*k)]
    return g > 170 and r < 170 and b < 120
n = 0
while time.time() < END:
    im = shot()
    if im is None: time.sleep(5); continue
    # 미션 완료 패널(노란 바탕)
    p = im[int(140*k):int(220*k), int((1550+XO)*k):int((1700+XO)*k)]
    if p.size and (p[:,:,2].mean() > 200 and p[:,:,1].mean() > 180 and p[:,:,0].mean() < 120):
        tap(1670, 180, 3); print('mission', flush=True)
    n += 1
    if n % 4 == 0:  # 약 3분마다 강화 확인
        tap(918, 1420, 1.5); im2 = shot()
        for y in (1050, 677, 863):  # 체력·공격력·가방 순
            for _ in range(3):
                if im2 is not None and is_green(im2, 1462, y):
                    tap(1462, y, 1); im2 = shot(); print('upgrade', y, flush=True)
        tap(1740, 62, 1.0); tap(1740, 62, 1.5)  # 분할 화면: 첫 탭은 포커스만 옮길 수 있어 두 번
        cv2.imwrite('w_last.png', shot())
    time.sleep(45)
