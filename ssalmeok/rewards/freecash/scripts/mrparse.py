# Merge Restaurant 판 읽기 — 이동식 창(420,30,2940,1835) 기준 전체 해상도 좌표. 판 7열×9행.
import cv2, numpy as np

X0, Y0, S = 1338, 700, 113.6
COLS, ROWS = 7, 9
H = 44  # 칸 중심에서 잘라 볼 반폭(테두리·선택 표시 제외)

def center(r, c): return int(X0 + S * c), int(Y0 + S * r)

def crop(img, r, c):
    x, y = center(r, c)
    return img[y - H:y + H, x - H:x + H]

def kind(cell):
    # empty: 판 바닥(밝은 분홍 회색, 고름) / box: 골판지 상자(채도 낮은 갈색 회색이 대부분) / item
    hsv = cv2.cvtColor(cell, cv2.COLOR_BGR2HSV).astype(int)
    if cell.std() < 14 and cell.mean() > 170: return 'empty'
    sat = hsv[..., 1]; val = hsv[..., 2]; hue = hsv[..., 0]
    boxish = ((sat > 25) & (sat < 95) & (val > 70) & (val < 190) & ((hue < 25) | (hue > 165))).mean()
    colorful = ((sat > 110) & (val > 90)).mean()
    if boxish > 0.45 and colorful < 0.04: return 'box'
    return 'item'

def feat(cell):
    f = cv2.resize(cell, (22, 22), interpolation=cv2.INTER_AREA)
    return cv2.cvtColor(f, cv2.COLOR_BGR2LAB).astype(np.float32)

def dist(a, b):
    d = np.abs(a - b).mean()
    # 한 칸 밀린 정도의 흔들림(반짝임·선택 표시)을 봐줌
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        d = min(d, np.abs(np.roll(a, (dy, dx), (0, 1))[2:-2, 2:-2] - b[2:-2, 2:-2]).mean())
    return float(d)

def checked(cell):
    # 작업에 쓰일 아이템: 오른쪽 아래 초록 체크 배지
    q = cell[int(H * 1.1):, int(H * 1.1):].astype(int)
    g = (q[..., 1] > 170) & (q[..., 2] < 120) & (q[..., 0] < 120)
    return g.mean() > 0.06

def read(img):
    calibrate(img)
    g = {}
    for r in range(ROWS):
        for c in range(COLS):
            cl = crop(img, r, c); k = kind(cl)
            g[(r, c)] = {'k': k, 'f': feat(cl) if k == 'item' else None, 'chk': k == 'item' and checked(cl)}
    return g

def pairs(g, thr=9.0):
    full = not any(v['k'] == 'empty' for v in g.values())  # 판이 꽉 차면 체크 아이템도 합침(02:16 솔 3개로 막힘)
    # 체크(작업에 쓰임) 아이템도 같은 게 3개 이상이면 합침 — 1개는 남음. 막아 두면 판이 차고, 윗단계가 다음 작업 재료일 때가 많음(01:49 비누 4개→솔)
    items = [p for p, v in g.items() if v['k'] == 'item']
    out = []
    for i, a in enumerate(items):
        for b in items[i + 1:]:
            d = dist(g[a]['f'], g[b]['f'])
            if d >= thr: continue
            if (g[a]['chk'] or g[b]['chk']) and not full:
                same = sum(1 for c in items if g[c]['chk'] and dist(g[c]['f'], g[a]['f']) < thr * 2.5)  # 선택 테두리 낀 것도 셈
                if same < 3: continue
            out.append((d, a, b))
    return sorted(out)

def frame(img):
    # 판 짙은 갈색 테두리의 외곽 상자 — 아래 배너 광고가 뜨면 판이 줄고 옮겨짐(01:44 실측 818→756px)
    w = img[:, 900:2940].astype(int); b, g, r = w[..., 0], w[..., 1], w[..., 2]
    m = ((r > 45) & (r < 120) & (g > 12) & (g < 60) & (b < 40) & (r > g + 20)).astype(np.uint8)
    n, _, st, _ = cv2.connectedComponentsWithStats(m)
    if n < 2: return None
    k = max(range(1, n), key=lambda k: st[k][4])
    x, y, fw, fh = st[k][:4]
    if fw < 500 or not 1.15 < fh / fw < 1.4: return None
    return x + 900, y, fw, fh

def calibrate(img):
    global X0, Y0, S, H
    f = frame(img)
    if f is None: return False
    x, y, fw, fh = f
    S = 0.1389 * fw; X0 = x + 0.0819 * fw; Y0 = y + 0.0880 * fw; H = int(44 * S / 113.6)
    return True

def board_open(img):
    return calibrate(img)
