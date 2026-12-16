"""고정 시트 발주서. 화풍·캐릭터 규칙 문장은 poses.py 와 공유."""
import json, pathlib
STYLE = ("Hand-drawn by a Japanese independent illustrator for LINE stickers: dark-brown pencil-brush outline, fairly BOLD and uneven with small natural wobbles, "
 "matte gouache colouring in flat areas that slightly misses the lines, only a hint of dry-brush texture, limited warm palette, very simple, deadpan funny. "
 "NOT vector art, no gloss, no gradients, no 3D, no glow, no sparkles, no shadow on the floor, no paper texture, not perfectly symmetrical. ")
CHAR = ("Character: a very shy small TANUKI (Japanese raccoon dog, clearly NOT a bear) who always wears a crumpled light-brown paper grocery bag over its whole head. "
 "Two small round dark-brown ears with cream inside poke out through torn holes on top of the bag. One moss-green oval leaf is stuck upright on top of the bag between the ears with a small strip of cream masking tape (folklore tanuki use a leaf to shapeshift; this one cannot, so it uses the bag). "
 "Low squat pear-shaped body: the bag-head is almost half of the total height; plain cream oval belly. Very short stubby legs. Greyish-brown body, and all four limbs are near-black dark brown like socks and gloves; paws are simple rounded mittens with no fingers and no paw pads. "
 "One very fat, fluffy, bushy tail, greyish-brown with a big near-black tip, no stripes. The real face is NEVER visible. "
 "The face is only a clumsy black marker doodle on the front of the bag, thin shaky hand-drawn strokes like a child drew it: small dots or short strokes for eyes and a simple wobbly line for the mouth. No nose, no blush, no cat mouth. ")
BG = "Solid pure flat magenta #FF00FF background everywhere, no magenta or pink on the character. No text, no letters, no numbers, no logos. "
if __name__ == "__main__":
    sheet = ("Character model sheet, tidy layout, nothing overlapping or cut off. Keep exactly the design, colours and line of the reference image, and add the taped green leaf. Top row: the same character standing in full figure three times - front view, side view facing left (tail clearly visible behind), back view (back of the plain bag, ears, leaf, big dark-tipped tail). "
     "Bottom row: six heads only (bag with ears and leaf), each with a different marker face: small calm crooked smile; happy closed curved eyes with open mouth; crying with two drawn tear lines; surprised round eyes and round mouth; sleepy flat line eyes; embarrassed squiggly mouth with eyes looking away. ")
    j = {f"leaf{k}": {"prompt": STYLE + CHAR + sheet + BG, "ratio": "1:1", "ref": ["sheet2.png"]} for k in (1, 2)}
    pathlib.Path(__file__).with_name("jobs.json").write_text(json.dumps(j, ensure_ascii=False, indent=1), encoding="utf-8")
