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


class TapGuard:
    def __init__(self, reader):
        self.reader = reader
        if _COIN is None:
            raise RuntimeError('missing coin reference')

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
        # WT's canonical window size: no guesses for arbitrary resolutions.
        if (w, h) != (850, 1417):
            return False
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
