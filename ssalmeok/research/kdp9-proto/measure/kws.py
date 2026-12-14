# (market, keyword, group)
KW = [
 # B seasonal (US)
 ('com','valentines word search large print','B'),
 ('com','valentines day activity book for adults','B'),
 ('com','valentines coloring book for adults','B'),
 ('com','easter word search large print','B'),
 ('com','easter activity book for seniors','B'),
 ('com','st patricks day activity book for adults','B'),
 ('com','spring word search large print','B'),
 ('com','2027 planner large print','B'),
 ('com','tax organizer log book','B'),
 ('com','weight loss journal for women','B'),
 ('com','lent devotional journal 2027','B'),
 ('com','new year goal planner workbook','B'),
 # C other markets
 ('de','rätselbuch für senioren großdruck','C'),
 ('de','sudoku großdruck senioren','C'),
 ('de','wortsuchrätsel großdruck','C'),
 ('de','punkt zu punkt für erwachsene','C'),
 ('de','gedächtnistraining für senioren','C'),
 ('co.uk','large print word search','C'),
 ('co.uk','dot to dot for adults large print','C'),
 ('fr','mots mêlés gros caractères','C'),
 ('fr','sudoku gros caractères','C'),
 ('fr','point à relier adulte','C'),
 ('co.jp','点つなぎ 大人','C'),
 ('co.jp','ナンプレ 大きい文字','C'),
 ('co.jp','脳トレ ドリル 高齢者','C'),
 ('es','sopa de letras letra grande','C'),
 ('it','unisci i puntini adulti','C'),
 # D formats / practical nonfiction
 ('com','iphone for seniors','D'),
 ('com','chatgpt for seniors','D'),
 ('com','dot to dot for adults kindle scribe','D'),
 # A themes from HNR
 ('com','seek and find for seniors large print','A'),
 ('com','murder mystery word search','A'),
 ('com','murder mystery puzzle book for adults','A'),
 ('com','ink tracing book for adults','A'),
 ('com','nostalgia trivia book for seniors','A'),
 ('com','memory activity book for seniors','A'),
 # own books
 ('com','Clear Print Puzzles','O'),
 ('com','Ben Whitaker large print','O'),
]
LANG={'com':'en_US','co.uk':'en_GB','de':'de_DE','fr':'fr_FR','co.jp':'ja_JP','es':'es_ES','it':'it_IT'}
def surl(m,k,kindle=False):
    from urllib.parse import quote_plus
    cat='digital-text' if kindle else 'stripbooks'
    return f'https://www.amazon.{m}/s?k={quote_plus(k)}&i={cat}&language={LANG[m]}'
