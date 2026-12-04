"""경찰청 인권주간 슬로건 이미지 (1080x1350). 사용: python make.py
글꼴: Noto Serif KR(OFL, 윈도우 기본 설치본), 고운돋움(OFL, 세종사이버대 build/fonts 재사용)
"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SERIF = "C:/Windows/Fonts/NotoSerifKR-VF.ttf"
DODUM = os.path.join(HERE, "..", "세종사이버대_AI불씨", "build", "fonts", "gowundodum_GowunDodum-Regular.ttf")

W, H = 1080, 1350
PAPER = (246, 242, 233)
NAVY = (22, 38, 74)
INK = (60, 60, 66)
BLUE = (38, 92, 190)
RED = (196, 52, 52)


def serif(size, weight="Bold"):
    f = ImageFont.truetype(SERIF, size)
    try:
        f.set_variation_by_name(weight)
    except Exception:
        pass
    return f


def center(d, y, text, f, fill):
    w = d.textlength(text, font=f)
    d.text(((W - w) / 2, y), text, font=f, fill=fill)


def entry_a():
    img = Image.new("RGB", (W, H), PAPER); d = ImageDraw.Draw(img)
    # 경광등 두 점: 파랑·빨강을 작게, 장식은 이것 하나만
    d.ellipse([W / 2 - 46, 330, W / 2 - 14, 362], fill=BLUE)
    d.ellipse([W / 2 + 14, 330, W / 2 + 46, 362], fill=RED)
    big = serif(92)
    center(d, 480, "신뢰는", big, NAVY)
    center(d, 605, "사이렌보다", big, NAVY)
    center(d, 730, "먼저 도착합니다", big, NAVY)
    img.save(os.path.join(HERE, "슬로건_A.png"))


def entry_b():
    img = Image.new("RGB", (W, H), PAPER); d = ImageDraw.Draw(img)
    big = serif(100)
    center(d, 520, "수갑은 손목에만,", big, NAVY)
    center(d, 660, "인권은 그대로", big, NAVY)
    img.save(os.path.join(HERE, "슬로건_B.png"))


if __name__ == "__main__":
    entry_a(); entry_b(); print("ok")
