# Mahjong Blast(com.nebula.mahjongtile) 자동 플레이 — 전체 화면 전용
# 판: Hint(∞) 누름 → 누르기 전/후 화면 차이에서 빛나는 두 패 → 차례로 탭. 짝이 안 보이면 Shuffle(∞).
# 판 끝: 초록 «Level N» 등 허용 목록 버튼만. 가격·KRW·숫자 3자리 이상 보이면 안 누르고 빨간 X 로 닫음.
# 게임 화면(UnityPlayer 계열)이 아니면 탭하지 않음(광고 → 스토어 이탈 방지), 광고가 5분 넘게 안 닫히면 앱 재시작.
import subprocess, time, sys, re
import cv2, numpy as np

ADB = 'adb'
PKG = 'com.nebula.mahjongtile'
HINT = (1472, 1707)
SHUFFLE = (1185, 1707)
BOARD = (1000, 300, 1960, 1620)  # x0 y0 x1 y1

def shot():
    b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    return cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def top_act():
    p = subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep topResumedActivity'], capture_output=True, text=True)
    acts = [l.split()[2] for l in p.stdout.splitlines() if 'slimeidle' not in l and len(l.split()) > 2]
    return acts[0] if acts else ''

def tap(x, y):
    # 슬라임 작은 창이 포커스를 자주 가져가므로 오른쪽 바깥 여백을 먼저 눌러 포커스 회수(같은 셸 안에서 연달아)
    subprocess.run([ADB, 'shell', f'input tap 2650 900; sleep 0.3; input tap {int(x)} {int(y)}'])

def hint_pair(before, after):
    # 힌트로 빛나는 패 = 앞면이 연두빛(BGR≈167,204,178, 보통 패는 흰색). 힌트가 이미 떠 있어도 잡히도록 색으로 찾음.
    # 쟁반(위 4칸, y<300)에 이미 패가 있으면 힌트는 쟁반 패 + 판 패 1개를 빛냄 → 판 패만 누름
    a = after.astype(np.int16); B, G, R = a[..., 0], a[..., 1], a[..., 2]
    m = ((G > 175) & (G - B > 20) & (G - R > 10) & (B > 120) & (R > 130)).astype(np.uint8)
    x0, y0, x1, y1 = BOARD
    m[:100] = 0; m[y1:] = 0; m[:, :x0] = 0; m[:, x1:] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
    n, _, st, c = cv2.connectedComponentsWithStats(m)
    blobs = sorted([(st[i][4], (int(c[i][0]), int(c[i][1]))) for i in range(1, n) if st[i][4] > 6000], reverse=True)[:2]
    board = [b[1] for b in blobs if b[1][1] >= y0]
    tray = [b for b in blobs if b[1][1] < y0]
    if len(board) == 2: return board
    if len(board) == 1 and tray: return board
    return None

def green_button(img):
    r = img[900:1800, 1050:1900]
    m = ((r[..., 1] > 185) & (r[..., 0] < 110) & (r[..., 2] > 90) & (r[..., 2] < 190)).astype(np.uint8)  # 밝은 연두 버튼만(배경 초록과 안 붙게)
    n, _, st, c = cv2.connectedComponentsWithStats(m)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if w > 400 and 60 < h < 300:
            box = r[y:y + h, x:x + w]
            if ((box[..., 0] > 190) & (box[..., 1] > 220) & (box[..., 2] > 190)).mean() > 0.04:
                return int(c[i][0]) + 1050, int(c[i][1]) + 900
    return None

def blue_button(img):
    # «No Space Left! — Restart» 파란 버튼
    r = img[900:1800, 1050:1900]
    m = ((r[..., 0] > 180) & (r[..., 2] < 90) & (r[..., 1] > 80) & (r[..., 1] < 170)).astype(np.uint8)
    n, _, st, c = cv2.connectedComponentsWithStats(m)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if w > 400 and 60 < h < 300: return int(c[i][0]) + 1050, int(c[i][1]) + 900
    return None

def red_x(img):
    r = img[60:900, 1500:2200]
    m = ((r[..., 2] > 190) & (r[..., 1] < 90) & (r[..., 0] < 90)).astype(np.uint8)
    n, _, st, c = cv2.connectedComponentsWithStats(m)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if 50 < w < 170 and 0.7 < w / max(h, 1) < 1.4 and a > 0.3 * w * h: return int(c[i][0]) + 1500, int(c[i][1]) + 60
    return None

_ocr = None
def button_text(img, gb):
    global _ocr
    if _ocr is None:
        import easyocr; _ocr = easyocr.Reader(['en'], gpu=False, verbose=False)
    x, y = gb
    return ' '.join(_ocr.readtext(img[y - 70:y + 70, x - 330:x + 330], detail=0))

def _feat(img, X, Y, w, h):
    f = img[Y + 12:Y + h - 12, X + 12:X + w - 12]
    return cv2.resize(f, (48, 60), interpolation=cv2.INTER_AREA).astype(np.float32)

def faces(img):
    # 위가 다 보이는 판 패 = 밝은 앞면 덩어리 ≈148×185(가려진 패는 잘림, 잠긴 패는 회색이라 빠짐, 연두 강조 패는 포함)
    # 반환 [(중심, 색 특징, 회색 앞면)]
    x0, y0, x1, y1 = BOARD
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    n, _, st, _ = cv2.connectedComponentsWithStats((g[y0:y1, x0:x1] > 180).astype(np.uint8))
    out = []
    for x, y, w, h, a in st[1:]:
        if 120 < w < 200 and 175 < h < 230:
            X, Y = x + x0, y + y0
            out.append(((X + w // 2, Y + h // 2), _feat(img, X, Y, w, h), g[Y:Y + h, X:X + w]))
    return out

def tray(img):
    # 위 쟁반 4칸의 패(≈109×136) → 판 크기(×1.36)로 키운 가운데 무늬(회색)
    r = img[80:320, 1150:1800]
    g = cv2.cvtColor(r, cv2.COLOR_BGR2GRAY)
    n, _, st, _ = cv2.connectedComponentsWithStats((g > 180).astype(np.uint8))
    out = []
    for x, y, w, h, a in st[1:]:
        if 90 < w < 130 and 115 < h < 160:
            c = g[y + int(h * 0.15):y + h - int(h * 0.15), x + int(w * 0.15):x + w - int(w * 0.15)]
            out.append(cv2.resize(c, None, fx=1.36, fy=1.36))
    return out

def sim(a, b): return float(cv2.matchTemplate(a, b, cv2.TM_CCOEFF_NORMED)[0][0]), float(np.abs(a - b).mean())

def same(a, b):
    # 비슷한 패(2·3 삭, 8·9 통)를 짝으로 오인하면 쟁반이 찬다 → 상관 높고 평균 차이 작을 때만
    c, d = sim(a, b)
    return c > 0.93 and d < 20

def tray_match(t, face):
    if face.shape[0] < t.shape[0] or face.shape[1] < t.shape[1]: return 0.0
    return float(cv2.matchTemplate(face, t, cv2.TM_CCOEFF_NORMED).max())

def plan(img):
    # 1) 쟁반 패의 짝이 판에 보이면 그 패  2) 판에 보이는 짝  3) 없으면 None
    fs = faces(img); tr = tray(img)
    for t in tr:
        sc = sorted(((tray_match(t, g), c) for c, _, g in fs), reverse=True)
        if sc and sc[0][0] > 0.8: return [sc[0][1]], len(tr), len(fs)
    for i in range(len(fs)):
        for j in range(i + 1, len(fs)):
            if same(fs[i][1], fs[j][1]): return [fs[i][0], fs[j][0]], len(tr), len(fs)
    return None, len(tr), len(fs)

def on_board(img):
    # 아래 Hint 버튼(초록 동그라미)이 보이면 판 진행 중
    r = img[1640:1780, 1400:1545]
    return ((r[..., 1] > 120) & (r[..., 0] < 90) & (r[..., 2] < 140)).mean() > 0.2

def main(dur):
    end = time.time() + dur; ad_since = None; miss = 0; idle = 0; pairs = 0
    while time.time() < end:
        ta = top_act()
        if PKG not in ta:
            ad_since = ad_since or time.time(); log('not game app', ta)
            subprocess.run([ADB, 'shell', f'monkey -p {PKG} -c android.intent.category.LAUNCHER 1'], capture_output=True); time.sleep(10); continue
        if 'Unity' not in ta and 'Main' not in ta and 'Game' not in ta:
            ad_since = ad_since or time.time(); log('not game screen', ta, int(time.time() - ad_since))
            if time.time() - ad_since > 300:
                subprocess.run([ADB, 'shell', f'am force-stop {PKG}']); time.sleep(2)
                subprocess.run([ADB, 'shell', f'monkey -p {PKG} -c android.intent.category.LAUNCHER 1'], capture_output=True)
                log('ad stuck 5min -> restart'); ad_since = None; time.sleep(20)
            else: time.sleep(8)
            continue
        ad_since = None
        img = shot()
        if img is None: time.sleep(2); continue
        if on_board(img):
            idle = 0
            time.sleep(0.5); img2 = shot()  # 판 시작·패 이동 애니메이션 중이면 위치가 바뀜 → 두 장이 같을 때만 움직임
            if img2 is None or sorted(f[0] for f in faces(img)) != sorted(f[0] for f in faces(img2)):
                time.sleep(1.0); continue
            pr, nt, nf = plan(img2)
            if pr:
                miss = 0
                for i, pt in enumerate(pr):
                    if i: time.sleep(0.9)
                    tap(*pt)
                pairs += 1; log('tap', [tuple(map(int, p)) for p in pr], 'tray', nt, 'faces', nf); time.sleep(1.4)
                continue
            if nt < 2 and nf:
                # 짝이 안 보이면 맨 위 패 하나를 쟁반에(쟁반 4칸 중 2칸은 비워 둠) → 밑의 패가 드러남
                fs = faces(img2); c = min(fs, key=lambda t: t[0][1])[0]
                tap(*c); log('single to tray', c, 'tray', nt + 1); time.sleep(1.4); continue
            # 막힘: 힌트(개수 제한) → 그래도 없으면 셔플(개수 제한)
            miss += 1
            if miss <= 2:
                tap(*HINT); time.sleep(1.0); aft = shot()
                hp = hint_pair(img, aft) if aft is not None else None
                if hp:
                    for i, pt in enumerate(hp):
                        if i: time.sleep(0.9)
                        tap(*pt)
                    log('hint used', hp); miss = 0; time.sleep(1.4); continue
                log('no pair, hint none', miss, 'tray', nt, 'faces', nf); time.sleep(1.5); continue
            tap(*SHUFFLE); log('shuffle (stuck)', 'tray', nt, 'faces', nf); miss = 0; time.sleep(2.5)
            continue
        gb = green_button(img) or blue_button(img)
        if gb:
            txt = button_text(img, gb); tl = txt.lower().replace(' ', '')
            paid = re.search(r'krw|₩|won|\$|\d[,.]\d{3}|\d{4,}', tl) and 'level' not in tl
            ok = ('level' in tl) or tl.startswith('cont') or tl.startswith('cla') or any(w in tl for w in ('continue', 'next', 'claim', 'collect', 'ok', 'tryagain', 'retry', 'play', 'start', 'free', 'get', 'restart'))
            if paid or not ok or 'playon' in tl:
                log('SKIP green button', txt)
                rx = red_x(img)
                if rx: tap(*rx); log('close (red X)', rx)
                time.sleep(4); continue
            log('button', txt, gb, 'pairs', pairs); tap(*gb); time.sleep(5); continue
        idle += 1
        if idle % 4 == 0:
            rx = red_x(img)
            if rx: tap(*rx); log('close popup (red X)', rx)
        if idle % 10 == 0: log('idle', idle)
        time.sleep(2)

if __name__ == '__main__':
    import botlock; botlock.take('mbbot'); main(int(sys.argv[1]))
