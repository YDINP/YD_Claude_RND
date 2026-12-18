import csv, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from items import ITEMS
OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
with open(f"{OUT}/miricanvas_meta.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.writer(f); w.writerow(["파일", "유형", "제목", "태그(쉼표)", "AI생성 체크", "Adobe 이력/메모"])
    for it in ITEMS:
        if "mc" not in it["use"]: continue
        tags = it["ko_tags"].split(",") + ["심리스", "AI생성"]
        seen = []; [seen.append(t) for t in tags if t not in seen]
        w.writerow([f"miricanvas/{it['id']}.jpg", "배경(JPG 4000x4000, 300dpi 표기)", it["ko"], ",".join(seen), "체크(AI 생성)", it["adobe"]])
with open(f"{OUT}/vecteezy_meta.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.writer(f); w.writerow(["file", "title", "keywords", "ai_generated", "preview_jpg", "note"])
    for it in ITEMS:
        if "vz" not in it["use"]: continue
        kw = ["AI generated"] + [k.strip() for k in it["en_kw"].split(",")] + ["seamless pattern", "vector", "background", "repeat", "texture", "wallpaper", "pattern"]
        seen = []; [seen.append(k) for k in kw if k.lower() not in [s.lower() for s in seen]]
        seen = seen[:30]
        assert it["en"].startswith("AI generated") and len(set(x["en"] for x in ITEMS)) == len(ITEMS)
        w.writerow([f"vecteezy/{it['id']}.eps", it["en"], ", ".join(seen), "yes", f"vecteezy/{it['id']}_preview.jpg", it["adobe"]])
print("ok")
