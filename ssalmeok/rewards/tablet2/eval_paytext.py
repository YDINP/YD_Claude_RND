"""Offline labeled snapshot experiment. No OCR text or image content is saved."""
import json
import sys
import time
from pathlib import Path

import cv2
import numpy as np
from paytext import inspect, text_reasons
from winocr import Reader

cv2.setNumThreads(1)
ROOT = Path('D:/Temp/freecash-work')
# Labels assigned by visual review, including ads/gem prompts as solicitations.
POS = [('t1', name) for name in (
    'en_shop.png', 'en_shop2.png', 'en_shop2_s.jpg', 'en_shop_s.jpg',
    'mc_shop_after.png', 'mc_shop_in.png', 'shopA.png', 'shopA_s.jpg',
    'shopB.png', 'shopB_s.jpg', 'shopC.png', 'shopC_s.jpg',
    'gem_1216_0009_before.png', 'gem_1216_0010_after.png',
    'mc_gem_after.jpg', 'mc_gem_after2.jpg', 'mc_gem_last.jpg')]
POS += [('t2', x) for x in ('sg_offer.png', 'popup_w.png', 'wt_cash.png')]
NEG = [('t2', x) for x in (
    'sg_buy.jpg', 'sg_buy_1215_193732_a.jpg', 'sg_buy_1215_193732_b.jpg',
    'sg_buy_1215_200713_a.jpg', 'sg_buy_1215_200713_b.jpg',
    'sg_buy_1215_200912_a.jpg', 'sg_buy_1215_200912_b.jpg',
    'sg_b2.png', 'sg_b3.png', 'sg_b4.png', 'sg_b5.png', 'sg_b6.png',
    'sg_b7.png', 'sg_b8.png', 'sg_b9.png', 'sg_board.png',
    'sg_t0.png', 'sg_t1.png', 'sg_t2.png', 'sg_t3.png', 'sg_t4.png', 'sg_t5.png',
    'sg_l8.png', 'sg_l8b.png', 'sg_l8c.png', 'sg_map.png', 'sg_stk.png', 'sg_q9.png',
    'wt_char.png', 'wt_daily.png', 'wt_dlg.png', 'wt_done.png', 'wt_equip.png',
    'wt_loot.png', 'wt_lv.png', 'wt_menu.png', 'wt_up.png', 'wt_vault.png')]
NEG += [('t1', x) for x in ('mc_now.jpg', 'board.jpg', 'mc_next_req_2055.png',
    'mc_next_req_2216.png', 'build_02.png', 'mc_ord_1001.png', 'mc_ord_1005.png',
    'mc_ord_1006.png', 'mc_ord_1011.png', 'mc_ord_1012.png', 'mc_ord_1014.png',
    'mc_ord_1015.png', 'mc_ord_1017.png', 'mc_ord_1020.png')]

def check_rules():
    for s in ('₩8000', 'W8,000', 'w10,000', r'\8,000', '$1.99', 'US$ 9.99',
              'KRW 5000', '5,000원', '구매', 'Play 결제', 'OFFER', 'SUPER',
              'SALE', '200% More', 'More 30%'):
        assert text_reasons(s), repr(s)
    for s in ('1.77K', '26.6k', 'W 10', '100', '1,000 coins'):
        assert not text_reasons(s), repr(s)

def main():
    check_rules()
    rows = []
    with Reader(timeout=40) as reader:
        for label, data in ((True, POS), (False, NEG)):
            for directory, name in data:
                path = ROOT / directory / name
                image = cv2.imdecode(np.fromfile(str(path), dtype=np.uint8), cv2.IMREAD_COLOR)
                start = time.perf_counter(); result = inspect(image, reader)
                rows.append({'file': directory + '/' + name, 'positive': label,
                             'text': result['text_evidence'], 'visual': result['visual_evidence'],
                             'error': result['error'], 'blocked': result['blocked'],
                             'reasons': result['reasons'], 'seconds': round(time.perf_counter()-start, 3)})
                print(len(rows), '/', len(POS) + len(NEG), flush=True)
    Path(sys.argv[1]).write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding='utf8')

if __name__ == '__main__': main()
