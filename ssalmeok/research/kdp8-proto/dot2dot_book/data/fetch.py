import json, os, sys, time, urllib.request, urllib.parse
B = "https://api.phylopic.org"
BUILD = 564
OUT = "D:/Temp/kdp8/phylo"
LIC = "&filter_license_by=false&filter_license_nc=false&filter_license_sa=false"
def get(path):
    u = B + path + ("&" if "?" in path else "?") + f"build={BUILD}"
    req = urllib.request.Request(u, headers={"User-Agent": "dot2dot-research/1.0", "Accept": "application/vnd.phylopic.v2+json"})
    for k in range(3):
        try:
            return json.load(urllib.request.urlopen(req, timeout=40))
        except Exception as e:
            err = e; time.sleep(2)
    raise err
SUBJ = [l.split("|") for l in open(os.path.join(OUT, "subjects.txt"), encoding="utf-8").read().strip().splitlines()]
res = json.load(open(os.path.join(OUT, "cands.json"), encoding="utf-8")) if os.path.exists(os.path.join(OUT, "cands.json")) else {}
for common, sci in SUBJ:
    if common in res: continue
    try:
        n = get("/nodes?filter_name=" + urllib.parse.quote(sci.lower()) + "&embed_items=true&page=0")
        items = n.get("_embedded", {}).get("items", [])
        if not items: res[common] = {"sci": sci, "err": "no node"}; print(common, "no node"); continue
        node = items[0]["_links"]["self"]["href"].split("/")[2].split("?")[0]
        im = get(f"/images?filter_clade={node}{LIC}&embed_items=true&page=0")
        imgs = []
        for it in im.get("_embedded", {}).get("items", [])[:8]:
            L = it["_links"]
            r = sorted(L["rasterFiles"], key=lambda f: -int(f["sizes"].split("x")[0]))[0]
            imgs.append(dict(uuid=L["self"]["href"].split("/")[2].split("?")[0], title=L["self"].get("title"),
                             license=L["license"]["href"], contributor=L.get("contributor", {}).get("title"),
                             raster=r["href"], size=r["sizes"]))
        res[common] = {"sci": sci, "node": node, "imgs": imgs}
        print(common, len(imgs))
    except Exception as e:
        res[common] = {"sci": sci, "err": str(e)[:100]}; print(common, "ERR", e)
    json.dump(res, open(os.path.join(OUT, "cands.json"), "w", encoding="utf-8"), indent=1)
    time.sleep(0.5)
