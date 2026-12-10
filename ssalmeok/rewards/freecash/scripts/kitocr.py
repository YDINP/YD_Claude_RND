# 의료 키트 «N/16» 의 N 을 읽어 출력(shbot 이 필요할 때만 따로 띄움 — easyocr/torch 2GB 를 봇에 상주시키지 않기, 코디 14:06)
import sys, cv2, numpy as np, easyocr
img = cv2.imdecode(np.fromfile(sys.argv[1], np.uint8), 1)
t = ''.join(easyocr.Reader(['en'], gpu=True, verbose=False).readtext(cv2.resize(img[76:102, 1335:1395], None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC), allowlist='0123456789/', detail=0))
t = t.split('/')[0] if '/' in t else (t[:-2] if len(t) >= 3 and t.endswith('16') else t)
print(int(t) if t.isdigit() and int(t) <= 16 else '')
