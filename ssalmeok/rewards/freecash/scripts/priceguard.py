# 탭 직전 가격 글자 가드(태블릿1). t2 repeatguard.price_near 와 같은 기준·Windows OCR(winocr.ps1) 재사용.
# 봇의 shot() 이 LAST 에 최근 화면을 넣고, tap() 이 price_near(x, y) 로 묻는다(새 화면 캡처 없음).
import os, re, time, hashlib, subprocess
import cv2

PRICE = re.compile(r"KRW|₩|\d\s*원|\d{1,3},\d{3}")
WINOCR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tablet2', 'winocr.ps1')
LAST = None
_cache = {}


def price_near(x, y, rx=260, ry=150, img=None, log=print, pat=PRICE):
    img = LAST if img is None else img
    if img is None:
        return None
    h, w = img.shape[:2]
    crop = img[max(0, y - ry):min(h, y + ry), max(0, x - rx):min(w, x + rx)]
    if crop.size == 0:
        return None
    key = hashlib.md5((cv2.resize(cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY), (12, 7)) // 32).tobytes()).hexdigest()
    if key not in _cache:
        f = 'D:/Temp/freecash-work/t1/ocr_%d.png' % os.getpid()
        cv2.imwrite(f, crop)
        try: r = subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', WINOCR, '-Path', f.replace('/', '\\')], capture_output=True, timeout=20)
        except subprocess.TimeoutExpired: return None  # 12/11 15:5x PC 메모리 부족 때 OCR 20초 초과로 hwbot 이 죽음 → 이번 판정만 건너뜀
        if len(_cache) > 500: _cache.clear()
        _cache[key] = r.stdout.decode('utf-8', errors='ignore').strip()
    m = pat.search(_cache[key])
    if m:
        log('GUARD price text near tap (%d,%d): %r -> skipped' % (x, y, _cache[key][:60]))
        return _cache[key]
    return None


AD = re.compile(r"설치|다운로드|Install|INSTALL|Download|광고|AD|Google Play|열기|OPEN|Open")


def ad_near(x, y, rx=200, ry=110, img=None, log=print):
    return price_near(x, y, rx, ry, img, log, AD)
