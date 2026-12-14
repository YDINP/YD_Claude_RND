"""verify.json → 기준 판정표 + 비교 그림(원본 외곽 vs 풀린 그림).

Usage: python analyze.py <verify.json> <puzzles.json> <traced.json> <out_dir> [names...]
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

CRIT = dict(wrong=0, ambiguous=2, iou_orig=0.85, chamfer=1.5, iou_solved=0.95, gap=3.0)


def judge(r):
    why = []
    if len(r["pdf_wrong"]) > CRIT["wrong"]:
        why.append(f"인쇄 오대응 {len(r['pdf_wrong'])}")
    if len(r["pdf_ambiguous"]) > CRIT["ambiguous"]:
        why.append(f"인쇄 모호 {len(r['pdf_ambiguous'])}")
    if len([v for v in r["wrong"] if v not in r["ocr_misread"]]) > CRIT["wrong"]:
        why.append(f"OCR 오대응 {len(r['wrong'])}")
    if len(r["ambiguous"]) > CRIT["ambiguous"]:
        why.append(f"모호 {len(r['ambiguous'])}")
    if r["iou_intended_vs_original"] < CRIT["iou_orig"]:
        why.append(f"원본 IoU {r['iou_intended_vs_original']}")
    if r["chamfer_intended_vs_original"] > CRIT["chamfer"]:
        why.append(f"Chamfer {r['chamfer_intended_vs_original']}%")
    if r["iou_corrected_vs_intended"] < CRIT["iou_solved"]:
        why.append(f"풀이 IoU {r['iou_corrected_vs_intended']}")
    if r["label_min_gap"] < CRIT["gap"] or r["label_overlaps"]:
        why.append(f"번호 간격 {r['label_min_gap']}")
    return why


def draw(r, P, T, path):
    W, H = 420, 470
    im = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(im)
    outline = T[P["key"]]["pick"]["outline"]
    dots = r.get("solved") or P["dots"]
    allp = outline + dots
    xs = [p[0] for p in allp]
    ys = [p[1] for p in allp]
    s = min((W - 30) / (max(xs) - min(xs)), (H - 80) / (max(ys) - min(ys)))

    def tr(p):
        return (15 + (p[0] - min(xs)) * s, 55 + (max(ys) - p[1]) * s)
    d.polygon([tr(p) for p in outline], fill=(215, 225, 235))
    d.line([tr(p) for p in dots + dots[:1]], fill=(200, 30, 40), width=3)
    f = ImageFont.truetype("D:/Temp/kdp8/fonts/Andika-Bold.ttf", 17)
    d.text((10, 6), f"#{r['k']} {r['name']}  IoU {r['iou_solved_vs_original']}  Chamfer {r['chamfer_solved_vs_original']}%",
           fill="black", font=f)
    d.text((10, 28), "gray = original picture, red = connected in OCR order", fill=(90, 90, 90),
           font=ImageFont.truetype("D:/Temp/kdp8/fonts/Andika-Regular.ttf", 14))
    im.save(path)


def main():
    V = json.load(open(sys.argv[1], encoding="utf-8"))
    P = {p["k"]: p for p in json.load(open(sys.argv[2], encoding="utf-8"))}
    T = json.load(open(sys.argv[3], encoding="utf-8"))
    la = os.path.join(os.path.dirname(sys.argv[3]), "traced_lineart.json")
    if os.path.exists(la):
        T.update(json.load(open(la, encoding="utf-8")))
    out = sys.argv[4]
    os.makedirs(out, exist_ok=True)
    rej = {}
    for r in V:
        w = judge(r)
        if w:
            rej[r["name"]] = w
    print("fail", len(rej), json.dumps(rej, ensure_ascii=False))
    import statistics as st
    keys = ["iou_intended_vs_original", "chamfer_intended_vs_original", "iou_solved_vs_original",
            "chamfer_solved_vs_original", "label_min_gap", "label_dot_max"]
    summ = {k: dict(min=min(r[k] for r in V), median=st.median(r[k] for r in V), max=max(r[k] for r in V)) for k in keys}
    summ["ocr_read_rate"] = round(sum(r["ocr_read"] for r in V) / sum(r["dots"] for r in V), 4)
    summ["wrong_total"] = sum(len(r["wrong"]) for r in V)
    summ["ocr_misread_total"] = sum(len(r["ocr_misread"]) for r in V)
    summ["pdf_wrong_total"] = sum(len(r["pdf_wrong"]) for r in V)
    summ["pdf_ambiguous_total"] = sum(len(r["pdf_ambiguous"]) for r in V)
    summ["iou_solved_vs_intended_raw"] = dict(min=min(r["iou_solved_vs_intended"] for r in V),
                                              median=st.median(r["iou_solved_vs_intended"] for r in V))
    summ["iou_corrected_vs_intended"] = dict(min=min(r["iou_corrected_vs_intended"] for r in V),
                                             median=st.median(r["iou_corrected_vs_intended"] for r in V))
    summ["ambiguous_total"] = sum(len(r["ambiguous"]) for r in V)
    summ["dots_detected_rate"] = round(sum(r["dots_detected"] for r in V) / sum(r["dots"] for r in V), 4)
    summ["extra_blobs_total"] = sum(r["extra_blobs"] for r in V)
    print(json.dumps(summ, ensure_ascii=False, indent=1))
    names = sys.argv[5:]
    tiles = []
    for r in V:
        if r["name"] in names:
            fn = os.path.join(out, f"cmp_{r['k']:02d}.png")
            draw(r, P[r["k"]], T, fn)
            tiles.append(Image.open(fn))
    if tiles:
        cols = 4
        sheet = Image.new("RGB", (420 * cols, 470 * ((len(tiles) + cols - 1) // cols)), "white")
        for i, t in enumerate(tiles):
            sheet.paste(t, ((i % cols) * 420, (i // cols) * 470))
        sheet.save(os.path.join(out, "verify_compare.png"))
    json.dump(dict(criteria=CRIT, summary=summ, rejects=rej), open(os.path.join(out, "verify_summary.json"), "w",
                                                                   encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
