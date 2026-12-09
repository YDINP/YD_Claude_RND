import cv2, numpy as np

DIRS = {'U': (0, -1), 'D': (0, 1), 'L': (-1, 0), 'R': (1, 0)}

def blue_mask(img, win):
    x0, y0, x1, y1 = win
    w = img[y0:y1, x0:x1].astype(int)
    return ((w[..., 0] > 150) & (w[..., 2] < 130) & (w[..., 0] - w[..., 2] > 80)).astype(np.uint8)

def board_mask(img, win):
    x0, y0, x1, y1 = win
    g = cv2.cvtColor(img[y0:y1, x0:x1], cv2.COLOR_BGR2GRAY)
    w = img[y0:y1, x0:x1].astype(int)
    m = (g < 170).astype(np.uint8)  # 파란(움직이는·힌트) 화살표도 장애물(12/9 23:48 파랑을 빈칸으로 봐 하트 2개 잃음). 꽉 찬 파란 «힌트» 버튼만 아래에서 지움
    bl = blue_mask(img, win)
    n, _, st, _ = cv2.connectedComponentsWithStats(bl)
    for i in range(1, n):
        x, y, bw, bh, a = st[i]
        if a > 3000 and a > 0.6 * bw * bh: m[y:y + bh, x:x + bw] = 0  # 남색 선 + 움직이는 파란 화살표 + 부딪힌 빨간 화살표 모두 장애물(12/9 22:12 색 화살표를 빈칸으로 봐 하트 잃음). 회색 점(≈215)은 제외
    lav = ((w[..., 0] > 240) & (w[..., 2] > 225) & (w[..., 2] < 245) & (w[..., 0] - w[..., 2] >= 7)).astype(np.uint8)
    n, _, st, _ = cv2.connectedComponentsWithStats(lav)
    for i in range(1, n):
        if st[i][4] > 15000 and st[i][2] > 300 and st[i][4] > 0.6 * st[i][2] * st[i][3]:  # 연보라 안내 상자(«줌을 위해 핀치하세요») — 글자 가장자리를 장애물로 봐 막힘 오판(12/9 22:56)
            x, y, bw, bh = st[i][:4]; m[max(0, y - 4):y + bh + 4, max(0, x - 4):x + bw + 4] = 0
    # 격자 점(연보라)이 창 가장자리까지 깔려 있으면 판이 창 밖으로 이어짐 → 가장자리 띠의 점을 장애물로 둬서 그쪽 출구를 불신(12/9 23:58 아래로 빠지는 ↓ 두 개가 안 보이는 화살표에 부딪힘)
    H, W = m.shape
    t, bt, band = int(0.09 * H), int(0.95 * H), 40
    dots = (w[..., 0] > 225) & (w[..., 0] < 248) & (w[..., 2] > 200) & (w[..., 2] < 230) & (w[..., 0] - w[..., 2] >= 12)
    eb = np.zeros_like(dots); eb[t:t + band] = True; eb[bt - band:bt] = True; eb[:, :band] = True; eb[:, W - band:] = True
    m[dots & eb] = 1
    m[:int(0.09 * (y1 - y0))] = 0  # 하트 줄
    m[int(0.95 * (y1 - y0)):] = 0
    m[-260:, -300:] = 0  # 오른쪽 아래 «#» 격자 버튼(넓은 창, 12/9 23:39 화살표 머리로 오인)
    return m

def moving(img, win):
    # 움직이는 화살표(파란색)가 있으면 애니메이션 중 → 기다림
    x0, y0, x1, y1 = win
    w = img[y0:y1, x0:x1].astype(int)
    b = ((w[..., 0] > 150) & (w[..., 2] < 110) & (w[..., 0] - w[..., 1] > 60)).astype(np.uint8)
    hs = heads(board_mask(img, win))
    if not hs: return 0
    xs = [h[0] for h in hs]; ys = [h[1] for h in hs]
    keep = np.zeros_like(b); keep[max(0, min(ys) - 40):max(ys) + 40, max(0, min(xs) - 40):max(xs) + 40] = 1
    b &= keep  # 판 둘레 안만(«어려움»·«핀치하세요» 파란 글자 제외)
    n, _, st, _ = cv2.connectedComponentsWithStats(b)
    # 꽉 찬 파란 덩어리(«힌트» 버튼)는 제외, 가는 선(움직이는 화살표)만 셈 — 12/9 22:25 힌트 버튼을 움직임으로 보고 L6 내내 대기
    return int(sum(st[i][4] for i in range(1, n) if (st[i][4] < 0.5 * st[i][2] * st[i][3] or max(st[i][2], st[i][3]) > 3 * min(st[i][2], st[i][3])) and max(st[i][2], st[i][3]) >= 60))  # 큰 판의 굵은 직선은 꽉 차 보여도 가늘고 길면 움직이는 화살표(12/9 23:42)  # 글자(≤45px)는 제외, 긴 선만(12/9 22:50 «핀치하세요» 글자로 무한 대기)

def gloves(m, sc=1.0):
    # 핀치 튜토리얼 손 그림: 굵은 윤곽(5x5 열림에 남는 큰 덩어리, 화살표 머리는 8px 남짓) → 상자 목록. sc = 선 굵기 배율(큰 판)
    k = int(round(5 * sc)) + (2 if sc > 1 else 0)
    o = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((k, k), np.uint8))
    n, _, st, _ = cv2.connectedComponentsWithStats(o)
    p = int(15 * sc)
    return [(x - p, y - p, x + w + p, y + h + p) for x, y, w, h, a in (st[i] for i in range(1, n)) if a > 500 * sc * sc and w > 60 * sc and h > 60 * sc]

def _heads(m, sc=1.0):
    gl = gloves(m, sc)
    dt = cv2.distanceTransform(m, cv2.DIST_L2, 3)
    thin = m > 0
    for x0, y0, x1, y1 in gl: thin[max(0, y0):y1, max(0, x0):x1] = False
    lw = np.median(dt[thin]) if thin.any() else 1
    hm = (dt >= max(2.0, lw * 1.6)).astype(np.uint8)
    n, _, st, c = cv2.connectedComponentsWithStats(hm)
    out = []
    for i in range(1, n):
        cx, cy = c[i]
        arms = {}
        for k, (dx, dy) in DIRS.items():
            # 꼬리 쪽 = 선이 이어지는 쪽 → 머리 방향은 반대. 꺾인 모서리는 선이 두 방향이라 제외
            rng = range(int(5 * sc), int(12 * sc))
            arms[k] = sum(m[int(cy - dy * d), int(cx - dx * d)] for d in rng
                          if 0 <= int(cy - dy * d) < m.shape[0] and 0 <= int(cx - dx * d) < m.shape[1])
        strong = [k for k, s in arms.items() if s >= 0.7 * len(rng)]
        if any(x0 <= cx <= x1 and y0 <= cy <= y1 for x0, y0, x1, y1 in gl): continue  # 손 그림 안은 무시
        if len(strong) == 1: out.append((int(cx), int(cy), strong[0]))
    return out

def _free(m, h, gap=6, band=2):
    cx, cy, k = h
    dx, dy = DIRS[k]
    H, W = m.shape
    d = 0
    while 0 <= cy + dy * d < H and 0 <= cx + dx * d < W and m[cy + dy * d, cx + dx * d]: d += 1  # 머리 삼각형 끝까지 건너뛰기
    d += gap // 2
    # 판이 창보다 크면(L16~) 가장자리에 선이 닿아 있음 = 그 너머에도 판이 있음 → 그쪽으로 나가는 길은 확신 못 함(12/9 23:46)
    t, b = int(0.09 * H), int(0.95 * H)
    edge = {'U': m[t:t + 4].any(), 'D': m[max(0, b - 4):b].any(), 'L': m[:, :4].any(), 'R': m[:, -4:].any()}
    while True:
        x, y = cx + dx * d, cy + dy * d
        if not (0 <= x < W and t <= y < b): return not edge[k]
        if dx == 0:
            if m[y, max(0, x - band):x + band + 1].any(): return False
        else:
            if m[max(0, y - band):y + band + 1, x].any(): return False
        d += 1

if __name__ == '__main__':
    import sys
    img = cv2.imread(sys.argv[1]); win = tuple(map(int, sys.argv[2:6]))
    m = board_mask(img, win)
    hs = heads(m)
    for h in hs: print(h, 'free' if free(m, h) else 'blocked')

_cache = {}
def _norm(m):
    # 판이 크게 그려지면(넓은 창 L15~, 선 폭 ~19px) 작은 판 굵기로 줄여서 판정 — f=0.86/중앙값(12/9 23:41 실측: 0.18 에서 11/11)
    k = id(m)
    if k in _cache and _cache[k][0] is m: return _cache[k][1], _cache[k][2]
    dt = cv2.distanceTransform(m, cv2.DIST_L2, 3)
    lw = float(np.median(dt[m > 0])) if (m > 0).any() else 1.0
    f = 1.0 if lw <= 2.2 else 0.86 / lw
    ms = m if f == 1.0 else (cv2.resize(m.astype(np.float32), None, fx=f, fy=f, interpolation=cv2.INTER_AREA) > 0.5).astype(np.uint8)
    _cache.clear(); _cache[k] = (m, f, ms)
    return f, ms

def heads(m):
    f, ms = _norm(m)
    return [(int(round(x / f)), int(round(y / f)), d) for x, y, d in _heads(ms)]

def free(m, h, gap=6, band=2):
    f, ms = _norm(m)
    x, y, d = h
    return _free(ms, (int(round(x * f)), int(round(y * f)), d), gap, band)
