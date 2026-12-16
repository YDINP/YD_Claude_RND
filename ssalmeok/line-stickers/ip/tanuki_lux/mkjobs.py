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
}
json.dump({k:{"prompt":H+v+T,"ref":["ref2.png"]} for k,v in D.items()},open("raw/jobs.json","w"))
