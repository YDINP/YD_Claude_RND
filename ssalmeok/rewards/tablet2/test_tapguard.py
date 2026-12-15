"""Small offline regression sample; labels do not establish deployment safety."""
import time
from pathlib import Path

import cv2
import numpy as np
from tapguard import TapGuard
from winocr import Reader

cv2.setNumThreads(1)
ROOT = Path('D:/Temp/freecash-work/t2')
# The first coordinate appears in wtbot.log, but screenshot time is unknown.
CASES = [('wt_menu.png', 661, 453, True), ('wt_vault.png', 250, 882, False),
         ('wt_cash.png', 425, 780, False), ('wt_offline.png', 400, 820, False),
         ('wt_daily.png', 744, 208, True), ('wt_daily.png', 200, 500, True),
         ('wt_vault.png', 680, 262, True),
         ('sg_t0.png', 971, 844, True), ('sg_t0.png', 600, 300, True),
         ('sg_board.png', 971, 844, True), ('sg_offer.png', 920, 740, False)]

def load(name):
    return cv2.imdecode(np.fromfile(str(ROOT / name), dtype=np.uint8), cv2.IMREAD_COLOR)

def main():
    with Reader() as reader:
        guard = TapGuard(reader)
        for name, x, y, expected in CASES:
            image = load(name)
            start = time.perf_counter()
            actual = guard.allow(image, x, y)
            elapsed = time.perf_counter() - start
            print(name, 'expected', expected, 'actual', actual, 'seconds', round(elapsed, 3))

if __name__ == '__main__': main()
