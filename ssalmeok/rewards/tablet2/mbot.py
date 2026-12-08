"""기적의 검 보조: 왼쪽 퀘스트 칸(두루마리+«퀘스트» 아이콘)이 보일 때만 그 칸을 눌러 자동 퀘스트를 잇는다.
usage: t2.sh python ssalmeok/rewards/tablet2/mbot.py <분> [간격초] [x0 y0]
x0,y0 = 떠 있는 창 안 게임 화면 왼쪽 위(스크린샷 픽셀). 기본 430 284 (창 폭 846)."""
import os, subprocess, sys, time, numpy as np, cv2

mins = float(sys.argv[1]) if len(sys.argv) > 1 else 60
gap = float(sys.argv[2]) if len(sys.argv) > 2 else 15
x0 = int(sys.argv[3]) if len(sys.argv) > 4 else 430
y0 = int(sys.argv[4]) if len(sys.argv) > 4 else 284
REF = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "miracle_quest_icon.png"), np.uint8), 1)
AUTO = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "miracle_autoenhance.png"), np.uint8), 1)
AUTO_AT, AUTO_TAP, BACK_TAP = (485, 876), (552, 898), (50, 1306)   # 강화 화면 «자동강화» 버튼, 왼쪽 아래 «뒤로»
ICON = (0, 876)        # icon top-left relative to game origin
TAP = (116, 911)       # quest text, relative


def adb(*a, out=False):
    r = subprocess.run(["adb", *a], capture_output=True)
    return r.stdout if out else None


end = time.time() + mins * 60
n = 0
while time.time() < end:
    img = (lambda b: cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None)(adb("exec-out", "screencap", "-p", out=True))
    if img is not None and img.shape[1] > img.shape[0]:
        ay, ax = y0 + AUTO_AT[1], x0 + AUTO_AT[0]
        sub = img[ay - 30:ay + AUTO.shape[0] + 30, ax - 30:ax + AUTO.shape[1] + 30]
        if sub.shape[0] >= AUTO.shape[0] and cv2.matchTemplate(sub, AUTO, cv2.TM_CCOEFF_NORMED).max() > 0.7:
            adb("shell", "input", "tap", str(x0 + AUTO_TAP[0]), str(y0 + AUTO_TAP[1]))
            time.sleep(4)
            adb("shell", "input", "tap", str(x0 + BACK_TAP[0]), str(y0 + BACK_TAP[1]))
            print(time.strftime("%H:%M:%S"), "auto enhance", flush=True)
            time.sleep(gap)
            continue
        y, x = y0 + ICON[1], x0 + ICON[0]
        area = img[y - 30:y + REF.shape[0] + 30, x - 30:x + REF.shape[1] + 30]
        if area.shape[0] >= REF.shape[0] and area.shape[1] >= REF.shape[1]:
            score = cv2.matchTemplate(area, REF, cv2.TM_CCOEFF_NORMED).max()
            if score > 0.7:
                adb("shell", "input", "tap", str(x0 + TAP[0]), str(y0 + TAP[1]))
                n += 1
                print(time.strftime("%H:%M:%S"), "quest tap", n, round(float(score), 2), flush=True)
    time.sleep(gap)
print("done", n)
