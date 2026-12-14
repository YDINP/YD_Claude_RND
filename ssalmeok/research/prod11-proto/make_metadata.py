"""Adobe Stock metadata CSV (Filename, Title, Keywords, Category, Releases). Category 8 = Graphic Resources."""
import csv, json, os

HERE = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(HERE, "batch")
COMMON = ["seamless", "pattern", "vector", "repeat", "background", "texture", "wallpaper", "fabric", "textile", "print",
          "wrapping paper", "surface design", "tile", "decorative", "ornament", "design", "graphic", "endless", "backdrop", "illustration"]
MOTIF = {
    "shippo": ("Seamless shippo pattern of overlapping circles", "Japanese traditional seven treasures geometric vector background",
               ["shippo", "seven treasures", "overlapping circles", "circle", "japanese", "traditional", "geometric", "asian", "oriental", "kimono", "lattice", "elegant", "classic", "chilbo", "korean"]),
    "seigaiha": ("Seamless seigaiha wave pattern", "Japanese traditional ocean wave scales vector background",
                 ["seigaiha", "wave", "waves", "ocean", "sea", "water", "scales", "japanese", "traditional", "asian", "oriental", "arc", "concentric", "kimono", "fish scale"]),
    "terrazzo": ("Seamless terrazzo pattern", "Speckled stone chips floor texture vector background",
                 ["terrazzo", "stone", "chips", "speckled", "confetti", "marble", "floor", "mosaic", "granite", "abstract", "modern", "interior", "scattered", "trendy", "venetian"]),
    "asanoha": ("Seamless asanoha hemp leaf pattern", "Japanese traditional star geometric line vector background",
                ["asanoha", "hemp leaf", "star", "japanese", "traditional", "geometric", "line", "triangle", "asian", "oriental", "kimono", "sashiko", "lattice", "elegant", "kumiko"]),
    "kikko": ("Seamless kikko hexagon pattern", "Japanese traditional tortoise shell honeycomb vector background",
              ["kikko", "hexagon", "tortoise shell", "honeycomb", "hexagonal", "japanese", "traditional", "geometric", "asian", "oriental", "kimono", "turtle", "grid", "polygon", "nested"]),
    "uroko": ("Seamless uroko triangle pattern", "Japanese traditional fish scale geometric vector background",
              ["uroko", "triangle", "triangles", "fish scale", "japanese", "traditional", "geometric", "asian", "oriental", "kimono", "zigzag", "simple", "minimal", "dragon scale", "bold"]),
    "bojagi": ("Seamless bojagi patchwork pattern", "Korean traditional wrapping cloth color blocks vector background",
               ["bojagi", "patchwork", "korean", "traditional", "quilt", "color block", "rectangles", "squares", "stitching", "asian", "oriental", "hanbok", "colorful", "modern", "mondrian"]),
    "decofan": ("Seamless art deco fan pattern", "Retro scallop sunburst geometric vector background",
                ["art deco", "fan", "scallop", "sunburst", "retro", "vintage", "1920s", "gatsby", "geometric", "luxury", "elegant", "rays", "shell", "glamour", "gold"]),
    "midcentury": ("Seamless mid century modern pattern", "Retro atomic starburst and boomerang vector background",
                   ["mid century modern", "atomic", "starburst", "boomerang", "retro", "1950s", "1960s", "vintage", "space age", "sparkle", "dots", "kitsch", "scattered", "playful", "abstract"]),
    "yagasuri": ("Seamless yagasuri arrow feather pattern", "Japanese traditional chevron stripe vector background",
                 ["yagasuri", "arrow feather", "arrow", "chevron", "stripes", "japanese", "traditional", "geometric", "asian", "oriental", "kimono", "herringbone", "zigzag", "bold", "simple"]),
}
COLORWORDS = {"navy": ["navy", "dark blue"], "gold": ["gold", "golden"], "blue": ["blue"], "red": ["red"], "teal": ["teal"],
              "green": ["green"], "cream": ["cream", "beige"], "orange": ["orange"], "copper": ["copper"], "mustard": ["mustard", "yellow"],
              "khaki": ["khaki"], "terracotta": ["terracotta"], "pastel": ["pastel", "soft colors"], "charcoal": ["charcoal", "black"],
              "blush": ["blush", "pink"], "purple": ["purple"], "plum": ["plum"], "peach": ["peach"], "mint": ["mint"], "beige": ["beige", "neutral"],
              "jewel": ["jewel tones"], "multicolor": ["multicolor"], "pale": ["light blue"], "dark": ["dark"]}


def meta(m):
    head, tail, kws = MOTIF[m["motif"]]; variant = m["variant"]
    words = variant.split()
    tone = variant if " on " in variant or len(words) != 2 else " and ".join(words)
    title = f"{head} in {tone} tones. {tail}"
    colors = [w for word in variant.replace(" on ", " ").split() for w in COLORWORDS.get(word, [])]
    seen, out = set(), []
    for k in kws[:10] + colors + COMMON + kws[10:]:
        if k not in seen: seen.add(k); out.append(k)
    assert 25 <= len(out) <= 49, (m["file"], len(out))
    assert len(title) <= 200 and "AI" not in title.split()
    return title, out


def main():
    man = json.load(open(os.path.join(B, "manifest.json")))
    for batch in (1, 2):
        rows = [m for m in man if m["batch"] == batch]
        with open(os.path.join(B, f"adobe_batch{batch}.csv"), "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f); w.writerow(["Filename", "Title", "Keywords", "Category", "Releases"])
            for m in rows:
                t, k = meta(m); m["title"], m["keywords"] = t, k
                w.writerow([m["file"], t, ", ".join(k), 8, ""])
                print(m["file"], len(k), "|", t)
    json.dump(man, open(os.path.join(B, "manifest.json"), "w"), indent=1)


if __name__ == "__main__":
    main()
