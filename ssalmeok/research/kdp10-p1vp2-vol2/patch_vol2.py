"""1권 사본(content/games/build/cover/layout)을 2권(Vol. 2)으로 바꾼다. 한 번만 실행."""
import re

NEW_CONTENT = '''
QUIZ = {
    1: ["The drink I order without thinking", "My favorite thing to do on a slow Sunday", "The animal I'd be for a day",
        "A smell that takes me back to childhood", "My usual bedtime", "The chore I don't mind doing",
        "My comfort TV show", "The dessert I can't say no to", "My favorite way to get around",
        "The emoji I use the most"],
    2: ["The trip we still talk about", "Something I'm weirdly good at", "The first concert I went to (or wish I had)",
        "My go-to order at our favorite place", "A small thing that ruins my morning", "The teacher I still remember",
        "My dream pet", "The holiday I love most", "What I'd do with a surprise day off", "A meal I could cook blindfolded"],
    3: ["The nickname I secretly like", "The movie that made me cry", "My favorite thing you cook",
        "The place I'd move tomorrow if I could", "A habit I'm trying to break", "My favorite board or card game",
        "The sound that relaxes me", "A job I'd try for one week", "My favorite inside joke of ours", "What I do when I can't sleep"],
    4: ["The compliment I never forget", "A risk I'm glad I took", "The room I'd redecorate first",
        "My idea of a perfect afternoon", "Something I want to learn together", "The fictional world I'd live in",
        "My favorite season to be with you", "The gift I'd love but never ask for", "A tradition from my family I love",
        "What makes me feel proud of us"],
    5: ["The moment I knew I liked you", "The word I'd use for our first year", "The one trip we have to take",
        "What I hope we're still doing in 10 years", "My favorite way you say sorry", "The photo of us I'd frame",
        "The song that is secretly ours", "A goal we should set together", "The thing you do that always calms me",
        "My favorite reason to come home"],
}

MIND_READER = {
    1: [("Fries", "Onion rings"), ("Shower", "Bath"), ("Sneakers", "Sandals"), ("Ice cream", "Cake"),
        ("Morning walk", "Night walk"), ("Puzzle", "Video game"), ("Library", "Arcade"),
        ("Spicy", "Mild"), ("Blanket on", "Blanket off"), ("Picnic", "Barbecue")],
    2: [("Museum", "Theme park"), ("Sing along", "Stay quiet"), ("Big breakfast", "Just coffee"),
        ("Planner app", "Paper list"), ("Comedy", "Mystery"), ("Lake", "Ocean"), ("Bus", "Train"),
        ("Gardening", "Baking"), ("Get the gift early", "Last-minute magic"), ("Phone flat on table", "Phone in pocket")],
    3: [("A week with no music", "a week with no snacks"), ("Only read old books", "only watch new movies"),
        ("Be tiny for a day", "be giant for a day"), ("Winter forever", "summer forever"),
        ("Cook every meal", "clean every dish"), ("Have a tail", "have wings"), ("Live next to the sea", "live on a mountain"),
        ("Always warm feet", "always cold drinks"), ("Know every recipe", "know every road"), ("Join a band", "join a dance troupe")],
    4: [("Retake our first photo", "repeat our first meal"), ("A road trip with no map", "a tour with a guide"),
        ("Own a bakery", "own a bookshop"), ("Stargazing", "city lights"), ("Sleepover party", "quiet night"),
        ("Spend it on experiences", "spend it on things"), ("Learn a language", "learn an instrument"),
        ("Snow day", "beach day"), ("Matching pajamas", "matching mugs"), ("A garden", "a balcony view")],
    5: [("Write each other letters", "record each other videos"), ("Renew vows", "throw an anniversary party"),
        ("A long walk to talk it out", "a nap first"), ("Visit our hometowns", "visit a new country"),
        ("Cook our first-date meal", "book a table"), ("Slow dance in the kitchen", "sing in the car"),
        ("Keep one photo forever", "keep one song forever"), ("Rainy-day fort", "backyard campfire"),
        ("Surprise me", "tell me the plan"), ("Grow old with a dog", "grow old with a cat")],
}

DOODLE = {
    1: ("Snack Monster", "60 seconds each. Draw a monster that is made entirely of your partner's favorite snacks.",
        ["Scariest (0-3)", "Most delicious (0-3)", "Best name (0-2)", "Artistic bravery (0-2)"]),
    2: ("Mirror Draw", "Your partner describes a shape or object without naming it. Draw it in 45 seconds.",
        ["Looks right (0-4)", "Good questions asked (0-3)", "Laugh factor (0-3)"]),
    3: ("Treehouse for Two", "Design the perfect treehouse for the two of you. 90 seconds each.",
        ["Coolest feature (0-4)", "Detail (0-3)", "Would climb up (0-3)"]),
    4: ("One-Line Animal", "Draw any animal with ONE continuous line in 30 seconds. Your partner guesses it.",
        ["Guessed correctly (0-4)", "Style (0-3)", "Funniest (0-3)"]),
    5: ("Our Coat of Arms", "Design a shield that sums up the two of you: a motto, a symbol and a snack. 2 minutes each.",
        ["Best motto (0-3)", "Best symbol (0-3)", "Shield design (0-4)"]),
}

SHOWDOWN = {
    1: ["Things in a bathroom", "Animals that can swim", "Ice cream flavors", "Words that rhyme with 'day'",
        "Things that are round", "Things you say on the phone"],
    2: ["Things you take camping", "Sweet treats", "Things that glow", "Winter clothes", "Kinds of bread",
        "Things that have wheels"],
    3: ["Famous movie villains or heroes (any)", "Things you find at a wedding", "Words that start with 'SN'",
        "Things that are soft", "Ways to say goodbye", "Things that need batteries"],
    4: ["Things in a classroom", "Soups and stews", "Things you do before bed", "Dances", "Words with a double letter",
        "Silly inventions we should build"],
    5: ["Things that make you think of your partner", "Cities we'd love to visit", "Things that bring good luck",
        "Excuses to order dessert", "Cheesy pickup lines (clean!)", "Things to toast to"],
}
'''

p = "content.py"
src = open(p, encoding="utf-8").read()
ns = {}
exec(NEW_CONTENT, ns)
import pprint
for name in ("QUIZ", "MIND_READER", "DOODLE", "SHOWDOWN"):
    a = src.index(f"{name} = {{")
    b = src.index("\n}\n", a) + 3
    src = src[:a] + f"{name} = " + pprint.pformat(ns[name], width=120, sort_dicts=False) + "\n" + src[b:]
src = src.replace('1: "Small boards, quick games. Learn the rules and trash-talk gently."', '1: "Round two begins. Fresh boards, same rivalry. Shake hands, then show no mercy."')
src = src.replace('2: "Bigger boards and the first golden squares. Strategy starts to matter."', '2: "You remember each other\'s tricks now. Change yours."')
src = src.replace('3: "Mid-game. Mazes get loops, the raid boss gets tougher."', '3: "Half-time. Mazes twist back on themselves and the new boss hits harder."')
src = src.replace('4: "Big boards, long games. Plan ahead or get outplayed."', '4: "Long boards and slow burns. Patience beats speed here."')
src = src.replace('5: "The finale. The largest boards and the toughest raid boss in the book."', '5: "Last level. Winner keeps the bragging rights until Volume 3."')
for old, new in (("Loser makes the snacks for the next game night", "Loser picks up the next round of hot drinks"),
                 ("Winner picks tonight's movie or show", "Winner chooses the music for the evening"),
                 ("Loser gives a 5-minute shoulder rub", "Loser gives a 5-minute foot rub"),
                 ("Loser does one chore of the winner's choice", "Loser does the dishes twice"),
                 ("Winner chooses the next takeout", "Winner chooses the weekend breakfast"),
                 ("Loser writes a compliment note for the winner", "Loser leaves a sweet note somewhere unexpected"),
                 ("Winner plans the next date; loser pays (within reason!)", "Winner picks a new place to try; loser drives"),
                 ("Loser makes breakfast this weekend", "Loser packs a picnic"),
                 ("Winner gets the remote for a whole evening", "Winner gets a lazy morning off"),
                 ("Loser gives a 10-minute back rub", "Loser gives a 10-minute head massage"),
                 ("Winner chooses the next weekend outing", "Winner picks the next game night theme"),
                 ("Loser recreates the winner's favorite meal", "Loser learns a new recipe for the winner"),
                 ("Champion's choice: one wish (kind, legal, affordable)", "Champion's choice: one favor (kind, legal, affordable)"),
                 ("Loser plans a surprise date", "Loser plans a whole surprise evening"),
                 ("Champion's photo goes on the fridge for a week", "Champion gets breakfast in bed")):
    assert old in src, old
    src = src.replace(old, new)
open(p, "w", encoding="utf-8", newline="\n").write(src)


def sub(path, old, new, count=1):
    s = open(path, encoding="utf-8").read()
    assert s.count(old) >= 1, (path, old)
    s = s.replace(old, new) if count == 0 else s.replace(old, new, count)
    open(path, "w", encoding="utf-8", newline="\n").write(s)


# 새 판: 씨앗을 통째로 옮긴다
sub("games.py", "GENERATORS[g](lv, lv * 100 + k)", "GENERATORS[g](lv, 7000 + lv * 100 + k)")
sub("layout.py", '{1: "Warm-Up", 2: "Side Quest", 3: "Dungeon Run", 4: "Final Stretch", 5: "Boss Level"}',
    '{1: "Rematch", 2: "Plot Twist", 3: "Half-Time", 4: "Slow Burn", 5: "Grand Finale"}')
sub("build.py", 'SUBTITLE = "A 1v1 Game Book for Couples: 60 Pen-and-Paper Duels, Quizzes and Doodle Battles for Date Night"',
    'SUBTITLE = "Volume 2: 60 New Pen-and-Paper Duels, Quizzes and Doodle Battles for Couples"')
sub("build.py", 'TITLE = "Player 1 vs Player 2"', 'TITLE = "Player 1 vs Player 2 Vol. 2"')
sub("build.py", 'centered(c, p, L.H - 4.2 * inch, "PLAYER 2", "Slab", 54)', 'centered(c, p, L.H - 4.2 * inch, "PLAYER 2", "Slab", 54)\n    centered(c, p, L.H - 4.65 * inch, "VOLUME 2", "Oswald", 20)')
sub("build.py", '"A 1v1 Game Book for Couples", "Andika-B", 17', '"The Rematch: A Game Book for Couples", "Andika-B", 17')
sub("build.py", '"60 Pen-and-Paper Duels, Quizzes and Doodle Battles for Date Night"', '"60 New Pen-and-Paper Duels, Quizzes and Doodle Battles"')
sub("build.py", "of the Player 1 vs Player 2 Season", "of the Player 1 vs Player 2, Volume 2 Season")

# 표지: 색을 와인색으로, VOL. 2 배지와 발렌타인 문구
sub("cover.py", 'NAVY = HexColor("#14142B")', 'NAVY = HexColor("#3A0F2E")')
sub("cover.py", 'NAVY2 = HexColor("#24244A")', 'NAVY2 = HexColor("#571A45")')
for a, b in (('HexColor("#1C1C3A")', 'HexColor("#4A1539")'), ('HexColor("#2C2C55")', 'HexColor("#6B2455")')):
    sub("cover.py", a, b, 0)
sub("cover.py", 't = "A 1v1 GAME BOOK FOR COUPLES"', 't = "VOLUME 2  -  THE REMATCH"')
sub("cover.py", '"60 Pen-and-Paper Duels")', '"60 New Pen-and-Paper Duels")')
sub("cover.py", '"FOR COUPLES WHO GAME (AND THOSE WHO DON\'T)"', '"A GAME BOOK FOR COUPLES"')
sub("cover.py", '"Put down the controllers."', '"You won last time?"')
sub("cover.py", '"The duel is on paper now."', '"Prove it again."')
sub("cover.py", '"Grab two pens and settle it face to face. Player 1 vs Player 2 packs 60 head-to-head "',
    '"Grab two pens and settle it face to face. Volume 2 brings 60 brand-new head-to-head "')
sub("cover.py", '"PLAYER 1 VS PLAYER 2   •   BEN WHITAKER"', '"PLAYER 1 VS PLAYER 2  VOL. 2   •   BEN WHITAKER"')
sub("cover.py", '"12 game types, 4 of them original: Pixel Siege, Loot Draft, Speedrun and the co-op Boss Raid"',
    '"Freshly drawn mazes, sieges, loot rows and raid bosses, none repeated from Volume 1"')
sub("cover.py", '"How Well Do You Know Me? quizzes, Mind Reader picks, 60-Second Showdowns and Doodle Duels"',
    '"All-new How Well Do You Know Me? questions, Mind Reader picks, Showdowns and Doodle Duels"')
print("patched")
