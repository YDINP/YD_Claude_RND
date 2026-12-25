"""Build the interior PDF for 'Player 1 vs Player 2'.

Usage: uv run --with reportlab --with pymupdf --with shapely python build.py
Writes out/interior.pdf and out/pages/pNNN.png (previews).
"""
import os

from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas

import content as K
import games as G
import layout as L
from layout import G1, G2, G3, G4, INK, Page, para, sw

OUT = os.path.join(L.HERE, "out")
TITLE = "Player 1 vs Player 2 Vol. 2"
SUBTITLE = "The Rematch: 60 More Pen-and-Paper Duels, Quizzes and Doodle Battles for Couples"
AUTHOR = "Ben Whitaker"
YEAR = 2026


class Book:
    def __init__(self, path):
        self.c = canvas.Canvas(path, pagesize=letter, initialFontName="Andika", initialFontSize=10)
        self.c.setTitle(TITLE)
        self.c.setAuthor(AUTHOR)
        self.n = 0
        self.toc = []

    def page(self):
        self.n += 1
        return Page(self.c, self.n)

    def end(self, p, folio=True):
        if folio:
            L.folio(p)
        self.c.showPage()


def centered(c, p, y, text, font, size):
    c.setFont(font, size)
    c.drawCentredString((p.x0 + p.x1) / 2, y, text)


def title_page(b):
    p = b.page()
    c = b.c
    c.setFillColor(INK)
    centered(c, p, L.H - 2.6 * inch, "PLAYER 1", "Slab", 54)
    centered(c, p, L.H - 3.35 * inch, "VS", "Oswald", 34)
    centered(c, p, L.H - 4.2 * inch, "PLAYER 2", "Slab", 54)
    centered(c, p, L.H - 4.65 * inch, "VOLUME 2", "Oswald", 20)
    centered(c, p, L.H - 5.0 * inch, "The Rematch", "Andika-B", 20)
    centered(c, p, L.H - 5.4 * inch, "60 More Pen-and-Paper Duels, Quizzes and Doodle Battles for Couples", "Andika", 13)
    centered(c, p, L.H - 5.75 * inch, "Versus and co-op. Two pens, no prep, no screens.", "Andika", 12)
    centered(c, p, 2.0 * inch, AUTHOR, "Andika-B", 14)
    b.end(p, folio=False)


def copyright_page(b):
    p = b.page()
    c = b.c
    y = 3.2 * inch
    for t in [f"{TITLE}: {SUBTITLE}", f"Copyright © {YEAR} {AUTHOR}. All rights reserved.",
              "No part of this book may be reproduced in any form without written permission from the author, "
              "except that the buyer may photocopy game pages for their own household play.",
              "All games, quizzes and illustrations in this book are original to this edition or are traditional "
              "pencil-and-paper games in the public domain, re-written with new rules text and new boards. "
              "No video game, board game or brand is endorsed by or affiliated with this book.",
              "Published independently. First edition."]:
        y = para(c, p.x0, y, t, size=9.5, width=p.w, color=G1) - 6
    b.end(p, folio=False)


def gift_page(b):
    p = b.page()
    c = b.c
    centered(c, p, L.H - 1.9 * inch, "THIS BOOK BELONGS TO", "Oswald", 22)
    for k, lab in enumerate(["PLAYER 1", "PLAYER 2"]):
        y = L.H - 3.0 * inch - k * 1.1 * inch
        c.setFont("Oswald", 16)
        c.drawString(p.x0 + 0.6 * inch, y, lab)
        c.setLineWidth(1)
        c.line(p.x0 + 1.9 * inch, y - 2, p.x1 - 0.6 * inch, y - 2)
    y = L.H - 5.2 * inch
    c.setFont("Andika-B", 12)
    c.drawString(p.x0 + 0.6 * inch, y, "To: _______________________   From: _______________________")
    c.drawString(p.x0 + 0.6 * inch, y - 0.42 * inch, "Occasion: ____________________   Date: ____ / ____ / ________")
    c.drawString(p.x0 + 0.6 * inch, y - 0.84 * inch, "Pre-game prediction - who will be Champion?  P1  /  P2")
    c.setDash(5, 4)
    c.setStrokeColor(G1)
    c.rect(p.x0 + 0.6 * inch, 1.2 * inch, p.w - 1.2 * inch, 2.3 * inch)
    c.setDash()
    c.setFillColor(G1)
    centered(c, p, 2.45 * inch, "a photo or a doodle of the two of you", "Andika", 11)
    b.end(p, folio=False)


def how_to_page(b):
    p = b.page()
    c = b.c
    c.setFillColor(INK)
    c.setFont("Slab", 26)
    c.drawString(p.x0, p.top - 0.35 * inch, "How to Play This Book")
    y = p.top - 0.8 * inch
    for k, t in enumerate(K.HOW_TO):
        c.setFont("Oswald", 14)
        c.drawString(p.x0, y, f"{k + 1}")
        y = para(c, p.x0 + 0.3 * inch, y, t, size=12, width=p.w - 0.3 * inch, lead=1.4) - 8
    y -= 0.1 * inch
    c.setFont("Oswald", 15)
    c.drawString(p.x0, y, "WHAT YOU NEED")
    y = para(c, p.x0, y - 0.28 * inch, "Two pens or pencils (two colors help), this book, and 5 to 20 minutes per game. "
             "You also need a timer (a phone is fine) for the 60-Second Showdowns and Doodle Duels, and a folder "
             "or a spare book to use as a wall in Pixel Fleet.", size=12, width=p.w) - 10
    c.setFont("Oswald", 15)
    c.drawString(p.x0, y, "GAME TYPES")
    y -= 0.3 * inch
    col = p.w / 2
    items = [(L.GAME_TITLES[g], "original" if g in L.ORIGINAL else "classic") for g in G.GAME_ORDER]
    for k, (t, kind) in enumerate(items):
        x = p.x0 + (k % 2) * col
        yy = y - (k // 2) * 0.26 * inch
        c.setFont("Andika-B", 11)
        c.drawString(x, yy, t)
        c.setFont("Andika", 10)
        c.setFillColor(G1)
        c.drawString(x + sw(t, "Andika-B", 11) + 6, yy, f"({kind}{', co-op' if t == 'Boss Raid' else ''})")
        c.setFillColor(INK)
    b.end(p)


def contents_page(b, plan):
    p = b.page()
    c = b.c
    c.setFont("Slab", 26)
    c.drawString(p.x0, p.top - 0.35 * inch, "Contents")
    y = p.top - 0.85 * inch
    ROUNDS = ["How Well Do You Know Me?", "Mind Reader", "60-Second Showdown", "Doodle Duel"]
    for label, pg in plan:
        lvl = label.startswith("LEVEL")
        c.setFillColor(INK)
        c.setFont("Oswald" if lvl else "Andika", 13 if lvl else 11)
        c.drawString(p.x0, y, label)
        c.drawRightString(p.x1, y, str(pg))
        y -= 0.2 * inch
        if lvl:
            names = [L.GAME_TITLES[g] for g in G.GAME_ORDER] + ROUNDS
            cw = p.w / 3
            c.setFont("Andika", 9.5)
            for k, t in enumerate(names):
                col, row = divmod(k, 6)
                c.drawString(p.x0 + col * cw, y - row * 0.17 * inch, t)
                c.drawRightString(p.x0 + (col + 1) * cw - 0.25 * inch, y - row * 0.17 * inch, str(pg + 1 + k))
            y -= 6 * 0.17 * inch + 0.17 * inch
    b.end(p)


def scoreboard_pages(b):
    rows_per = 27
    lines = []
    for lv in range(1, 6):
        for g in G.GAME_ORDER:
            lines.append((lv, L.GAME_TITLES[g]))
        lines += [(lv, "How Well Do You Know Me?"), (lv, "Mind Reader"), (lv, "60-Second Showdown"), (lv, "Doodle Duel")]
    for part in range(0, len(lines), rows_per):
        p = b.page()
        c = b.c
        c.setFont("Slab", 22)
        c.drawString(p.x0, p.top - 0.3 * inch, "Season Scoreboard" + (" (continued)" if part else ""))
        c.setFont("Andika", 10)
        c.setFillColor(G1)
        c.drawString(p.x0, p.top - 0.55 * inch, "Win = 3 points, draw = 1 each. Boss Raid team win = 2 points each.")
        c.setFillColor(INK)
        xs = [p.x0, p.x0 + 0.5 * inch, p.x0 + 3.3 * inch, p.x0 + 4.4 * inch, p.x0 + 5.1 * inch, p.x0 + 5.8 * inch]
        y = p.top - 0.85 * inch
        c.setFont("Andika-B", 10)
        for x, t in zip(xs, ["Level", "Game", "Date", "P1 pts", "P2 pts", "Notes"]):
            c.drawString(x + 3, y, t)
        y -= 0.08 * inch
        rh = (y - p.bottom - 0.55 * inch) / rows_per
        for k, (lv, t) in enumerate(lines[part:part + rows_per]):
            yy = y - (k + 1) * rh
            if k % 2 == 0:
                c.setFillColor(G4)
                c.rect(p.x0, yy, p.w, rh, stroke=0, fill=1)
                c.setFillColor(INK)
            c.setFont("Andika", 9.5)
            c.drawString(xs[0] + 6, yy + rh * 0.3, str(lv))
            c.drawString(xs[1] + 3, yy + rh * 0.3, t)
        c.setLineWidth(0.6)
        c.rect(p.x0, y - rows_per * rh, p.w, rows_per * rh)
        for x in xs[1:]:
            c.line(x, y, x, y - rows_per * rh)
        c.setFont("Andika-B", 11)
        c.drawString(p.x0, p.bottom + 0.15 * inch, "Page total:   P1 ________     P2 ________")
        if part + rows_per >= len(lines):
            c.drawRightString(p.x1, p.bottom + 0.15 * inch, "SEASON TOTAL:   P1 ________     P2 ________")
        b.end(p)


def level_opener(b, lv):
    p = b.page()
    c = b.c
    c.setFillColor(INK)
    c.roundRect(p.x0, p.top - 2.1 * inch, p.w, 2.1 * inch, 14, stroke=0, fill=1)
    c.setFillColor(L.white)
    c.setFont("Oswald", 26)
    c.drawCentredString((p.x0 + p.x1) / 2, p.top - 0.75 * inch, f"LEVEL {lv}")
    c.setFont("Slab", 40)
    c.drawCentredString((p.x0 + p.x1) / 2, p.top - 1.55 * inch, L.LEVEL_NAMES[lv].upper())
    c.setFillColor(INK)
    y = para(c, p.x0, p.top - 2.55 * inch, K.LEVEL_INTRO[lv], size=13, width=p.w)
    y -= 0.15 * inch
    c.setFont("Oswald", 15)
    c.drawString(p.x0, y, "LEVEL REWARDS - the level winner picks one")
    y -= 0.3 * inch
    for t in K.LEVEL_REWARDS[lv]:
        c.rect(p.x0, y - 2, 11, 11)
        c.setFont("Andika", 12)
        c.drawString(p.x0 + 20, y, t)
        y -= 0.32 * inch
    c.setFont("Andika", 12)
    c.drawString(p.x0 + 20, y, "Our own reward: ______________________________________")
    y -= 0.6 * inch
    c.setFont("Oswald", 15)
    c.drawString(p.x0, y, "LEVEL RESULT")
    y -= 0.4 * inch
    c.setFont("Andika-B", 13)
    c.drawString(p.x0, y, "P1 points this level: ______        P2 points this level: ______")
    y -= 0.45 * inch
    c.drawString(p.x0, y, "Level winner: __________________    Reward claimed: _________________")
    b.end(p)


def game_page(b, lv, idx, g, d):
    p = b.page()
    c = b.c
    title = "Gravity Five" if g == "gravity" and d["k"] == 5 else None
    y = L.game_header(p, lv, idx, g, title)
    first, second = ("P1", "P2") if lv % 2 else ("P2", "P1")
    bonus = {1: "1 point", 2: "2 points", 3: "3 points"}.get(d.get("bonus"), "")
    extra = []
    if g == "gravity":
        extra = [f"This board: {d['cols']} columns x {d['rows']} rows. Line up {d['k']} to win."]
    if g == "fleet":
        extra = [f"Your fleet: ships of length {', '.join(map(str, d['ships']))}. "
                 "NEW: black squares are islands. No ship can lie on them, so never fire at them."]
    if g == "hex":
        extra = []
    rules = K.RULES[g] + extra
    y = L.rules_box(p, y, [r.replace("{F}", first).replace("{S}", second).replace("{B}", bonus) for r in rules])
    coop = g == "raid"
    top_strip = L.score_strip(p, note=K.NOTES.get(g), coop=coop, points=g in L.POINT_GAMES)
    L.DRAW[g](p, y - 0.05 * inch, top_strip + 0.1 * inch, d)
    b.end(p)


def quiz_page(b, lv):
    p = b.page()
    c = b.c
    c.setFillColor(INK)
    c.roundRect(p.x0, p.top - 0.42 * inch, 1.05 * inch, 0.42 * inch, 6, stroke=0, fill=1)
    c.setFillColor(L.white)
    c.setFont("Oswald", 13)
    c.drawCentredString(p.x0 + 0.525 * inch, p.top - 0.29 * inch, f"LEVEL {lv}")
    c.setFillColor(INK)
    c.setFont("Slab", 22)
    c.drawString(p.x0 + 1.2 * inch, p.top - 0.33 * inch, "How Well Do You Know Me?")
    c.setLineWidth(1.4)
    c.line(p.x0, p.top - 0.52 * inch, p.x1, p.top - 0.52 * inch)
    y = L.rules_box(p, p.top - 0.62 * inch, [
        "Each player fills in ONLY their own two columns. Cover your answers with a hand or a folded sheet.",
        "'About me' = your honest answer. 'My guess for you' = what you think your partner wrote about themselves.",
        "Reveal one question at a time. Each correct guess = 1 point (you be the judge of 'close enough').",
    ])
    cols = [("P1 about me", p.x0 + 2.45 * inch), ("P1 guess for P2", p.x0 + 3.65 * inch),
            ("P2 about me", p.x0 + 4.85 * inch), ("P2 guess for P1", p.x0 + 6.05 * inch)]
    c.setFont("Andika-B", 9)
    for t, x in cols:
        c.drawString(x, y - 4, t)
    y -= 0.12 * inch
    qs = K.QUIZ[lv]
    rh = (y - p.bottom - 0.75 * inch) / len(qs)
    for k, q in enumerate(qs):
        yy = y - (k + 1) * rh
        if k % 2 == 0:
            c.setFillColor(G4)
            c.rect(p.x0, yy, p.w, rh, stroke=0, fill=1)
        c.setFillColor(INK)
        lines = L.wrap(f"{k + 1}. {q}", "Andika", 10.5, 2.3 * inch)
        for j, ln in enumerate(lines[:3]):
            c.setFont("Andika", 10.5)
            c.drawString(p.x0 + 4, yy + rh - 14 - j * 12, ln)
        c.setStrokeColor(INK)
        c.setLineWidth(0.6)
        for t, x in cols:
            c.line(x, yy + 8, x + 1.1 * inch, yy + 8)
    L.score_strip(p)
    b.end(p)


def mind_reader_page(b, lv):
    p = b.page()
    c = b.c
    c.setFillColor(INK)
    c.roundRect(p.x0, p.top - 0.42 * inch, 1.05 * inch, 0.42 * inch, 6, stroke=0, fill=1)
    c.setFillColor(L.white)
    c.setFont("Oswald", 13)
    c.drawCentredString(p.x0 + 0.525 * inch, p.top - 0.29 * inch, f"LEVEL {lv}")
    c.setFillColor(INK)
    c.setFont("Slab", 22)
    c.drawString(p.x0 + 1.2 * inch, p.top - 0.33 * inch, "Mind Reader")
    c.setLineWidth(1.4)
    c.line(p.x0, p.top - 0.52 * inch, p.x1, p.top - 0.52 * inch)
    y = L.rules_box(p, p.top - 0.62 * inch, [
        "Would you rather...? For each pair, secretly circle YOUR pick in your column (A or B).",
        "Then, also secretly, predict your partner's pick in the 'guess' column.",
        "Reveal together. Each correct prediction = 1 point. Same pick as each other? Both get a bonus point.",
    ])
    hdr = [("P1 pick", 4.25), ("P1 guess", 4.95), ("P2 pick", 5.65), ("P2 guess", 6.35)]
    c.setFont("Andika-B", 9)
    for t, dx in hdr:
        c.drawString(p.x0 + dx * inch, y - 4, t)
    y -= 0.12 * inch
    pairs = K.MIND_READER[lv]
    rh = (y - p.bottom - 0.75 * inch) / len(pairs)
    for k, (a, bb) in enumerate(pairs):
        yy = y - (k + 1) * rh
        if k % 2 == 0:
            c.setFillColor(G4)
            c.rect(p.x0, yy, p.w, rh, stroke=0, fill=1)
        c.setFillColor(INK)
        c.setFont("Andika", 10.5)
        c.drawString(p.x0 + 4, yy + rh * 0.55, f"{k + 1}.  A: {a[0].upper() + a[1:]}")
        c.drawString(p.x0 + 4 + 0.22 * inch, yy + rh * 0.18, f"B: {bb[0].upper() + bb[1:]}")
        c.setFont("Oswald", 11)
        for t, dx in hdr:
            c.drawString(p.x0 + dx * inch + 6, yy + rh * 0.35, "A   B")
    L.score_strip(p)
    b.end(p)


def doodle_page(b, lv):
    p = b.page()
    c = b.c
    title, task, rubric = K.DOODLE[lv]
    c.setFillColor(INK)
    c.roundRect(p.x0, p.top - 0.42 * inch, 1.05 * inch, 0.42 * inch, 6, stroke=0, fill=1)
    c.setFillColor(L.white)
    c.setFont("Oswald", 13)
    c.drawCentredString(p.x0 + 0.525 * inch, p.top - 0.29 * inch, f"LEVEL {lv}")
    c.setFillColor(INK)
    c.setFont("Slab", 22)
    t = f"Doodle Duel: {title}"
    c.setFont("Slab", min(22, L.fit_size(t, "Slab", p.w - 1.3 * inch, 22)))
    c.drawString(p.x0 + 1.2 * inch, p.top - 0.33 * inch, t)
    c.setLineWidth(1.4)
    c.line(p.x0, p.top - 0.52 * inch, p.x1, p.top - 0.52 * inch)
    y = L.rules_box(p, p.top - 0.62 * inch, [task, "Score your PARTNER's drawing with the card below (be fair, be funny). Higher total wins."])
    strip_top = L.score_strip(p)
    box_h = (y - strip_top - 1.25 * inch) / 1
    bw = (p.w - 0.25 * inch) / 2
    for k, lab in enumerate(["PLAYER 1 DRAWS HERE", "PLAYER 2 DRAWS HERE"]):
        x = p.x0 + k * (bw + 0.25 * inch)
        c.setLineWidth(1.2)
        c.rect(x, strip_top + 1.05 * inch, bw, box_h)
        c.setFont("Andika-B", 10)
        c.drawString(x + 6, strip_top + 1.05 * inch + box_h - 14, lab)
        yy = strip_top + 0.9 * inch
        c.setFont("Andika", 9.5)
        for r in rubric:
            c.drawString(x + 4, yy, f"{r}: ____")
            yy -= 0.2 * inch
    b.end(p)


def showdown_page(b, lv):
    p = b.page()
    c = b.c
    c.setFillColor(INK)
    c.roundRect(p.x0, p.top - 0.42 * inch, 1.05 * inch, 0.42 * inch, 6, stroke=0, fill=1)
    c.setFillColor(L.white)
    c.setFont("Oswald", 13)
    c.drawCentredString(p.x0 + 0.525 * inch, p.top - 0.29 * inch, f"LEVEL {lv}")
    c.setFillColor(INK)
    c.setFont("Slab", 22)
    c.drawString(p.x0 + 1.2 * inch, p.top - 0.33 * inch, "60-Second Showdown")
    c.setLineWidth(1.4)
    c.line(p.x0, p.top - 0.52 * inch, p.x1, p.top - 0.52 * inch)
    y = L.rules_box(p, p.top - 0.62 * inch, K.SHOWDOWN_RULES)
    strip = L.score_strip(p, points=True)
    cats = K.SHOWDOWN[lv]
    rows, cols = 3, 2
    cw = (p.w - 0.2 * inch) / cols
    rh = (y - strip - 0.1 * inch) / rows
    for k, cat in enumerate(cats):
        r, q = divmod(k, cols)
        x = p.x0 + q * (cw + 0.2 * inch)
        yy = y - (r + 1) * rh
        c.setLineWidth(1)
        c.roundRect(x, yy + 0.08 * inch, cw, rh - 0.12 * inch, 6, stroke=1, fill=0)
        c.setFont("Andika-B", 10.5)
        c.drawString(x + 8, yy + rh - 0.28 * inch, cat)
        c.setLineWidth(0.6)
        c.line(x + cw / 2, yy + 0.15 * inch, x + cw / 2, yy + rh - 0.36 * inch)
        c.setFont("Andika", 8.5)
        c.setFillColor(G1)
        c.drawString(x + 8, yy + rh - 0.46 * inch, "P1")
        c.drawString(x + cw / 2 + 6, yy + rh - 0.46 * inch, "P2")
        c.drawString(x + 8, yy + 0.16 * inch, "pts: ___")
        c.drawString(x + cw / 2 + 6, yy + 0.16 * inch, "pts: ___")
        c.setFillColor(INK)
    b.end(p)


def answer_pages(b, raids, speeds):
    p = b.page()
    c = b.c
    c.setFont("Slab", 22)
    c.drawString(p.x0, p.top - 0.3 * inch, "Answer Key")
    y = para(c, p.x0, p.top - 0.65 * inch, "Boss Raid: one winning set of strikes for each level (there are others). "
             "Squares are written as column letter + row number. Speedrun: 'par' is the most coins anyone can collect "
             "within the step limit; the next page shows one route for each.", size=10.5, width=p.w) - 6
    for lv, d in raids:
        c.setFont("Oswald", 13)
        c.drawString(p.x0, y, f"Level {lv} Boss Raid - HP {d['hp']}, {d['turns']} strikes")
        y -= 0.22 * inch
        parts = []
        for seg in d["solution"]:
            a, z = seg[0], seg[-1]
            parts.append(f"{'ABCDEFGH'[a[0]]}{a[1] + 1}-{'ABCDEFGH'[z[0]]}{z[1] + 1}")
        dmg = sum(G.raid_damage(s, d["grid"], set(map(tuple, d["crits"]))) for s in d["solution"])
        y = para(c, p.x0 + 0.2 * inch, y, "  ".join(parts) + f"   (total damage {dmg})", size=10.5, width=p.w - 0.2 * inch) - 4
    y -= 0.1 * inch
    for lv, d in speeds:
        c.setFont("Oswald", 13)
        c.drawString(p.x0, y, f"Level {lv} Speedrun - step limit {d['limit']}, par {d['par']} coins "
                              f"(the shortest route alone gets {d['par_short']})")
        y -= 0.3 * inch
    b.end(p)


def route_page(b, speeds):
    p = b.page()
    c = b.c
    c.setFont("Slab", 22)
    c.drawString(p.x0, p.top - 0.3 * inch, "Answer Key: Speedrun Routes")
    colw, rowh = p.w / 2, 2.95 * inch
    for k, (lv, d) in enumerate(speeds):
        x = p.x0 + (k % 2) * colw
        y = p.top - 0.75 * inch - (k // 2) * rowh
        c.setFillColor(INK)
        c.setFont("Oswald", 12)
        c.drawString(x, y, f"Level {lv}: {d['par']} coins in {len(d['route']) - 1} steps")
        s = min((colw - 0.25 * inch) / d["w"], (rowh - 0.55 * inch) / d["h"])
        oy = y - 0.12 * inch
        for cx, cy in d["coins"]:
            c.setFillColor(G2)
            c.circle(x + (cx + 0.5) * s, oy - (cy + 0.5) * s, s * 0.24, stroke=0, fill=1)
        L.maze_walls(c, x, oy, s, d["w"], d["h"], d["open"], lw=1.2)
        c.setLineWidth(1.6)
        c.setDash(3, 2)
        pth = c.beginPath()
        for j, (cx, cy) in enumerate(d["route"]):
            (pth.moveTo if j == 0 else pth.lineTo)(x + (cx + 0.5) * s, oy - (cy + 0.5) * s)
        c.drawPath(pth, stroke=1, fill=0)
        c.setDash()
        c.setFillColor(INK)
        c.circle(x + 0.5 * s, oy - 0.5 * s, 3, stroke=0, fill=1)
    c.setFillColor(INK)
    para(c, p.x0 + colw, p.top - 0.75 * inch - 2 * rowh, "Start at the black dot (GO). The dashed line is one route "
         "that reaches par. Where the line doubles back, it enters those squares twice, and both entries count as steps.",
         size=10.5, width=colw - 0.1 * inch)
    b.end(p)


def certificate_page(b):
    p = b.page()
    c = b.c
    c.setLineWidth(4)
    c.rect(p.x0, p.bottom + 0.4 * inch, p.w, p.top - p.bottom - 0.4 * inch)
    c.setLineWidth(1)
    c.rect(p.x0 + 8, p.bottom + 0.4 * inch + 8, p.w - 16, p.top - p.bottom - 0.4 * inch - 16)
    centered(c, p, p.top - 1.4 * inch, "CHAMPION", "Slab", 52)
    centered(c, p, p.top - 2.0 * inch, "of the Player 1 vs Player 2, Volume 2 Season", "Andika", 16)
    c.line(p.x0 + 1.2 * inch, p.top - 3.3 * inch, p.x1 - 1.2 * inch, p.top - 3.3 * inch)
    centered(c, p, p.top - 3.6 * inch, "Champion", "Andika", 11)
    c.setFont("Andika-B", 13)
    for k, t in enumerate(["Final score:  Champion ______   Runner-up ______",
                           "Toughest game of the season: ______________________",
                           "Funniest moment: ________________________________",
                           "Rematch date:  ____ / ____ / ________"]):
        c.drawString(p.x0 + 0.8 * inch, p.top - 4.5 * inch - k * 0.5 * inch, t)
    centered(c, p, p.bottom + 1.2 * inch, "Signed by the runner-up: ______________________", "Andika", 12)
    b.end(p)


def rematch_page(b, kind):
    p = b.page()
    c = b.c
    c.setFont("Slab", 20)
    c.drawString(p.x0, p.top - 0.3 * inch, "Rematch Boards")
    c.setFont("Andika", 10)
    c.setFillColor(G1)
    c.drawString(p.x0, p.top - 0.55 * inch, "Spare boards for your favorite games. Same rules, without the NEW parts. The loser of your last game goes first.")
    c.setFillColor(INK)
    half = (p.top - 0.75 * inch - p.bottom - 0.3 * inch) / 2
    if kind == 0:
        L.draw_dots(p, p.top - 0.8 * inch, p.top - 0.8 * inch - half + 0.2 * inch, {"n": 8, "gold": []})
        L.draw_sos(p, p.top - 0.9 * inch - half, p.bottom + 0.2 * inch, {"n": 7, "stars": []})
    elif kind == 1:
        L.draw_ultimate(p, p.top - 0.8 * inch, p.top - 0.8 * inch - half + 0.2 * inch, {"gold": []})
        L.draw_gravity(p, p.top - 0.9 * inch - half, p.bottom + 0.2 * inch, {"cols": 7, "rows": 6, "k": 4})
    elif kind == 2:
        L.draw_hex(p, p.top - 0.8 * inch, p.bottom + 0.2 * inch, {"n": 9})
    else:
        L.draw_dots(p, p.top - 0.8 * inch, p.top - 0.8 * inch - half + 0.2 * inch, {"n": 9, "gold": []})
        L.draw_ultimate(p, p.top - 0.9 * inch - half, p.bottom + 0.2 * inch, {"gold": []})
    b.end(p)


def build(path):
    games = G.all_games()
    front = 5                       # title, copyright, gift, how-to, contents -> Level 1 opens on page 6
    per_level = 1 + len(G.GAME_ORDER) + 4
    lvl_start = {lv: front + 1 + (lv - 1) * per_level for lv in range(1, 6)}
    after = front + 5 * per_level
    extras = [("Answer Key", after + 1), ("Champion Certificate", after + 3), ("Season Scoreboard", after + 4),
              ("Rematch Boards", after + 7)]
    plan = [(f"LEVEL {lv} - {L.LEVEL_NAMES[lv].upper()}", lvl_start[lv]) for lv in range(1, 6)]
    b = Book(path)
    title_page(b)
    copyright_page(b)
    gift_page(b)
    how_to_page(b)
    contents_page(b, plan + extras)
    assert b.n == front, b.n
    idx = 0
    for lv in range(1, 6):
        assert b.n + 1 == lvl_start[lv]
        level_opener(b, lv)
        for g in G.GAME_ORDER:
            idx += 1
            d = [x for x in games if x[0] == lv and x[1] == g][0][2]
            game_page(b, lv, idx, g, d)
        quiz_page(b, lv)
        mind_reader_page(b, lv)
        showdown_page(b, lv)
        doodle_page(b, lv)
    raids = [(lv, d) for lv, g, d in games if g == "raid"]
    speeds = [(lv, d) for lv, g, d in games if g == "speedrun"]
    assert b.n == after
    answer_pages(b, raids, speeds)
    route_page(b, speeds)
    certificate_page(b)
    scoreboard_pages(b)
    for k in range(4):
        rematch_page(b, k)
    if b.n % 2:
        p = b.page()
        centered(b.c, p, L.H / 2, "Notes & rematch tally", "Andika-B", 14)
        b.end(p)
    b.c.save()
    return b.n


if __name__ == "__main__":
    import fitz
    os.makedirs(os.path.join(OUT, "pages"), exist_ok=True)
    path = os.path.join(OUT, "interior.pdf")
    n = build(path)
    doc = fitz.open(path)
    for i, pg in enumerate(doc):
        pg.get_pixmap(dpi=60).save(os.path.join(OUT, "pages", f"p{i + 1:03d}.png"))
    print("pages", n)
