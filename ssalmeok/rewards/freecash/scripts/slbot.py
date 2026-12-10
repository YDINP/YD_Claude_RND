# 레전드 오브 슬라임(방치형) 보조: 퀘스트 바 «받기» → 공격력 강화 ×2 → 체력 강화 ×1 을 사람 속도로 반복.
# 좌표는 전체 화면(세로 게임, 내용 x 738~2208) 기준. 2분마다 스테이지 글자를 OCR 로 읽어 기록(속도 측정용).
# 사용: python slbot.py <초>
import subprocess, time, sys, os
import cv2, re, numpy as np
import payguard, priceguard
ADB = 'adb'
# 작은 이동식 창이면 SL_WIN="x y w h"(예 "5 1180 401 650"). 게임 UI 가 창 비율대로 늘어나므로 전체 화면(738~2208 × 0~1840) 상대 위치로 환산
_W = [int(v) for v in os.environ.get('SL_WIN', '738 0 1470 1840').split()]
def M(x, y): return int(_W[0] + (x - 738) / 1470 * _W[2]), int(_W[1] + y / 1840 * _W[3])
SC = _W[2] / 1470
QUEST = (1470, 906)     # 퀘스트 바(받기) — 튜토리얼 대사 넘기기도 겸함
ATK = (1816, 1208)      # 공격력 강화
HP = (1816, 1352)       # 체력 강화
CLOSE = (1472, 1480)    # «새로운 콘텐츠» 등 안내 팝업의 분홍 X (팝업 없을 땐 잠긴 체력 회복 줄 글자 = 무해)

def focused():
    p = subprocess.run([ADB, 'shell', 'dumpsys window | grep mCurrentFocus'], capture_output=True, text=True)
    return 'slimeidle' in p.stdout

def tap(x, y):
    if priceguard.price_near(int(x), int(y), log=log): return  # 가격 글자 근처는 안 누름
    fx, fy = M(1470, 300)
    pre = '' if focused() else f'input tap {fx} {fy}; sleep 0.3; '  # 하늘(빈 곳)로 포커스 회수
    subprocess.run([ADB, 'shell', pre + f'input tap {int(x)} {int(y)}'])

def shot():
    b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    priceguard.LAST = cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None
    return priceguard.LAST

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def hand(img):
    # 튜토리얼 파란 손가락(HSV 색상 95~108, 채도>90, B>240) → 손가락 끝 좌표. 위로 가리키면 맨 위, 아래로면 맨 아래
    h = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    m = ((h[..., 0] >= 95) & (h[..., 0] <= 108) & (h[..., 1] > 90) & (img[..., 0] > 240)).astype(np.uint8) * 255
    m[:, :_W[0]] = 0; m[:, _W[0] + _W[2]:] = 0; m[:_W[1]] = 0; m[_W[1] + _W[3]:] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    for i in range(1, n):
        x, y, w, hh, area = st[i]
        if 2500 * SC * SC < area < 9000 * SC * SC and 70 * SC < w < 160 * SC and 80 * SC * 0.6 < hh < 180 * SC * 1.6:
            blob = lab[y:y + hh, x:x + w] == i
            top_w = blob[:hh // 3].sum(); bot_w = blob[-hh // 3:].sum()
            if top_w < bot_w:  # 위로 가리킴
                xs = np.where(blob[0])[0]; return int(x + xs.mean()), int(y - 75 * SC)
            xs = np.where(blob[-1])[0]
            return int(x + xs.mean()), min(int(y + hh + 75 * SC), _W[1] + _W[3] - int(60 * SC))  # 화면 밖으로 나가지 않게
    return None

def pinkx(img):
    # 슬라임 팝업의 분홍 동그란 X(HSV 색상 165~178, 채도>130, 명도>170, 거의 정사각) → 중심
    h = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    m = ((h[..., 0] >= 165) & (h[..., 0] <= 178) & (h[..., 1] > 130) & (h[..., 2] > 170)).astype(np.uint8) * 255
    m[:, :_W[0]] = 0; m[:, _W[0] + _W[2]:] = 0; m[:_W[1]] = 0; m[_W[1] + _W[3]:] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, _, st, c = cv2.connectedComponentsWithStats(m)
    ok = [i for i in range(1, n) if 70 * SC < st[i][2] < 200 * SC and 0.75 < st[i][2] / max(st[i][3], 1) < 1.33 and st[i][4] > 0.4 * st[i][2] * st[i][3]]
    if ok:  # 가장 큰 것 = 진짜 X (작은 창에서 왼쪽 아래 빨간 알림 점을 먼저 골라 길드 화면을 못 닫던 것, 12/10 00:14)
        i = max(ok, key=lambda i: st[i][4])
        return int(c[i][0]), int(c[i][1])
    return None

def paid(img, x, y, w, hh, ocr):
    # 초록 버튼 안 글자가 가격(₩17,000 등)이면 결제 버튼 — 절대 누르지 않음(12/9 04:42 방치 보상 창 «광고 평생 스킵 ₩17,000» 결제 시트가 열린 사건)
    crop = img[max(0, y - 4):y + hh + 4, max(0, x - 4):x + w + 4]
    if crop.size == 0: return True
    big = cv2.resize(crop, None, fx=3, fy=3) if crop.shape[1] < 300 else crop
    t = ' '.join(ocr.readtext(big, detail=0)) if ocr else ''
    return bool(re.search(r'[₩W]\s*\d|\d\s*[,.]\s*\d{3}|\d{4,}', t))

def safe_tap(img, x, y, ocr, why=''):
    # 누를 자리 주변에 가격(₩·17,000 등)이 보이면 결제 배너·버튼 → 누르지 않음
    if img is not None and ocr is not None:
        ry = max(30, int(110 * SC))
        crop = img[max(0, y - ry):y + ry, _W[0]:_W[0] + _W[2]]  # 가로는 창 전체(가격이 배너 오른쪽 끝에 있음)
        big = cv2.resize(crop, None, fx=3, fy=3) if crop.shape[1] < 300 else crop
        t = ' '.join(ocr.readtext(big, detail=0))
        pat = payguard.PRICE.pattern if why == 'pinkx' else r'[₩W]\s*\d|\d\s*[,.]\s*\d{3}|\d{4,}'  # 분홍 동그라미 X 는 결제 버튼이 아님 — 옆 능력치(8.484 등)로 막히던 것(12/9 18:27 새 콘텐츠 팝업에 갇힘), ₩ 만 봄
        if re.search(pat, t):
            if why != 'close': log('SKIP paid area', why, (x, y), t[:40])  # 'close' 는 본 화면 매 턴 예방 탭이라 옆 능력치 숫자로 늘 걸림 — 로그 소음(코디 12/9 22:14 오해)
            return False
    tap(x, y); return True

def green_btn(img, ocr=None):
    # 결과·획득 창의 큰 초록 버튼(확인 등) — 화면 아래 절반에서 가장 큰 초록 덩어리. 가격이 적힌 버튼은 제외
    g = ((img[..., 1] > 150) & (img[..., 0] < 120) & (img[..., 2] < 150)).astype(np.uint8) * 255
    g[:, :_W[0]] = 0; g[:, _W[0] + _W[2]:] = 0; g[:_W[1] + _W[3] // 2] = 0; g[_W[1] + _W[3]:] = 0
    n, _, st, c = cv2.connectedComponentsWithStats(g)
    cands = []
    for i in range(1, n):
        x, y, w, hh, area = st[i]
        if w > 200 * SC and 60 * SC < hh < 200 * SC: cands.append((area, c[i], (x, y, w, hh)))
    for area, cc, (x, y, w, hh) in sorted(cands, key=lambda t: -t[0]):
        if ocr is None or paid(img, x, y, w, hh, ocr): continue  # OCR 없으면 누르지 않음
        return (int(cc[0]), int(cc[1]))
    return None

def is_main(img):
    # 메인 화면 = 공격력·체력 «강화» 초록 버튼이 보임(상점·소환 창에선 ₩ 유료 버튼이 근처라 평소 탭 금지)
    # 네 줄(공격력·체력·체력 회복·공격속도) 중 하나라도 초록 강화 버튼이면 메인(공격력 Lv100 이면 그 버튼이 어두워짐)
    gray = 0
    for x, y in ((1816, 1208), (1816, 1352), (1816, 1496), (1816, 1640)):
        (a, b) = M(x, y); d = max(8, int(30 * SC)); e = max(20, int(120 * SC))
        r = img[b - d:b + d, a - e:a + e].reshape(-1, 3).astype(int)
        if ((r[:, 1] > 150) & (r[:, 0] < 120) & (r[:, 2] < 150)).mean() >= 0.4: return True
        gray += ((abs(r[:, 0] - r[:, 1]) < 15) & (abs(r[:, 1] - r[:, 2]) < 15) & (r[:, 1] > 110) & (r[:, 1] < 175)).mean() >= 0.4
    return gray >= 3  # 골드가 모자라 강화 버튼이 모두 회색이어도 메인(회색 버튼 3줄 이상)

def keep_window():
    # 12/9 10:40 Knock Out 이 다시 켜질 때 슬라임 창이 큰 자리로 튀어 광고 닫기 버튼을 가림 → 창 자리 되돌림
    if 'SL_WIN' not in os.environ: return
    p = subprocess.run([ADB, 'shell', 'dumpsys activity activities'], capture_output=True, text=True, encoding='utf-8', errors='ignore').stdout
    m = re.search(r'Task\{\w+ #(\d+) type=standard A=\d+:com\.loadcomplete\.slimeidle[\s\S]*?mBounds=Rect\((\d+), (\d+) - (\d+), (\d+)\)', p)
    if not m: return
    want = (_W[0], _W[1], _W[0] + _W[2], _W[1] + _W[3])
    got = tuple(int(v) for v in m.groups()[1:])
    if got != want:
        subprocess.run([ADB, 'shell', f'am task resize {m.group(1)} {want[0]} {want[1]} {want[2]} {want[3]}']); log('window moved', got, '-> resize', want)

def atk_open(img):  # 공격력 강화 버튼이 밝은 초록이면 열림, 어두운 초록(잠금 글자 위)이면 잠김(체력 Lv 마디). 못 읽으면 None
    if img is None: return None
    x0, y0 = P(135, 1596); x1, y1 = P(290, 1614)
    if (img[y0:y1, x0:x1].min(axis=2) > 200).sum() > 80: return False  # 공격 줄 위 흰 잠금 글자 «체력 Lv N 달성 시 잠금 해제»(17:03 골드 부족이면 버튼이 회색이라 색만으론 못 가림)
    x, y = P(300, 1600); b, g, r = (int(v) for v in img[y, x])
    if g > 140 and g - r > 80: return True
    if g < 100 and g - r > 25: return False
    return None

def P(x, y): return _W[0] + x - 5, _W[1] + y - 1180  # 작은 창(5,1180) 기준으로 잰 화면 좌표(12/10 11:2x 손작업)

def rtap(x, y, w=2.0):  # 위치를 아는 닫기·탭 버튼(가격 가드 생략 — 패스 X 옆에 ₩ 글자가 있어 가드가 막음)
    open('D:/Temp/freecash-work/t1/sl_busy', 'w').write(str(time.time()))  # shbot 이 이 동안 포커스를 안 가져감
    fx, fy = M(1470, 300)
    subprocess.run([ADB, 'shell', ('' if focused() else f'input tap {fx} {fy}; sleep 0.3; ') + f'input tap {int(x)} {int(y)}']); time.sleep(w)

def red_dots(img, x0, y0, x1, y1):  # 빨간 알림 점(카드 왼쪽 위) 중심들
    m = ((img[y0:y1, x0:x1, 2] > 200) & (img[y0:y1, x0:x1, 1] < 70) & (img[y0:y1, x0:x1, 0] < 70)).astype(np.uint8)
    n, _, st, cen = cv2.connectedComponentsWithStats(m)
    return [(int(cen[i][0]) + x0, int(cen[i][1]) + y0) for i in range(1, n) if 12 <= st[i][4] <= 400]

def crit_dmg():  # 코디 20:5x: 치명타 피해(Lv1 단가 4 → 610, 전투력 7.26C→13.2C, 77 돌파)·더블샷이 2.5h 방치 → 잡일마다 몰아서
    x, y = P(200, 1600); x2, y2 = P(200, 1800)
    for _ in range(2): subprocess.run([ADB, 'shell', f'input swipe {x} {y} {x2} {y2} 300']); time.sleep(1.5)  # 목록 맨 위로
    a, b = P(200, 1740); c, d = P(200, 1600); img = None; base = None
    for k in range(3):  # 코디 21:5x: 천천히 140px 씩 최대 3회 → '치명타 피해 Lv800 달성 시' 흰 잠금 글자 띠를 찾아 그 아래 줄 = 치명타 피해
        subprocess.run([ADB, 'shell', f'input swipe {a} {b} {c} {d} 2500']); time.sleep(2); img = shot()
        if img is None: continue
        x0, _ = P(135, 0); x1, _ = P(290, 0)
        for fy in range(P(0, 1590)[1], P(0, 1740)[1], 4):  # 22:5x 고정 위치(1647)가 어긋남 → 세로로 훑어 '주황 불꽃 아이콘 + 오른쪽 초록/회색 버튼' 줄을 찾음
            fx = P(327, 0)[0]; r_ = img[fy - 8:fy + 8, fx - 40:fx + 40].reshape(-1, 3).astype(int)
            ic = img[fy - 12:fy + 12, P(40, 0)[0] - 15:P(40, 0)[0] + 15].reshape(-1, 3).astype(int)
            if (((r_[:, 1] > 140) & (r_[:, 1] - r_[:, 2] > 80)).mean() > 0.3 or ((abs(r_[:, 0] - r_[:, 1]) < 15) & (abs(r_[:, 1] - r_[:, 2]) < 15)).mean() > 0.3) and ((ic[:, 2] > 200) & (ic[:, 1] > 90) & (ic[:, 1] < 190) & (ic[:, 0] < 90)).mean() > 0.1:
                base = fy - 45; break
        if base: break
        for yy in range(P(0, 1585)[1], P(0, 1760)[1], 3):
            if (img[yy:yy + 14, x0:x1].min(axis=2) > 200).sum() > 80: base = yy + 7; break
        if base: break
    if base is None and img is not None:  # 코디 04:3x: 아이콘 색 판정 실패('crit rows not found') → 줄 이름 글자 '치명타 피해'를 OCR 로 찾음
        fx = P(327, 0)[0]; runs = []; cur = None
        for yy in range(P(0, 1585)[1], P(0, 1760)[1], 2):  # 버튼(초록/회색) 세로 구간 → 줄 중심들
            r_ = img[yy, fx - 40:fx + 40].astype(int); on = (((r_[:, 1] > 140) & (r_[:, 1] - r_[:, 2] > 80)).mean() > 0.5) or (((abs(r_[:, 0] - r_[:, 1]) < 15) & (abs(r_[:, 1] - r_[:, 2]) < 15) & (r_[:, 1] > 40) & (r_[:, 1] < 140)).mean() > 0.5)
            if on and cur is None: cur = yy
            if not on and cur is not None: runs.append((cur + yy) // 2); cur = None
        mg_ = []
        for r0 in runs:
            if mg_ and r0 - mg_[-1][-1] < 30: mg_[-1].append(r0)
            else: mg_.append([r0])
        runs = [sum(g) // len(g) for g in mg_]
        for c_ in runs:  # 치명타 피해 값은 '2.58A%' 처럼 단위 글자+% (확률·더블샷은 숫자%)
            if priceguard.price_near(P(110, 0)[0], c_ + 12, 75, 28, img=img, log=lambda *a: None, pat=re.compile(r'\d[A-Z]\s*%')): base = c_ - 45; log('crit rows: value OCR at', c_); break
    if base is None: log('crit rows: lock text band not found'); [subprocess.run([ADB, 'shell', f'input swipe {x} {y} {x2} {y2} 300']) for _ in range(2)]; return
    rows = tuple(r for r in ((P(327, 0)[0], base + 45, 200, 'crit dmg'),) if r[1] < P(0, 1760)[1])  # 22:4x 길드 창설 화면이 두 번 열림 — 더블샷(+95) 탭이 아래 탭 줄(길드)에 닿은 것으로 보임 → 더블샷 제외(단가 x1.2 라 가치도 낮음), 탭 y 는 1760 위만
    for (rx, ry, n, name) in rows:  # 21:1x 비용 추정: 치명타 피해 Lv800 까지 약 2.3B(싸다, 확률 줄 해제), 더블샷은 레벨당 x1.2 라 1001 은 불가 → 치명타 피해 우선
        tx, ty = rx, ry
        if img is not None:
            r_ = img[ty - 8:ty + 8, tx - 40:tx + 40].reshape(-1, 3).astype(int)  # 버튼 글자(검정) 피해 영역 비율로(20:57 글자 픽셀 (0,0,0) 로 오판)
            gr = ((r_[:, 1] > 140) & (r_[:, 1] - r_[:, 2] > 80)).mean(); gy = ((abs(r_[:, 0] - r_[:, 1]) < 15) & (abs(r_[:, 1] - r_[:, 2]) < 15) & (r_[:, 1] > 40) & (r_[:, 1] < 140)).mean()
            if gr < 0.3 and gy < 0.3:  # 아이콘으로 찾은 줄이 어긋남 → 버튼 줄 + 값 'nA%' OCR 로 다시
                ty = None; fx = P(327, 0)[0]
                for att in range(2):  # 06:12 치명 피해 줄이 창 아래 끝(y>1760)에 걸려 못 찾음 → 한 번 더 천천히 올려 재탐색
                  if att: s0, s1 = P(200, 1740), P(200, 1690); subprocess.run([ADB, 'shell', f'input swipe {s0[0]} {s0[1]} {s1[0]} {s1[1]} 2500']); time.sleep(2); img = shot()  # 50px 만(140px 는 지나침, 06:13)
                  if img is None or ty is not None: break
                  runs = []; cur = None
                  for yy in range(P(0, 1585)[1], P(0, 1760)[1], 2):
                      q_ = img[yy, fx - 40:fx + 40].astype(int); on = (((q_[:, 1] > 140) & (q_[:, 1] - q_[:, 2] > 80)).mean() > 0.5) or (((abs(q_[:, 0] - q_[:, 1]) < 15) & (abs(q_[:, 1] - q_[:, 2]) < 15) & (q_[:, 1] > 40) & (q_[:, 1] < 140)).mean() > 0.5)
                      if on and cur is None: cur = yy
                      if not on and cur is not None: runs.append((cur + yy) // 2); cur = None
                  mg_ = []
                  for r0 in runs:
                      if mg_ and r0 - mg_[-1][-1] < 30: mg_[-1].append(r0)
                      else: mg_.append([r0])
                  for c_ in [sum(g) // len(g) for g in mg_]:
                      if priceguard.price_near(P(110, 0)[0], c_ + 12, 75, 28, img=img, log=lambda *a: None, pat=re.compile(r'\d[A-Z]\s*%')): ty = c_; break
                if ty is None: cv2.imwrite('D:/Temp/freecash-work/t1/sl_crit_fail.png', img); log('crit rows not found at', name, round(gr, 2), round(gy, 2), 'runs', [sum(g) // len(g) for g in mg_]); break
                log('crit rows: value OCR at', ty)  # 초록(가능)·회색(골드 부족) 버튼이 아니면 줄 위치가 어긋난 것 → 안 누름
        subprocess.run([ADB, 'shell', ';'.join([f'input tap {tx} {ty}; sleep 0.08'] * n)]); log('chore:', name, 'x', n)
    for _ in range(2): subprocess.run([ADB, 'shell', f'input swipe {x} {y} {x2} {y2} 300']); time.sleep(1.5)  # 다시 맨 위(공격·체력 줄)

def daily_free():  # 코디 00:3x: 숨은 무료분 — 일일 퀘스트 '모두 받기'(광고 ▶ 줄 제외) + 도감 4탭 초록 '강화'(무료). 12/11 00:2x 38.9C→92.7C
    def gr(im, x, y): b_, g_, r_ = (int(v) for v in im[y, x]); return g_ > 150 and r_ < 140 and b_ < 150
    rtap(365, 1258, 3); im = shot()  # 오른쪽 첫 아이콘 = 일일 퀘스트
    if im is not None and gr(im, 207, 1717) and not priceguard.price_near(207, 1600, 200, 150, img=im, log=lambda *a: None):
        rtap(207, 1717, 3)
        for _ in range(5): rtap(207, 1503, 1.2)  # 젬 상자 강화 탭
        rtap(207, 1714, 2.5); rtap(207, 1650, 2); log('chore: daily quest claim all')
    rtap(207, 1782, 2.5)
    rtap(365, 1296, 3)  # 오른쪽 둘째 아이콘 = 도감
    n = 0
    for tx in (56, 133, 207, 280):
        rtap(tx, 1777, 2)
        for _ in range(6):
            im = shot(); hit = None
            if im is None: break
            for y in range(1380, 1720, 6):
                if gr(im, 300, y) and gr(im, 340, y) and gr(im, 316, y): hit = y + 8; break
            if not hit or priceguard.price_near(316, hit, 120, 30, img=im, log=lambda *a: None): break
            rtap(316, hit, 1.8); n += 1
    rtap(354, 1777, 2.5); log('chore: collection upgrades', n)

def chores():  # 코디 11:3x: 30분마다 장비 새 장착·일괄 합성 + 광산 개발 보상 + 패스 일일 퀘(무료분)
    try: daily_free()
    except Exception as e: log('daily_free error', e)
    rtap(*P(46, 1255), 3); img = shot(); cx, cy = P(125, 1605)  # 방치 보상 상자(왼쪽 위) → 초록 «확인»만(보너스 광고·₩ 상품 안 누름) — 15:3x 720분 221B
    if img is not None and img[cy, cx][1] > 150 and img[cy, cx][2] < 120 and img[cy, cx][0] < 140:
        rtap(cx, cy); log('chore: idle reward'); chores.grew = True  # 옆 ₩ 상품 글자 때문에 가격 가드가 막아 위치 고정 탭
        rtap(*P(205, 1770), 2); ax, ay = P(330, 1600) if atk_open(shot()) is not False else P(330, 1650)
        subprocess.run([ADB, 'shell', ';'.join([f'input tap {ax} {ay}; sleep 0.15'] * 80)])  # 받은 골드를 바로 공격 강화
    rtap(*P(205, 1770), 2); crit_dmg()
    rtap(*P(205, 1770), 2)
    rtap(*P(60, 1795), 3)  # 홈 탭 → 슬라임 창
    for slot in ((275, 1315), (330, 1315)):  # 무기·방어구
        rtap(*P(*slot), 2.5); img = shot()
        if img is None: continue
        gx0, gy0 = P(40, 1440); gx1, gy1 = P(375, 1690)
        for d in red_dots(img, gx0, gy0, gx1, gy1)[:2]:
            tap(d[0] + 18, d[1] + 17); time.sleep(1.5); i2 = shot()
            bx, by = P(150, 1405)
            if i2 is not None and i2[by, bx][0] > 200 and i2[by, bx][2] < 120: tap(bx, by); log('chore: equip', slot, d); chores.grew = True; time.sleep(1.5)
        img = shot(); mx, my = P(265, 1735)
        if img is not None and red_dots(img, mx - 60, my - 30, mx - 30, my - 5):
            tap(mx, my); time.sleep(3); rtap(*P(205, 1677)); log('chore: bulk merge', slot); chores.grew = True
        rtap(*P(205, 1785))
    rtap(*P(145, 1735), 2.5); img = shot(); mx, my = P(265, 1680)  # 스킬 탭 → 일괄 합성(빨간 점일 때만, 14:0x 에픽 스킬 2개 올라 73 돌파)
    if img is not None and red_dots(img, mx - 60, my - 30, mx - 30, my - 5):
        tap(mx, my); time.sleep(3); rtap(*P(205, 1677)); log('chore: skill bulk merge'); chores.grew = True
    rtap(*P(205, 1735), 2.5); img = shot()  # 동료 탭 → 일괄 합성(빨간 점일 때만)
    if img is not None and red_dots(img, mx - 60, my - 30, mx - 30, my - 5):
        tap(mx, my); time.sleep(3); rtap(*P(205, 1677)); log('chore: companion bulk merge'); chores.grew = True
    rtap(*P(60, 1795), 3)  # 슬라임 창 닫기
    rtap(*P(175, 1795), 3); rtap(*P(300, 1660), 3)  # 마을 → 광산
    rtap(*P(285, 1315), 2.5); tap(*P(205, 1767)); time.sleep(2); rtap(*P(205, 1767)); rtap(*P(338, 1767)); log('chore: mine rewards')
    rtap(*P(340, 1795), 3); rtap(*P(50, 1795), 3); rtap(*P(60, 1795), 3)  # 광산 나가기 → 홈 → 슬라임 창 닫기
    pass  # 21:45·21:56 '패스 일일 퀘' 직후 Play 스토어(결제 쪽) 열림 2회 → 이 잡일 중단(패스 화면의 유료 구매 자리를 맹목 탭한 것으로 보임)  # 패스 → 퀘스트 탭 → 첫 칸(완료분만 받아짐) → X

def main(dur):
    import easyocr, re
    ocr = easyocr.Reader(['en'], gpu=True, verbose=False)
    chores.next = time.time() + 240  # 코디 03:4x: 시작하자마자 잡일(5분)로 단계 기록이 비던 것 → 첫 단계 읽기 뒤로 미룸
    end = time.time() + dur; ad_since = None; last_ocr = 0; prev = os.environ.get('SL_STAGE'); last_hp = None; hand_rep = 0; off = 0; stage_since = time.time() - (1801 if os.environ.get('SL_STUCK') else 0)  # SL_STUCK=1 = 이미 정체 중으로 시작 / SL_STAGE = 시작 스테이지(첫 OCR 오독 방지)
    while time.time() < end:
        if payguard.vending_guard('slbot', log): continue  # Play 스토어·결제 시트가 위면 뒤로+5분 정지
        try:  # 포커스 교대: Pixel Flow 차례(pfbot 가 pf.focus 를 막 갱신)면 슬라임 창을 건드리지 않음
            tf = os.environ.get('SL_TURN_FROM')  # SH 와 시간 나눔: 180초 중 이 초부터 슬라임 차례(shbot SH_TURN 과 같게). pf.focus 15초 규칙으로는 10초 차례가 0초가 됨(07:55~)
            yld = os.path.exists('D:/Temp/freecash-work/t1/sh_yield') and time.time() - os.path.getmtime('D:/Temp/freecash-work/t1/sh_yield') < 15  # SH 가 키트 대기 중이면 슬라임 차례
            if tf and not yld and time.time() % 180 < int(tf) and time.time() - os.path.getmtime('D:/Temp/freecash-work/t1/pf.focus') < 60: time.sleep(2); continue
            if not tf and time.time() - os.path.getmtime('D:/Temp/freecash-work/t1/pf.focus') < 15: time.sleep(5); continue
        except OSError: pass
        keep_window()
        acts = subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep topResumedActivity'], capture_output=True, text=True).stdout
        if 'slimeidle' not in acts or 'UnityPlayerActivityExtension' not in acts:
            # 12/9 17:59 슬라임 창의 설치 광고를 «튜토리얼 손»으로 읽고 탭 → 스토어가 열림. 광고 중엔 탭 금지.
            # 광고 위에서 force-stop 하면 Unity 앱이 몇 시간 흰 화면(태블릿2 교훈) → 30초마다 뒤로, 5분 넘으면 그때 재시작
            ad_since = ad_since or time.time(); el = time.time() - ad_since
            if el > 300:
                log('slime ad 5min -> restart')
                subprocess.run([ADB, 'shell', 'am force-stop com.loadcomplete.slimeidle']); time.sleep(2)
                subprocess.run([ADB, 'shell', 'am start --windowingMode 5 -n com.loadcomplete.slimeidle/com.loadcomplete.UnityPlayerActivityExtension'], capture_output=True)
                ad_since = None; time.sleep(25)
            else:
                if focused(): subprocess.run([ADB, 'shell', 'input keyevent 4']); log('slime ad/other activity -> back', int(el))  # 뒤로는 슬라임 포커스일 때만(코디 04:34, 다른 창 종료창 방지)
                else: log('slime not on top, not focused -> no back', int(el))
                time.sleep(30)
            continue
        ad_since = None
        img = shot()
        if img is not None:
            (a0, b0), (a1, b1) = M(738, 0), M(2208, 1840)
            if img[b0:b1, a0:a1].mean() < 35 and pinkx(img) is None:  # 어두운 팝업 배경(새 콘텐츠 «연금술» 등)은 절전 화면이 아님 — 분홍 X 가 있으면 아래에서 닫기
                # 게임 자체 절전 화면(검은 바탕 «밀어서 절전 모드 해제») → 밀어서 해제
                (sx, sy), (ex, ey) = M(1140, 1346), M(2080, 1346)  # 손잡이(슬라임 아이콘) 왼쪽 끝에서 시작해야 풀림
                subprocess.run([ADB, 'shell', f'input swipe {sx} {sy} {ex} {ey} 900']); log('unlock power save'); time.sleep(2); continue
        hp = hand(img) if img is not None else None
        if hp and not (last_hp and abs(hp[0] - last_hp[0]) < 15 and abs(hp[1] - last_hp[1]) < 15 and hand_rep >= 3):
            hand_rep = hand_rep + 1 if last_hp and abs(hp[0] - last_hp[0]) < 15 and abs(hp[1] - last_hp[1]) < 15 else 1
            last_hp = hp; log('tutorial hand', hp); tap(*hp); time.sleep(2.0); continue
        # 같은 자리 3번 눌러도 그대로면 그 «손가락»은 무시(파란 헬멧 등 오인) — 자리가 바뀔 때까지 평소 처리
        if img is not None and not is_main(img):
            off += 1
            bx_, by_ = P(112, 1530); cx_, cy_ = P(225, 1530)
            b_, c_ = img[by_, bx_], img[cy_, cx_]
            if b_[0] > 180 and b_[2] < 120 and c_[2] > 180 and c_[0] > 90 and c_[1] < 140:  # «게임 종료 하시겠습니까?» (어딘가의 뒤로) → 취소(12:24, 28회 갇힘)
                rtap(cx_, cy_); log('quit dialog -> cancel'); off = 0; continue
            if off % 20 == 10:  # 코디 04:2x: 리그 '이름 변경' 팝업에 30분 갇힘 → 10회면 BACK + 오른쪽 아래 나가기 문
                subprocess.run([ADB, 'shell', 'input keyevent 4']); time.sleep(2); rtap(*P(350, 1772), 2); log('not main 10 -> BACK + exit door'); continue
            if off % 20 == 0:  # 20회 연속 메인 아님 → 화면 저장 + 홈 탭 + 아래 X 순회(코디 12:25)
                cv2.imencode('.png', img[_W[1] - 30:_W[1] + _W[3] + 10, 0:_W[0] + _W[2] + 50])[1].tofile('D:/Temp/freecash-work/t1/sl_nm20.png')
                open('D:/Temp/freecash-work/t1/decision.log', 'a').write(time.strftime('%H:%M') + f' ⚠ 슬라임 메인 아님 {off}회 — t1/sl_nm20.png' + chr(10))
                rtap(*P(60, 1795), 3); rtap(*P(205, 1785), 2); rtap(*P(338, 1767), 2); log('not main 20 -> home/X cycle'); continue
            # 메인이 아니면 아래쪽 X 만, 3번째엔 상점 나가기 문(오른쪽 아래) — 상점 안 ₩ 버튼 근처는 누르지 않음
            nav = [t for t in getattr(main, 'nav', []) if time.time() - t < 300]; main.nav = nav
            if len(nav) >= 6:  # 코디 19:4x: '홈 탭'·'분홍 X' 5분 안 6회 넘음 = 왕복 루프(19:0x~19:30 광산 25분) → 광산 나가기 1회 → 4초 뒤 아직이면 BACK, 잡일 30분 중단
                main.nav = []; chores.next = time.time() + 1800; rtap(*P(340, 1793), 4); i2 = shot()
                subprocess.run([ADB, 'shell', 'input keyevent 4']); time.sleep(2)  # 종료 대화상자가 뜨면 위 quit dialog 처리가 '취소'
                log('nav loop detected -> mine exit + BACK, chores paused 30min'); open('D:/Temp/freecash-work/t1/decision.log', 'a').write(time.strftime('%H:%M') + ' 슬라임 화면 왕복 루프 감지 → 광산 나가기+뒤로, 잡일 30분 중단' + chr(10)); continue
            if off == 1 and 'SL_WIN' in os.environ and time.time() - getattr(main, 'px_at', 0) > 15:  # 19:0x~19:30 광산 나가기(분홍) 직후 홈 탭이 다시 광산으로 보내 25분 왕복 → 분홍 X 직후엔 홈 탭 생략  # 마을(연구·광산) 화면에서 초록 «광산» 을 눌러 광산↔마을 왕복하던 루프(12/9 18:08) → 먼저 왼쪽 아래 홈(슬라임) 탭
                main.nav = getattr(main, 'nav', []) + [time.time()]; tap(_W[0] + 47, _W[1] + 615); log('home tab'); time.sleep(3); continue
            if priceguard.price_near(*P(205, 1238), 80, 18, img=img, log=lambda *a: None, pat=re.compile(r'방치\s*보상')):  # 05:0x 방치 보상 창(아래 ₩39,900 배너)에서 초록 '확인'을 가격 가드가 막아 nav loop → 위치 고정 '확인'(왼쪽)만
                cx_, cy_ = P(125, 1611); rtap(cx_, cy_, 2); rtap(*P(207, 1780), 2); log('idle reward popup -> confirm (left, not bonus ad)'); continue
            gb = green_btn(img, ocr)
            if gb and off % 2 == 1:  # 코디 00:0x: 창 어디든 가격·구매·소환 글자가 있으면 초록 금지(23:58 소환 '10회 소환' → ₩3,000 부족 팝업, 23:57 '마지막 구매 기회 ₩17,000')
                bad = priceguard.price_near(_W[0] + _W[2] // 2, _W[1] + _W[3] // 2, _W[2] // 2, _W[3] // 2, img=img, log=lambda *a: None, pat=re.compile(r'[₩₩]|\d\s*원|KRW|구매|구입|소환|결제|\d{1,3}[,.]\d{3}'))
                if bad: log('SKIP green button: price/purchase/summon text on screen', repr(bad[:40])); gb = None
                else: tap(*gb); log('tap green button', gb); time.sleep(3); continue
            px = pinkx(img)
            if px and 170 <= px[0] <= 250 and 1600 <= px[1] <= 1810 and priceguard.ad_near(px[0], px[1], img=img, log=log): log('SKIP pink X in ad zone', px); px = None  # 코디 00:0x: 구매 팝업(₩ 근처)은 분홍 X 로 닫는 게 맞음 — 가격 글자로는 막지 않음(00:00 ₩3,000 팝업에서 30회 헛돎)  # 하단 가운데 분홍 X(09:12 스토어 열림, 09:52 1648 통과)는 주변에 광고·가격 글자 없을 때만
            if px and px[0] > 300:  # 홈 화면(강화 줄이 보임)인데 메인 판정만 실패한 경우 오른쪽 아래 분홍 = 상점 아이콘 → 누르면 상점→홈 왕복(19:4x)
                hx_, hy_ = P(300, 1640); b_, g_, r_ = (int(v) for v in img[hy_, hx_])
                shop_ = priceguard.price_near(hx_, hy_, 150, 60, img=img, log=lambda *a: None)  # 패키지 상점 안이면 그 자리 초록은 ₩39,900 버튼 → 분홍은 '나가기 문'(01:2x~01:31 40회 갇힘)
                if not shop_ and ((g_ > 140 and g_ - r_ > 80) or (abs(b_ - g_) < 12 and abs(g_ - r_) < 12 and 40 < g_ < 120)): log('SKIP pink at shop icon (home screen visible)', px); px = None
                elif shop_: log('package shop -> exit door', px)
            if px and safe_tap(img, *px, ocr, 'pinkx'): main.px_at = time.time(); main.nav = getattr(main, 'nav', []) + [time.time()]; log('close pink X', px); time.sleep(4); continue
            safe_tap(img, *(M(1472, 1480), M(1472, 1736), M(1888, 1750))[off % 3], ocr, 'rotate'); log('not main screen', off); time.sleep(3); continue
        off = 0
        if 'SL_WIN' in os.environ and time.time() > getattr(chores, 'next', 0):
            chores.next = time.time() + (900 if (time.time() - stage_since > 1800 or os.environ.get('SL_LIGHT')) else 1800); chores.grew = False; chores()
            if chores.grew: stage_since = time.time(); main.boss_next = 0; log('grew -> stall timer reset, boss now')  # 코디 14:5x: 성장했으면 바로 보스
            continue
        if os.environ.get('SL_LIGHT'):  # 코디 06:5x: 슬라임 '잡일만' 모드 — 15분마다 잡일(방치 수령·강화·치명)만, 그 사이엔 손대지 않음
            if time.time() - getattr(main, 'lt', 0) > 900:
                main.lt = time.time(); ax_, ay_ = M(*ATK); cx2, cy2 = P(330, 1740)
                subprocess.run([ADB, 'shell', ';'.join([f'input tap {ax_} {ay_}; sleep 0.12'] * 40 + [f'input tap {cx2} {cy2}; sleep 0.12'] * 20)]); log('light: atk x40 + crit rate x20')
            if time.time() - last_ocr < 600: time.sleep(30); continue  # 10분에 한 번은 아래로 내려가 단계 OCR 기록
        stuck = time.time() - stage_since > 1800  # 같은 단계 30분 넘음(코디 13:4x): 보스 재도전은 15분에 1번, 나머지는 강화·장비
        if not stuck or time.time() > getattr(main, 'boss_next', 0):
            if stuck: main.boss_next = time.time() + 900; log('stuck: boss try (15min)')
            tap(*M(1470, 222 if 'SL_WIN' not in os.environ else 275)); time.sleep(1.0)  # 보스에 지면 뜨는 빨간 보스 아이콘(«다시 도전!» 글자 위) = 재도전, 평소엔 진행 막대. 작은 창은 UI 가 비례로 안 줄어 아이콘이 아래(275)에 — 222 면 랭킹 줄을 눌러 랭킹 화면이 열림
        qx, qy = M(*QUEST); qi = shot()
        if qi is not None:
            q = qi[qy - 4:qy + 4, qx - 60:qx - 20].reshape(-1, 3).astype(int)
            if ((q[:, 2] > 200) & (q[:, 1] > 150) & (q[:, 0] < 130)).mean() > 0.5:  # 노란 «받기» 바일 때만(12/9 17:50 '슬라임 레벨 달성' 같은 이동형 퀘스트를 매 턴 눌러 도감 창만 오가며 강화를 못 함)
                tap(qx, qy); log('quest claim'); time.sleep(1.5)
        main.upg = getattr(main, 'upg', 0) + 1
        if main.upg % 10 == 1: log('upgrade round', main.upg)  # 코디 14:0x: 강화가 로그에 안 보임 → 10회마다 기록
        ui = shot(); ao = atk_open(ui)
        stuck10 = time.time() - stage_since > 600  # 코디 04:3x: 같은 단계 10분 넘으면 공격 한 줄만이 아니라 치명 확률·피해도(3분마다)
        if stuck10 and ui is not None and time.time() - getattr(main, 'cd_at', 0) > 180:
            main.cd_at = time.time(); cx2, cy2 = P(330, 1740); subprocess.run([ADB, 'shell', ';'.join([f'input tap {cx2} {cy2}; sleep 0.1'] * 20)]); crit_dmg(); log('stuck 10min -> crit rate x20 + crit dmg')
        elif ao is not False and ui is not None and time.time() - getattr(main, 'cd_at', 0) > 180:  # 공격 버튼이 회색(골드 부족)이면 치명타 피해 우선(코디 21:5x)
            ax_, ay_ = P(300, 1600); bb_, gg_, rr_ = (int(v) for v in ui[ay_, ax_])
            if abs(bb_ - gg_) < 15 and abs(gg_ - rr_) < 15: main.cd_at = time.time(); crit_dmg()
        if ao is True and not getattr(main, 'unl', False):  # 공격 해제 기록(코디 18:3x: SH 는 22시 Thunder 별 뒤 재개 — 플래그는 그대로)
            main.unl = True; log('attack unlocked'); main.boss_next = 0
            open('D:/Temp/freecash-work/t1/decision.log', 'a').write(time.strftime('%H:%M') + ' 슬라임 공격력 잠금 해제(체력 1500) → 공격 연속·보스' + chr(10))
        if ao is False and main.upg % 10 == 1: log('attack locked (HP Lv 1500 needed) -> HP x30')
        if ao is False: hx, hy = M(*HP); subprocess.run([ADB, 'shell', ';'.join([f'input tap {hx} {hy}; sleep 0.12'] * 30)])  # 코디 17:0x: 잠김이면 체력을 골드 닿는 데까지 몰아서(17:03 11.5B → 체력 +31Lv 로 소진)
        else:
            for _ in range(3): tap(*M(*ATK)); time.sleep(1.2)  # 16:5x 공격력이 '체력 Lv 1500 달성 시 잠금 해제'로 막혀 2.5h 공격 탭이 헛돎 → 잠기면 체력에 몰아줌  # 15:0x 보스전 관찰: 시간 초과(슬라임 생존, 보스 HP 1.67C→~1C 남음) = 화력 부족 → 공격 3 : 체력 1
        if ao is False: tap(*M(*HP)); time.sleep(1.2)  # 코디 20:5x: 공격 열려 있으면 체력 투자 안 함(화력 아님) / 공격력은 체력 Lv 마디(900 등)마다 잠김 → 체력도 공격력만큼(12/9 23:40 공격력 900 잠금으로 골드 1.5B 묵힘)
        cx_, cy_ = P(330, 1740);  # 22:5x M(1816,1640)=(299,1759) 은 아래 탭 줄(길드 아이콘 284,1790) 바로 위라 20탭 중 길드 화면이 열림(22:40·22:49·22:54) → 버튼 가운데 위쪽으로 subprocess.run([ADB, 'shell', ';'.join([f'input tap {cx_} {cy_}; sleep 0.1'] * 20)]); time.sleep(0.5)  # 넷째 줄 치명타 확률 — 코디 22:2x: 1순위로 라운드마다 20탭(잠기면 무해)
        img = shot()
        safe_tap(img, *M(*CLOSE), ocr, 'close'); time.sleep(1.0)
        if 'SL_WIN' not in os.environ: safe_tap(img, *M(1472, 1736), ocr, 'bottomX'); time.sleep(1.0)  # 작은 창에선 이 자리가 열린 길드 탭(12/9 20:17 길드 가입 화면 왕복) / 월드맵 등 큰 창의 아래쪽 분홍 X(평소엔 잠긴 가운데 탭 = 무해)
        if time.time() - last_ocr > 120:
            last_ocr = time.time()
            img = shot()
            if img is None: continue
            if 'SL_WIN' in os.environ:
                # 작은 창: 지역 이름 아래 순위 줄의 두루마리 숫자 = 누적 스테이지(목표 900). 창 기준 x+215~265, y+56~80
                cr = cv2.resize(img[_W[1] + 56:_W[1] + 80, _W[0] + 228:_W[0] + 262], None, fx=6, fy=6, interpolation=cv2.INTER_CUBIC)  # 두루마리 아이콘 가장자리가 들어가면 2를 9로 읽음
                n = ''.join(ocr.readtext(cr, allowlist='0123456789', detail=0))
                mx_ = 1 + int((time.time() - getattr(main, 'st_ok', time.time())) / 60)  # 03:3x 전투력 4배 뒤 2분에 여러 단계 → +1 제한이면 영영 거부(101 고정) → 경과 분당 +1 허용
                if n.isdigit() and (prev or '').isdigit():  # 두루마리 아이콘 끝이 7 로 붙음(10:12 «64»→«764») → 뒤 1~3자리 중 직전값 0~+10 인 것
                    n = next((n[-k:] for k in (len(n), 3, 2) if len(n) >= k and 0 <= int(n[-k:]) - int(prev) <= mx_), n)
                if n.isdigit() and (not (prev or '').isdigit() or 0 <= int(n) - int(prev) <= mx_):
                    main.st_ok = time.time()  # 22:4x 81→83 같은 오독이 +10 범위로 통과 → 2분 간격엔 +1 까지만  # 오독(22→93) 거르기: 직전 값에서 0~10 증가만
                    log('stage', f'{n}/900'); txt = n
                    if txt == prev:
                        log('same stage 2min')
                        if time.time() - stage_since > 3600 and time.time() > getattr(main, 'stall_log', 0): log('STALL stage', txt, '60min — 치명타 확률·소환·퀘스트 수동 점검 필요(12/9 11:30 치명타 Lv1 방치가 원인이었음)'); main.stall_log = time.time() + 3600
                    else: stage_since = time.time()
                    prev = txt; continue
                hc = cv2.resize(img[_W[1] + 38:_W[1] + 64, _W[0] + 215:_W[0] + 285], None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC)  # 22:4x 두루마리 숫자(8px)가 81→80·83 으로 흔들림 → 큰 글씨 머리말 'N-M'(늑대의 밤 1-1)이 바뀌면 +1
                hm = re.search(r'(\d{1,2})-(\d{1,2})', ''.join(ocr.readtext(hc, allowlist='0123456789-', detail=0)))
                if hm and (prev or '').isdigit():
                    h = hm.group(0)
                    if getattr(main, 'hdr', None) is None: main.hdr = h
                    if h != main.hdr and os.environ.get('SL_HDR_COUNT'):  # 05:2x 두루마리 숫자(101)는 지역이 바뀌어도 그대로 → 머리말로 +1 하면 가짜 진척(107). 기본은 머리말 기록만
                        o_ = re.match(r'(\d+)-(\d+)', main.hdr); d_ = int(hm.group(2)) - int(o_.group(2)) if o_ and o_.group(1) == hm.group(1) else 1  # 같은 장이면 M 차이만큼(2-4→2-8 = +4)
                        d_ = d_ if 1 <= d_ <= 10 else 1; main.st_ok = time.time()
                        main.hdr = h; txt = str(int(prev) + d_); log('stage', f'{txt}/900', '(header', h + ')'); stage_since = time.time(); prev = txt; continue
                    if h != getattr(main, 'hdr_seen', None): main.hdr_seen = h; open('D:/Temp/freecash-work/t1/slime_header.txt', 'w').write(h); stage_since = time.time()
                    main.hdr = h; log('stage', f'{prev}/900', '(header', h + ')'); log('same stage 2min'); continue
                log('stage OCR reject', n, 'prev', prev); continue  # 범위 밖(10:12 57→764)은 버림 — 아래 지역 OCR 로 떨어지면 오독이 prev 를 덮었음
            # «몬스터 숲 1-5» 글꼴은 한글 OCR 이 못 읽음 → 숫자만 읽고 마지막 «N-M» (한글 끝 획이 숫자로 붙으면 앞 숫자 한 자리 잘림 주의)
            (a0, b0), (a1, b1) = M(1180, 100), M(1760, 180)
            crop = cv2.resize(img[b0:b1, a0:a1], None, fx=1 / SC, fy=1 / SC)  # 작은 창이면 확대해서 읽기
            raw = ' '.join(ocr.readtext(crop, allowlist='0123456789-', detail=0))
            m = re.findall(r'(\d+)-(\d+)', raw); txt = raw
            if m:
                a, st = m[-1]  # 앞에 한글 획이 숫자로 붙음(«04061-5») → 끝 1~2자리 중 직전 지역과 같거나 +1 인 쪽
                cands = [int(a[-1:]), int(a[-2:])]
                pa = int(prev.split('-')[0]) if prev and '-' in prev else 1
                area = next((c for c in cands if c in (pa, pa + 1)), cands[0])
                txt = f'{area}-{int(st)}'
            log('stage', txt)
            if txt == prev: log('same stage 2min')
            prev = txt

if __name__ == '__main__':
    import botlock; botlock.take('slbot'); main(int(sys.argv[1]))
