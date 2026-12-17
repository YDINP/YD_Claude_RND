"""명품판 시안 발주서 → raw/jobs.json. 가상 브랜드, 실제 브랜드 이름·로고·무늬 금지"""
import json
H=("One single premium character sticker illustration of the tanuki in the reference image, exactly the same character design: plain flat tan paper bag on the head with NO wrinkles and NO shading, two round dark ears with cream insides poking out of the bag's top corners, cream belly, dark-brown round mitten paws, exactly one fat tail with a dark tip, confident clean dark-brown outline. ONE CHANGE: the leaf taped on top of the bag is now elegant matte GOLD, not green. "
"The face is drawn on the bag in black marker: two small solid dots far apart at slightly different heights and one short crooked line, completely blank. Mood: a deadpan parody of a haute-couture fashion campaign; everything around the character is extremely expensive and elegant, the character is empty-headed. Restrained palette of black, ivory, warm camel and matte gold. Refined, careful, high-end finish with subtle cel shading on the clothes and props. SCENE: ")
T=" ONE character only, large, complete, nothing cut off, clear margin all around. Fully transparent background, also in gaps; no floor, no ground shadow, no glow, no sparkles. No text, no letters, no numbers, no logos, no monograms, no checked or repeated brand patterns."
D={
"a":"walking a fashion runway straight toward the viewer, one leg crossed in front of the other, a long camel wool coat draped over the shoulders like a cape, an ivory silk scarf, face totally blank.",
"b":"sitting in a black velvet armchair with thin gold legs, legs crossed, a pearl necklace around the neck, holding a tiny ivory espresso cup with a gold rim in one paw.",
"c":"wearing white cotton gloves, solemnly lifting a second, completely ordinary EMPTY tan paper bag with both hands out of a big open ivory gift box with a wide black satin ribbon and ivory tissue paper, as if it were a treasure.",
"d":"standing perfectly still on a round ivory marble pedestal inside a tall glass museum display case with thin gold edges, two short gold posts with a black velvet rope in front of the case.",
"e":"holding a very long blank white receipt that runs from its paws down to the ground and curls around its feet; the two marker dots have run down in two long ink streaks like tears. It carries a small glossy black shopping bag with gold rope handles on one arm.",
"f":"in the rain: the body is soaking wet and dripping, but it holds a black umbrella with a gold handle far forward with both arms, sheltering only a second plain tan paper bag that stands on a small ivory velvet cushion. Simple light-blue raindrops.",
"g":"arriving on a short piece of rolled-out black carpet with gold edges, giving a tiny stiff wave with one raised paw, wearing a black silk opera cape with ivory lining.",
"h":"asleep on its back in a small luxurious bed with a tall black velvet headboard and ivory silk sheets pulled up to the bag edge; a black silk sleep mask with gold trim is strapped over the bag, and two small dots for eyes are drawn on the mask. Tail hangs out at the side.",
"i":"holding out a gigantic bouquet of ivory roses wrapped in black paper with a gold ribbon, the bouquet is nearly as large as its body, bag face visible above it.",
"j":"apologising in a flat kneeling bow, both paws on the floor, on a large black velvet cushion with gold tassels, wearing a pearl necklace, tail up behind.",
"k":"standing very straight like a butler, black bow tie and short black waistcoat, a folded ivory cloth over one forearm, the other paw carrying a polished gold tray with absolutely nothing on it.",
"l":"down on one knee, holding up an open black velvet ring box; inside the box, instead of a ring, stands one tiny plain folded tan paper bag.",
"m":"sitting at a small round table with an ivory tablecloth, an ivory napkin tied around the neck, lifting a huge gold dome lid from a huge ivory plate on which lies only one single tiny peanut.",
"n":"shocked: the two marker eyes are now two small empty circles and the mouth is a small solid dot. It holds in both paws a blank ivory price tag which is tied with a gold cord to its own paper bag head.",
"o":"waiting in line: sitting on a tiny folding stool wrapped in a camel cashmere blanket, behind a black velvet rope between two gold posts, holding a steaming ivory cup.",
"p":"wearing white cotton gloves, closely inspecting a second plain empty tan paper bag through a gold magnifying glass, very serious.",
"q":"holding an open long black leather wallet upside down with both paws; only one small grey moth flies out of it, nothing else.",
"r":"posing as an old master portrait: an ornate heavy gold picture frame, and the tanuki leans out of the frame from the waist up with one arm hanging over the lower edge, its tail also sticks out at the side of the frame.",
"s":"at the spa: lying back in an ivory bathrobe on a black lounge chair, two round cucumber slices stuck on the paper bag exactly over the eyes, an ivory towel turban around the leaf, the crooked mouth visible.",
"t":"standing with arms crossed, wearing enormous oversized glossy black sunglasses that sit crooked on the bag, a camel coat over the shoulders.",
"u":"carrying far too many glossy black and ivory shopping bags with gold handles, stacked on both arms and one hanging from an ear, knees bending under the weight.",
"v":"fashion photo shoot: a gold-trimmed electric fan at the lower left blows hard, its very long ivory silk scarf and the coat fly out horizontally, the bag is pushed askew, one paw on the hip.",
"w":"collapsed dramatically on an ivory chaise longue with gold legs, one arm hanging to the floor, back of the other paw on the bag's forehead, pearl necklace slipped sideways.",
"x":"sitting on a shiny gold hotel luggage trolley with two black suitcases, being rolled along, one arm pointing stiffly forward, two small motion lines behind the wheels.",
}
json.dump({k:{"prompt":H+v+T,"ref":["ref2.png"]+(["a.png"] if k>"f" else [])} for k,v in D.items()},open("raw/jobs.json","w"))
