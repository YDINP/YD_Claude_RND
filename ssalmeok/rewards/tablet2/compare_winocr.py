"""Offline, sequential OCR comparison; records only allowlisted terms and numbers."""
import json
import os
import re
import statistics
import sys
import time
from pathlib import Path

os.environ['OMP_NUM_THREADS'] = '1'
os.environ['MKL_NUM_THREADS'] = '1'
import cv2
import easyocr
import numpy as np
import torch
from winocr import Reader

torch.set_num_threads(1)
ROOT = Path('D:/Temp/freecash-work/t2')
NAMES = ['wt.jpg', 'wt2.jpg', 'wt_cash.png', 'wt_char.png', 'wt_daily.png',
         'wt_dlg.png', 'wt_done.png', 'wt_equip.png', 'wt_offline.png',
         'wt_menu.png', 'wt_vault.png', 'wt_wheel.png', 'sg_buy.jpg',
         'sg_buy_1215_193732_a.jpg', 'sg_buy_1215_200713_a.jpg',
         'sg_buy_1215_200912_a.jpg', 'sg_offer.png', 'sg_pop.png',
         'sg_lose.png', 'sg_map.png', 'sg_stall.jpg', 'sg_unknown.jpg']
PATTERNS = {'purchase': r'구매|결제|buy|purchase|payment', 'claim': r'수령|받기|획득|claim|collect',
            'won': r'₩|￦|krw|\bwon\b|\d\s*원', 'dollar': r'\$',
            'play': r'google\s*play|play\s*(결제|store|payment)',
            'ad': r'광고|영상|시청|\bad\b|advert',
            'area': r'구역|지역|\b\d\s*-\s*\d{1,2}\b',
            'amount': r'\b\d[\d,.]*\s*(?:[kmb]|원|₩|￦|\$)?\b'}

def extract(rows):
    text = ' '.join(row[1] for row in rows)
    return {key: sorted(set(re.sub(r'\s+', '', m.group()).lower() for m in re.finditer(pattern, text, re.I)))
            for key, pattern in PATTERNS.items()}

def main():
    start = time.perf_counter()
    easy = easyocr.Reader(['ko', 'en'], gpu=False, verbose=False, download_enabled=False)
    easy_init = time.perf_counter() - start
    start = time.perf_counter(); win = Reader(); win_init = time.perf_counter() - start
    out = {'method': 'max width 850; EasyOCR CPU; Windows OCR original and 2x; no ground truth',
           'easy_init_s': round(easy_init, 3), 'win_init_s': round(win_init, 3), 'images': []}
    try:
        for name in NAMES:
            image = cv2.imdecode(np.fromfile(str(ROOT / name), dtype=np.uint8), cv2.IMREAD_COLOR)
            if image is None: raise RuntimeError('Cannot read ' + name)
            if image.shape[1] > 850:
                h = round(image.shape[0] * 850 / image.shape[1])
                image = cv2.resize(image, (850, h), interpolation=cv2.INTER_AREA)
            record = {'name': name, 'size': [image.shape[1], image.shape[0]]}
            for key, func in [('easy', lambda: easy.readtext(image, detail=1, batch_size=1, workers=0)),
                              ('win', lambda: win.readtext(image)),
                              ('win2', lambda: win.readtext(image, scale=2))]:
                t = time.perf_counter(); rows = func(); elapsed = time.perf_counter() - t
                record[key] = {'s': round(elapsed, 3), 'words': len(rows), 'terms': extract(rows)}
            # Compare in memory, then discard recognized text and numbers entirely.
            for key in ('win', 'win2'):
                record[key]['agreement'] = {}
                for category in PATTERNS:
                    expected = set(record['easy']['terms'][category])
                    actual = set(record[key]['terms'][category])
                    record[key]['agreement'][category] = {
                        'easy_count': len(expected), 'win_count': len(actual),
                        'matched': len(expected & actual), 'missing': len(expected - actual)}
            for key in ('easy', 'win', 'win2'):
                del record[key]['terms']
            out['images'].append(record)
            print(f"{len(out['images'])}/{len(NAMES)} {name} CPU={record['easy']['s']}s win={record['win']['s']}s", flush=True)
    finally: win.close()
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('winocr-compare.json')
    target.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding='utf-8')

if __name__ == '__main__': main()
