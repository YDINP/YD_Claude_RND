import cv2, numpy as np

DIRS = {'U': (0, -1), 'D': (0, 1), 'L': (-1, 0), 'R': (1, 0)}

def board_mask(img, win):
    x0, y0, x1, y1 = win
    g = cv2.cvtColor(img[y0:y1, x0:x1], cv2.COLOR_BGR2GRAY)
    w = img[y0:y1, x0:x1].astype(int)
    blue = (w[..., 0] > 150) & (w[..., 2] < 130) & (w[..., 0] - w[..., 2] > 80)  # 파란 글자(«핀치하세요»)·움직이는 화살표 — 움직임은 moving() 으로 기다림
    m = ((g < 170) & ~blue).astype(np.uint8)  # 남색 선 + 움직이는 파란 화살표 + 부딪힌 빨간 화살표 모두 장애물(12/9 22:12 색 화살표를 빈칸으로 봐 하트 잃음). 회색 점(≈215)은 제외
    m[:int(0.09 * (y1 - y0))] = 0  # 하트 줄
    m[int(0.95 * (y1 - y0)):] = 0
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
    return int(sum(st[i][4] for i in range(1, n) if st[i][4] < 0.5 * st[i][2] * st[i][3] and max(st[i][2], st[i][3]) >= 60))  # 글자(≤45px)는 제외, 긴 선만(12/9 22:50 «핀치하세요» 글자로 무한 대기)

def heads(m):
    dt = cv2.distanceTransform(m, cv2.DIST_L2, 3)
    lw = np.median(dt[m > 0]) if (m > 0).any() else 1
    hm = (dt >= max(2.0, lw * 1.6)).astype(np.uint8)
    n, _, st, c = cv2.connectedComponentsWithStats(hm)
    out = []
    for i in range(1, n):
        cx, cy = c[i]
        arms = {}
        for k, (dx, dy) in DIRS.items():
            # 꼬리 쪽 = 선이 이어지는 쪽 → 머리 방향은 반대. 꺾인 모서리는 선이 두 방향이라 제외
            arms[k] = sum(m[int(cy - dy * d), int(cx - dx * d)] for d in range(5, 12)
                          if 0 <= int(cy - dy * d) < m.shape[0] and 0 <= int(cx - dx * d) < m.shape[1])
        strong = [k for k, s in arms.items() if s >= 5]
        if len(strong) == 1: out.append((int(cx), int(cy), strong[0]))
    return out

def free(m, h, gap=6, band=2):
    cx, cy, k = h
    dx, dy = DIRS[k]
    H, W = m.shape
    d = 0
    while 0 <= cy + dy * d < H and 0 <= cx + dx * d < W and m[cy + dy * d, cx + dx * d]: d += 1  # 머리 삼각형 끝까지 건너뛰기
    d += gap // 2
    while True:
        x, y = cx + dx * d, cy + dy * d
        if not (0 <= x < W and 0 <= y < H): return True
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
