"""2차: 밑그림(v1·v2)의 포즈는 두고 선 굵기·색을 style.png(=05번)에 맞춘다. → raw/jobs2.json"""
import json, pathlib
R = pathlib.Path(__file__).parent / "raw"
LOOK = ("Match the style of the LAST reference image exactly: the same thick rough dark-brown outline, the same warm tan paper-bag colour, the same warm greyish-brown fur, cream belly, dark-brown mitten paws without fingers or toe lines, moss-green leaf taped with cream masking tape, fat tail with one dark tip and no stripes. Flat matte colours, few folds. ")
KEEP = "Redraw the FIRST reference image as one LINE sticker: keep its pose, composition, bag and marker face, but draw it in the style of the last reference image. "
E = {  # 이름: (밑그림, 고칠 점)
"01": ("v1", ""), "05": ("v1", ""), "15": ("v1", ""), "23": ("v1", ""),
"03": ("v1", "Change the marker face to sleeping: two closed curved lines as eyes and a tiny round open mouth. Both arms under the blanket."),
"06": ("v2", ""), "10": ("v2", ""),
"07": ("v1", "The bag stays wet, dark brown and sagging, but with fewer folds; ink of the face runs down; drops are simple and light blue."),
"09": ("v1", "Arms a little shorter and thicker, paws just meeting above the leaf; fur colour even, not reddish."),
"11": ("v2", "The big bag is tan like the bag in the last reference. Smooth fat tail. Only the bottom, two hind legs and tail are visible, no head, no face, no leaf."),
"13": ("v1", "Draw the steam as two simple short wavy dark-brown lines."),
"17": ("v1", "Simple flat blue scarf with only a few lines, no detailed knitting. A clear heap of white snow on the bag."),
"18": ("v1", "Replace the table by a small low cream wooden box that is completely visible, with its left and right ends inside the picture and clear margin below."),
"20": ("v1", "The X is drawn with thick marker strokes; eyes of the crossed-out face clearer; the tiny new face in the corner bigger."),
"21": ("v2", "Bag colour tan like the last reference. Only bag, ear tips, taped leaf and tail visible, no body, no legs. Bag completely blank, no face."),
"22": ("v1", "IMPORTANT: erase the marker face completely. The front of the bag is blank paper: no eyes, no mouth."),
"02": ("v1", "Change the mouth to a small crooked nervous smile line (not a cat mouth). The door is a plain cream door panel."),
"04": ("v1", "Change the mouth to a simple small open smile (not a cat mouth). The tail it hugs is its own, coming from behind."),
"08": ("v1", ""), "12": ("v1", "Confetti pieces keep clear distance from each other."), "14": ("v1", "The other paw is a fist at the chest."),
"16": ("v1", "Change the mouth to a tiny wavy line (not a cat mouth). Kotatsu quilt plain brick red with only a few checks."), "19": ("v1", ""),
"24": ("v1", "Paws are round mittens without fingers, legs short. Keep the flying leaf with its tape."),
}
TAIL = " Exactly one character, nothing cut off, clear margin on all sides, no floor shadow, no gloss, no gradients. Fully transparent background, no glow around the character. No text, no letters."
jobs = {k: {"prompt": KEEP + x + " " + LOOK + TAIL, "ref": [f"{v}/{k}.png", "style.png"]} for k, (v, x) in E.items()}
(R / "jobs2.json").write_text(json.dumps(jobs, ensure_ascii=False, indent=1), encoding="utf-8")
# 3차: 남은 흠만 고친다 → raw/jobs3.json
F = {
"01": ("v3", "Keep everything, but draw the marker face (flat line eye, half-open eye, wobbly mouth) with lines three times thicker, dark brown like the other outlines."),
"06": ("v2", "Keep the two ROUND dark-brown ears with cream inside standing on top of the bag, exactly as they are. Below them on the front of the bag is the marker face: two small sad short-line eyes, from each eye one thin wavy drawn tear line runs down, and a small sad mouth."),
"07": ("v3", "Keep the pose and the running-ink face. The whole bag is soaked: evenly darker wet brown, clearly darker than in the last reference, sagging. Water drops: only five, bigger, flat light blue with dark outline, no shine, no gloss."),
"11": ("v2", "The big bag lies on its side and its wide OPEN mouth on the right is clearly visible with a dark-brown inside and zigzag edge; the animal is crawling INTO this opening: its round bottom, two short kneeling hind legs and smooth fat tail are in front of the opening. Bag tan like the last reference, not orange. No head, no face, no ears, no leaf."),
"12": ("v3", "The small paper bag in the paw is clearly an open little paper bag with its open zigzag mouth pointing to the upper right, and the confetti pieces fly out of this opening."),
"18": ("v3", "Replace the cream box by a small low round Japanese tea table of plain brown wood with two short legs visible; the animal sits behind it, both paws on the table top, peeking up timidly."),
"21": ("v3", "Keep everything, but the ears are solid dark brown with cream inside and the tail warm greyish brown with dark-brown tip, exactly the colours of the last reference."),
}
jobs = {k: {"prompt": KEEP + x + " " + LOOK + TAIL, "ref": [f"{v}/{k}.png", "style.png"]} for k, (v, x) in F.items()}
(R / "jobs3.json").write_text(json.dumps(jobs, ensure_ascii=False, indent=1), encoding="utf-8")
# 4차 → raw/jobs4.json
G = {
"07": ("v3/07b", "Keep everything exactly, only make the wet bag a MEDIUM brown (halfway between dry tan and the present dark brown) and the running ink face much bolder, near-black, thick strokes, so that the face reads clearly at small size."),
"11": ("v3/11b", "Keep everything exactly, only change the tail and the bottom: smooth clean outline without fur spikes, tail very fat and round like in the last reference, dark tip."),
}
jobs = {k: {"prompt": KEEP + x + " " + LOOK + TAIL, "ref": [f"{v}.png", "style.png"]} for k, (v, x) in G.items()}
(R / "jobs4.json").write_text(json.dumps(jobs, ensure_ascii=False, indent=1), encoding="utf-8")
