# 목록 값 글자 판독(12/16 18:1x): Windows 인식이 «46.9aa»의 aa 를 빠뜨려서, 저장 화면으로 만든 글자 본보기로 줄 전체를 가장 잘 설명하는 글자열을 찾음. 본보기: ref/wt_price_glyphs.npz
import os, re, cv2, numpy as np
REF = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ref", "wt_price_glyphs.npz"); H = 34
WD = {".": 15, "t": 25, "1": 29}   # 2배 크기에서 글자 폭(나머지 31)
def width(c): return WD.get(c, 31)
def line(gray):   # 버튼 안 회색조 → 글자 줄만 2배, 어두운 정도 0~1
    g = gray.astype(int); d = np.clip(np.median(g) - g - 6, 0, 255).astype(np.float32); d = cv2.resize(d, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC); d = np.clip(d, 0, None)
    r = d[:, : int(d.shape[1] * 0.9)].sum(1); k = np.convolve(r, np.ones(H), "valid"); y = int(k.argmax()) if len(k) else 0; d = d[y:y + H]
    if d.shape[0] < H: d = np.vstack([d, np.zeros((H - d.shape[0], d.shape[1]), np.float32)])
    return d / (np.percentile(d, 98) + 1e-6)
def errs(d, T): w = T.shape[1]; return np.array([min(((d[max(0, s):H + min(0, s), x:x + w] - T[max(0, -s):H - max(0, s)]) ** 2).sum() for s in (-1, 0, 1)) for x in range(d.shape[1] - w + 1)]) if d.shape[1] >= w else np.array([])
def decode(d, G, skip=1.0):
    n = d.shape[1]; e0 = (d ** 2).sum(0) * skip + 0.02; f = np.full(n + 1, 1e9); f[0] = 0; bk = [None] * (n + 1); E = [(k, v.shape[1], errs(d, v)) for k, v in G.items()]
    for x in range(1, n + 1):
        f[x] = f[x - 1] + e0[x - 1]; bk[x] = (x - 1, "")
        for k, w, e in E:
            if x >= w and f[x - w] + e[x - w] + 1.5 < f[x]: f[x] = f[x - w] + e[x - w] + 1.5; bk[x] = (x - w, k[0])
    s = "", n
    t = ""; x = n
    while x > 0: x, c = bk[x]; t = c + t
    return t, f[n] / ((d ** 2).sum() + 1e-6)
_G = {}
def glyphs():
    if not _G and os.path.exists(REF): z = np.load(REF); _G.update({k: z[k] for k in z.files})
    return _G
def read_price(gray):   # → «46.9aa» 또는 None
    G = glyphs()
    if not G or gray.shape[1] < 25: return None
    t, r = decode(line(gray), G); t = t.replace("a6", "ab").replace("a8", "ab"); return t if r < 0.15 and re.fullmatch(r"\d{1,3}(\.\d{1,2})?(a[a-z]|[kmbt])", t) else None
