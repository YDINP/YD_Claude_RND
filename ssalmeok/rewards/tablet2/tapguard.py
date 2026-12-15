"""Tap-local experimental allowlist. Unknown inputs are denied.

Input coordinates must refer to the supplied game-window BGR image. This is
an offline prototype, not an independently verified payment safety system.
"""
import re
from pathlib import Path

import cv2
import numpy as np

_COIN_PATH = Path(__file__).parent / 'ref' / 'tapguard_coin.png'
_COIN = cv2.imdecode(np.fromfile(str(_COIN_PATH), dtype=np.uint8), cv2.IMREAD_COLOR)
_CLOSE = cv2.imdecode(np.fromfile(str(Path(__file__).parent / 'ref' / 'tapguard_close.png'), dtype=np.uint8), cv2.IMREAD_COLOR)
_CARDS = [cv2.imdecode(np.fromfile(str(Path(__file__).parent / 'ref' / name), dtype=np.uint8), cv2.IMREAD_COLOR)
          for name in ('tapguard_deck.png', 'tapguard_ace.png')]
_BAD = re.compile(r'광고|영상|시청|보석|젬|다이아|₩|￦|KRW|\$|구매|결제|AD|INSTALL|OFFER|\d\s*원', re.I)
_FREE = re.compile(r'^(받기|수령|확인|계속|좋아요)$')


class TapGuard:
    def __init__(self, reader):
        self.reader = reader
        if _COIN is None or _CLOSE is None or any(c is None for c in _CARDS):
            raise RuntimeError('missing reference')

    def allow(self, image, x, y):
        """True only for a locally verified target; exceptions fail closed."""
        try:
            return bool(self._allow(image, int(x), int(y)))
        except Exception:
            return False

    def _allow(self, image, x, y):
        if image is None or image.ndim != 3 or image.shape[2] != 3:
            return False
        h, w = image.shape[:2]
        if not (0 <= x < w and 0 <= y < h):
            return False
        # Only exact card/deck pixel patterns from an observed board are
        # accepted, in a strictly bounded area. Unknown cards remain denied.
        if (w, h) == (1850, 966):
            if not (300 <= x <= 1550 and 175 <= y <= 935):
                return False
            lx, ly = max(0, x-160), max(0, y-180)
            local = image[ly:min(h, y+181), lx:min(w, x+161)]
            for template in _CARDS:
                scores = cv2.matchTemplate(local, template, cv2.TM_CCOEFF_NORMED)
                _, value, _, (px, py) = cv2.minMaxLoc(scores)
                if value >= .99 and lx+px <= x < lx+px+template.shape[1] and ly+py <= y < ly+py+template.shape[0]:
                    return True
            return False
        # WT's canonical window size: no guesses for arbitrary resolutions.
        if (w, h) != (850, 1417):
            return False
        # Exact close icon template and its bounding box both contain the tap.
        lx, ly = max(0, x-75), max(0, y-75)
        local = image[ly:min(h, y+76), lx:min(w, x+76)]
        if local.shape[0] >= _CLOSE.shape[0] and local.shape[1] >= _CLOSE.shape[1]:
            scores = cv2.matchTemplate(local, _CLOSE, cv2.TM_CCOEFF_NORMED)
            _, value, _, (px, py) = cv2.minMaxLoc(scores)
            if value >= .97 and lx+px <= x < lx+px+_CLOSE.shape[1] and ly+py <= y < ly+py+_CLOSE.shape[0]:
                return True
        hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)
        green = cv2.inRange(hsv, (42, 90, 150), (78, 255, 255))
        n, _, stats, _ = cv2.connectedComponentsWithStats(green)
        candidates = []
        for sx, sy, sw, sh, area in stats[1:n]:
            if sx <= x < sx + sw and sy <= y < sy + sh and 90 <= sw <= 420 and 45 <= sh <= 130 and area > sw * sh * .4:
                candidates.append((sx, sy, sw, sh))
        if len(candidates) != 1:
            return False
        sx, sy, sw, sh = candidates[0]
        crop = image[sy:sy+sh, sx:sx+sw]
        # Surrounding strip matters: a label on the button alone cannot rule
        # out a nearby ad, diamond, or price. OCR failure never allows a tap.
        around = image[max(0, sy-20):min(h, sy+sh+20), max(0, sx-20):min(w, sx+sw+20)]
        ah = cv2.cvtColor(around, cv2.COLOR_BGR2HSV)
        diamond = cv2.inRange(ah, (92, 130, 100), (160, 255, 255))
        if np.count_nonzero(diamond) <= 10:
            rows = self.reader.readtext(around, scale=2)
            text = ' '.join(str(row[1]) for row in rows)
            compact = re.sub(r'\s+', '', text)
            if not _BAD.search(compact) and any(_FREE.fullmatch(str(row[1]).strip()) for row in rows):
                # No free-action approval while a bright play-like triangle is present.
                white = cv2.inRange(ah, (0, 0, 205), (180, 75, 255))
                contours, _ = cv2.findContours(white, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
                triangles = [c for c in contours if 12 <= cv2.contourArea(c) <= 900 and len(cv2.approxPolyDP(c, .04*cv2.arcLength(c, True), True)) == 3]
                if not triangles:
                    return True
        # Any blue area can be a gem; do not accept its vicinity.
        blue = cv2.inRange(cv2.cvtColor(crop, cv2.COLOR_BGR2HSV), (98, 120, 120), (125, 255, 255))
        if np.count_nonzero(blue) > 10:
            return False
        if crop.shape[0] < _COIN.shape[0] or crop.shape[1] < _COIN.shape[1]:
            return False
        corr = cv2.matchTemplate(crop, _COIN, cv2.TM_CCOEFF_NORMED)
        _, score, _, (cx, cy) = cv2.minMaxLoc(corr)
        if score < .88:
            return False
        # The icon must be left of a readable game-currency amount.
        amount = crop[max(0, cy-4):min(sh, cy+_COIN.shape[0]+4), cx+_COIN.shape[1]:]
        if amount.size == 0:
            return False
        rows = self.reader.readtext(amount, scale=2)
        text = ''.join(str(row[1]) for row in rows).strip()
        return bool(re.fullmatch(r'\d+(?:[.,]\d+)?[KMBkmb]?', text))
