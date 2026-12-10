# Knock Out: Physics Puzzle(com.combo.knockout) 자동 플레이 — 전체 화면 전용
# 블록 = 테두리가 정사각(60~130px)인 윤곽, 이웃 블록(약 90px 간격)이 있는 것만(나무·아치 오인 제거).
# 맨 위 줄부터, 가운데에서 먼 블록부터 쏜다. 판이 끝나면 초록 «Play Level N» 버튼.
import subprocess, time, sys, os, re
import cv2, numpy as np
import payguard

ADB = 'adb'
PKG = 'com.combo.knockout'
ADSTOP = 'D:/Temp/freecash-work/t1/kn_adstop.txt'
RWFILE = 'D:/Temp/freecash-work/t1/kn_rw_at.txt'  # 보상형 시각 — 재시작해도 30분 규칙 유지(19:41·19:51 재시작으로 10분 만에 2번)  # 보상형 광고 X 미출현 2연속이면 그날 중단

def shot():
    b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    return cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def focused():
    p = subprocess.run([ADB, 'shell', 'dumpsys window | grep mCurrentFocus'], capture_output=True, text=True)
    return 'knockout' in p.stdout

def top_act():
    p = subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep topResumedActivity'], capture_output=True, text=True)
    acts = [l.split()[2] for l in p.stdout.splitlines() if 'slimeidle' not in l and len(l.split()) > 2]
    return acts[0] if acts else ''

def tap(x, y):
    pre = '' if focused() else 'input tap 2500 300; sleep 0.3; '  # 오른쪽 바깥 여백으로 포커스 회수
    subprocess.run([ADB, 'shell', pre + f'input tap {int(x)} {int(y)}'])

def blocks(img):
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    e = cv2.dilate(cv2.Canny(g, 60, 160), np.ones((3, 3), np.uint8))
    cs, _ = cv2.findContours(e, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    pts = []
    for c in cs:
        x, y, w, h = cv2.boundingRect(c)
        if 60 < w < 130 and 60 < h < 130 and 0.8 < w / h < 1.25 and 740 < x < 2200 and 120 < y < 1350:
            p = (x + w // 2, y + h // 2)
            if all(abs(p[0] - q[0]) > 40 or abs(p[1] - q[1]) > 40 for q in pts): pts.append(p)
    # 이웃(가로·세로 70~115px)이 있는 점만
    keep = [p for p in pts if any(q != p and ((70 < abs(p[0] - q[0]) < 115 and abs(p[1] - q[1]) < 30) or (70 < abs(p[1] - q[1]) < 115 and abs(p[0] - q[0]) < 30)) for q in pts)]
    return keep

def platforms(img):
    # 받침대마다 아래 파란 기둥이 있다 → 기둥(가로 15~60px 파란 띠)을 찾고, 그 꼭대기 위 주황·빨강 막대 → [(y, x0, x1), ...]
    h = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    blue = (h[..., 0] > 95) & (h[..., 0] < 125) & (h[..., 1] > 120)
    orange = (((h[..., 0] <= 30) | (h[..., 0] >= 165)) & (h[..., 1] > 120) & (h[..., 2] > 140))
    poles = []
    for y in range(1350, 1040, -10):  # 아래부터(기둥이 파란 블록·깡통보다 먼저 잡히게)
        row = blue[y, 740:2200].astype(np.int8)
        d = np.diff(np.concatenate(([0], row, [0])))
        for a, b in zip(np.where(d == 1)[0], np.where(d == -1)[0]):
            if 15 <= b - a <= 60:
                cx = 740 + (a + b) // 2
                if blue[y:y + 35, cx - 4:cx + 4].mean() < 0.8: continue  # 기둥은 세로로 35px 넘게 파랗다(L31 짧은 기둥 45px)
                if all(abs(cx - q) > 80 for q in poles): poles.append(cx)
    out = []
    for cx in poles:
        col = blue[900:1400, cx - 5:cx + 5].mean(axis=1) > 0.6
        ys = np.where(col)[0]
        if not len(ys): continue
        k = len(ys) - 1
        while k > 0 and ys[k - 1] == ys[k] - 1: k -= 1
        top = 900 + int(ys[k])
        for y in range(top - 6, top - 40, -3):
            row = orange[y, 740:2200].astype(np.int8)
            d = np.diff(np.concatenate(([0], row, [0])))
            runs = [[740 + a, 740 + b] for a, b in zip(np.where(d == 1)[0], np.where(d == -1)[0]) if b - a > 8]
            merged = []
            for r in runs:  # 블록 그림자 등으로 끊긴 막대를 이어 붙임(틈 60px 이하)
                if merged and r[0] - merged[-1][1] <= 60: merged[-1][1] = r[1]
                else: merged.append(r)
            hit = [r for r in merged if r[1] - r[0] > 100 and r[0] <= cx <= r[1]]
            if hit:
                half = max(cx - hit[0][0], hit[0][1] - cx)  # 받침대는 기둥 기준 좌우 대칭(블록이 가린 쪽은 짧게 잡힘)
                out.append((top - 32, cx - half, cx + half)); break
    return out

def platform(img):
    ps = platforms(img)
    return ps[0] if ps else None

def present(img, x, py):
    # 받침대 바로 위(py-70~py-20)에 무엇이 있나: 윤곽 밀도 또는 풀·하늘이 아닌 색
    box = img[py - 115:py - 70, x - 22:x + 22]  # 받침대 윗면(두꺼우면 py-70 까지)보다 위만 본다
    if box.size == 0: return False
    e = cv2.Canny(cv2.cvtColor(box, cv2.COLOR_BGR2GRAY), 60, 160).mean()
    h = cv2.cvtColor(box, cv2.COLOR_BGR2HSV)
    col = (((h[..., 0] < 30) | (h[..., 0] > 95)) & (h[..., 1] > 110))  # 빨강 포함(받침대 윗면은 위 범위 밖)
    if e > 8 or col.mean() > 0.2: return True  # 빈 배경은 e≈0·col≈0, 깡통은 e≈14·col≈0.35
    # 낮게 누운 작은 물체(깡통 등): 받침대 바로 위 칸, 빨강(받침대 윗면) 위주가 아니고 윤곽·색이 있으면
    lo = img[py - 75:py - 35, x - 22:x + 22]
    if not lo.size: return False
    lh = cv2.cvtColor(lo, cv2.COLOR_BGR2HSV)
    red = (((lh[..., 0] < 8) | (lh[..., 0] > 170)) & (lh[..., 1] > 150)).mean()
    other = (((lh[..., 0] > 95) & (lh[..., 0] < 165)) | ((lh[..., 0] > 15) & (lh[..., 0] < 30))) & (lh[..., 1] > 110)
    return red < 0.45 and other.mean() > 0.25

def height(img, x, py):
    # x 열에 받침대 위로 물체가 얼마나 높이 있나(45px 칸 수)
    n = 0
    for y in range(py - 92, py - 700, -45):
        box = img[y - 22:y + 22, x - 22:x + 22]
        if not box.size: break
        e = cv2.Canny(cv2.cvtColor(box, cv2.COLOR_BGR2GRAY), 60, 160).mean()
        h = cv2.cvtColor(box, cv2.COLOR_BGR2HSV)
        col = (((h[..., 0] < 30) | (h[..., 0] > 95)) & (h[..., 1] > 110)).mean()
        if e > 8 or col > 0.2: n += 1
        else: break
    return n

def target_y(img, x, py):
    # x 열에서 받침대 위로 올라가며 처음 윤곽이 있는 높이(두꺼운 받침대 윗면을 건너뜀)
    for y in range(py - 45, py - 330, -20):
        box = img[y - 25:y + 25, x - 22:x + 22]
        if not box.size: continue
        hh = cv2.cvtColor(box, cv2.COLOR_BGR2HSV)
        red = (((hh[..., 0] < 8) | (hh[..., 0] > 170)) & (hh[..., 1] > 150)).mean()
        if cv2.Canny(cv2.cvtColor(box, cv2.COLOR_BGR2GRAY), 60, 160).mean() > 18 and red < 0.45: return y
    return py - 45

def green_button(img):
    r = img[1000:1750, 900:2050]  # «Continue? Play On» 버튼은 y≈1120
    B, G, R = r[..., 0].astype(int), r[..., 1].astype(int), r[..., 2].astype(int)
    masks = [((G > 170) & (B < 100) & (R < 150)),  # 초록(먼저: «x2 Coins» 파란 광고 버튼보다 Claim 우선)
             ((R > 170) & (G < 70) & (B > 80)) | ((B > 55) & (B < 140) & (G < 75) & (R < 85) & (B - G > 15))]  # 자주(Hard)·짙은 남색(Super Hard)
    for m in masks:
        n, _, st, c = cv2.connectedComponentsWithStats(m.astype(np.uint8))
        for i in range(1, n):
            x, y, w, h, a = st[i]
            if w > 300 and 80 < h < 260:
                box = r[y:y + h, x:x + w]
                if ((box[..., 0] > 225) & (box[..., 1] > 225) & (box[..., 2] > 225)).mean() > 0.04:  # 버튼엔 흰 글자, 초록 블록 더미엔 없음
                    return int(c[i][0]) + 900, int(c[i][1]) + 1000
    return None

def red_x(img):
    # 상품 팝업 오른쪽 위 빨간 동그라미 X(흰 X 무늬) → 중심
    r = img[20:600, 1650:2200]  # 리그 화면 X 는 y≈80 으로 위에 붙어 있음
    m = ((r[..., 2] > 190) & (r[..., 1] < 90) & (r[..., 0] < 90)).astype(np.uint8)
    n, _, st, c = cv2.connectedComponentsWithStats(m)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if 50 < w < 170 and 0.7 < w / max(h, 1) < 1.4 and a > 0.3 * w * h:
            box = r[y:y + h, x:x + w]
            if ((box[..., 0] > 220) & (box[..., 1] > 220) & (box[..., 2] > 220)).mean() > 0.08:  # 흰 X 무늬(빨간 휘장 장식 제외)
                return int(c[i][0]) + 1650, int(c[i][1]) + 20
    return None

_ocr = None
def button_text(img, gb):
    # 초록 버튼 글자(«Play Level 12» / 재시도 등) — 레벨 번호·실패 기록용
    global _ocr
    if _ocr is None:
        import easyocr; _ocr = easyocr.Reader(['en'], gpu=False, verbose=False)
    x, y = gb
    return ' '.join(_ocr.readtext(img[y - 60:y + 60, x - 300:x + 300], detail=0))

def main(dur):
    try: main.rw_at = float(open(RWFILE).read()); main.rw_fail = int(open(RWFILE + '.fail').read())
    except (OSError, ValueError): pass
    end = time.time() + dur; idle = 0; shots = 0; level_start = time.time(); dead = set(); last_key = None; rep = 0; ad_wait = 0; ad_since = None
    while time.time() < end:
        if payguard.vending_guard('knbot', log): continue
        try:  # 코디 23:1x: SH 가 키트 대기(sh_yield 갱신) 중일 때만 Knock Out — 키트 차면 SH 가 앞으로 가져감
            midlv = shots > 0 and time.time() - level_start < 240  # 코디 23:3x: 판 도중이면 끝날 때까지(최대 4분) SH 복귀 미룸 — 버리면 목숨 손해
            if midlv: open('D:/Temp/freecash-work/t1/kn_busy', 'w').write(str(int(level_start)))
            elif os.path.exists('D:/Temp/freecash-work/t1/kn_busy'): os.remove('D:/Temp/freecash-work/t1/kn_busy')
            if not midlv and time.time() - os.path.getmtime('D:/Temp/freecash-work/t1/sh_yield') > 20:
                if time.time() - getattr(main, 'yl_log', 0) > 600: main.yl_log = time.time(); log('SH active -> wait')
                time.sleep(10); continue
        except OSError: pass  # Play 스토어·결제 시트가 위면 뒤로+5분 정지
        # 12/9 10:28 광고 카드가 탭돼 Play 스토어로 넘어감 → 게임 화면(KnockOutActivity)이 아니면 탭하지 않는다
        ta = top_act()
        if shots and 'knockout' not in ta.lower() and 'AdActivity' not in ta and 'applovin' not in ta.lower():
            try:
                if time.time() - os.path.getmtime('D:/Temp/freecash-work/t1/sh_yield') > 20: log('level', getattr(main, 'lv', '?'), 'shots', shots, 'result', 'interrupted (SH took front)'); shots = 0; continue
            except OSError: pass
        if 'KnockOutActivity' not in ta:
            ad_wait += 1; ad_since = ad_since or time.time(); main.ad_last = time.time()
            if os.path.exists('D:/Temp/freecash-work/t1/pf.focus') and time.time() - os.path.getmtime('D:/Temp/freecash-work/t1/pf.focus') < 60 and 'midnite' in ta:
                time.sleep(5); continue  # SH 가 30분 무료 수령 중(shbot 이 pf.focus 갱신) → 끼어들지 않음
            if time.time() - ad_since > 180 and PKG in ta:  # 광고 3분 넘음 → 최근 앱에서 제거·재실행(force-stop 금지, 코디 규칙)
                for l in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines():
                    if PKG in l and 'taskId=' in l: subprocess.run([ADB, 'shell', 'am stack remove ' + l.split('taskId=')[1].split(':')[0]])
                time.sleep(3); subprocess.run([ADB, 'shell', f'monkey -p {PKG} -c android.intent.category.LAUNCHER 1'], capture_output=True)
                if 0 <= ad_since - getattr(main, 'rw_at', 0) < 30:  # 보상형으로 뜬 광고만(19:47 판 사이 전면 광고를 보상형 실패로 셈)
                    main.rw_fail = getattr(main, 'rw_fail', 0) + 1; open(RWFILE + '.fail', 'w').write(str(main.rw_fail)); log('rewarded ad stuck (no X)', main.rw_fail)
                    if main.rw_fail >= 2 or 'applovin' in ta.lower(): open(ADSTOP, 'w').write(time.strftime('%m%d')); log('knockout rewarded ads stopped for today')  # 코디 20:3x: AppLovin 은 X 미출현 1회면 그날 중단(구글은 2회)
                log('ad stuck 3min -> removed from recents + relaunch'); ad_since = None; ad_wait = 0; time.sleep(20); continue
            if 'AdActivity' in ta and time.time() - ad_since > 30 and time.time() > getattr(main, 'ga_next', 0):  # 구글 광고 ▶|·Close (shbot 과 같은 판정)
                main.ga_next = time.time() + 15; gi = shot()
                if gi is not None:
                    b = gi[164:204, 2110:2150].astype(int); wh = (b.min(axis=2) > 200).sum(); dk = (b.max(axis=2) < 80).sum()
                    if gi[160, 812].min() > 235 and gi[184, 790].min() > 235 and gi[184, 812].max() < 90: subprocess.run([ADB, 'shell', 'input tap 812 184']); log('google ad: left skip'); time.sleep(3); continue
                    if 40 < wh < 300 and dk > 900: subprocess.run([ADB, 'shell', 'input tap 2130 184']); log('google ad: right skip'); time.sleep(3); continue
                    import priceguard
                    if priceguard.price_near(1674, 150, 90, 30, img=gi, log=lambda *a: None, pat=re.compile(r'^\s*(Close|닫기)\s*$')) and not priceguard.price_near(1674, 150, 90, 30, img=gi, log=lambda *a: None, pat=priceguard.AD):
                        subprocess.run([ADB, 'shell', 'input tap 1674 150']); log('google ad: top Close'); time.sleep(3); continue
            log('not game screen', ta, ad_wait)
            if 'midnite' in ta:  # SH 화면·SH 광고가 위(23:36 SH 광고 위로 KO 재실행) → 덮지 않고 대기
                time.sleep(8); continue
            if 'knockout' not in ta:
                # 광고가 스토어로 넘기면 게임을 다시 띄워도 같은 광고가 이어져 다시 스토어로 감(12/9 12:30·12:44) → 바로 강제 종료 후 재시작
                if 'vending' in ta:  # 광고가 연 스토어 → 스토어 작업만 제거(force-stop 금지)
                    for l in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines():
                        if 'com.android.vending' in l and 'taskId=' in l: subprocess.run([ADB, 'shell', 'am stack remove ' + l.split('taskId=')[1].split(':')[0]])
                    time.sleep(2); ad_since = None; ad_wait = 0
                subprocess.run([ADB, 'shell', f'monkey -p {PKG} -c android.intent.category.LAUNCHER 1'], capture_output=True); log('relaunch game'); time.sleep(20 if 'vending' in ta else 0)
            elif time.time() < getattr(main, 'rw_until', 0): pass  # 보상형 광고(목숨) 중엔 BACK 금지 — 끝까지 봐야 보상
            elif 'applovin' in ta.lower() and 0 <= ad_since - getattr(main, 'rw_at', 0) < 30:  # 보상형 AppLovin 끝: 오른쪽 위 흰 X(어두운 원)만
                xi = shot()
                if xi is not None and xi[140, 2876].min() > 170 and xi[140, 2850].max() < 120: subprocess.run([ADB, 'shell', 'input tap 2876 140']); log('rewarded applovin: X'); main.rw_fail = 0; open(RWFILE + '.fail', 'w').write('0')
            elif time.time() - ad_since >= 3 and ad_wait % 2 == 1:  # 코디 18:5x: 판 사이 전면 광고는 3초 뒤부터 BACK(전엔 12회≈100초)
                if not focused(): subprocess.run([ADB, 'shell', f'am start -n {PKG}/.KnockOutActivity'], capture_output=True); time.sleep(1); log('ad: focus via am start (no tap on ad)')  # 화면 탭 없이 포커스만  # 광고 위 포커스 회수 탭이 광고를 눌러 스토어가 열림
                if focused(): subprocess.run([ADB, 'shell', 'input keyevent 4']); log('ad BACK'); ad_wait = 0
            time.sleep(8); continue
        ad_wait = 0
        if ad_since and time.time() - getattr(main, 'ad_last', 0) > 30: ad_since = None  # 19:10 Moloco: BACK 하면 잠깐 게임 화면 → 또 광고, 매번 1 로 초기화돼 3분 규칙이 안 걸림 → 30초 이상 게임 화면일 때만 초기화
        img = shot()
        if img is None: time.sleep(2); continue
        gb = green_button(img)
        if gb:
            txt = button_text(img, gb); tl = txt.lower().replace(' ', '')
            # 허용 목록만 누름. 가격(KRW·₩·숫자 3자리 이상)이 보이면 절대 누르지 않음(12/9 08:17 Play On 900 → 상점 → ₩17,000 결제 시트 사건)
            paid = re.search(r'krw|₩|won|\d{3,}', tl) and 'level' not in tl
            ok = ('level' in tl) or ('free' in tl) or any(w in tl for w in ('retry', 'tryagain', 'playagain', 'restart')) or tl in ('continue', 'next', 'ok') or tl.startswith('cla') or tl.startswith('cont')  # Claim 을 Clafm 으로 읽음
            if paid or not ok:
                log('SKIP green button (not whitelisted/paid)', txt)
                if 'lives' in tl:  # 목숨 0 'Out of Lives'(19:18~ 37회 헛돎): 다음 목숨 타이머만큼 대기, 코인/광고 목숨은 안 씀
                    import priceguard
                    t_ = priceguard.price_near(1473, 890, 120, 35, img=img, log=lambda *a: None, pat=re.compile(r'(\d{1,2})\s*[:.]\s*(\d{2})'))
                    mm = re.search(r'(\d{1,2})\s*[:.]\s*(\d{2})', t_ or ''); w_ = int(mm.group(1)) * 60 + int(mm.group(2)) + 5 if mm else 120
                    ct = priceguard.price_near(1230, 107, 90, 30, img=img, log=lambda *a: None, pat=re.compile(r'\d+')); coins = int(re.sub(r'\D', '', ct)) if ct and re.sub(r'\D', '', ct) else None
                    open('D:/Temp/freecash-work/t1/kn_coins.log', 'a').write(time.strftime('%H:%M') + f' {coins}' + chr(10)); log('lives screen coins', coins)
                    if coins and coins >= 900 and re.search(r'5\s*lives\s*900', txt.lower()) and not re.search(r'₩|원|krw|\$', txt.lower()):  # 코디 20:0x: 게임 코인(무료 재화)으로 목숨 5개 — 현금 기호 없을 때만
                        tap(*gb); log('lives: bought 5 lives with', 900, 'coins (had', coins, ')'); time.sleep(4); continue
                    stop = os.path.exists(ADSTOP) and open(ADSTOP).read().strip() == time.strftime('%m%d')
                    if not stop and time.time() - getattr(main, 'rw_at', 0) > 1800 and priceguard.price_near(1517, 1367, 200, 45, img=img, log=lambda *a: None, pat=re.compile(r'Free\s*Life', re.I)) and not priceguard.price_near(1517, 1367, 200, 45, img=img, log=lambda *a: None, pat=re.compile(r'₩|KRW|\d{3,}')):
                        main.rw_at = time.time(); open(RWFILE, 'w').write(str(main.rw_at)); main.rw_until = time.time() + 75; tap(1517, 1367); log('lives: rewarded "1 Free Life" (30min rule)'); time.sleep(8); continue  # 코디 19:4x 허용
                    rx = red_x(img)
                    if rx: tap(*rx)
                    log('out of lives -> wait', w_, 's (next life timer', mm.group(0) if mm else '?', ')'); time.sleep(min(w_, 1800)); continue
                if 'playon' in tl: cv2.imencode('.jpg', cv2.resize(getattr(main, 'last_img', img), (1472, 920)))[1].tofile(f'D:/Temp/freecash-work/t1/kn_fail_{re.sub(r"\D", "", str(getattr(main, "lv", ""))) or "x"}_{time.strftime("%H%M")}.jpg'); main.lost = True; tap(1904, 308); log('close Continue? (X) — 이어하기 포기'); time.sleep(4)
                else:
                    rx = red_x(img)
                    if rx: tap(*rx); log('close paid offer (red X)', rx); time.sleep(4)
                    else: time.sleep(20)
                continue
            m_ = re.search(r'level\s*(\d+)', txt.lower()); fail = any(w in tl for w in ('retry', 'tryagain', 'playagain', 'restart')) or getattr(main, 'lost', False); main.lost = False  # 18:51 이어하기 포기→광고→'Level 34' 버튼을 클리어로 잘못 셈
            if shots == 0 and getattr(main, 'claim', None):  # Claim 다음 시작 버튼이 'Level N+1' 이어야 클리어 확정
                cl = main.claim; main.claim = None; nl = int(m_.group(1)) if m_ else None
                log('level', cl[0], 'try', cl[1], 'shots', cl[2], 'sec', cl[3], 'result', 'clear' if nl and isinstance(cl[0], int) and nl == cl[0] + 1 else 'clear? (next btn ' + txt + ')')
            if shots == 0: log('start/retry button (no shots) -> not counted'); m_ and open('D:/Temp/freecash-work/t1/kn_level.txt', 'w').write(m_.group(1)); main.lv = int(m_.group(1)) if m_ else getattr(main, 'lv', '?'); tap(*gb); level_start = time.time(); time.sleep(5); continue  # Claim 뒤 시작 버튼을 클리어로 두 번 셈(19:04)
            main.tries = getattr(main, 'tries', 0) + 1; lv0 = getattr(main, 'lv', '?')
            if not fail and tl.startswith('cla'):  # 코디 23:3x: 클리어는 Claim 화면 + 다음 'Level N+1' 둘 다 볼 때만 → 여기선 보류
                main.claim = (lv0, main.tries, shots, int(time.time() - level_start)); main.fails = 0; main.tries = 0
                log('claim screen -> clear pending', lv0, 'shots', shots); tap(*gb); dead = set(); shots = 0; idle = 0; level_start = time.time(); time.sleep(5); continue
            if not fail and not (m_ and isinstance(lv0, int) and int(m_.group(1)) == lv0 + 1):  # 같은 레벨 버튼 등 = 중단된 판(SH 복귀 등), 클리어로 세지 않음
                main.tries -= 1; log('level', lv0, 'shots', shots, 'sec', int(time.time() - level_start), 'result', 'interrupted', 'btn', txt)
                if m_: main.lv = int(m_.group(1))
                tap(*gb); dead = set(); shots = 0; idle = 0; level_start = time.time(); time.sleep(5); continue
            if m_: open('D:/Temp/freecash-work/t1/kn_level.txt', 'w').write(m_.group(1))  # 다음 판 버튼 'Level N' = 지금 할 판 → progress.log 용
            log('level', getattr(main, 'lv', '?'), 'try', main.tries, 'shots', shots, 'sec', int(time.time() - level_start), 'result', 'fail' if fail else 'clear')  # 코디 18:4x: 판당 시도·시간 기록
            if fail: main.fails = getattr(main, 'fails', 0) + 1
            else: main.fails = 0; main.tries = 0
            if m_: main.lv = int(m_.group(1))
            if main.fails and main.fails % 3 == 0: log('3 fails in a row -> switch aim (center-first)')
            log('level end -> next', gb, 'shots', shots, 'btn', txt); tap(*gb); dead = set(); shots = 0; idle = 0; level_start = time.time(); time.sleep(5); continue
        # 아이템 안내(화면 어둡고 오른쪽에 초록 화살표 → FREE 아이템 버튼) → 아이템 버튼 탭
        if img[100:1700, 740:2200].mean() < 75:
            # 어두운 화면의 초록 화살표(아래를 가리킴) → 그 아래 230px 의 아이템 버튼
            g = ((img[..., 1] > 170) & (img[..., 0] < 100) & (img[..., 2] < 150)).astype(np.uint8)
            g[:900] = 0; g[:, :740] = 0; g[:, 2200:] = 0
            n, _, st, c = cv2.connectedComponentsWithStats(g)
            arrows = [st[i] for i in range(1, n) if 60 < st[i][2] < 220 and 120 < st[i][3] < 320]
            if arrows:
                x, y, w, h, _ = max(arrows, key=lambda r: r[4])
                tap(x + w // 2, y + h + 230); log('booster tutorial -> item', (x + w // 2, y + h + 230)); time.sleep(3); continue
        pfs = platforms(img); pf = pfs[0] if pfs else None
        best = None
        for py, x0, x1 in pfs:
            cx = (x0 + x1) // 2
            xs = [x for x in range(x0 + 40, x1 - 39, 45) if present(img, x, py) and x not in dead]  # dead = 3번 쏴도 안 바뀐 열(x)
            if xs and (best is None or len(xs) > best[0]):
                # L33 손 클리어 공략(12/9): 열이 많을 땐 바깥 끝 열의 맨 위 칸부터 1발씩(위층·가장자리 우선),
                # 3열 이하로 남으면 가장 높은 열의 맨 아래 칸을 가운데 쪽 옆면에서 쳐 연쇄 붕괴
                if len(xs) > 3:
                    if (getattr(main, 'fails', 0) // 3) % 2: col = min(xs, key=lambda x: (abs(x - cx), -height(img, x, py)))  # 3연패마다 조준 바꿈: 가운데 열부터
                    else: col = max(xs, key=lambda x: (abs(x - cx), height(img, x, py)))
                    hgt = max(1, height(img, col, py)); ty = py - 92 - 45 * (hgt - 1); bx = col
                else:
                    col = max(xs, key=lambda x: height(img, x, py)); ty = target_y(img, col, py)
                    bx = col + (-22 if col > cx else 22)  # 옆면 치기는 3열 이하일 때만
                best = (len(xs), (bx, ty), col)  # dead 는 열의 원래 x 로(어긋난 x 를 넣어 같은 열을 계속 쏘던 것, 12/10 00:31)
        if best:
            key = (best[1][0], best[1][1], best[0])
            rep = rep + 1 if key == last_key else 0; last_key = key
            if rep >= 3: dead.add(best[2]); log('dead column (3 shots no change)', best[2]); rep = 0; continue  # 같은 자리 3번 쏴도 그대로면 빈 자리
            main.last_img = img; tap(*best[1]); level_start = level_start if shots else time.time(); shots += 1; idle = 0; log('shoot base', best[1], 'cols', best[0], 'platforms', len(pfs)); time.sleep(2.8); continue
        pts = [p for p in blocks(img) if (any(q[1] - 20 < p[0] < q[2] + 20 and q[0] - 700 < p[1] < q[0] for q in pfs) if pfs else (1050 < p[0] < 1900 and p[1] > 600))]  # 받침대 못 찾으면 나무(왼쪽)·아치(오른쪽)·하늘 오인 제외
        if pts:
            cx = 1472
            top = min(p[1] for p in pts)
            row = [p for p in pts if p[1] < top + 40]
            t = max(row, key=lambda p: abs(p[0] - cx))
            tap(*t); level_start = level_start if shots else time.time(); shots += 1; idle = 0; log('shoot', t, 'blocks', len(pts)); time.sleep(2.6); continue
        idle += 1
        if idle % 3 == 0:
            # «Tap To Continue»(연속 출석·상자 등) — 화면 아래 글자 줄을 한 번 누름
            tap(1472, 1680); log('tap to continue?')  # 광고(AppLovin 등)는 위 top_act 가드가 먼저 걸러냄 — 어두운 화면 막기는 «How to Play» 같은 게임 안내도 막아서 뺌
        if idle % 5 == 0:
            log('idle', idle)
            rx = red_x(img)
            if rx: tap(*rx); log('close screen (red X)', rx)  # 리그·이벤트 안내 화면
        if idle >= 30: log('STALL no blocks/button'); idle = 0
        time.sleep(2)

if __name__ == '__main__':
    import botlock; botlock.take('knbot'); main(int(sys.argv[1]))
