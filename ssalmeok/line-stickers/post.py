"""raw/*.png(2배) → 흰 테두리 → LINE 규격 출력(out/) + 자동 검사 + 검수용 접촉 시트."""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageChops, ImageFilter

D = Path(__file__).parent
SET = sys.argv[1] if len(sys.argv) > 1 else "nudi"
RAW, OUT = D / "raw" / SET, D / "out" / SET
OUT.mkdir(parents=True, exist_ok=True)
MARGIN = 10
ROUND = {"shii2", "nono"}  # 4호부터 흰 테두리 모서리를 둥글게 (1~3호는 판매본 그대로 재현)
BORDER = 6  # 1배 기준 흰 테두리 두께


def outline(im: Image.Image, px: int) -> Image.Image:
    a = im.getchannel("A")
    grow = a.point(lambda v: 255 if v > 8 else 0)
    if SET in ROUND:
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (px * 2 + 1, px * 2 + 1))
        m = cv2.dilate(np.array(grow), k)
        cs, hier = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        for c, q in zip(cs, hier[0]):  # 글자 사이·고리 속 작은 구멍 메우기
            if q[3] >= 0 and cv2.contourArea(c) < 1500:
                cv2.drawContours(m, [c], -1, 255, -1)
        grow = Image.fromarray(m)
    else:
        grow = grow.filter(ImageFilter.MaxFilter(px * 2 + 1))
    grow = grow.filter(ImageFilter.GaussianBlur(1.2)).point(lambda v: 255 if v > 110 else int(v * 255 / 110))
    base = Image.new("RGBA", im.size, (255, 255, 255, 0))
    base.putalpha(grow)
    base.alpha_composite(im)
    return base


def fit(im: Image.Image, W: int, H: int, margin: int) -> Image.Image:
    """내용 bbox를 잘라 W×H 안(여백 margin)에 맞춰 가운데 배치."""
    bb = im.getchannel("A").point(lambda v: 255 if v > 4 else 0).getbbox()
    im = im.crop(bb)
    s = min((W - 2 * margin) / im.width, (H - 2 * margin) / im.height, 1.0)
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    canvas.alpha_composite(im, ((W - im.width) // 2, (H - im.height) // 2))
    return canvas


def check(p: Path, maxw: int, maxh: int, exact=None) -> list[str]:
    errs = []
    im = Image.open(p)
    w, h = im.size
    if exact and (w, h) != exact:
        errs.append(f"크기 {w}x{h} != {exact}")
    if w > maxw or h > maxh:
        errs.append(f"크기 초과 {w}x{h}")
    if w % 2 or h % 2:
        errs.append(f"홀수 px {w}x{h}")
    if im.mode != "RGBA":
        errs.append(f"모드 {im.mode}")
    else:
        a = im.getchannel("A")
        if a.getextrema()[0] != 0:
            errs.append("투명 배경 아님")
        bb = a.point(lambda v: 255 if v > 4 else 0).getbbox()
        m = MARGIN if not exact or exact[0] > 100 else 2
        if bb and (bb[0] < m or bb[1] < m or w - bb[2] < m or h - bb[3] < m):
            errs.append(f"여백 부족 bbox={bb}")
    if p.stat().st_size > 1_000_000:
        errs.append("1MB 초과")
    return errs


def main():
    ids = sorted(x.stem for x in RAW.glob("*.png") if x.stem != "main")
    cover = outline(Image.open(RAW / "main.png").convert("RGBA"), BORDER * 2)
    report = {}
    tiles = []
    for i in ids:
        im = Image.open(RAW / f"{i}.png").convert("RGBA")
        bb = im.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
        if bb[0] <= 2 or bb[1] <= 2 or bb[2] >= im.width - 2 or bb[3] >= im.height - 2:
            print("잘림 의심", i, bb)
        im = outline(im, BORDER * 2)
        st = fit(im, 370, 320, MARGIN)
        # LINE 권장: 여백 포함 내용 크기에 맞춰 짝수 px로 트림
        bb = st.getchannel("A").point(lambda v: 255 if v > 4 else 0).getbbox()
        w = min(370, (bb[2] - bb[0]) + 2 * MARGIN); h = min(320, (bb[3] - bb[1]) + 2 * MARGIN)
        w += w % 2; h += h % 2
        w = min(w, 370); h = min(h, 320)
        cx, cy = (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2
        x0 = int(round(cx - w / 2)); y0 = int(round(cy - h / 2))
        x0 = max(0, min(370 - w, x0)); y0 = max(0, min(320 - h, y0))
        st = st.crop((x0, y0, x0 + w, y0 + h))
        st.save(OUT / f"{i}.png", optimize=True)
        report[i] = check(OUT / f"{i}.png", 370, 320)
        tiles.append(st)
        if i == ids[0]:
            main_img = fit(cover, 240, 240, MARGIN)
            main_img.save(OUT / "main.png", optimize=True)
            report["main"] = check(OUT / "main.png", 240, 240, (240, 240))
            tab = fit(cover, 96, 74, 2)
            tab.save(OUT / "tab.png", optimize=True)
            report["tab"] = check(OUT / "tab.png", 96, 74, (96, 74))

    # 접촉 시트 (밝은/어두운 배경 번갈아)
    cols = 6
    rows = (len(tiles) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * 380, rows * 330), (240, 240, 240))
    for k, t in enumerate(tiles):
        r, c = divmod(k, cols)
        bg = (240, 240, 240) if (r + c) % 2 == 0 else (60, 64, 80)
        cell = Image.new("RGBA", (380, 330), bg + (255,))
        cell.alpha_composite(t, ((380 - t.width) // 2, (330 - t.height) // 2))
        sheet.paste(cell.convert("RGB"), (c * 380, r * 330))
    sheet.save(D / f"contact_{SET}.png")
    import zipfile
    with zipfile.ZipFile(D / f"upload_{SET}.zip", "w", zipfile.ZIP_DEFLATED) as z:
        for q in sorted(OUT.glob("*.png")):
            z.write(q, q.name)
    # 채팅 크기 미리보기: LINE 대화창에서 스티커가 보이는 크기(가로 약 150px)로 축소
    cw = 150
    chat = Image.new("RGB", (cols * (cw + 20) + 20, rows * (int(cw * 320 / 370) + 24) + 20), (140, 171, 217))
    for k, t in enumerate(tiles):
        r, c = divmod(k, cols)
        sm = t.copy(); sm.thumbnail((cw, int(cw * 320 / 370)), Image.LANCZOS)
        cell = Image.new("RGBA", (cw, int(cw * 320 / 370)), (140, 171, 217, 255))
        cell.alpha_composite(sm, ((cw - sm.width) // 2, (cell.height - sm.height) // 2))
        chat.paste(cell.convert("RGB"), (20 + c * (cw + 20), 20 + r * (cell.height + 24)))
    chat.save(D / f"chat_{SET}.png")
    bad = {k: v for k, v in report.items() if v}
    (D / f"check_{SET}.json").write_text(json.dumps({"count": len(tiles), "errors": bad}, ensure_ascii=False, indent=1), encoding="utf-8")
    print("count", len(tiles), "errors", bad or "없음")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
