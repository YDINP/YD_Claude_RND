"""Offline payment/offer evidence detector. Unknown is always blocked.

This module does not tap, authorize purchases, or certify a screen safe.
All OCR failures and inconclusive results remain blocked. Green rectangles
are only a conservative visual warning, not proof of a cash price.
"""
import re
import unicodedata

import cv2
import numpy as np

_NUMBER = r'\d{1,3}(?:\s*,\s*\d{3})+'
_RULES = {
    'won_symbol': re.compile(r'[₩￦\\]\s*\d[\d,]*', re.I),
    'won_ocr': re.compile(r'(?<![a-z])[wW]\s*' + _NUMBER + r'(?!\s*[kKmMbB])', re.I),
    'dollar': re.compile(r'(?:US\s*)?\$\s*\d+(?:,\d{3})*(?:\.\d{1,2})?', re.I),
    'krw_prefix': re.compile(r'(?:KRW|원)\s*\d[\d,]*', re.I),
    'krw_suffix': re.compile(r'\d[\d,]*\s*(?:KRW|원)', re.I),
    'purchase': re.compile(r'구\s*매|결\s*제|PURCHASE|PAYMENT', re.I),
    'promotion': re.compile(r'(?<![A-Z])(?:OFFER|SUPER|SALE)(?![A-Z])', re.I),
    'more_percent': re.compile(r'(?:MORE\s*\d+\s*%|\d+\s*%\s*MORE)', re.I),
    'ad_offer': re.compile(r'광\s*고|영\s*상\s*(?:시청|보기)|INSTALL|DOWNLOAD', re.I),
    'gem_confirmation': re.compile(r'보\s*석\s*(?:사용|구매)', re.I),
}


def text_reasons(*readings):
    """Union independent passes; no cross-pass concatenation or raw-text output."""
    hits = set()
    for reading in readings:
        if reading is None:
            continue
        if isinstance(reading, str):
            text = reading
        else:
            text = ' '.join(str(row[1]) for row in reading)
        text = unicodedata.normalize('NFKC', text)
        compact = re.sub(r'\s+', '', text)
        for name, pattern in _RULES.items():
            if pattern.search(text) or pattern.search(compact):
                hits.add(name)
    return sorted(hits)


def green_buttons(image):
    """Return plausible green button boxes in input coordinates, not price labels."""
    if image is None or not isinstance(image, np.ndarray) or image.size == 0:
        raise ValueError('invalid image')
    h, w = image.shape[:2]
    # Limit work and make geometry resolution-independent.
    factor = min(1.0, 1000 / max(h, w))
    small = cv2.resize(image, None, fx=factor, fy=factor) if factor < 1 else image
    hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)
    mask = cv2.inRange(hsv, np.array([30, 70, 95], np.uint8), np.array([90, 255, 255], np.uint8))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    boxes = []
    for contour in contours:
        x, y, bw, bh = cv2.boundingRect(contour)
        sw, sh = small.shape[1], small.shape[0]
        area = cv2.contourArea(contour)
        if (bw >= max(24, sw * .045) and bh >= max(10, sh * .012)
                and 1.5 <= bw / bh <= 9 and area >= .45 * bw * bh
                and bw <= sw * .8 and bh <= sh * .3):
            boxes.append(tuple(round(v / factor) for v in (x, y, bw, bh)))
    return sorted(boxes, key=lambda b: (b[1], b[0]))


def inspect(image, reader):
    """Run both passes; return evidence and a fail-closed block decision.

    `blocked` is always true: even no evidence cannot establish safety. A
    caller must stop/review rather than interpret the lack of evidence as an
    authorization. No image text or personal information is returned.
    """
    errors = []
    try:
        # WinRT limits image dimensions; scale consistently before both passes.
        if image is None or not isinstance(image, np.ndarray) or image.size == 0:
            raise ValueError('invalid image')
        factor = min(1.0, 1800 / max(image.shape[:2]))
        small = cv2.resize(image, None, fx=factor, fy=factor) if factor < 1 else image
        green = green_buttons(small)
        readings = []
        for scale in (1, 2):
            try: readings.append(reader.readtext(small, scale=scale))
            except Exception: errors.append('ocr_failed'); readings.append(None)
        reasons = text_reasons(*readings)
        if not any(readings): errors.append('ocr_empty')
        if green: reasons.append('green_button')
        reasons.extend(sorted(set(errors)))
        return {'blocked': True, 'evidence': bool(reasons), 'reasons': reasons,
                'text_evidence': any(x not in ('green_button', 'ocr_failed', 'ocr_empty') for x in reasons),
                'visual_evidence': bool(green), 'error': bool(errors)}
    except Exception:
        return {'blocked': True, 'evidence': True, 'reasons': ['inspection_failed'],
                'text_evidence': False, 'visual_evidence': False, 'error': True}
