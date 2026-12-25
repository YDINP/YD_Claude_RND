from PIL import Image, ImageDraw
import sys

# UV 깅엄: 자외선 지수 5단계 색을 깅엄 줄로 짠 무늬. 낮음(1-2) 보통(3-5) 높음(6-7) 매우 높음(8-10) 위험(11+)
CREAM = (247, 242, 232)
UV = [(168, 190, 160), (240, 214, 130), (240, 170, 120), (226, 112, 100), (170, 140, 196)]
WIDTH = [1, 3, 2, 3, 1]  # 지수 구간 폭(1-2, 3-5, 6-7, 8-10, 11)
DPI = 300
W, H = int(297 / 25.4 * DPI), int(420 / 25.4 * DPI)
U = 44  # 지수 1당 줄 너비(px)


def tile():
    n = sum(WIDTH)
    size = n * U * 2  # 한 줄씩 띄워 반복
    base = Image.new('RGB', (size, size), CREAM)
    vl = Image.new('RGBA', (size, size), (0, 0, 0, 0)); hl = vl.copy()
    dv, dh = ImageDraw.Draw(vl), ImageDraw.Draw(hl)
    x = 0
    for c, w in zip(UV, WIDTH):
        band = w * U
        dv.rectangle([x, 0, x + band - 1, size], fill=c + (165,))
        dh.rectangle([0, x, size, x + band - 1], fill=c + (165,))
        x += band
    # 세로·가로 줄을 따로 겹쳐 교차점이 진해지는 깅엄 짜임
    out = Image.alpha_composite(Image.alpha_composite(base.convert('RGBA'), vl), hl)
    # 지수 경계마다 얇은 실선(바느질 느낌)
    d2 = ImageDraw.Draw(out)
    x = 0
    for w in WIDTH:
        x += w * U
        for i in range(0, size, 18):
            d2.line([x, i, x, i + 9], fill=(120, 110, 100, 255), width=3)
            d2.line([i, x, i + 9, x], fill=(120, 110, 100, 255), width=3)
    return out.convert('RGB')


t = tile()
img = Image.new('RGB', (W, H))
for y in range(0, H, t.height):
    for x in range(0, W, t.width):
        img.paste(t, (x, y))
img.save(sys.argv[1], quality=92, dpi=(DPI, DPI))
t.save(sys.argv[2])
print(W, H, t.size)
