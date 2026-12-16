"""투명 배경 그림 한 장 → 움직이는 스티커·이모지 파일 + 규격 검사.

  python motion.py <입력.png> <움직임> <출력 폴더> [이름]
움직임: bounce shake sway nod pop breathe run float tremble jump
출력: LINE 움직이는 스티커(APNG, 320x270 안) · LINE 움직이는 이모지(APNG 180x180) · OGQ 애니메이션 스티커(GIF 740x640)
규격(2026-12-16 원문 확인): LINE 5~20프레임·합계 4초 이하·스티커 1MB·이모지 300KB / OGQ 100프레임 미만·1MB·첫 프레임=마지막 프레임
그림 자체는 바꾸지 않고 통째로 늘이고 기울이기만 한다(손발이 따로 움직이지는 않음)."""
import math, os, sys
from PIL import Image

T = 2 * math.pi
# t(0~1) → (이동x, 이동y, 가로배율, 세로배율, 기울기도). 이동은 그림 높이에 대한 비율, 위가 음수
MOVES = {
    "bounce": lambda t: (0, -.07 * abs(math.sin(T * t)), 1 - .05 * math.cos(2 * T * t), 1 + .05 * math.cos(2 * T * t) - .05, 0),
    "shake": lambda t: (.022 * math.sin(3 * T * t), 0, 1, 1, 1.5 * math.sin(3 * T * t)),
    "sway": lambda t: (0, 0, 1, 1, 6 * math.sin(T * t)),
    "nod": lambda t: (0, 0, 1 + .025 * math.sin(T * t) ** 2, 1 - .07 * math.sin(T * t) ** 2, 3 * math.sin(T * t) ** 2),
    "pop": lambda t: (0, 0, *(2 * (1 - .13 * math.exp(-6 * t) * math.cos(3 * T * t) * (1 - t),)), 0),
    "breathe": lambda t: (0, 0, 1 + .015 * math.sin(T * t), 1 + .035 * math.sin(T * t), 0),
    "run": lambda t: (.02 * math.sin(T * t), -.04 * abs(math.sin(2 * T * t)), 1, 1, 4 * math.sin(2 * T * t)),
    "float": lambda t: (0, -.045 * (1 - math.cos(T * t)) / 2 * 2, 1, 1, 2 * math.sin(T * t)),
    "tremble": lambda t: (.010 * math.sin(5 * T * t), .006 * math.cos(4 * T * t), 1, 1, .8 * math.sin(4 * T * t)),
    "jump": lambda t: (0, -.16 * max(0, math.sin(T * (t - .15) / 1.4)) if .15 < t < .85 else 0, 1 + (.07 if t < .15 or t > .85 else -.03) * abs(math.sin(T * t)), 1 - (.09 if t < .15 or t > .85 else -.04) * abs(math.sin(T * t)), 0),
}


def frames(im, move, W, H, n, m=4):
    """발바닥(아래 가운데)을 축으로 움직인 n장. 모든 프레임이 W×H 안에 들어오게 한 배율로 맞춘다."""
    im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()); w, h = im.size
    ps = [MOVES[move](i / n) for i in range(n)]; xs, ys = [], []
    for dx, dy, sx, sy, r in ps:
        a = math.radians(r)
        for x, y in ((-w / 2, -h), (w / 2, -h), (-w / 2, 0), (w / 2, 0)):
            xs.append(x * sx * math.cos(a) - y * sy * math.sin(a) + dx * h); ys.append(x * sx * math.sin(a) + y * sy * math.cos(a) + dy * h)
    s = min((W - 2 * m) / (max(xs) - min(xs)), (H - 2 * m) / (max(ys) - min(ys))); ox = W / 2 - s * (max(xs) + min(xs)) / 2; oy = H / 2 - s * (max(ys) + min(ys)) / 2
    k = min(1.0, 2 * s); src = im.resize((round(w * k), round(h * k)), Image.LANCZOS) if k < 1 else im; s /= k; w, h = src.size; pre = src.convert("RGBa"); out = []
    for dx, dy, sx, sy, r in ps:
        a = math.radians(r); c, d = math.cos(a), math.sin(a); X, Y = ox + dx * h * s, oy + dy * h * s; A, B = 1 / (s * sx), 1 / (s * sy)
        out.append(pre.transform((W * 2, H * 2), Image.AFFINE, (c * A / 2, d * A / 2, w / 2 - A * (c * X + d * Y), -d * B / 2, c * B / 2, h - B * (-d * X + c * Y)), Image.BICUBIC).resize((W, H), Image.BOX).convert("RGBA"))
    return out


def edge_ok(fs):
    return all(f.getchannel("A").crop(b).getextrema()[1] < 20 for f in fs for b in ((0, 0, f.width, 1), (0, f.height - 1, f.width, f.height), (0, 0, 1, f.height), (f.width - 1, 0, f.width, f.height)))


def apng(fs, p, ms, loop, limit):
    """한도를 넘으면 색 수를 줄여 다시 저장."""
    for q in (None, 255, 128, 64):
        g = fs if q is None else [f.quantize(q, method=Image.Quantize.FASTOCTREE).convert("RGBA") for f in fs]
        g[0].save(p, save_all=True, append_images=g[1:], duration=ms, loop=loop, disposal=1, blend=0, optimize=True)
        if os.path.getsize(p) <= limit: break
    i = Image.open(p); e = []
    if not 5 <= i.n_frames <= 20: e.append(f"프레임 {i.n_frames}")
    if i.n_frames * ms * loop > 4000: e.append("4초 초과")
    if os.path.getsize(p) > limit: e.append(f"용량 {os.path.getsize(p) // 1000}KB")
    if not edge_ok(fs): e.append("가장자리 잘림")
    return e


def make(src, move, out, name=None):
    os.makedirs(out, exist_ok=True); name = name or f"{os.path.splitext(os.path.basename(src))[0]}_{move}"; im = Image.open(src).convert("RGBA"); r = {}
    ms = 100; n = 10  # 1초 x 3번 = 3초
    r["LINE 스티커"] = apng(frames(im, move, 320, 270, n), os.path.join(out, name + "_line.png"), ms, 3, 1_000_000)
    r["LINE 이모지"] = apng(frames(im, move, 180, 180, n, 2), os.path.join(out, name + "_emoji.png"), ms, 3, 300_000)
    p = os.path.join(out, name + "_ogq.gif"); e = []
    for k, colors in ((16, 128), (12, 64), (12, 32), (10, 24), (8, 16)):  # 질감이 많으면 프레임·색을 줄여 1MB 에 맞춤
        fs = frames(im, move, 740, 640, k, 10); fs.append(fs[0])
        g = []
        for f in fs:  # GIF 는 반투명이 없어 알파를 잘라 흰 테두리 위에서 끊는다
            q = f.convert("RGB").quantize(colors, method=Image.Quantize.MEDIANCUT, dither=0); q.paste(255, mask=f.getchannel("A").point(lambda v: 255 if v < 128 else 0)); g.append(q)
        g[0].save(p, save_all=True, append_images=g[1:], duration=1000 // k, loop=0, transparency=255, disposal=2)
        if os.path.getsize(p) <= 1_000_000: break
    if os.path.getsize(p) > 1_000_000: e.append(f"용량 {os.path.getsize(p) // 1000}KB")
    i = Image.open(p); a = i.convert("RGBA"); last = i.n_frames; i.seek(last - 1)
    vis = lambda z: Image.composite(z, Image.new("RGBA", z.size), z.getchannel("A")).tobytes()  # 투명한 곳의 숨은 색은 비교하지 않음
    if vis(a) != vis(i.convert("RGBA")): e.append("첫·끝 프레임 다름")
    if last >= 100: e.append("프레임 수")
    r["OGQ"] = e
    return name, r


if __name__ == "__main__":
    name, r = make(*sys.argv[1:5]); print(name, {k: v or "통과" for k, v in r.items()}); sys.exit(any(r.values()))
