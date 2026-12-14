# 탭 직전 가격 글자 가드(태블릿1). t2 repeatguard.price_near 와 같은 기준·Windows OCR(winocr.ps1) 재사용.
# 봇의 shot() 이 LAST 에 최근 화면을 넣고, tap() 이 price_near(x, y) 로 묻는다(새 화면 캡처 없음).
import os, re, time, hashlib, subprocess
import cv2

PRICE = re.compile(r"KRW|₩|\d\s*원|\d{1,3},\d{3}")
WINOCR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tablet2', 'winocr.ps1')
LAST = None
_cache = {}
FAST = False  # mcbot 만 켬: 상주 PowerShell(winocr_server.ps1)에 경로를 보내 매번 시작 비용(약 2초) 없앰. 다른 봇은 기존 방식 그대로
_srv = None


def _fast_ocr(f):
    global _srv
    import threading
    if _srv is None or _srv.poll() is not None:
        _srv = subprocess.Popen(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'winocr_server.ps1')],
                                stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, encoding='utf-8', errors='ignore', bufsize=1)
    out = []; done = threading.Event()
    def rd():
        while True:
            l = _srv.stdout.readline()
            if not l or l.strip() == '<<END>>': break
            out.append(l.strip())
        done.set()
    _srv.stdin.write(f + '\n'); _srv.stdin.flush()
    t = threading.Thread(target=rd, daemon=True); t.start()
    if not done.wait(20): _srv.kill(); _srv = None; return None  # 20초 넘으면 서버 재기동
    return ' '.join(out)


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
        if FAST:  # 상주 서버는 같은 경로를 다시 읽으면 이전 이미지를 돌려줌(WinRT 파일 캐시) — 호출마다 새 이름, 끝나면 지움
            _fast_ocr.n = getattr(_fast_ocr, 'n', 0) + 1; f2 = f.replace('.png', '_%d.png' % _fast_ocr.n); os.replace(f, f2)
            txt = _fast_ocr(f2.replace('/', '\\'))
            try: os.remove(f2)
            except OSError: pass
            if txt is None: return None
        else:
            try: r = subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', WINOCR, '-Path', f.replace('/', '\\')], capture_output=True, timeout=20)
            except subprocess.TimeoutExpired: return None  # 12/11 15:5x PC 메모리 부족 때 OCR 20초 초과로 hwbot 이 죽음 → 이번 판정만 건너뜀
            txt = r.stdout.decode('utf-8', errors='ignore').strip()
        if len(_cache) > 500: _cache.clear()
        _cache[key] = txt
    m = pat.search(_cache[key])
    if m:
        log('GUARD price text near tap (%d,%d): %r -> skipped' % (x, y, _cache[key][:60]))
        return _cache[key]
    return None


AD = re.compile(r"설치|다운로드|Install|INSTALL|Download|광고|AD|Google Play|열기|OPEN|Open")


def ad_near(x, y, rx=200, ry=110, img=None, log=print):
    return price_near(x, y, rx, ry, img, log, AD)
