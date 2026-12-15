# 12/12 20:4x 코디: progress.log 코인 판독이 레벨8 리셋 뒤 K/M/B 단위를 T 로 오인·None → 라이브 화면 코인 막대를 Windows OCR 로 읽어 단위째 출력(예: 553.23M), 실패면 None
import os, re, subprocess, sys, cv2
try: sys.stdout.reconfigure(errors="replace"); sys.stderr.reconfigure(errors="replace")   # 12/14 15:5x OCR 글자 '•' 를 cp949 로 못 써 판독 실패하던 것
except Exception: pass
def read():
    im = cv2.imread("D:/Temp/freecash-work/t2/live/last.jpg")
    if im is None: return None
    x0, y0 = 75, 105   # Goblin 창 [150,211] 의 라이브(절반 크기) 좌표
    c = im[y0 + 38:y0 + 74, x0 + 25:x0 + 140]
    c = cv2.resize(cv2.copyMakeBorder(c, 10, 10, 20, 10, cv2.BORDER_REPLICATE), None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)
    f = os.path.join(os.environ.get("TEMP", "."), "t2_coin.png"); cv2.imwrite(f, c)
    try:
        t = subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", os.path.join(os.path.dirname(os.path.abspath(__file__)), "winocr.ps1"), "-Path", f.replace("/", "\\")], capture_output=True, timeout=15).stdout.decode("utf-8", "replace")
    except Exception:
        t = ""
    RAW.append(t.strip()[:20])
    t = re.sub(r"^[^0-9]+", "", t.strip())   # 16:0x 코인 아이콘이 '•'·'?'·'-' 로 읽혀 앞에 붙으면 fullmatch 규칙이 모두 빗나감
    if re.search(r"[Aa]{2}", t): t = re.sub(r"[Il|]", "1", t)   # 12/14 23:3x '2.11AA' 를 '2.IIAA'·'2 IIAA' 로 읽음
    ma = re.search(r"(\d{1,3})[.,\s](\d{1,2})\s*[Aa]{2}", t)   # 12/14 21:0x 1000T 넘으면 'AA'(=1000T) 단위 — T 로 바꿔 출력. 점 없는 '103AA' 는 1.03/10.3 구분 불가라 버림
    if ma: return "%.2fT" % (float(f"{ma.group(1)}.{ma.group(2)}") * 1000)
    m3 = re.search(r"(?<!\d)([1-9])(\d{2})\s*[Aa]{2}", t)   # 21:1x OCR 이 점을 늘 빠뜨림('114AA') — 고용가 2251T 라 한동안 10AA 미만 → d.dd 로 봄(틀리면 gmbot 급증 검사가 버림)
    if m3: return "%.2fT" % (float(f"{m3.group(1)}.{m3.group(2)}") * 1000)
    if re.search(r"\d\s*[Aa]{2}", t): return None
    m = re.search(r"(\d{1,3})[.,\s](\d{1,2})\s*([KMBTkmbt])", t) or re.search(r"(\d{1,3})()\s*([KMBTkmbt])", t)
    if m and m.group(2): return f"{m.group(1)}.{m.group(2)}{m.group(3).upper()}"
    mt = re.search(r"(\d{1,3})[.,](\d{1,2})[71]\b", t)   # 12/13 16:3x T 를 7(또는 1)로 읽음 '6.847' — 금액은 소수 둘째 자리까지라 셋째 글자는 단위
    if mt: return f"{mt.group(1)}.{mt.group(2)}T"
    ms = re.fullmatch(r"(\d{1,3})\s?(\d{2})[71]", t.strip())   # 22:2x '50.13T' → '50 137'·'50131'(점이 빈칸·누락, T 가 7/1) — 소수 둘째 자리 기준(오독이면 gmbot 급증 검사가 버림)
    if ms: return f"{ms.group(1)}.{ms.group(2)}T"
    m1 = re.fullmatch(r"(\d{1,3})\s(\d)[71]", t.strip())   # 23:4x '56.8T' → '56 87'(소수 1자리, 점→빈칸, T→7)
    if m1: return f"{m1.group(1)}.{m1.group(2)}T"
    mi = re.fullmatch(r"(\d{1,3})[71]", t.strip())   # 20:2x 정수 '26T' → OCR '267' (단위 T 를 7 로) — 금액엔 항상 단위가 붙으니 마지막 7/1 은 T
    if mi: return f"{mi.group(1)}T"
    mb = re.fullmatch(r"(\d{1,3})[.,](\d{1,2})", t.strip())   # 22:0x '21.7' 단위 글자 통째 누락 — 지금 단계 보유는 T 단위(오독이면 gmbot 급증 검사가 버림)
    return f"{mb.group(1)}.{mb.group(2)}T" if mb else None
import time, shutil
RAW = []
vals = []
for _ in range(5):   # OCR 이 M 을 T 로 한 번씩 오독(608.3T) → 3번 읽어 단위 다수결
    v = read()
    if v: vals.append(v)
    if len(vals) >= 2: break
    time.sleep(1)
if vals:
    u = max(set(x[-1] for x in vals), key=lambda k: sum(x[-1] == k for x in vals))
    print([x for x in vals if x[-1] == u][-1])
else:   # 20:1x 코디: 실패 원인 확인용 — 마지막 코인 영역 크롭을 t2/coin_fail.png 로, OCR 원문을 함께 출력
    try: shutil.copy(os.path.join(os.environ.get("TEMP", "."), "t2_coin.png"), "D:/Temp/freecash-work/t2/coin_fail.png")
    except Exception: pass
    print("None raw=%r" % RAW)
