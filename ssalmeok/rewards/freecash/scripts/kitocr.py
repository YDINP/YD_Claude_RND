# 의료 키트 «N/16» 의 N 을 읽어 출력(shbot 이 필요할 때만 따로 띄움 — easyocr/torch 2GB 를 봇에 상주시키지 않기, 코디 14:06)
import sys, cv2, numpy as np, easyocr
img = cv2.imdecode(np.fromfile(sys.argv[1], np.uint8), 1)
rd = easyocr.Reader(['en'], gpu=True, verbose=False); out = ''
for y0, y1 in ((76, 102), (84, 110)):  # 전투 화면 76~102 · 벤처스 화면은 키트 칸이 8px 아래(84~110, 17:30 '1/16' 확인)
    t = ''.join(rd.readtext(cv2.resize(img[y0:y1, 1335:1395], None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC), allowlist='0123456789/', detail=0))
    t = t.split('/')[0] if '/' in t else (t[:-2] if len(t) >= 3 and t.endswith('16') else t)
    if t.isdigit() and int(t) <= 16: out = int(t); break
print(out)
