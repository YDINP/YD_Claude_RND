# 머지 캠프(puzzle.merge.camp.high) — 코디 12/13 16:3x. 기본 화면을 차지하고, hwbot 라운드·노아·던전·토이·Freecash 확인(hw.busy/hw.manual/hw.pause)이 있으면 손을 떼고 기다림.
# 판 7x9 격자: 밝은 칸(활성)·흐린 칸(안개 아이템, 같은 아이템을 끌어다 놓으면 풀림)·초록 칸(잠김). 같은 아이템 쌍을 찾아 끌어 합치기(튜토리얼은 한 방향만 받아 실패하면 반대로),
# 합칠 쌍이 없으면 생산 블록(번개 배지) 탭, 손님 주문 '팔기'(노란 버튼) 탭, 레벨업·보상 팝업은 OCR 로 무료 버튼만. 가격·광고 글자 근처는 priceguard 가 막음.
import json, subprocess, time, sys, os, re, math
import cv2, numpy as np
os.environ.setdefault('ANDROID_SERIAL', '100.84.16.7:45045')  # 에뮬레이터가 같이 붙어 있어도 태블릿1 고정
if os.name == 'nt':  # 코디 19:0x: 봇을 띄운 세션의 콘솔이 닫히면(18:57 세션 재시작) 자식 adb 가 시작 못 해 빈 출력 → 'adb offline' 무한 반복. 자식마다 따로 숨은 콘솔(CREATE_NO_WINDOW)을 줌
    _pinit0 = subprocess.Popen.__init__
    def _pinit(self, *a, **k): k['creationflags'] = k.get('creationflags', 0) | subprocess.CREATE_NO_WINDOW; _pinit0(self, *a, **k)
    subprocess.Popen.__init__ = _pinit
import priceguard
priceguard.FAST = True  # 코디 16:1x: 상주 OCR(winocr_server.ps1) — OCR 1회 2.6초 → 0.02초, 루프 11초의 절반 이상이 OCR 시작 비용

ADB = 'adb'
PKG = 'puzzle.merge.camp.high'
ACT = PKG + '/com.singular.unitybridge.SingularUnityActivity'
T = 'D:/Temp/freecash-work/t1/'
XS = [1119 + 117 * i for i in range(7)]
YS = [591 + 118 * j for j in range(9)]
OK = re.compile(r'받기|수령|확인|계속|닫기|좋아|다음|완료|Tap|탭|OK')
BAD = re.compile(r'광고|AD|₩|KRW|\d\s*원|구매|SALE|세일|다이아|패키지|\d,\d{3}|두\s*배|영상|시청|설치|다운로드|Install|Play|MISTPLAY')  # 코디 05:2x: 광고 끝 화면 '지금 설치' 청록 버튼을 누른 사고  # 18:50 OCR 깨진 글자 속 '원' 한 글자로 BACK 오작동 → 숫자+원만


def pk_touched(t):  # t 이후 페코 봇이 화면을 만졌나(탭·읽기 결과를 믿을 수 없음)
    try: return max(os.path.getmtime(T + f) for f in ('pk.busy', 'pk.edge') if os.path.exists(T + f)) > t - 0.3
    except ValueError: return False


def pk_edge():  # 12/16 08:0x: 페코 차례 시작·끝 5초는 MC 탭·판독을 쉼(포커스가 넘어가며 헛탭·옛 글자 오독)
    while os.path.exists(T + 'pk.edge') and time.time() - os.path.getmtime(T + 'pk.edge') < 5: time.sleep(0.3)


def pk_wait():  # 00:5x: 옆 창(페코) 봇이 만지는 몇 초 동안(t1/pk.busy) MC 탭을 미룸 — 포커스를 서로 뺏으면 첫 탭이 헛누름. 20초 넘은 잠금은 무시
    t0 = time.time()
    while time.time() - t0 < 20:
        try:
            if time.time() - os.path.getmtime(T + 'pk.busy') > 20: return
        except OSError: return
        time.sleep(0.15)


import adcheck; AD_SH = adcheck.SH  # 12/16 17:0x: 광고 이름 목록 → 게임 본 화면이 아니면 전부 광고


def ad_front():
    r = adcheck.front(ADB)
    if r: ad_front.at = time.time()
    return r


def ad_x(im):  # 12/16 18:53: 뒤로 키·홈 왕복으로 안 닫힌 광고가 모서리의 공식 닫기(×) 1번으로 닫힘. 위쪽 좌우 모서리에서 또렷할 때만, 근처(200px)에 색 있는 단추가 있으면 안 누름
    t = cv2.cvtColor(cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', 'ad_x.png'), np.uint8), 1), cv2.COLOR_BGR2GRAY)[13:47, 13:47]  # 12/17 12:10: 반투명 원이라 밝은 배경에선 원 밖 때문에 0.67~0.74 로 떨어져 못 봄(11:45 광고 25분 멈춤) → 원 안쪽만. 화면 287장: 진짜 0.958 이상, 나머지 0.604 이하
    for x0, x1 in ((2560, 2944), (0, 384)):
        g = cv2.cvtColor(im[0:300, x0:x1], cv2.COLOR_BGR2GRAY); _, v, _, (x, y) = cv2.minMaxLoc(cv2.matchTemplate(g, t, cv2.TM_CCOEFF_NORMED))
        if v < 0.88: continue
        cx, cy = x0 + x + 17, y + 17; near = cv2.cvtColor(im[max(0, cy - 200):cy + 200, max(0, cx - 200):cx + 200], cv2.COLOR_BGR2HSV)
        if ((near[..., 1] > 130) & (near[..., 2] > 130)).mean() < 0.05: return cx, cy


def sh(c):
    if c.startswith('input'): pk_edge(); pk_wait()
    if c == 'input keyevent 4' and not locked():
        top_ = subprocess.run([ADB, 'shell', 'dumpsys window | grep -m1 mCurrentFocus'], capture_output=True, text=True, timeout=30).stdout  # 12/19 00:3x: 작은 창(슬라임)이 topResumed 첫 줄에 남아 MC 가 포커스인데도 BACK 을 계속 건너뜀 → 실제 포커스 창으로 판정
        if 'mergepeko' in top_ and ad_front(): log('skip BACK (ad behind peko)'); return
        if 'mergepeko' in top_: subprocess.run([ADB, 'shell', f"{AD_SH} || {{ input tap 300 1100; sleep 0.4; }}"], timeout=30)  # 00:4x: 옆 작은 창(페코)이 포커스를 가진 동안 BACK 을 못 눌러 상점에서 2분 멈춤 → MC 왼쪽 빈 풀밭을 눌러 포커스를 되찾고 BACK
        elif PKG not in top_ and not ('=null' in top_ and PKG in subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep -m1 topResumedActivity'], capture_output=True, text=True, timeout=30).stdout): log('skip', c[:25], '(MC not front / hunterW busy)'); return  # 12/22 00:2x: mCurrentFocus=null 인데 MC 가 topResumed → BACK 을 50분 건너뛰어 돌림판 창에 막힘
    tp_ = re.match(r'input (?:tap|swipe) (\d+) (\d+)', c)
    if tp_ and PKW[0] <= int(tp_.group(1)) < PKW[2] and PKW[1] <= int(tp_.group(2)) < PKW[3] and os.path.exists(T + 'pk.win'): log('skip tap inside side window', c[:24]); return
    if c.startswith('input') and locked():
        log('skip', c[:25], '(MC not front / hunterW busy)'); return  # 코디 13:3x: 헌터W 라운드가 앞에 올라온 순간 MC 봇의 BACK·탭이 헌터W 로 가서 '종료하시겠습니까' 창
    if tp_ and time.time() - getattr(ad_front, 'at', 0) < 5: log('ad just seen -> tap refused', c[:24]); return  # 12/16 18:46: 광고가 1~2초 가려진 틈에 탭 3번이 나감
    if tp_:  # 12/16 12:41: 흰 광고 화면을 판으로 보고 카드 자리를 누름 → 광고·스토어가 앞이면 태블릿 안에서 탭을 버림
        try: r_ = subprocess.run([ADB, 'shell', f"{AD_SH} && echo BLOCKED || {{ {c}; }}"], capture_output=True, text=True, timeout=30).stdout or ''
        except subprocess.TimeoutExpired: r_ = ''; log('adb tap timeout')
        if 'BLOCKED' in r_: sh.blocked = ad_front.at = time.time(); log('ad in front -> tap refused', c[:24])
        c = 'true'
    try: subprocess.run([ADB, 'shell', c], timeout=30)
    except subprocess.TimeoutExpired: log('adb timeout', c[:30])  # 코디 12:0x: 11:55 adb 탭 30초 초과로 r91 이 죽음 → 이번 탭만 건너뜀
    sh.t = time.time()


def self_restart():  # 새 프로세스를 같은 인자·다음 로그 번호로 띄우고 자신은 끝냄(pid 잠금을 먼저 풀어 중복 실행 없음)
    f = T + 'mc_selfrestart.txt'
    try:
        if time.time() - os.path.getmtime(f) < 600: return
    except OSError: pass
    open(f, 'w').write(time.strftime('%m/%d %H:%M:%S'))
    W_ = os.path.dirname(os.path.dirname(T)) + '/'; ns = [int(m.group(1)) for m in (re.match(r'mc_r(\d+)\.log$', x) for x in os.listdir(W_)) if m]; lg = W_ + f'mc_r{max(ns or [0]) + 1}'
    log('adb offline > 2min -> self restart', lg); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f'⚠ mcbot adb offline 2분 넘음 → 스스로 재기동({os.path.basename(lg)})\n')
    try: os.remove(W_ + 'mcbot.pid')
    except OSError: pass
    subprocess.Popen([sys.executable, os.path.abspath(__file__)] + sys.argv[1:], stdin=subprocess.DEVNULL, stdout=open(lg + '.log', 'a'), stderr=open(lg + '.err', 'a'), cwd=os.path.dirname(os.path.abspath(__file__)), creationflags=subprocess.CREATE_NEW_PROCESS_GROUP)
    os._exit(0)


def adb_ok():  # 코디 12:0x: 태블릿 adb 끊기면 'bring MC front' 헛반복 → 끊긴 동안은 30초마다 adb connect 만
    try: st = subprocess.run([ADB, 'get-state'], capture_output=True, text=True, timeout=15).stdout.strip()
    except subprocess.TimeoutExpired: st = ''
    if st == 'device': adb_ok.bad = 0; return True
    import serial1
    if serial1.follow(): log('adb port changed ->', os.environ['ANDROID_SERIAL']); adb_ok.bad = 0; return True
    adb_ok.bad = getattr(adb_ok, 'bad', 0) or time.time()
    if time.time() - adb_ok.bad > 120: self_restart()  # 코디 19:0x: 2분 넘게 끊기면 스스로 재기동(10분에 1번까지)
    if time.time() - getattr(adb_ok, 'at', 0) > 30:
        adb_ok.at = time.time()
        try: r = subprocess.run([ADB, 'connect', os.environ.get('ANDROID_SERIAL', '100.84.16.7:45045')], capture_output=True, text=True, timeout=20).stdout.strip()
        except subprocess.TimeoutExpired: r = 'timeout'
        log('adb offline -> connect:', r[:60])
    return False


LIVE = 'D:/Temp/freecash-work/live/last.jpg'  # 코디 18:1x: t1 실시간 스트림(반 크기 4fps) — 판 판독은 이 프레임(screencap 2.7초 → 즉시)


def readlive():  # 코디 23:2x: ffmpeg 가 쓰는 중인 반쪽 JPEG('Corrupt JPEG') 는 버림 — 끝 표식 FFD9 있는 것만
    try:
        b = open(LIVE, 'rb').read()
        if len(b) < 2000 or not b.rstrip(b'\x00').endswith(b'\xff\xd9'): return None
        im = cv2.imdecode(np.frombuffer(b, np.uint8), 1)
        if im is None or im.shape[0] > im.shape[1]: return None  # 12/14 12:5x: 스트림이 세로(920x1472)로 잡히면 가로로 늘려 판 인식이 깨짐 → 버리고 screencap
        cd = np.abs(np.diff(im.astype(np.int16), axis=1)).mean(axis=(1, 2))  # 코디 11:0x: FFD9 는 있지만 줄무늬·색 노이즈로 깨진 프레임(쓰는 중 덮어쓰기) — 가로 띠 8개 중 하나라도 이웃 화소 차 평균 > 10(정상 ≈ 4) 이면 버림
        hv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); mg = ((hv[..., 0] > 135) & (hv[..., 0] < 165) & (hv[..., 1] > 150)).mean(axis=1)  # 깨진 띠는 진분홍 노이즈 — 띠의 15% 넘으면 버림
        if max(cd[i * len(cd) // 8:(i + 1) * len(cd) // 8].mean() for i in range(8)) > 10 or max(mg[i * len(mg) // 8:(i + 1) * len(mg) // 8].mean() for i in range(8)) > 0.15:
            readlive.bad = getattr(readlive, 'bad', 0) + 1; return None
        readlive.bad = 0
        return cv2.resize(im, (2944, 1840))
    except OSError: return None


PKW = (1901, 184, 2810, 1656)  # 00:5x: 옆 작은 창(머지 페코) 자리. t1/pk.win 파일이 있으면 화면에서 회색으로 가리고 그 안 탭을 막음(페코 '건너뛰기' 노란 버튼을 '팔기' 로 눌렀음)


def shot(fresh=False):
    im = shot_raw(fresh)
    if im is not None and os.path.exists(T + 'pk.win'): im[PKW[1]:PKW[3], PKW[0]:PKW[2]] = 120
    return im


def shot_raw(fresh=False):
    if getattr(readlive, 'bad', 0) >= 5: fresh = None  # 깨진 프레임 연속 5장 → 이번엔 screencap
    if fresh:  # 22:3x 태블릿 메모리 압박(스왑 2.1GB)으로 screencap 18초 → 원본 캡처 대신 탭 이후 새 스트림 프레임을 최대 3초 기다림
        t0 = time.time()
        while time.time() - t0 < 3:
            try:
                mt = os.path.getmtime(LIVE)
                if mt > getattr(sh, 't', 0) + 0.8:
                    im = readlive()
                    if im is not None: return im
            except OSError: pass
            time.sleep(0.2)
    if fresh is False:
        try:
            mt = os.path.getmtime(LIVE)
            if time.time() - mt < 10 and mt > getattr(sh, 't', 0) + 0.8:  # 20:5x: 탭 이후 0.8초 지난 프레임만(스트림 10초 멈추면 screencap)  # 코디 23:2x: 스트림 실제 1초 1장이라 '1.5초 이내' 조건이 자주 어긋나 2.6초 screencap 으로 빠짐 → 탭 이후면 나이 무관
                im = readlive()
                if im is not None: return im
            t0 = time.time()  # 탭 직후면 다음 프레임 최대 2초 기다림(screencap 2.6초보다 빠름)
            while time.time() - t0 < 2:
                time.sleep(0.2)
                if os.path.getmtime(LIVE) > getattr(sh, 't', 0) + 0.8:
                    im = readlive()
                    if im is not None: return im
        except OSError: pass
    if getattr(readlive, 'bad', 0) >= 5: log('stream frames corrupt x%d -> screencap' % readlive.bad); readlive.bad = 0
    try: b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True, timeout=30).stdout
    except subprocess.TimeoutExpired: return None
    return cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None


def log(*a):
    print(time.strftime('%H:%M:%S'), *a, flush=True)


LITE = {'until': 0}  # 코디 13:0x: PC 부하(OCR 1회 5초 초과)면 3분간 OCR 없이 그림 매칭 합치기·생성기 탭 생산만


def num_ocr(im, x0, y0, x1, y1, white=False):  # 코디 06:1x: 짧은 숫자(보석 34·버튼 20)는 Windows OCR 이 빈 글자 → 2배·세 번 이어 붙여 읽기(흰 글씨는 흑백 반전)
    c = im[y0:y1, x0:x1]
    if white: g = cv2.cvtColor(c, cv2.COLOR_BGR2GRAY); c = cv2.cvtColor(np.where(g > 200, 0, 255).astype(np.uint8), cv2.COLOR_GRAY2BGR)
    c = cv2.resize(c, None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST if white else cv2.INTER_CUBIC); row = np.hstack([c, c, c])
    pad = np.full((300, 1400, 3), 255 if white else int(im[y0 + 2, x0 + 2].mean()), np.uint8); h, w = row.shape[:2]; pad[80:80 + h, 80:80 + w] = row
    v = re.findall(r'\d+', ocr(pad, 80 + w // 2, 80 + h // 2, w // 2 + 30, h // 2 + 20) or '')
    return int(max(set(v), key=v.count)) if v else None


def en_ocr(im):  # 코디 06:1x: 에너지 한 자리('6'·'9')는 Windows OCR 이 빈 글자 → 칸을 2배로 키워 세 번 이어 붙여 읽고 가장 많은 값
    d = re.findall(r'\d+', ocr(im, 1240, 55, 60, 22) or '')
    if d: return d
    c = cv2.resize(im[35:75, 1195:1290], None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC); row = np.hstack([c, c, c])
    pad = np.full((300, 1200, 3), int(im[37, 1197].mean()), np.uint8); h, w = row.shape[:2]; pad[80:80 + h, 80:80 + w] = row
    v = re.findall(r'\d+', ocr(pad, 80 + w // 2, 80 + h // 2, w // 2 + 30, h // 2 + 20) or '')
    return [max(set(v), key=v.count)] if v else []


def ocr(im, x, y, rx, ry):
    priceguard._cache.clear()  # 코디 18:3x: 캐시 키(12x7 축소)가 363/263·380/280 을 같은 키로 봐 옛 글자를 돌려줌 → 매번 새로 읽음(상주 OCR 0.02초)
    t0 = time.time(); r = priceguard.price_near(x, y, rx, ry, img=im, log=lambda *a: None, pat=re.compile(r'.+')) or ''
    if time.time() - t0 > 5:
        if LITE['until'] < time.time(): log('OCR %.1fs > 5s -> lite mode 3min (no OCR)' % (time.time() - t0))
        LITE['until'] = time.time() + 180
    elif time.time() - t0 < 3 and LITE['until'] > time.time() and r != '': LITE['until'] = 0; log('OCR %.1fs < 3s -> back to normal mode' % (time.time() - t0))  # 코디 15:2x: 부하 풀리면 3분 기다리지 않고 바로 복귀
    return r


def lite_step(cs, bright, free0):  # OCR 없이: 같은 그림 두 칸 합치기 → 없으면 생성기 탭
    if not GENS:
        try:
            for k in json.load(open(T + 'mc_gens.json', encoding='utf-8')):
                if isinstance(k, list) and len(k) == 3: GENS.add((k[0], k[1])); GNAME.setdefault((k[0], k[1]), k[2])  # 코디 15:1x: 좌표→이름 캐시(부하 모드 생산 집계 '?' 방지)
                else: GENS.add(tuple(k))
        except Exception: pass
    gl = [k for k, v in bright if k in GENS]
    want_ = {gen_for(o) for o in ORDER.get('all') or []} - {None}  # 코디 15:2x: 부하 모드도 의뢰 계열 생성기 먼저(옥수수=과일채소, 사진=추억상자)
    cat_ = lambda k: '장난감' if '장난감' in (GNAME.get(k) or '') else '추억' if re.search(r'추억|억상자|역상자|리의', GNAME.get(k, '')) else '과일' if re.search(r'과일|채소|개소', GNAME.get(k, '')) else '스낵' if re.search(r'스낵|스택|스넥', GNAME.get(k, '')) else '?'
    gl = [k for k in gl if cat_(k) in want_] or gl
    if gl and free0 > 4 and getattr(main, 'en0', 0) >= 100 and getattr(lite_step, 'alt', False):  # 에너지 상한 위면 생산·합치기 번갈아
        lite_step.alt = False; return lite_produce(gl, free0)
    lite_step.alt = True
    its = [(k, v) for k, v in bright if k not in GENS and LITE.get(k, 0) < time.time()]
    best = None
    for a in range(len(its)):
        for b in range(a + 1, len(its)):
            r = same(its[a][1][2], its[b][1][2])
            if r > 0.93 and (best is None or r > best[0]): best = (r, its[a][0], its[b][0])
    if best:
        r, ka, kb = best; drag(ka, kb); time.sleep(1.2); im2 = shot(fresh=True)
        ok = im2 is not None and not cells(im2)[ka][1]
        if ok: bump('merges'); main.nmerge = getattr(main, 'nmerge', 0) + 1
        else: LITE[ka] = LITE[kb] = time.time() + 900  # 잠긴 칸·다른 레벨 — 15분 제외
        log('lite merge', ka, '->', kb, '%.2f' % r, 'ok' if ok else 'no'); return True
    gl = [k for k, v in bright if k in GENS]
    if gl and free0 > 4 and getattr(main, 'en0', 99) >= 20: return lite_produce(gl, free0)  # 코디 13:2x: 빈칸 4 이하면 생산 멈추고 합치기만(합칠 쌍은 매 루프 먼저 찾음)
    return False


def lite_produce(gl, free0):  # 13:2x: 첫 탭은 선택만 됨 — 생성기를 번갈아 누르면 선택만 바뀌어 생산 0(55탭 헛수고). 같은 생성기를 이어서 누르고, 2번 연속 실패하면 다음 생성기
    g = gl[getattr(lite_produce, 'i', 0) % len(gl)]
    for n in range(2):
        sh(f'input tap {XS[g[0]]} {YS[g[1]]}'); time.sleep(2.5); im2 = shot(fresh=True)
        ok = im2 is not None and sum(1 for k, v in cells(im2).items() if v[0] == 'open' and not v[1]) < free0
        if ok: break
    if ok: bump('produce', 1, GNAME.get(g, '?').replace(' ', '')); main.en0 = getattr(main, 'en0', 0) - 1; lite_produce.fail = 0
    else:
        lite_produce.fail = getattr(lite_produce, 'fail', 0) + 1
        if lite_produce.fail >= 2: lite_produce.fail = 0; lite_produce.i = getattr(lite_produce, 'i', 0) + 1
    log('lite produce', g, 'ok' if ok else 'no'); return True


def stale_locks():  # 코디 01:1x: hw.busy 15분(일일 라운드는 hwbot 이 적은 상한)·hw.manual 40분 넘으면 자동 해제 + decision.log 경고
    for f, cap in (('hw.busy', 900), ('hw.manual', 2400)):
        p = T + f
        try:
            if f == 'hw.busy': cap = int((open(p).read().split() + ['', '900'])[1] or 900)
            age = time.time() - os.path.getmtime(p)
        except (OSError, ValueError): continue
        if age > cap + 60:
            os.remove(p); log('stale lock removed', f, int(age))
            open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M') + f' ⚠ {f} {int(age / 60)}분 그대로(상한 {cap // 60}분) → 자동 해제, MC 복귀\n')


def locked():
    return any(os.path.exists(T + f) for f in ('hw.busy', 'hw.manual', 'hw.pause', 'mc.manual'))


try: OPEN = set(eval(open(T + 'mc_open.txt').read()))
except Exception: OPEN = {(4, 2), (2, 3), (3, 3), (4, 3), (5, 3), (1, 4), (2, 4), (3, 4), (4, 4), (2, 5), (3, 5), (4, 5), (3, 6)}  # 12/13 18:1x 화면 기준


def on_board(im):  # 판 화면인지(오른쪽 위 잠긴 풀밭 칸 (5,0)·(6,0) 이 풀색) — 마을 화면 모래색을 베이지로 배운 적 있음(18:5x)
    bar = im[1680:1770, 300:1700].reshape(-1, 3).mean(0)  # 코디 07:0x: Lv11 에서 (5,0)·(6,0) 잠긴 풀밭이 풀려 판정이 깨짐 → 아래 흰 정보 줄(UI 라 밤 조명 영향 없음, 섬·상점·덮개 창에선 어두움/파랑/갈색)
    if not (bar[0] > 190 and bar[1] > 200 and bar[2] > 200): return False
    return True


REFD = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref')
EREF = []
for _f in sorted(os.listdir(REFD)) if os.path.isdir(REFD) else []:
    if _f.startswith('mc_energy_'): EREF.append(cv2.imdecode(np.fromfile(os.path.join(REFD, _f), np.uint8), 1))
try: GOLD = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', 'mc_gold.png'), np.uint8), 1)
except Exception: GOLD = None


def cells(im):
    out = {}
    learn = on_board(im)
    for j, y in enumerate(YS):
        for i, x in enumerate(XS):
            b = im[y - 52:y - 46, x - 52:x - 46, 0].mean()
            c = im[y - 40:y + 40, x - 40:x + 40].copy()  # 코디 20:1x 메모리 누수: 뷰로 두면 NAMES 등에 남은 칸마다 원본 프레임(16MB) 통째로 살아남음
            pb = im[y - 52:y - 46, x - 52:x - 46].reshape(-1, 3).mean(0)
            if 155 < pb[0] < 215 and pb[1] > 205 and 220 < pb[2] < 250 and pb[2] > pb[0] + 25 and learn and (i, j) not in OPEN:  # 베이지(170,218,236)/(194,229,241)만 — 흰 팝업·말풍선(250+)이 덮은 잠긴 칸 (5,4~6)을 열린 칸으로 배운 적 있음
                OPEN.add((i, j)); open(T + 'mc_open.txt', 'w').write(repr(sorted(OPEN)))
            kind = 'open' if (i, j) in OPEN else 'lock'  # 18:1x: 모서리 베이지(B>150)를 한 번이라도 본 칸 = 열린 칸. 풀밭은 B≈90~110. 아이템이 모서리를 가리면 G 판정(208)이 잠김으로 오판(바구니·딸기 칸)
            item = kind != 'lock' and c.std() > 35
            out[(i, j)] = (kind, item, c)
    return out


GENS = set()
GNAME = {}  # 생산기 칸 → 이름(과일 채소 바구니·스낵 바구니)
PCOUNT = {}
GLV = {}
T0 = time.time()
CHG = {}  # 생산기 칸 → 그림이 연속으로 다르게 보인 횟수
LOSTG = {}  # 목록에서 빠진 생산기 칸 → 마지막 재확인 시각
GPIC = {}  # 생산기 칸 → 그림
GMBLK = {}
try: GMBLK.update({(a_, b_): c_ for a_, b_, c_ in json.load(open('D:/Temp/freecash-work/t1/mc_gmblk.json', encoding='utf-8'))})  # 재시작해도 가짜 짝 막음 유지
except Exception: pass  # (이름, 레벨) → 합치기 막힘 기한  # 생산기 칸 → 레벨  # 생산기 이름별 생산 수  # 생산 블록 칸 — 아이템을 한 번 탭해 아래 정보줄에 '생산'이 나오면 등록(배지는 손가락·선택 테두리에 가려 불안정)
PROBED = {}
try:  # 코디 16:0x: 재시작 뒤 생성기마다 정보 탭(probe) 반복 — 캐시(mc_gens.json)의 생성기는 이름·위치를 그대로 쓰고 1시간 다시 안 엶
    for _g in json.load(open(T + 'mc_gens.json', encoding='utf-8')):
        if isinstance(_g, list) and len(_g) >= 3: GENS.add((_g[0], _g[1])); GNAME[(_g[0], _g[1])] = '공구 상자' if re.search(r'공구|건설 *재료', _g[2]) else _g[2]; PROBED[(_g[0], _g[1])] = time.time() + 3600
        if isinstance(_g, list) and len(_g) >= 4 and _g[3] != '?': GLV[(_g[0], _g[1])] = _g[3]  # 코디 17:3x: 레벨도 캐시 — 없으면 생산기 합치기가 영영 안 걸림
except Exception: pass


def gen_badge(c, k=None):
    return k in GENS


NAMES = {}
LVL = {}  # 이름 → 아이템 레벨(정보줄 '(Lv.N)') — 코디 17:5x: 낮은 레벨 짝부터 합쳐 칸 비우기
BADG = {}
COOL = {}
FAIL = {}  # 탭해도 에너지가 안 주는 생산기 칸(1시간 제외) — 코디 17:2x: 실제 생산되는 칸만 등록


HCF = T + 'mc_names.json'  # 그림 해시 → 이름 캐시(한 번 읽은 그림은 OCR 없이)
try:
    import json; HC = [(np.array(b, bool), tuple(c), n) for b, c, n in json.load(open(HCF, encoding='utf-8'))]
except Exception: HC = []


def ahash(crop):
    c = crop[16:-16, 16:-16]  # 선택 테두리(모서리) 빼고 가운데
    g = cv2.resize(cv2.cvtColor(c, cv2.COLOR_BGR2GRAY), (12, 12), interpolation=cv2.INTER_AREA)
    return (g > g.mean()).ravel(), tuple(int(v) for v in c.reshape(-1, 3).mean(0))


def hc_find(crop):
    b, col = ahash(crop); best = None
    for hb, hcol, n in HC:
        d = int((hb != b).sum())
        if d <= 10 and max(abs(x - y) for x, y in zip(col, hcol)) < 30 and (best is None or d < best[0]): best = (d, n)
    return best[1] if best else None


GREF = [(n_, t_, cv2.imdecode(np.fromfile(os.path.join(REFD, f'mc_gen_{f_}.png'), np.uint8), 1)) for f_, n_, t_ in (('snack', '스낵 바구니', 0.8), ('fruit', '과일 채소 바구니', 0.5), ('coral', '산호초', 0.55), ('coral9', '산호초', 0.55), ('lobster', '람스터', 0.55), ('memory', '마리의 추억상자', 0.65), ('toy1', '장난감 상자', 0.85), ('toy2', '장난감 상자', 0.85))]  # 생산기 기준 그림(12/16 08:16 실측: 진짜 0.71~1.0, 가짜 0.44 이하, 스낵만 푸딩과 0.75)


def gen_pic(c):  # 글자를 읽지 않고 그림만으로 생산기 이름
    if c is None or c.std() < 15: return None
    b_ = max(((float(cv2.matchTemplate(c, r_[16:60, 10:62], cv2.TM_CCOEFF_NORMED).max()) - t_, n_) for n_, t_, r_ in GREF), key=lambda t: t[0])
    return b_[1] if b_[0] >= 0 else None


for _n, _t, _r in GREF:  # 12/16 08:07: 오독이 그림 사전에 '바구니 = 젤리빈 스틱' 으로 남아 재시작해도 물건으로 봄 → 생산기 그림에 붙은 이름은 지움
    while (_h := hc_find(_r)) is not None: HC[:] = [e_ for e_ in HC if not (e_[2] == _h and int((e_[0] != ahash(_r)[0]).sum()) <= 10)]; print('hc purge', _n, '<-', _h, flush=True)


def hc_add(crop, n):
    if gen_pic(crop): return
    if hc_find(crop) == n: return
    b, col = ahash(crop); HC.append((b, col, n))
    try: json.dump([(hb.tolist(), list(hc), hn) for hb, hc, hn in HC], open(HCF, 'w', encoding='utf-8'), ensure_ascii=False)
    except Exception: pass


def name_of(k, crop):
    n = NAMES.get(k)
    if n and n[1] is not None and same(n[1], crop) > 0.95: return n[0]
    h = hc_find(crop)
    if h: NAMES[k] = (h, crop); return h
    return None


def by_pic(named):  # 12/16 08:20: 재시작 뒤 같은 물건이 '불루베리/블루베리'·'Tß/게' 로 갈려 빈칸 2 에서 합치기가 멈춤 → 그림이 같으면(실측 같은 것 0.97↑, 다른 것 0.84↓) 한 이름으로 묶음
    cl = []
    for n, l_ in named.items():
        for k, v in l_:
            c = next((c for c in cl if c[0][1][2].std() > 15 and v[2].std() > 15 and min(same(c[0][1][2], v[2]), same(v[2], c[0][1][2])) > 0.95), None)
            (c.append((k, v, n)) if c else cl.append([(k, v, n)]))
    out = {}
    for c in cl:
        ns = [n for _, _, n in c]; ch_ = [canon(n) for n in ns if any(canon(n) in x for x in CHAINS) and (' ' in canon(n) or ' ' not in n.strip())]
        nm = max(set(ch_), key=ch_.count) if len(set(ns)) > 1 and ch_ else max(set(ns), key=lambda n: (bool(re.search('[가-힣]', n)), ns.count(n)))
        if nm in ch_: LVL.setdefault(nm, next(x.index(nm) + 1 for x in CHAINS if nm in x))
        out.setdefault(nm, []).extend((k, v) for k, v, _ in c)
    return out


def held(n):  # 코디 20:4x: 보류 목록(t1/mc_holditems.txt, 한 줄에 이름 일부) — 결정 대기 중인 물건은 봇이 열기·판매·재활용 안 함
    try: return any(w.strip() and w.strip() in re.sub(r'랜[멈엄]', '랜덤', n or '') for w in open(T + 'mc_holditems.txt', encoding='utf-8'))
    except OSError: return False


def HOLD_ADD(n):
    if n and not held(n): open(T + 'mc_holditems.txt', 'a', encoding='utf-8').write(n + '\n'); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f'MC 보류 목록에 추가: {n} (고르는 상자 — 결정 필요)\n')


def bubble_teal(im):  # 방울 정보줄의 청록 버튼(터뜨려 코인 +1) 가운데 x. 광고 버튼이 있고 없고에 따라 자리가 다름. 초록(보석·광고)은 안 봄
    if im is None: return None
    m_ = cv2.morphologyEx(cv2.inRange(cv2.cvtColor(im[1670:1780, 1250:2750], cv2.COLOR_BGR2HSV), (76, 100, 130), (100, 255, 255)), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
    b_ = [cv2.boundingRect(c) for c in cv2.findContours(m_, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]]; b_ = [b for b in b_ if b[2] > 350 and b[3] > 80]
    return 1250 + b_[0][0] + b_[0][2] // 2 if len(b_) == 1 else None


def probe(k):
    im0 = shot(); c0 = cells(im0).get(k) if im0 is not None else None  # 이름 짝 그림은 탭 전(선택 테두리 없는) 칸으로
    sh(f'input tap {XS[k[0]]} {YS[k[1]]}'); time.sleep(1.0); im = shot(fresh=True)  # 정보줄 OCR 은 원본 해상도
    t = ocr(im, 700, 1725, 450, 45) if im is not None else ''
    if c0 is not None and gen_pic(c0[2]) and pk_touched(getattr(sh, 't', 0)) and '생산' not in (t or ''): log('probe during peko turn -> ignore', k); GENS.add(k); PROBED[k] = time.time() + 15; return
    lp_ = getattr(probe, 'last', None)  # 04:38: 중계가 늦어 앞 칸 정보('나무')를 다른 칸 이름으로 붙여 판이 막힘 → 다른 칸·다른 그림인데 글자가 같으면 포커스 주고 다시 눌러 원본 화면으로 읽음
    if t and lp_ and lp_[0] != k and lp_[1] == t and c0 is not None and lp_[2] is not None and same(lp_[2], c0[2]) < 0.8:
        sh('input tap 300 1100'); time.sleep(0.4); sh(f'input tap {XS[k[0]]} {YS[k[1]]}'); time.sleep(1.0); im = shot(None); t2_ = ocr(im, 700, 1725, 450, 45) if im is not None else ''
        probe.same = getattr(probe, 'same', 0) + 1 if t2_ == t else 0; log('probe text same as last cell -> retake', k, (t or '')[:12], '->', (t2_ or '')[:12])
        if probe.same >= 3: probe.same = 0; open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + '⚠ MC 정보 창이 3칸 연속 그대로 — 탭이 안 먹는지 확인\n')
        probe.same_k = (k, t, (getattr(probe, 'same_k', (None, '', 0))[2] + 1) if getattr(probe, 'same_k', (None, '', 0))[:2] == (k, t) else 1)
        if t2_ == t and probe.same_k[2] < 2: PROBED[k] = time.time() + 60; return  # 12/16 11:29: 그림만 조금 다른 진짜 같은 이름(나무 Lv5 두 그루)을 끝없이 다시 읽으며 열매만 뽑음 → 두 번째부터 그 이름으로 받아들임
        t = t2_
    if '생산' not in (t or '') and c0 is not None and (gen_pic(c0[2]) or (k in GPIC and same(GPIC[k], c0[2]) > 0.85 and not re.search(r'스낵|과일|채소|람스터', GNAME.get(k, '')))):  # 12/16 07:59: 페코 창과 겹쳐 탭이 안 먹고 앞 물건 글자를 읽어 스낵 바구니가 목록에서 빠짐 → 그림이 전과 같은 생산기면 다시 눌러 확인, 그래도 다르면 빼지 않고 1분 뒤 재확인
        sh('input tap 300 1100'); time.sleep(0.4); sh(f'input tap {XS[k[0]]} {YS[k[1]]}'); time.sleep(1.0); im = shot(None); t2_ = ocr(im, 700, 1725, 450, 45) if im is not None else ''
        log('generator read as item -> retake', k, GNAME.get(k), (t or '')[:12], '->', (t2_ or '')[:12])
        if '생산' not in (t2_ or ''): GENS.add(k); PROBED[k] = time.time() + 60; return
        t = t2_
    probe.last = (k, t, c0[2] if c0 is not None else None)
    t = re.sub(r'\((L[vVⅥ.\s]*)([Su])\)', lambda q: f"({q.group(1)}{dict(S=5, u=4)[q.group(2)]})", t or '')  # 코디 20:5x: '(Lv.u)'=4·'(Lv.S)'=5
    if re.search(r'초콜', t) and not re.search(r'\(L\D{0,3}\d', t) and c0 is not None:  # 레벨을 못 읽은 초콜릿류('초콜렛 S(Lv.g)')는 판의 같은 그림 이름으로 — 같은 볼 2개가 다른 이름이라 안 합쳐짐
        sm_ = next((v_[0] for k_, v_ in NAMES.items() if k_ != k and v_[1] is not None and v_[0] in LVL and LVL[v_[0]] < 9 and same(v_[1], c0[2]) > 0.9), None)
        if sm_: NAMES[k] = (sm_, c0[2]); PROBED[k] = time.time() + 3600; log('probe', k, 'same picture ->', sm_, t[:14]); return
    if re.search(r'보석을? *사용', t):  # 12/16 08:46: '보석을 사용해 획득' 방울
        bx_ = bubble_teal(im)
        if bx_: sh(f'input tap {bx_} 1724'); time.sleep(1.2); NAMES.pop(k, None); PROBED.pop(k, None); log('bubble pop (+1 coin, free)', k); return  # 왼쪽 청록 = 터뜨려 코인 +1(무료). 가운데 초록 = 보석 5, 오른쪽 초록 = 광고 → 안 누름
        NAMES[k] = ('보석방울', c0[2] if c0 else None); PROBED[k] = time.time() + 3600; log('gem bubble -> leave', k); return
    if re.search(r'레벨 *업 *해주는', t): main.lvup = k; NAMES[k] = ('레벨업블록', c0[2] if c0 else None); PROBED[k] = time.time() + 3600; log('levelup block at', k); return
    if re.search(r'쪼개', t): NAMES[k] = ('가위블록', c0[2] if c0 else None); PROBED[k] = time.time() + 3600; return
    m = re.match(r'\s*([^(.]+?)\s*\(L', t or '')  # 정보줄 '이름(Lv.N)' 형식일 때만(18:5x 마을 화면 글자 '레벨'·'LKLv' 가 이름으로 들어감)
    lv = re.search(r'\(L\D{0,3}(\d+)', t or ''); LVL[m.group(1) if m else ''] = int(lv.group(1)) if lv else 9
    if m and lv:  # 코디 22:5x: 정보줄 이름이 깨져도('초콜렛 g') 계열+레벨로 이름표 이름에 맞춤
        cn = canon(m.group(1)); ch = next((c for c in CHAINS if cn in c), None)
        if ch and int(lv.group(1)) <= len(ch) and ch[int(lv.group(1)) - 1][:2] == cn[:2]: LVL[ch[int(lv.group(1)) - 1]] = int(lv.group(1))
    if m and lv and k in PENDING:
        ci_, want = PENDING.pop(k); lvn = int(lv.group(1)); nm = m.group(1).strip()
        if lvn == want and lvn <= len(CHAINS[ci_]) and re.fullmatch(r'(스낵|캔디|꽃|토이|비행기)\d+', CHAINS[ci_][lvn - 1]) and not any(canon(nm) in ch for ch in CHAINS) and re.search(r'[가-힣]{2}', nm):
            old_ = CHAINS[ci_][lvn - 1]; CHAINS[ci_][lvn - 1] = nm; log('chain learned', old_, '->', nm)
            try: L_ = json.load(open(T + 'mc_chains.json', encoding='utf-8'))
            except Exception: L_ = []
            json.dump(L_ + [[ci_, lvn - 1, nm]], open(T + 'mc_chains.json', 'w', encoding='utf-8'), ensure_ascii=False)
            open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M') + f' MC 계열 이름 배움: {old_} → {nm}\n')
            for o in ORDER.get('all') or []:
                if o == old_: ORDER['all'] = [nm if x == old_ else x for x in ORDER['all']]
            ORDER['cards'] = [[nm if x == old_ else x for x in c] for c in ORDER.get('cards') or []]
            if ORDER.get('name') == old_: ORDER['name'] = nm
    if m: NAMES[k] = (m.group(1), c0[2] if c0 else None)
    if m and re.search(r'최대 *레벨', t): MAXED.add(canon(m.group(1)))
    if m and c0 and c0[1] and '바구니' not in m.group(1) and '생산' not in t: hc_add(c0[2], m.group(1))  # 17:1x: 블루베리·검은 열매가 그림 유사도 0.89 로 같게 잡혀 합치기 헛시도
    if re.search(r'내용물', t or '') and not held(m.group(1) if m else t) and '생산' not in (t or '') and getattr(main, 'free_last', 0) >= 2:  # 코디 21:3x 허용: 랜덤 상자 = 무료 두 번째 탭으로 열기(빈칸 2 이상일 때만), 가격·보석·₩ 보이면 닫기
        sh(f'input tap {XS[k[0]]} {YS[k[1]]}'); time.sleep(2.0); imb = shot(None); tb = ocr(imb, 1470, 920, 700, 500) if imb is not None and not on_board(imb) else ''  # 창이 떴을 때만 가격 글자 검사
        if '선택' in (tb or ''): sh('input tap 1816 994'); HOLD_ADD(m.group(1) if m else t[:8]); log('choice box -> X, hold'); time.sleep(1.5)  # 코디 20:4x: 고르는 상자는 자동으로 안 고름
        elif re.search(r'₩|원(?!하는)|보석|젬|구매|KRW|\d+,\d{3}', tb or ''): sh('input keyevent 4'); log('box open: price text -> back', (tb or '')[:30]); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f'MC 상자 열기 중 가격 글자 → 뒤로: {(tb or "")[:40]}\n')
        else: log('box open', k, t[:20]); open(T + 'mc_quests.log', 'a').write(time.strftime('%m/%d %H:%M ') + f'상자 열기 {k} (무료)\n')
        NAMES.pop(k, None); PROBED.pop(k, None); return
    if re.search(r'[엔앤]드리스|무제한', t or '') and '생산' not in (t or ''):  # 코디 18:5x: 엔드리스볼(10초 에너지 무제한, 짝 맞추기 보상) — 선택된 상태에서 '사용' → 카드 생산기 연타
        gq_ = [g_ for g_ in GENS if re.search(r'과일|채소|스낵|산호', GNAME.get(g_, ''))]
        if gq_:
            w_ = gen_for(ORDER.get('name')) if ORDER.get('name') else None; pat_ = {'과일': r'과일|채소', '스낵': r'스낵', '산호초': r'산호', '장난감': r'장난감'}.get(w_); gq_ = [g_ for g_ in gq_ if pat_ and re.search(pat_, GNAME.get(g_, ''))] or gq_  # 코디 22:2x: 집중 품목 생산기에
            sh('input tap 1771 1720'); time.sleep(1.0); g_ = gq_[0]
            sh(' ; '.join([f'input tap {XS[g_[0]]} {YS[g_[1]]}'] * 14)); log('endless ball used ->', GNAME.get(g_), g_)
            open(T + 'mc_quests.log', 'a').write(time.strftime('%m/%d %H:%M ') + f'엔드리스볼 사용(무료) → {GNAME.get(g_)} 연타\n'); NAMES.pop(k, None); PROBED.pop(k, None); return
    if (re.search(r'탭 *해서.{0,12}획득', t or '') or re.search(r'^(골드|코인)|골드\(', t or '')) and '생산' not in t:  # 코디 16:4x: 코인 아이템 즉시 수령  # 코디 02:3x: '골드(Lv.1) 탭 해서 10 골드 획득' — 재화 아이템은 두 번 탭해 수령(칸 비우기)
        if re.search(r'에너지|번개', t or '') and c0 is not None and not any(same(c0[2], r_) > 0.85 for r_ in EREF): EREF.append(c0[2]); cv2.imencode('.png', c0[2])[1].tofile(os.path.join(REFD, 'mc_energy_%d.png' % len(EREF)))  # 코디 21:2x: 에너지 아이템 그림을 배워 판에서 즉시 수령
        sh(f'input tap {XS[k[0]]} {YS[k[1]]}'); time.sleep(1.0); log('collect', k, t[:20]); NAMES.pop(k, None)
    if '생산' in t and c0 is not None and re.search(r'스낵|스택|스넥|과일|채소|람스터', t) and not gen_pic(c0[2]): log('generator text but picture differs -> ignore', k, t[:14]); GENS.discard(k); GPIC.pop(k, None); PROBED[k] = time.time() + 5; return  # 12/16 09:01·10:38: 앞 칸의 '바구니' 글자를 사탕·가지 칸에 붙여 가짜 생산기가 생김
    if '생산' in t and BADG.get(k, 0) < time.time(): GENS.add(k); GNAME[k] = '공구 상자' if re.search(r'공구|건설 *재료', t) else re.sub(r'개소|채 소|재소', '채소', re.sub(r'스택|스넥', '스낵', m.group(1) if m else t[:10])); GLV[k] = (lv.group(1) if lv else '?')
    else: GENS.discard(k)
    PROBED[k] = time.time() + 3600; log('probe', k, 'gen' if k in GENS else 'item', t[:30])


def same(a, b):
    ga, gb = [cv2.GaussianBlur(cv2.cvtColor(x, cv2.COLOR_BGR2GRAY), (5, 5), 0) for x in (a, b)]
    r = cv2.matchTemplate(ga, gb[8:-8, 8:-8], cv2.TM_CCOEFF_NORMED).max()
    return r


def drag(p, q):
    if os.path.exists(T + 'pk.win'): sh('input tap 300 1100'); time.sleep(0.3)  # 03:31: 옆 작은 창이 포커스를 갖고 있으면 첫 끌기가 먹히지 않음(키위 합치기 3번 실패, 손으로는 됨)
    sh(f'input swipe {XS[p[0]]} {YS[p[1]]} {XS[q[0]]} {YS[q[1]]} 900'); time.sleep(2.2)


def board_hash(im):
    return cv2.resize(cv2.cvtColor(im[530:1600, 1060:1880], cv2.COLOR_BGR2GRAY), (28, 36)).astype(int)


def grandpa(im):  # 코디 05:4x: Lv7 '할아버지의 부탁' 출석 창 — 맨 위로 올려 기본 보상 '받기'(무료)만, 특별 보상(유료 패스) 칸·'특별 보상 활성화' 안 누름 → 획득 창 '받기' → X
    if not re.search(r'할아버지|부탁', ocr(im, 1470, 120, 300, 50)): return False
    for _ in range(3): sh('input swipe 1470 900 1470 1500 500'); time.sleep(0.8)
    im2 = shot(fresh=True); priceguard._cache.clear()
    if im2 is not None and (cv2.inRange(cv2.cvtColor(im2[925:985, 1320:1460], cv2.COLOR_BGR2HSV), (35, 120, 120), (55, 255, 255)) > 0).mean() > 0.4:  # 기본 보상 칸 초록 '받기'(흰 글씨라 OCR 안 됨)
        sh('input tap 1389 949'); time.sleep(2.5); sh('input tap 1470 1567'); time.sleep(2); log('grandpa attendance basic reward'); open(T + 'mc_quests.log', 'a', encoding='utf-8').write(time.strftime('%m/%d %H:%M ') + '할아버지의 부탁 기본 보상 받기\n')
    sh('input tap 1903 123'); time.sleep(2); return True


def island_bubbles(im):  # 섬 '생산 완료' 말풍선 = 노란 아이콘 양옆 민트 반원 두 덩어리(카메라가 움직여 위치 고정 안 됨)
    h = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); m = cv2.inRange(h, (62, 60, 150), (90, 255, 255)); m[:120] = 0; m[1500:] = 0
    bs = [cv2.boundingRect(c) for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0] if 3000 < cv2.contourArea(c) < 9000]
    bs = [b for b in bs if 90 < b[3] < 150 and 50 < b[2] < 130]; out = []; used = set()
    for i, a in enumerate(bs):
        for j, b in enumerate(bs):
            if i < j and i not in used and j not in used and abs(a[1] - b[1]) < 30 and 60 < abs(a[0] - b[0]) < 220:
                used |= {i, j}; out.append(((min(a[0], b[0]) + max(a[0] + a[2], b[0] + b[2])) // 2, (a[1] + a[3] // 2 + b[1] + b[3] // 2) // 2))
    return out


PRODT = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', 'mc_prod_done.png'), np.uint8), 1)


def prod_done(im):  # 섬 말풍선의 '생산 완료' 글자 자리 → 누를 곳. 12/16 14:55: 새 섬이 생긴 뒤 본섬이 화면 밖이고 말풍선 크기도 달라 6시간 동안 0개로 봤음
    g = cv2.resize(im[100:1700, 150:2750], None, fx=0.5, fy=0.5); out = []
    for f in (0.42, 0.46, 0.5, 0.55, 0.6):
        t = cv2.resize(PRODT, None, fx=f, fy=f); r = cv2.matchTemplate(g, t, cv2.TM_CCOEFF_NORMED)
        for y, x in zip(*np.where(r > 0.72)):
            cx, cy = 150 + int((x + t.shape[1] / 2) * 2), 100 + int((y + t.shape[0] / 2) * 2)
            if not any(abs(cx - a) < 90 and abs(cy - b) < 60 for a, b in out): out.append((cx, cy))
    return [(a, b - 42) for a, b in out]


def level_check(im):  # 코디 16:1x: 프로필(왼쪽 위 레벨) 창의 레벨 링 파란 호 비율 = 다음 레벨 진척 → mc_state 'lvxp NN%', 레벨 안 경과시간/진척으로 h/Lv 실측. 칭찬 스티커 '모두 모았어요'면 선물 받기(무료)
    import math
    d_ = im[95:135, 2775:2810].astype(int)  # 12/16 18:29: 초록 글씨표가 숨어 있을 때가 있어 12/15 23:39 뒤로 선물(라임1·키위2·포도3 ≈ 에너지 100어치)을 못 받음 → 배지의 빨간 점도 봄
    if ((d_[..., 2] > 200) & (d_[..., 1] < 100) & (d_[..., 0] < 120)).mean() > 0.1 or re.search(r'모두|모았', ocr(im, 2634, 213, 150, 40) or ''):
        sh('input tap 2755 152'); time.sleep(3); im1 = shot(None)
        if im1 is not None and re.search(r'스티커|칭찬', ocr(im1, 1470, 334, 320, 50) or '') and re.search(r'받', ocr(im1, 1471, 1355, 120, 45) or ''):
            sh('input tap 1471 1355'); time.sleep(5); log('sticker gift 받기')
            open(T + 'mc_quests.log', 'a', encoding='utf-8').write(time.strftime('%m/%d %H:%M ') + '칭찬 스티커 5/5 선물 받기(무료)\n')
        else: sh('input keyevent 4'); time.sleep(2); log('sticker window: no 받기 -> BACK')
    sh('input tap 85 79'); time.sleep(2.5); im2 = shot(fresh=None)  # 16:4x: 스트림 프레임은 색이 달라 40%(원본 57%) — 원본 screencap 으로
    if im2 is None or not re.search(r'프로', ocr(im2, 1470, 195, 200, 50) or ''): sh('input keyevent 4'); time.sleep(1.5); return
    hsv = cv2.cvtColor(im2, cv2.COLOR_BGR2HSV); hit = 0
    for a in range(0, 360, 3):
        h_, s_, v_ = hsv[int(420 - 72 * math.cos(math.radians(a))), int(1596 + 72 * math.sin(math.radians(a)))]
        hit += 95 < h_ < 125 and s_ > 120 and v_ > 150
    pct = round(hit / 120 * 100); sh('input tap 1873 195'); time.sleep(1.5)
    rp = getattr(main, 'ring_pre', None)
    if rp and isinstance(rp[0], (int, float)) and isinstance(pct, (int, float)):  # 코디 20:4x: 건설 1회 링 상승폭(레벨업이면 100-전+후)
        d = (pct - rp[0]) if getattr(level, 'lv', None) == rp[1] else (100 - rp[0] + pct)
        open(T + 'mc_lvxp.log', 'a').write(time.strftime('%m/%d %H:%M ') + f'건설 1회 링 +{d}% ({rp[0]}%→{pct}%)\n'); log('build ring delta', d); main.ring_pre = None
    main.lvxp = pct; open(T + 'mc_lvxp.log', 'a').write(time.strftime('%m/%d %H:%M ') + f'Lv{getattr(level, "lv", "?")} {pct}%\n'); log('level progress', pct, '%')


GIFTS = (('할아버지', (82, 1030), (134, 986), (1470, 122), r'할아|부탁', (1310, 1470), (800, 1500), (1904, 122)),  # 출석: 흰 '기본 보상' 열만(노란 '특별 보상'은 유료)
         ('모모', (80, 868), (134, 800), (1470, 90), r'성장|모모', (1120, 1306), (930, 1840), (2876, 88)))  # 성장하기: 왼쪽 '보상' 열만(오른쪽 패스 ₩9,900)


def red_dot(im, x, y): r = im[y - 24:y + 25, x - 24:x + 25].astype(int); return ((r[..., 2] > 225) & (r[..., 1] < 165) & (r[..., 0] < 165)).mean() > 0.2


def free_btn(im, xr, yr):  # 무료 열 안의 초록 '받기' 버튼 가운데. 열 밖으로 나가는 덩어리·다른 글자는 제외
    m = cv2.inRange(cv2.cvtColor(im[yr[0]:yr[1], xr[0]:xr[1]], cv2.COLOR_BGR2HSV), (30, 90, 120), (48, 255, 255))
    for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        x, y, w, h = cv2.boundingRect(c)
        if 120 < w < 200 and 40 < h < 85:
            cx, cy = xr[0] + x + w // 2, yr[0] + y + h // 2  # 짧은 '받기' 글자는 OCR 이 못 읽음(저장 화면 시험) → 열·색·크기로 판정, 값 글자가 보이면 제외
            if not GEM_BAD.search(ocr(im, cx, cy, 160, 60) or ''): return cx, cy


def got_btn(im):  # 획득·단계 도달 연출: 화면이 어둡고 가운데 아래에 큰 청록·초록 단추 하나
    if im[700, 300].max() > 90 or im[1700, 2500].max() > 110: return None
    m = cv2.inRange(cv2.cvtColor(im[1400:1700, 1150:1800], cv2.COLOR_BGR2HSV), (33, 90, 150), (95, 255, 255))
    for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        x, y, w, h = cv2.boundingRect(c); cx, cy = 1150 + x + w // 2, 1400 + y + h // 2
        if 380 < w < 560 and 130 < h < 220 and abs(cx - 1471) < 30 and not GEM_BAD.search(ocr(im, cx, cy, 260, 80) or ''): return cx, cy


def island_gifts():  # 12/16 18:4x: 섬 왼쪽 아이콘에 빨간 점이 있을 때만 매일 무료 보상 받기(유료 열은 좌표로 제외)
    for name, icon, dot, ttl, pat, xr, yr, close in GIFTS:
        im = shot(None)
        if im is None or ad_front() or not red_dot(im, *dot): continue
        sh(f'input tap {icon[0]} {icon[1]}'); time.sleep(3); got = 0
        for _ in range(8):
            im = shot(None)
            if im is None or ad_front(): return
            g_ = got_btn(im)
            if g_: sh(f'input tap {g_[0]} {g_[1]}'); time.sleep(2.5); continue
            if not re.search(pat, ocr(im, *ttl, 260, 45) or ''): break
            b = free_btn(im, xr, yr)
            if not b: break
            sh(f'input tap {b[0]} {b[1]}'); got += 1; time.sleep(3.5)
        im = shot(None)
        if im is not None and re.search(pat, ocr(im, *ttl, 260, 45) or ''): sh(f'input tap {close[0]} {close[1]}'); time.sleep(2.5)
        log('island gift', name, got)
        if got: open(T + 'mc_quests.log', 'a', encoding='utf-8').write(time.strftime('%m/%d %H:%M ') + f'{name} 무료 보상 받기 {got}개\n')


def on_map(im):  # 섬 화면 = 왼쪽 아래 청록 메뉴 단추 + 오른쪽 아래 갈색 단추. 12/17 11:22: 화면이 건설 자리로 옮겨지면 왼쪽 아래가 바다가 아니라서 바다 색 판정이 빗나감
    h = cv2.cvtColor(im[1672:1800], cv2.COLOR_BGR2HSV); a = np.median(h[:, 24:40].reshape(-1, 3), 0); b = np.median(h[:, 2766:2778].reshape(-1, 3), 0)
    return bool(76 <= a[0] <= 96 and a[1] > 95 and a[2] > 150 and 7 <= b[0] <= 18 and b[1] > 95)


def map_story(im):  # 12/18 03:00: 섬 손님 대화창의 '건너뛰기' 를 압축 화면에서 못 읽어 바다색만 보고 섬 지도로 처리, 10분 헛탭 → 섬 단추가 없으면 원본 화면으로 이야기 단추부터
    return None if im is None or on_map(im) or on_board(im) else story_button(im)


def start_popup(im):  # 12/17 12:26: 새 이벤트 안내 창(노란 '시작하기' 하나, X 없음)이 섬을 5분 막음 → 값·보석·광고 글자가 없을 때만 그 단추
    m_ = cv2.morphologyEx(cv2.inRange(cv2.cvtColor(im[1050:1500, 1150:1800], cv2.COLOR_BGR2HSV), (18, 150, 200), (32, 255, 255)), cv2.MORPH_CLOSE, np.ones((35, 35), np.uint8))
    for c in cv2.findContours(m_, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        x, y, w, h = cv2.boundingRect(c); cx, cy = 1150 + x + w // 2, 1050 + y + h // 2
        if not (260 < w < 480 and 80 < h < 170) or abs(cx - 1472) > 40: continue
        t = ocr(im, cx, cy, w // 2, h // 2) or ''; a_ = ocr(im, 1472, 900, 440, 480) or ''
        if re.search(r'시작', t) and not any(p_.search(t + a_) for p_ in (BAD, GEM_BAD, re.compile(r'보석|젬'))): return cx, cy
    return None


def exit_dialog(im):  # '게임을 종료하시겠습니까?' 창이면 왼쪽 초록 '더 머물래요!' 가운데. 오른쪽 '종료' 자리는 절대 돌려주지 않음
    if not re.search(r'종료\s*하', (ocr(im, 1470, 705, 260, 45) or '') + (ocr(im, 1470, 905, 330, 45) or '')): return None
    h = np.median(cv2.cvtColor(im[1120:1150, 1120:1420], cv2.COLOR_BGR2HSV).reshape(-1, 3), 0)
    return (1270, 1180) if 33 <= h[0] <= 52 and h[1] > 120 else None


def to_board():  # 섬 → 판. 단추가 먹었는지 보고 다시(12/17 10:59: 광고 직후라 탭이 거부돼 섬에 남음)
    for _ in range(4):
        im = shot(None)
        if im is None or ad_front() or on_board(im): return
        if on_map(im): sh('input tap 2840 1724')
        time.sleep(3.5)


def island_collect():  # 코디 10:3x: 30분마다 섬으로 가서 '생산 완료' 말풍선 → '생산 보상' 왼쪽 '받기'(무료)만, '두 배 받기'(광고) 금지 → 판 복귀
    sh('input tap 2840 1724'); time.sleep(3.5); n = 0
    for i_ in range(9):
        im = shot(None)
        if im is None or ad_front(): break
        if re.search(r'패키지|가득한', ocr(im, 1470, 300, 500, 70) or ''): sh('input tap 1870 300'); time.sleep(2); continue  # 섬 들어갈 때 뜨는 유료 패키지 창(₩4,900)은 X(빨간 등대를 X 로 오인하지 않게 위치 고정)
        bb = prod_done(im)
        if not bb and i_ == 0: sh('input swipe 1700 1500 900 850 700'); time.sleep(2); continue  # 새 섬이 먼저 보이면 본섬 쪽으로 끌기
        if not bb and i_ < 6 and not n: time.sleep(1.5); continue  # 12/16 18:44: 캐릭터 하트 말풍선이 '생산 완료' 글자를 가려 자주 놓침 → 비켜날 때까지 몇 번 더
        if not bb: break
        sh(f'input tap {bb[0][0]} {bb[0][1]}'); time.sleep(2.5); im = shot(None)
        if im is not None and re.search(r'생산 *보상', ocr(im, 1470, 566, 200, 40) or ''): sh('input tap 1270 1120'); time.sleep(2.5); n += 1
    island_gifts()
    to_board(); log('island production collect', n)
    im2 = shot(fresh=True); priceguard._cache.clear(); e_ = en_ocr(im2) if im2 is not None else []
    e0_ = getattr(main, 'en0', None); e1_ = int(e_[0]) if e_ else None
    open(T + 'mc_quests.log', 'a', encoding='utf-8').write(time.strftime('%m/%d %H:%M ') + f'무료 에너지 확인(섬 생산 보상 {n}개): 에너지 {e0_} → {e1_}\n')  # 코디 14:4x: 받은 양 기록
    if e1_: main.en0 = main.en_last = e1_
    if n: open(T + 'mc_quests.log', 'a', encoding='utf-8').write(time.strftime('%m/%d %H:%M ') + f'섬 생산 보상 받기 {n}개(무료, 두 배=광고 안 누름)\n')


def bright_spot(im):  # 02:4x: 어두운 안내 화면에서 밝게 남은 곳(말풍선·빨간 X·옆 창 빼고) 가운데
    v = im.max(2); m = cv2.morphologyEx(((v > 190) & (im.min(2) > 60)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((15, 15), np.uint8))
    if os.path.exists(T + 'pk.win'): m[PKW[1] - 10:PKW[3] + 10, PKW[0] - 10:PKW[2] + 10] = 0
    if (v > 190).mean() > 0.35: return None  # 어두워진 화면이 아님
    m[750:1080, 1000:1900] = 0; out = []
    for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        x, y, w, h = cv2.boundingRect(c)
        if w > 60 and h > 40:
            k = np.zeros_like(m); cv2.drawContours(k, [c], -1, 1, -1); d = cv2.distanceTransform(cv2.copyMakeBorder(k & m, 1, 1, 1, 1, cv2.BORDER_CONSTANT), cv2.DIST_L2, 5); _, dv, _, (px, py) = cv2.minMaxLoc(d); out.append((dv * cv2.contourArea(c), px - 1, py - 1))
    return max(out)[1:] if out else None


def story_button(im):  # 12/17 11:08: 이야기 마지막 대사는 말풍선을 눌러도 안 넘어가고 '건너뛰기'(오른쪽 위)나 초록 '선물하기'(아래)를 눌러야 함. 값·보석·광고 표시가 있으면 None
    if re.search(r'너\s*[뛰뛴띄튀].?기|건너', ocr(im, 2800, 180, 110, 40) or ''): return 'skip', 2800, 180
    g = cv2.inRange(cv2.cvtColor(im[1560:1800, 1000:1950], cv2.COLOR_BGR2HSV), (36, 145, 130), (48, 255, 255))
    for c in cv2.findContours(cv2.morphologyEx(cv2.morphologyEx(g, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8)), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        x, y, w, h = cv2.boundingRect(c); x += 1000; y += 1560
        if not (280 < w < 560 and 80 < h < 170 and cv2.contourArea(c) > 0.8 * w * h) or abs(x + w // 2 - 1472) > 60: continue
        t = ocr(im, x + w // 2, y + h // 2, w // 2, h // 2) or ''; hv = cv2.cvtColor(im[y:y + h, x:x + w], cv2.COLOR_BGR2HSV)
        gem = cv2.inRange(hv, (125, 70, 90), (172, 255, 255)).mean() / 255; white = (im[y:y + h, x:x + w // 4].min(axis=2) > 225).mean()  # 보석 그림·영상 아이콘(왼쪽 흰 네모)
        if re.search(r'[가-힣]{2}', t) and not re.search(r'\d|보석|젬', t) and not BAD.search(t) and not GEM_BAD.search(t) and gem < 0.01 and white < 0.12: return t.strip(), x + w // 2, y + h // 2
    return None


def story(im):  # 00:1x: 자정 새 이벤트 만화·대사는 BACK 으로 안 닫힘 → 말풍선(크림색 넓은 덩어리)을 탭. 생일(개인 정보) 창은 X 로만
    t = ocr(im, 1470, 920, 520, 700) or ''
    if re.search(r'종료\s*하', t):
        if (xd_ := exit_dialog(im)): sh(f'input tap {xd_[0]} {xd_[1]}'); log('exit dialog -> 더 머물래요'); time.sleep(2)
        return True
    if re.search(r'생일|생년월일|태어난', t): log('birthday window -> X only'); red_x(im) or sh('input keyevent 4'); time.sleep(2); return True
    if re.search(r'₩|\d *원|KRW|\$|구매|결제|패키지|광고|보석|젬|영상', t): return False  # '뭔지' 를 '원지' 로 읽어 GEM_BAD 의 '원' 에 걸림
    if red_x(im): log('story: red X', t[:30]); time.sleep(2); return True
    k_ = re.sub(r'[^가-힣]', '', t)[:10]; story.rep = getattr(story, 'rep', 0) + 1 if k_ and k_ == getattr(story, 'key', '') else 1; story.key = k_
    if story.rep >= 3 and (b_ := story_button(im)): story.rep = 0; sh(f'input tap {b_[1]} {b_[2]}'); log('story same line x3 -> button', *b_); time.sleep(2.5); return True
    if getattr(story, 'n', 0) >= 2 and time.time() - getattr(story, 'at', 0) < 90:  # 말풍선을 두 번 눌러도 그대로면 '여기를 눌러봐' 안내 → 밝은 곳
        b_ = bright_spot(im)
        if b_: story.n = 0; sh(f'input tap {b_[0]} {b_[1]}'); log('guide bright spot tap', *b_); time.sleep(2); return True
    story.n = getattr(story, 'n', 0) + 1 if time.time() - getattr(story, 'at', 0) < 90 else 1; story.at = time.time()
    m_ = cv2.inRange(im[300:1400, 900:2050], (215, 235, 245), (255, 255, 255))
    for c in sorted(cv2.findContours(m_, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0], key=cv2.contourArea, reverse=True)[:3]:
        x, y, w, h = cv2.boundingRect(c)
        if 400 < w < 1000 and 90 < h < 330 and cv2.contourArea(c) > 0.6 * w * h: sh(f'input tap {900 + x + w // 2} {300 + y + h // 2}'); log('story bubble tap', t[:30]); time.sleep(2); return True
    return False


def free_guide(im):  # 12/16 11:2x '머지몽' 안내: 둘레가 어둡고 초록 '무료!' 버튼만 밝게 뚫린 단계 — 글자가 정확히 '무료!'이고 값·보석·광고 표시가 없을 때만 하루 1회
    f = T + 'mc_free_guide.at'
    if os.path.exists(f) and time.time() - os.path.getmtime(f) < 86400: return None
    if im[1300, 700].mean() > 110 or im[1300, 2250].mean() > 110: return None
    g = cv2.inRange(cv2.cvtColor(im[1380:1580, 1200:1745], cv2.COLOR_BGR2HSV), (33, 120, 130), (48, 255, 255))
    if (g[25:165, 70:475] > 0).mean() < 0.6: return None
    b = ocr(im, 1471, 1478, 200, 75) or ''; a = (ocr(im, 1471, 1000, 440, 130) or '') + (ocr(im, 1471, 1300, 400, 50) or '')
    if not re.fullmatch(r'\s*무료\s*[!！]\s*', b) or GEM_BAD.search(a) or BAD.search(a) or re.search(r'보석|젬', a): return None
    return b, a


def ad_step(age, since_back, homed, stopped):  # 코디 12/16 16:4x 규칙: 광고 중엔 10초마다 뒤로 키만 → 3분 넘으면 홈 왕복 1번(죽이지 않음) → 4분에도 안 닫히면 멈추고 보고. am kill 금지
    if stopped: return None
    if age > 240 and homed: return 'stop'
    if age > 180 and not homed: return 'home'
    lo, hi = (90, 150) if os.path.exists(T + 'ad_quiet.on') else (8, 70)  # 12/16 19:1x 시험: 뒤로 키가 닫기(×) 시간을 미루는지 — 파일이 있으면 처음 90초는 아무 키도 안 보냄
    return 'back' if lo < age < hi and since_back >= 10 else None  # 12/16 19:0x 코디: 1분 안에 안 듣는 광고면 뒤로 키를 되풀이하지 않음


def x_ready(hits, age):  # hits = 10초 간격 × 자리 목록(못 찾으면 None). 60초 넘고 마지막 3번이 같은 자리(8px)면 그 자리
    h = hits[-3:]
    if age < 60 or len(h) < 3 or None in h or any(abs(a[0] - h[0][0]) > 8 or abs(a[1] - h[0][1]) > 8 for a in h): return None
    return h[-1]


def thanks_sell(im):  # 12/21 01:0x: '특별한 보답' 판매 창 — 왼쪽 'X1 팔기'(기본 보상, 무료, 노란 버튼)만, 'X2 팔기'(광고) 금지. 전엔 광고 글자로 닫기→다시 팔기 무한 반복
    if re.search(r'보[답담]', ocr(im, 1472, 458, 320, 60) or '') and re.search(r'기본\s*보상', (x1_ := ocr(im, 1471, 1100, 520, 420) or '')) and (lambda c: c[0] < 150 and c[1] > 180 and c[2] > 220)(im[1290:1360, 1100:1160].reshape(-1, 3).mean(0)) and not re.search(r'₩', x1_):
        sh('input tap 1270 1324'); log('special thanks -> X1 sell (no ad)', x1_[:30]); time.sleep(2); return True
    return False


def popup(im):  # 가운데 큰 창의 무료 버튼(받기·확인 등) — 가격·광고 글자 있으면 X/뒤로
    tg_ = ocr(im, 1470, 760, 420, 80) or ''
    if re.search(r'보석 *사용 *확인|확인버튼을', tg_) and not getattr(main, 'gem_ok', False): sh('input tap 1268 1234'); time.sleep(2); log('popup: unexpected gem confirm -> 취소'); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + 'MC 예상 밖 보석 사용 확인 창 → 취소(보석 안 씀)\n'); return True  # 코디 18:3x
    t0_ = ocr(im, 1470, 950, 420, 120) or ''
    if re.search(r'포기하면|다시는 *표시', t0_): sh('input tap 1268 1234'); time.sleep(2); log('popup: give-up confirm -> 포기하기'); return True  # 코디 06:0x: 에너지 패키지(₩5,900) 창 X → '주의! 이번 기회를 포기하면…' 창을 BACK 이 되돌려 11분 왕복 → 빨간 '포기하기'
    if ad_front():
        now_ = time.time(); popup.ad0 = popup.ad0 if now_ - getattr(popup, 'ad1', 0) < 30 else now_; popup.ad1 = now_
        log('popup: ad activity on top -> no tap', int(now_ - popup.ad0), 's')
        if 'mergepeko' in (subprocess.run([ADB, 'shell', 'dumpsys activity activities 2>/dev/null | grep -m1 topResumedActivity'], capture_output=True, text=True, timeout=15).stdout or ''):
            if now_ - getattr(popup, 'pk1', 0) > 30: popup.pk0 = now_
            popup.pk1 = now_
            if now_ - popup.pk0 < 25: return False  # 페코 봇이 스스로 비켜 주는지 25초 기다림(뒤로 키는 앞에 있는 페코 창으로 가므로)
            subprocess.run([ADB, 'shell', f'am start -n {PKG}/com.singular.unitybridge.SingularUnityActivity'], timeout=20); time.sleep(2); popup.pk1 = 0; popup.adb = now_  # 12/16 15:01 코디: 30초 뒤엔 어느 차례든 반드시 닫기 → MC(광고)를 앞으로 낸 뒤 뒤로 키
            subprocess.run([ADB, 'shell', 'input keyevent 4'], timeout=15); log('ad: peko in front 25s -> MC front + BACK'); return False
        act_ = ad_step(now_ - popup.ad0, now_ - getattr(popup, 'adb', 0), getattr(popup, 'adhome', 0) == popup.ad0, getattr(popup, 'adstop', 0) == popup.ad0)
        if getattr(popup, 'xh0', 0) != popup.ad0: popup.xh0 = popup.ad0; popup.xh = []; popup.xt = 0; popup.xdone = False
        if now_ - popup.ad0 >= 35 and now_ - popup.xt >= 10 and not popup.xdone:
            popup.xt = now_; r_ = shot(None); popup.xh.append(ad_x(r_) if r_ is not None else None); x_ = x_ready(popup.xh, time.time() - popup.ad0)
            if x_:
                popup.xdone = True; subprocess.run([ADB, 'shell', f'input tap {x_[0]} {x_[1]}'], timeout=20); time.sleep(4); cl_ = not ad_front(); log('ad: official X once (early)', x_, int(now_ - popup.ad0), 's', 'closed' if cl_ else 'still open')
                open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f'MC 광고 {int(now_ - popup.ad0)}초 → 공식 닫기(×) 1번 {x_}: ' + ('닫힘' if cl_ else '안 닫힘') + '\n'); return False
        if act_ == 'back': popup.adb = now_; subprocess.run([ADB, 'shell', 'input keyevent 4'], timeout=15); log('ad: BACK key')  # 12/16 11:10: L16 부터 '휴식 시간' 전면 광고가 저절로 뜸(5번째 에너지 10, 10번째 50). 건너뛸 수 있게 되면 뒤로 키로 닫힘 — 광고 화면은 안 누름
        elif act_ == 'home':
            popup.adhome = popup.ad0; popup.adb = now_; log('ad: 3min -> HOME and back (no kill)')
            subprocess.run([ADB, 'shell', f'input keyevent 3; sleep 3; am start -n {PKG}/com.singular.unitybridge.SingularUnityActivity'], timeout=40); time.sleep(3)
        elif act_ == 'stop':
            popup.adstop = popup.ad0; im_ = shot(None); x_ = ad_x(im_) if im_ is not None and not popup.xdone else None
            if im_ is not None: cv2.imwrite(T + time.strftime('ad_%m%d_%H%M.jpg'), cv2.resize(im_, (1472, 920)))
            if x_:
                subprocess.run([ADB, 'shell', f'input tap {x_[0]} {x_[1]}'], timeout=20); time.sleep(4); cl_ = not ad_front(); log('ad: official X once', x_, 'closed' if cl_ else 'still open')
                open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f'MC 광고 4분 → 모서리 공식 닫기(×) 1번 {x_}: ' + ('닫힘' if cl_ else '안 닫힘') + '\n')
                if cl_: return False
            txt = 'MC 전면 광고가 4분 넘게 안 닫힘(뒤로 키·홈 왕복 실패) → 봇이 손을 떼고 기다림, 종료·탭 안 함. 손 확인 필요'
            log(txt); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + '⚠ ' + txt + '\n'); subprocess.Popen(['bash', T + 'gem_notify.sh', txt, 'MC 광고가 안 닫혀 멈춤'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return False  # 광고 화면에선 버튼 안 누름
    if (fg_ := free_guide(im)):
        open(T + 'mc_free_guide.at', 'w').close(); cv2.imwrite(T + time.strftime('mc_free_guide_%m%d_%H%M.jpg'), cv2.resize(im, (1472, 920))); sh('input tap 1471 1478'); log('free guide button (once)', fg_); time.sleep(4); return True
    if re.search(r'생산\s*보상', ocr(im, 1470, 566, 200, 40)):  # 22:0x 집 '생산 보상' 창: 왼쪽 '받기'(무료)만, 오른쪽 '두 배 받기'는 광고 영상이라 금지
        sh('input tap 1270 1120'); log('production reward -> 받기 (no ad)'); time.sleep(2); return True
    if thanks_sell(im): return True
    t = ocr(im, 1471, 1100, 520, 420)
    if not t or len(t) < 4: return False
    if BAD.search(t) and (im[1200, 300, 1] <= 140 or not on_board(im)):  # 19:46 밝은 판 위 OCR 잡글('6원')로 BACK → 섬 지도로 빠짐. 진짜 팝업은 판을 어둡게 덮음
        popup.bad = getattr(popup, 'bad', 0) + 1
        if popup.bad >= 2 and red_x(im): popup.bad = 0; log('popup BAD -> red X', t[:40]); time.sleep(2); return True  # 코디 06:0x: '오늘의 임무'(패스 구매 문구) 창은 BACK 으로 안 닫혀 20분 반복 → 두 번째부터 빨간 X
        if popup.bad >= 3 and not re.search(r'₩|KRW|구매|결제|\d,\d{3}|패키지', t):  # 코디 21:1x: 마을 관리소 안내(배경 '세일중' 글자)에 BACK 1분 반복 → 손가락이 가리키는 곳 탭, 손가락 없으면 말풍선 탭
            popup.bad = 0
            if hand_tap(im): log('popup BAD x3 -> follow guide hand'); time.sleep(2); return True
            sh('input keyevent 4'); log('popup BAD x3 -> BACK', t[:30]); time.sleep(2); return True  # 12/16 17:1x 코디: 가운데 누르기 대비책 제거(17:04 광고 가운데를 누름)
        sh('input keyevent 4'); log('popup BAD -> back', t[:40]); time.sleep(2); return True
    for y in (1450, 1350, 1250, 1550):
        b = ocr(im, 1471, y, 260, 45)
        if OK.search(b) and not BAD.search(b):
            sh(f'input tap 1471 {y}'); log('popup OK', b[:20]); time.sleep(2); return True
    if re.search(r'보석을? *사용', ocr(im, 700, 1725, 450, 45) or ''): return False
    h = cv2.cvtColor(im[900:1750, 1000:1950], cv2.COLOR_BGR2HSV)  # 17:5x: '게임 방법' 창 청록 '확인'(흰 글씨)을 OCR 이 못 읽어 17:31~ 20분 멈춤 → 청록 버튼 모양으로
    for c in cv2.findContours(cv2.inRange(h, (80, 120, 120), (100, 255, 255)), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        x, y, w, hh = cv2.boundingRect(c)
        if 900 + y + hh // 2 > 1640 and on_board(im): continue  # 코디 20:4x: 판 아래 정보 줄의 '열기'·'판매 취소' 버튼을 확인 창 버튼으로 눌러 상자를 열던 것
        if 15000 < cv2.contourArea(c) < 60000 and w > 1.6 * hh and not BAD.search(ocr(im, 1000 + x + w // 2, 900 + y + hh // 2, w // 2 + 20, hh // 2 + 10)):
            sh(f'input tap {1000 + x + w // 2} {900 + y + hh // 2}'); log('popup teal button', t[:20]); time.sleep(2); return True
    return False



def tap_text(im):  # 코디 21:0x: '탭 해서 인사하기'(새 친구 연출) 같은 문구가 있으면 그 자리 탭. ₩·보석·광고 글자 있으면 안 누름
    priceguard._cache.clear(); g = ocr(im, 1470, 1520, 260, 45) or ''; h = cv2.cvtColor(im[1490:1555, 1290:1650], cv2.COLOR_BGR2HSV); yl = cv2.inRange(h, (18, 90, 190), (35, 255, 255)).mean() / 255
    for y in (1520, 1250, 1400, 1650):
        t = g if y == 1520 else (ocr(im, 1470, y, 400, 60) or '')
        if re.search(r'탭 *(해서|하여)|눌러서? *계속|인사하기|화면을 *(탭|터치)', t) and not re.search(r'획득|생산|확인하세요|내용물', t):
            if GEM_BAD.search(ocr(im, 1470, 920, 900, 800) or ''): return False
            sh(f'input tap 1470 {y}'); log('tap text', t[:24]); time.sleep(2.5); return True
    return False


def dim_ok(im):  # 코디 20:2x: 판을 덮은 창에 초록/청록 '확인' 하나만 있으면 종류 불문 누름(가위 안내 창에 3분 멈춤). ₩·보석·구매·광고 글자나 버튼 안 숫자가 있으면 안 누름
    h = cv2.cvtColor(im[700:1800, 900:2050], cv2.COLOR_BGR2HSV); out = []
    for c in cv2.findContours(cv2.inRange(h, (35, 110, 130), (100, 255, 255)), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        x, y, w, hh = cv2.boundingRect(c)
        if 12000 < cv2.contourArea(c) < 90000 and w > 1.5 * hh and cv2.contourArea(c) > 0.7 * w * hh and w < 480: out.append((900 + x, 700 + y, w, hh))
    if len(out) != 1 or abs(out[0][0] + out[0][2] // 2 - 1470) > 130: return False
    x, y, w, hh = out[0]; mx = x + w // 2; priceguard._cache.clear()
    t = (ocr(im, 1470, 700, 520, 500) or '') + (ocr(im, 1470, 1250, 520, 350) or ''); b = ocr(im, x + w // 2, y + hh // 2, w // 2 + 10, hh // 2 + 8) or ''
    rd = cv2.inRange(cv2.cvtColor(im[60:900, 1700:2944], cv2.COLOR_BGR2HSV), (0, 150, 190), (9, 255, 255)); red = any(2500 < cv2.contourArea(c) < 14000 and 0.75 < cv2.boundingRect(c)[2] / cv2.boundingRect(c)[3] < 1.33 for c in cv2.findContours(rd, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0])
    if red or re.search(r'상점|상경|상검|상결|이동|생산지', t + b): return False  # 빨간 X 가 있는 창(의뢰·상점)은 여기서 안 다룸 — '상점으로 이동' 버튼을 확인으로 누르지 않게
    if GEM_BAD.search(t + b) or BAD.search(b) or re.search(r'보석|젬|영상|무료', t + b) or num_ocr(im, mx - 105, y + hh // 2 - 40, mx + 105, y + hh // 2 + 40, white=True) is not None: log('dim window: price/gem text -> no tap', (t + b)[:40]); return False
    cv2.imwrite(T + 'mc_dim_ok.jpg', cv2.resize(im, (1472, 920))); sh(f'input tap {x + w // 2} {y + hh // 2}'); log('dim window 확인', t[:30], b[:8]); time.sleep(2); return True


def tutorial(im):  # 18:1x: 튜토리얼 중엔 판이 어둡게 덮임(풀밭 G 100 vs 평소 180) → 위 말풍선(흰색)이면 말풍선 탭, 아래 청록 안내 버튼(재활용·되돌리기)이 밝으면 그것 탭. 평소엔 아무것도 안 함
    if im[1200, 300, 1] > 140 or im[45:70, 1290:1320].mean() > 180: return False  # 코디 01:3x: 밤 조명(12/15 0시~)으로 풀밭 G 124 → 튜토리얼로 오판, 청록 반복 → 위 에너지 칸(흰색 225)이 밝으면 덮개 없음
    hb = cv2.cvtColor(im[1670:1780, 1900:2600], cv2.COLOR_BGR2HSV)
    now_ = time.time(); tutorial.teal = [t_ for t_ in getattr(tutorial, 'teal', []) if now_ - t_ < 180]
    if (cv2.inRange(hb, (80, 100, 150), (100, 255, 255)) > 0).mean() > 0.5 and now_ > getattr(tutorial, 'teal_off', 0):
        if len(tutorial.teal) >= 5:  # 코디 00:4x: 복사 블록 튜토리얼('사용하고 싶은 블록을 터치')에서 청록 'X'(판매 바 닫기)만 133회 → 3분에 5회면 10분 쿨다운, 손가락 안내·말풍선으로 진행, 그래도 막히면 멈추고 보고
            if now_ - getattr(tutorial, 'cd_at', 0) > 3600: tutorial.stuck_n = 0  # 1시간 넘게 안 걸렸으면 새로 셈
            tutorial.cd_at = now_; tutorial.teal_off = now_ + 600; tutorial.teal = []; log('tutorial teal button 5x/3min -> cooldown 10min')
            if getattr(tutorial, 'stuck_n', 0) >= 1: open(T + 'mc.manual', 'w').write('teal loop'); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + '⚠ MC 튜토리얼 청록 버튼 반복(쿨다운 2회째) → mc.manual 로 멈춤, 손 처리 필요\n')
            tutorial.stuck_n = getattr(tutorial, 'stuck_n', 0) + 1
        else:
            tutorial.teal.append(now_); sh('input tap 2260 1724'); log('tutorial teal button'); time.sleep(2.5); return True
    if hand_tap(im): time.sleep(2.5); return True  # 19:4x 손가락 안내(보상 아이콘·버튼 가리킴)
    if im[300:320, 1300:1800].mean() > 225:
        tutorial.nb = getattr(tutorial, 'nb', 0) + 1 if time.time() - getattr(tutorial, 'nb_at', 0) < 60 else 1; tutorial.nb_at = time.time()
        if tutorial.nb >= 4:  # 코디 16:0x: '최대 레벨 건설 재료는 인벤토리에 보관' 말풍선 + 초록 '확인'(y≈544) — 말풍선 탭만 반복하던 것
            for yb in (544, 1240, 1400):
                g_ = im[yb - 30:yb + 30, 1360:1580].reshape(-1, 3).mean(0)
                if g_[1] > 170 and g_[1] > g_[2] + 50 and g_[1] > g_[0] + 50: sh(f'input tap 1470 {yb}'); log('tutorial confirm button', yb); time.sleep(2); tutorial.nb = 0; return True
        sh('input tap 1470 380'); log('tutorial bubble'); time.sleep(2); return True
    return False



RCY = []
def queue_tile(im):  # 카드 왼쪽 공구함 대기줄(노란 칸)이 있나
    rb = im[378:486, 200:208].reshape(-1, 3).astype(int); return ((rb[:, 2] > 225) & (rb[:, 1] > 170) & (rb[:, 0] < 190) & (rb[:, 2] - rb[:, 0] > 50)).mean() > 0.5  # 23:4x: 큰 주황 공구 상자가 칸을 덮어 가운데 색으로는 '없음' → 왼쪽 테두리 띠만 봄(실측 있음 0.96~0.97 / 없음 0.0)


TBXR = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', 'mc_toolbox.png'), np.uint8), 1)


def tool_cards(im, spans):  # 보상에 공구 상자 그림이 있는 주문 카드 번호(건설 재료 유일한 공급처 → 코인 점수와 무관하게 최우선, 코디 23:4x)
    return [i for i, (a, b) in enumerate(spans) if b - a > 45 and cv2.matchTemplate(im[335:400, max(0, a - 20):b + 20], TBXR, cv2.TM_CCOEFF_NORMED).max() > 0.82]


def slot_count(im, x):  # 건설 창 재료 칸 '0/1'·'1/2'(흰 글씨 갈색 테두리): 흑백 3배. '0/1' 은 '이1' 로 읽힘(실측)
    g = cv2.resize(cv2.cvtColor(im[755:797, x - 36:x + 40], cv2.COLOR_BGR2GRAY), None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC); b = np.where(g > 205, 0, 255).astype(np.uint8)
    h, w = b.shape; pad = np.full((400, 1400), 255, np.uint8); pad[80:80 + h, 80:80 + w] = b; priceguard._cache.clear()
    t = ocr(cv2.cvtColor(pad, cv2.COLOR_GRAY2BGR), 80 + w // 2, 80 + h // 2, w // 2 + 40, h // 2 + 30) or ''
    return re.search(r'(\d)\s*[/!|]\s*(\d)', t.replace('이', '0/').replace('O', '0')) or re.search(r'(\d)\s*/\s*(\d)', ocr(im, x, 776, 45, 24) or '')  # 23:4x: '0/2' 는 확대 판독이 빈 글자, 원본 판독은 맞음(실측)


BANK = re.compile(r'저금통|[배베][터더]리|보석 *상자')  # 에너지 안 드는 무료 생산통(코인·에너지·보석)


def levelup_pick(cards, coins, locked, board):  # 물뿌리개(1단계 올림) 대상: 주문 품목 바로 아래 단계가 판에 있을 때, 아끼는 에너지(품목 2^(n-1) - 판의 같은 계열 재료 합)가 가장 큰 칸. board = {칸: 계열 이름}(안 잠긴 칸만)
    best = None
    for i, c in enumerate(cards):
        if (i < len(locked) and locked[i]) or not (i < len(coins) and coins[i] > 1): continue
        for o in c:
            ch = next((x for x in CHAINS[:4] if o in x), None)
            if not ch or ch.index(o) < 1 or o in board.values(): continue
            n = ch.index(o) + 1; cell = next((k for k, v in board.items() if v == ch[n - 2]), None)
            if cell is None: continue
            save = 2 ** (n - 1) - sum(2 ** ch.index(v) for v in board.values() if v in ch[:n - 1])
            if save >= 24 and (best is None or save > best[0]): best = (save, cell, o)
    return best


def levelup_turn(board):
    k = getattr(main, 'lvup', None)
    if not k or time.time() < getattr(levelup_turn, 'next', 0): return False
    b = levelup_pick(ORDER.get('cards') or [], ORDER.get('coins') or [], ORDER.get('locked') or [], board)
    if not b: return False
    levelup_turn.next = time.time() + 600; tap = lambda x, y, w=2: (sh(f'input tap {x} {y}'), time.sleep(w))
    tap(XS[k[0]], YS[k[1]], 1.5); im = shot(None); priceguard._cache.clear()
    if im is None or not re.search(r'레벨 *업', ocr(im, 700, 1725, 450, 45) or ''): main.lvup = None; log('levelup: item gone', k); return False
    tap(2260, 1724, 2.5); tap(XS[b[1][0]], YS[b[1][1]], 3); im = shot(None); priceguard._cache.clear(); t = ocr(im, 510, 402, 220, 50) or '' if im is not None else ''
    if not re.search(r'레벨 *업|사용', t): log('levelup: no confirm window', t); tap(2260, 1724); sh('input keyevent 4'); time.sleep(1.5); return True
    cv2.imwrite(T + 'levelup_confirm.png', im); tap(718, 1380, 4); main.lvup = None; NAMES.pop(b[1], None); NAMES.pop(k, None); PROBED.pop(b[1], None); PROBED.pop(k, None)
    txt = f'레벨업 블록 사용: {b[2]} 만듦 (아낀 에너지 {b[0]})'; log(txt); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + 'MC ' + txt + '\n')
    im = shot(None)
    if im is not None and not on_board(im): red_x(im) or sh('input tap 1867 467'); log('levelup: offer window -> X'); time.sleep(2)  # 쓰고 나면 유료 '복사 블록 팩' 창이 뜸 → X 만
    return True


def bank_pick(items, stuck=()):  # 같은 (종류, 레벨) 두 칸. items = {칸: (종류, 레벨)}
    seen = {}
    for k, v in sorted(items.items()):
        if v in stuck: continue
        if v in seen: return seen[v], k
        seen[v] = k
    return None


def bank_turn(named):  # 코디 20:1x 발견: 판의 '돼지 저금통'(탭 해서 코인 생산, 6개)·배터리·보석 상자를 한 번도 안 씀. 실측 골드 Lv1 = 1, Lv2 = 4 → 끝까지 합친 뒤 받기. 에너지·보석·결제 안 씀
    banks = [k for k in GENS if BANK.search(GNAME.get(k) or '') and BANKX.get(k, 0) < time.time()]
    if not banks: return False
    c0 = coin_now(); items = {}; pic = {}; stuck = set(); sel = None; n = 0; got = []
    def tap(k): sh(f'input tap {XS[k[0]]} {YS[k[1]]}'); time.sleep(1.2)
    def read(k):  # 정보 줄 '골드(Lv.1)'
        tap(k); im_ = shot(fresh=True); t = ocr(im_, 700, 1725, 450, 45) if im_ is not None else ''
        m_ = re.match(r'\s*(골드|에너지|보석)\s*\(L\D{0,3}(\d)', t or ''); return (m_.group(1), int(m_.group(2))) if m_ else None
    def take(k):
        tap(k); tap(k); got.append(items.pop(k)); NAMES.pop(k, None)
    for nm, l_ in named.items():
        if re.match(r'골드|에너지|보석', nm) and not BANK.search(nm):
            for k, v in l_:
                r_ = read(k)
                if r_: items[k] = r_; pic[r_] = v[2]
    while n < 60:
        n += 1; im = shot()
        if im is None: break
        if not on_board(im): log('bank: not board -> stop'); break
        cs = cells(im); pr = bank_pick(items, stuck)
        if pr:
            a, b = pr; v = items[a]; drag(a, b); time.sleep(1.5); im = shot(fresh=True); sel = None
            if im is not None and not cells(im)[a][1]: items.pop(a); items[b] = (v[0], v[1] + 1); pic.setdefault(items[b], cells(im)[b][2]); log('bank merge', v, '->', items[b])
            else: stuck.add(v); log('bank merge stuck', v)
            continue
        banks = [k for k in banks if BANKX.get(k, 0) < time.time()]
        if not banks: break
        if not any(v[0] == 'open' and not v[1] for v in cs.values()):
            if not items: break
            take(min(items, key=lambda k: items[k][1])); sel = None; continue
        g = banks[0]
        if sel != g: tap(g); sel = g
        tap(g); im = shot(fresh=True); c2 = cells(im) if im is not None else cs
        new = [k for k in c2 if c2[k][1] and not cs[k][1]]
        if not c2[g][1]: GENS.discard(g); GNAME.pop(g, None); PROBED.pop(g, None); BANKX[g] = time.time() + 60; log('bank empty', g)
        elif not new: BANKX[g] = time.time() + 3600; log('bank no output -> rest 1h', g)
        for k in new:
            r_ = next((v for v, c in pic.items() if same(c, c2[k][2]) > 0.93), None)
            if not r_: r_ = read(k); sel = None
            if r_: items[k] = r_; pic.setdefault(r_, c2[k][2]); log('bank out', g, '->', k, r_)
    for k in list(items): take(k)
    time.sleep(1); im = shot(fresh=True); c1 = num_ocr(im, 1640, 35, 1740, 75) if im is not None else None
    txt = f'무료 생산통(저금통·배터리·보석 상자): 받은 것 {" ".join(f"{a}Lv{b}" for a, b in got) or "없음"} · 코인 {c0} → {c1}'
    log(txt)
    if got:
        open(T + 'mc_quests.log', 'a').write(time.strftime('%m/%d %H:%M ') + '골드 아이템 수령 ' + txt + '\n'); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + 'MC ' + txt + '\n')
    return bool(got)


BANKX = {}


BOXP = {'빛나는 랜덤 상자': 145, '일반 랜덤 상자': 45, '낡은 랜덤 상자': 17}  # 코디 22:2x 상시 승인: 랜덤 상자만, 내용물 1개 남기고 이 값일 때만 판매(내용물을 꺼내도 값이 그대로 — 실측)
BOXAT = {}


def box_left(im):  # 'N개 남음' 의 N: 한 자리('2개')가 '27B 남으' 로 깨짐 → 넓은 칸·좁은 칸·숫자만 세 번 읽어 많은 값
    v = [int(c.group(1)) for c in (re.search(r'(\d+) *개', ocr(im, 2690, 1657, 90, 24) or ''), re.search(r'(\d+) *개', ocr(im, 2700, 1657, 70, 24) or '')) if c]
    if len(set(v)) != 1 or len(v) < 2: v += [x for x in (num_ocr(im, 2626, 1640, 2668, 1676, white=True),) if x is not None]
    v = [x for x in v if 0 < x <= 30]; return max(set(v), key=v.count) if v else None


def box_read(im):  # 선택된 상자의 (이름, 상태, 남은 개수, 판매 코인). 상태: 'timer' 여는 중 / 'locked' 열기 전 / 'open'
    priceguard._cache.clear(); t = re.sub(r'랜[멈엄멉]', '랜덤', ocr(im, 700, 1725, 450, 45) or '').replace('남은 랜덤', '낡은 랜덤'); n = next((x for x in BOXP if x in t), None)
    if n is None: return None
    st = 'timer' if re.search(r'후 *상자|\d+ *[분초]', t) else 'locked' if re.search(r'열기|해금', t) else 'open'
    left = box_left(im)
    coin = (cv2.inRange(cv2.cvtColor(im[1746:1774, 2217:2244], cv2.COLOR_BGR2HSV), (12, 120, 180), (32, 255, 255)) > 0).mean() > 0.5
    return n, st, left, num_ocr(im, 2248, 1742, 2314, 1780, white=True) if coin else None


def box_turn(named, free):  # 잠긴 상자는 '열기'(무료, 보석 건너뛰기 금지), 열린 상자는 내용물 1개 남기고 꺼낸 뒤 판매
    ks = [k for n, l_ in named.items() if '상자' in n and any(x in re.sub(r'^남은', '낡은', re.sub(r'랜[멈엄멉]', '랜덤', n)) for x in BOXP) for k, _ in l_ if BOXAT.get(k, 0) < time.time()]
    if not ks: return False
    k = ks[0]; tap = lambda: (sh(f'input tap {XS[k[0]]} {YS[k[1]]}'), time.sleep(1.4)); BOXAT[k] = time.time() + 600
    sh('input tap 1180 1800'); time.sleep(0.4); tap(); im = shot(None); r = box_read(im) if im is not None else None
    if not r: log('box: not a random box', k); return True
    n, st, left, price = r; log('box', k, n, st, 'left', left, 'price', price)
    if st == 'timer':
        w_ = re.search(r'(\d+) *분', re.sub(r'\s', ' ', ocr(im, 700, 1745, 450, 25) or '')); BOXAT[k] = time.time() + (int(w_.group(1)) + 1) * 60 if w_ else time.time() + 600
        sh(f'input tap {XS[0]} {YS[0]}'); time.sleep(0.8); return True  # 초록 '건너뛰기(보석)' 버튼이 떠 있으면 판이 아닌 것으로 봄 → 다른 칸을 눌러 선택 해제
    if st == 'locked':
        b = cv2.cvtColor(im[1690:1750, 1480:1700], cv2.COLOR_BGR2HSV); teal = ((b[..., 0] > 80) & (b[..., 0] < 100) & (b[..., 1] > 100)).mean()
        if teal > 0.6 and '열기' in (ocr(im, 1770, 1720, 90, 40) or ''): sh('input tap 1770 1720'); log('box unlock started (free)', k); time.sleep(1.5)
        return True
    while left and left > 1 and free > 3:
        tap(); free -= 1; im = shot(None); r = box_read(im) if im is not None else None
        if not r or r[2] != left - 1: log('box: count not -1, stop', r, 'was', left); return True
        left = r[2]
    if left != 1: BOXAT[k] = time.time() + 90; return True  # 빈칸이 나면 이어서
    if (coin_now() or 0) >= (BUILD.get('need') or 1e9):  # 코디 03:37: 코인이 남으면 팔지 않고 마지막 1개도 꺼냄(보석이 나올 수 있음)
        if free > 3: tap(); NAMES.pop(k, None); PROBED.pop(k, None); BOXAT.pop(k, None); log('box: last item taken, no sale', n)
        else: BOXAT[k] = time.time() + 90
        return True
    if r[3] != BOXP[n]: log('box: price mismatch', r); return True
    sh('input tap 2260 1724'); time.sleep(1.8); im = shot(None); priceguard._cache.clear(); d = ocr(im, 1470, 960, 420, 140) or '' if im is not None else ''
    if '판매' in d and not re.search(r'₩|보석|젬', d): sh('input tap 1672 1234'); time.sleep(2.5)
    elif im is not None and not on_board(im): sh('input tap 1270 1232'); time.sleep(1.5); log('box: unknown dialog -> no', d[:30]); return True
    NAMES.pop(k, None); PROBED.pop(k, None); BOXAT.pop(k, None); txt = f'판매 {n} +{BOXP[n]}(내용물 1개 남김)'; log(txt)
    open(T + 'mc_quests.log', 'a').write(time.strftime('%m/%d %H:%M ') + txt + '\n'); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + 'MC ' + txt + '\n'); return True


def mat_lv(n):  # 코디 19:5x: 건설 재료 이름 → (계열 0 목재 / 1 볼트, 레벨). 재료 아니면 None
    n = n or ''
    if re.search(r'사탕|사방|공구|상자', n): return None
    for p_, r_ in ((r'버킷', (1, 5)), (r'볼트', (1, 4)), (r'나사', (1, 3)), (r'못', (1, 2)), (r'너트', (1, 1)), (r'큰 *목재', (0, 5)), (r'목재 *더미', (0, 4)), (r'목재', (0, 3)), (r'판자|만자', (0, 2)), (r'나무 *조각', (0, 1))):
        if re.search(p_, n): return r_
    return None


def mat_left(mats, named):  # 남은 재료량(Lv1 환산): 모자란 Lv5 하나 = 16, 판에 있는 같은 계열은 뺌. mats = {계열: 모자란 Lv5 개수}
    have = {0: 0, 1: 0}
    for n, l_ in named.items():
        r_ = mat_lv(n)
        if r_: have[r_[0]] += 2 ** (r_[1] - 1) * len(l_)
    return {c: max(0, 16 * k - have[c]) for c, k in mats.items()}


MATR = re.compile(r'못|너트|나사(?! *사)|볼트|버킷|목재|판자|만자|나무(?! *열차)|통나무|각목|널빤지|공구')  # 코디 15:0x: 건설 재료 계열(공구 상자 산출: 못·너트·나사 …) 판매·재활용 금지
PROT = ('딸기', '달기', '블루베리', '사과', '바나나', '포도', '키위', '귀일', '라임')  # 코디 18:4x: 의뢰 계열(과일 줄) 절대 재활용 안 함


def rocky(c):  # 돌 위 잠긴 아이템은 회색(채도 38~59), 보통 아이템 67 이상
    return float(cv2.cvtColor(c, cv2.COLOR_BGR2HSV)[..., 1].mean()) < 62


try: BADM = json.load(open(T + 'mc_badmerge.json', encoding='utf-8'))
except Exception: BADM = {}


def recycle(named):  # 코디 18:4x 승인: 판 꽉 참+에너지≥95 일 때 Lv1·짝 없는 아이템 1개 재활용(시간당 6개). 첫 1회는 화면 저장 후 t1/mc_recycle_ok 생길 때까지 멈춤
    now = time.time(); RCY[:] = [t for t in RCY if now - t < 3600]
    if len(RCY) >= 6 or os.path.exists(T + 'mc_recycle.hold'): return False
    cand = [lst[0] for n, lst in named.items() if len(lst) == 1 and LVL.get(n, 9) == 1 and not held(n) and not MATR.search(n) and not any(p in n for p in PROT) and not any(canon(n) in ch for ch in CHAINS) and not rocky(lst[0][1][2]) and not re.search(r'골드|코인|^드$', n)]  # 코디 09:2x: 계열 품목(사탕 줄 마카롱 등)은 재활용 안 함
    if not cand: return False
    k, v = cand[0]
    sh(f'input tap {XS[k[0]]} {YS[k[1]]}'); time.sleep(1.2); im = shot(fresh=True)
    if im is None: return False
    hb = cv2.cvtColor(im[1670:1780, 1900:2600], cv2.COLOR_BGR2HSV)
    if (cv2.inRange(hb, (80, 100, 150), (100, 255, 255)) > 0).mean() < 0.5: log('recycle: no button for', k); RCY.append(now); return False  # 잠긴 아이템은 버튼 없음
    t = ocr(im, 2260, 1724, 340, 55)
    if re.search(r'\d', t) or BAD.search(t): log('recycle: cost text, skip', t[:20]); open(T + 'mc_recycle.hold', 'w').write(t); return False
    if not os.path.exists(T + 'mc_recycle_ok'):
        cv2.imwrite(T + 'mc_recycle1.jpg', cv2.resize(im, (1472, 920))); open(T + 'mc_recycle.hold', 'w').write('first'); log('recycle: first time — saved t1/mc_recycle1.jpg, waiting check'); return False
    sh('input tap 2260 1724'); time.sleep(1.5); RCY.append(now); main.nrcy = getattr(main, 'nrcy', 0) + 1
    log('recycle', k, 'total', main.nrcy); return True



CHAINS = [['딸기', '블루베리', '사과', '바나나', '포도', '키위', '라임', '레몬', '오렌지', '아보카도'], ['파프리카', '당근', '대파', '가지', '옥수수'], ['초콜릿 사탕', '초콜릿 쿠키', '초콜릿 칩 쿠키', '초콜릿 볼', '초콜릿 푸딩', '프레첼', '와플', '초콜릿 도넛', '초콜릿', '화이트 초콜릿', '식빵', '바게트'], ['마카롱', '소다 캔디 스틱', '체리 캔디 스틱', '나사 사탕', '롤리팝 사탕']]  # 코디 09:2x: 의뢰 창에서 확인(프레첼 Lv6·와플 Lv7·나사 사탕 Lv4·롤리팝 사탕 Lv5)  # 23:4x 사탕 줄(소다 캔디 스틱 의뢰 창, 생산지 스낵 바구니)  # 코디 22:5x: 스낵 줄(의뢰 창 계열 줄 14칸: 볼 Lv4·푸딩 Lv5 확인, 6·7 은 아직 ?)  # 채소 줄(21:0x 가지 의뢰 창)  # 의뢰 창 한 줄 계열: 포도 Lv5 다음 키위 Lv6·라임 Lv7(정보줄 '라임(Lv.7)')  # 의뢰 창 계열(12/13 18:5x 포도 의뢰 창에서 확인)
CHAINS.append(['씨앗', '새싹', '민들레', '코스모스 꽃', '튤립', '양지꽃', '꽃7', '수국', '꽃9'])  # 12/17 18:50: 꽃 줄(생산지 나무, 의뢰 창에서 확인) — 공구 상자 카드(레몬+양지꽃 +260)를 못 노리던 것
CHAINS.append(['토이1', '링 스택 퍼즐', '연', '주판 장난감', '알파벳 블록', '장난감 로봇', '나무 열차', '토이8'])  # 장난감 줄(생산지 장난감 상자) — 로봇 카드 +180·상자인데 재료 주판을 3코인에 팔았음
CHAINS.append(['비행기1', '장난감 복엽기', '오래된 전투기', '장난감 헬리콥터', '비행기5', '비행기6'])  # 12/17 20:20: 장난감 둘째 줄(생산지 장난감 상자, 의뢰 창 6칸) — 전투기를 마리의 오래된 사진, 헬리콥터를 초콜릿 볼로 읽어 +280 카드를 '모자람 없음' 으로 봄
CHAINS.append(['랍스터 초밥', '초밥2', '새우 튀김', '새우 초밥', '연어 초밥', '연어 알 초밥', '초밥7', '초밥8', '초밥9'])  # 코디 22:5x: 초밥 계열(생산지 랍스터 생산기, OCR '람스터') — 3단계 새우 튀김
CHAINS.append(['물고기', '해마', '오징어', '게', '랍스터'])  # 코디 22:3x: 바다 체인(생산지 산호초) — 제목 '게' 한 글자를 OCR 이 못 읽어 게×2 카드가 통째로 빠짐
CHAINS.append(['마리의 머리핀', '마리의 팔찌', '마리의 오래된 사진', '마리의 영화 표', '마리의 오래된 틴케이스', '마리의 추억6', '마리의 놀이공원', '마리의 추억8', '마리의 추억9', '마리의 추억10'])  # 코디 15:5x: 이야기 체인(정보 창 확인 Lv1 머리핀·Lv2 팔찌·Lv3 사진·Lv5 틴케이스), 생산지 '마리의 추억상자'
ORDER = {'name': None, 'at': 0}
try:  # 코디 12:1x: 이미 읽은 카드는 재시작 뒤에도 다시 읽지 않음 — 저장한 판독 + 카드 줄 그림으로, 그림이 같으면 그대로 씀
    _o = json.load(open(T + 'mc_order.json', encoding='utf-8'))
    _wc = lambda l_: ['화이트 초콜릿' if re.search(r'\*\s?(크리|코라|크라)', x_) else x_ for x_ in l_]
    ORDER.update(name=_wc([_o['name'] or ''])[0], all=_wc(_o['all']), cards=[_wc(c_) for c_ in _o['cards']], spans=[tuple(x) for x in _o['spans']], hash=np.array(_o['hash'], np.float32), coins=_o.get('coins') or [], ens=_o.get('ens') or [], locked=_o.get('locked') or [], at=time.time(), cached=True)  # 코디 13:3x: 재시작 뒤 카드 코인 '?' → 코인·⚡ 도 캐시
except Exception: pass
try:  # 코디 09:0x: 이름 모르던 단계('캔디4' 등)를 합치기 결과로 배운 것 불러오기
    for ci, i, nm in json.load(open(T + 'mc_chains.json', encoding='utf-8')): CHAINS[ci][i] = nm
except Exception: pass
PENDING = {}  # 합친 대상 칸 → (계열, 기대 레벨) — 다음 탐지에서 정보줄 이름이 자리표시 단계면 기록


def jamo(t):  # 한글 음절 → 초·중·종성(편집거리를 글자보다 잘게 — '초콜뎋보'·'초콜릿 볼')
    o = []
    for ch in re.sub(r'\s', '', t or ''):
        c = ord(ch) - 0xAC00
        o += [chr(0x1100 + c // 588), chr(0x1161 + c % 588 // 28)] + ([chr(0x11A7 + c % 28)] if c % 28 else []) if 0 <= c < 11172 else [ch]
    return o


def edist(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1]


def canon(n):  # 코디 22:5x: OCR 깨진 이름을 계열 이름표의 가장 가까운 이름으로(자모 편집거리, 이름 자모 길이의 35% 이하만)
    n = {'달기': '딸기', '귀일': '키위', '키워': '키위', '키외': '키위', '키완': '키위', '와쫄': '와플', '오를': '와플', '와들': '와플', '와풀': '와플'}.get(n, n)
    if not n: return n
    if re.search(r'^\S*\s?\*\s?(크리|코라|크라)|화이트', n): return '화이트 초콜릿'
    if re.match(r'초콜[릿렛뎃럿릇]', n):  # 코디 19:3x: '초콜렛 집'(=초콜릿 칩 쿠키 Lv3)이 계열 밖으로 빠져 판매됨 → 초콜릿으로 시작하면 레벨로, 레벨 모르면 끝 글자로
        lv = LVL.get(n)
        if lv and lv <= 5: return CHAINS[2][lv - 1]
        if re.search(r'초콜. *[집칩짐침]', n): return '초콜릿 칩 쿠키'
    if n.strip() == '파': return '대파'
    if n[:1] in ('쮭', '긶'): return '레몬'  # 12/16 19:06 '긶된' 도 초콜릿 도넛으로 붙어 스낵에 에너지 2 헛씀  # 22:5x: 의뢰 창 제목 '레몬' 이 '쮭``은' 으로 읽혀 초콜릿 도넛으로 붙음
    if '동가리' in n: return '물고기'
    if n.strip() == 'Z': return '연'  # 정보줄 '연(Lv.3)' 을 'Z(Lv.3)' 로 읽음
    if '주판' in n: return '주판 장난감'
    if re.search(r'전[투무두부]기|기 *비행기', n): return '오래된 전투기'
    if re.search(r'[엘헬]리', n): return '장난감 헬리콥터'
    if re.search(r'스[택탭] *퍼|퍼[즐를줄질]$', n): return '링 스택 퍼즐'  # '랑 스택 퍼를'
    if re.search(r'로[봇붓봊]', n): return '장난감 로봇'
    if '알파벳' in n: return '알파벳 블록'
    if '코스모스' in n: return '코스모스 꽃'
    if re.search(r'나무 *열차', n): return '나무 열차'
    if re.fullmatch(r'[를튤]립', n.strip()): return '튤립'
    if re.search(r'도넛|도너|[토도][넛넷]', n): return '초콜릿 도넛'  # 코디 21:3x: '도넛' 으로만 읽혀 Lv8 이 +7 에 팔림(21:19)
    if re.search(r'프레[첼칠질절]', n): return '프레첼'
    if re.match(r'[제세체]리 .*스틱', n): return '체리 캔디 스틱'
    if '놀이공원' in n: return '마리의 놀이공원'
    if '머리핀' in n: return '마리의 머리핀'  # 코디 20:0x: 실제 이름 '마리의 토끼 머리핀/귀여운 팔찌/영화 표'가 계열에 안 붙어 남은 에너지 계산에서 빠짐
    if '팔찌' in n: return '마리의 팔찌'
    if re.search(r'영화', n): return '마리의 영화 표'
    if re.search(r'새우 *[튀위]', n): return '새우 튀김'  # 코디 22:4x: 이야기 7단계 '마리의 놀이공원 …'
    if re.search(r'오래|리의', n):  # 코디 15:5x: 이야기 품목 OCR 깨짐('의 오래된 턴케'·'121 오래된 민케') — 끝 글자로 사진/틴케이스
        if re.search(r'케|이스', n): return '마리의 오래된 틴케이스'
        if re.search(r'사|진', n.split('오래')[-1] if '오래' in n else n): return '마리의 오래된 사진'
        return '마리의 오래된 틴케이스' if LVL.get(n) == 5 else '마리의 오래된 사진' if LVL.get(n) == 3 else n
    a = jamo(n); best = min(((edist(a, jamo(x)), x) for ch in CHAINS for x in ch), default=(99, n))
    cn = best[1] if best[0] <= max(1, int(len(jamo(best[1])) * 0.35)) else n
    lv = LVL.get(n); ch = next((c for c in CHAINS if cn in c), None)  # 판 위 이름은 정보줄 레벨로 확정('초콜렛 g' Lv4 → 초콜릿 볼)
    return ch[lv - 1] if ch and lv and lv <= len(ch) and ch[lv - 1][:2] == cn[:2] else cn



def bar_y(im):  # 코디 09:3x: 빨간 X 가 보이면 그 높이(-11)가 제목 띠 기준 — 갈색 행 평균 추정은 큰 창·스트림에서 60px 어긋남
    ox = order_x(im) if 'order_x' in globals() else None
    if ox is not None: return ox - 11
    return bar_y0(im)


def bar_y0(im):  # 의뢰 창 제목 띠(갈색) 세로 위치 — 계열 길이에 따라 창 크기가 달라 과일 372·채소 517(21:0x)
    col = im[150:900, 1350:1600].mean(1)
    rows = [i for i, (b, g, r) in enumerate(col) if b < 115 and 65 < g < 135 and r > 125]
    if len(rows) < 20: return None
    return 150 + (rows[0] + rows[-1]) // 2 if rows[-1] - rows[0] < 160 else 150 + rows[0] + 50


def title_ocr(im):  # 의뢰 창 제목(갈색 바탕 흰 글씨). 그대로 → 안 되면 반전·2배 확대
    y = bar_y(im)
    if y is None: return ''
    priceguard._cache.clear(); t = ocr(im, 1470, y, 180, 45).strip()
    if re.search(r'[가-힣]', t): return t
    c = cv2.cvtColor(im[y - 42:y + 43, 1300:1640], cv2.COLOR_BGR2GRAY)  # 흰 글씨만 검게(임계 190)·3배 — '당근'·'가지'·'라임' 모두 읽힘(21:1x)
    b = cv2.resize(np.where(c > 190, 0, 255).astype(np.uint8), None, fx=3, fy=3, interpolation=cv2.INTER_NEAREST)
    cv = np.full((700, 1400, 3), 255, np.uint8); cv[100:100 + b.shape[0], 200:200 + b.shape[1]] = cv2.cvtColor(b, cv2.COLOR_GRAY2BGR)
    priceguard._cache.clear(); return (priceguard.price_near(710, 228, 600, 180, img=cv, log=lambda *a: None, pat=re.compile(r'.+')) or '').strip()


def olv(n):  # 의뢰 품목 레벨: 과일 계열은 계열 순번, 그 밖은 탐지로 본 레벨(모르면 9)
    for ch in CHAINS:
        if canon(n) in ch: return ch.index(canon(n)) + 1
    return LVL.get(n, 9)


DOLL = re.compile(r'드레스|인형|인6')  # 12/18 00:43: '흰색 드레스 인형' 카드(+245)를 창이 크다고 초콜릿 칩 쿠키로 굳힘(인형 줄은 생산지 미확인)
SRCTOY = cv2.imdecode(np.fromfile(os.path.join(REFD, 'mc_src_toy.png'), np.uint8), 1)


def src_toy(im):  # 의뢰 창 아래 '생산지' 그림이 장난감 상자인가 — 한 글자 제목 '연' 은 OCR 이 빈칸(12/17 21:08, 연×3 +325 카드를 못 읽어 연을 주판으로 합쳐 3코인에 팖)
    return float(cv2.matchTemplate(im[700:1500, 1440:1660], SRCTOY, cv2.TM_CCOEFF_NORMED).max()) > 0.9


def chain_icon(im, y):  # 의뢰 창 계열 줄 첫 칸 그림(제목 띠 아래 +550, x 1184)
    c = im[y + 515:y + 585, 1149:1219]
    return cv2.resize(c, (24, 24)).astype(np.float32) if c.shape[:2] == (70, 70) else None


def chain_learn(im, y, n):
    for k, ch in enumerate(CHAINS):
        if n in ch and k not in CHREF:
            c = chain_icon(im, y)
            if c is not None: CHREF[k] = c; np.save(T + f'mc_chainref{k}.npy', c); log('chain ref learned', k, n)


def chain_by_icon(im, y):
    c = chain_icon(im, y)
    if c is None or not CHREF: return None
    k, d = min(((k, float(np.abs(c - r).mean())) for k, r in CHREF.items()), key=lambda x: x[1])
    return k if d < 25 else None


CHREF = {k: np.load(T + f'mc_chainref{k}.npy') for k in range(len(CHAINS)) if os.path.exists(T + f'mc_chainref{k}.npy')}


def order_x(im):  # 의뢰 창 오른쪽 위 빨간 X 의 y(띠 x 1790~1900, y 80~620 에서 가장 큰 빨간 덩어리) — 코디 09:2x: 큰 창은 제목 띠 추정 y 가 60px 어긋나 X 확인 실패
    c = im[80:620, 1790:1900].astype(int)
    m = (((c[..., 2] > 200) & (c[..., 1] < 120) & (c[..., 0] < 110)) * 255).astype(np.uint8)
    cs = [b for b in (cv2.boundingRect(x) for x in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]) if 25 < b[2] < 115 and 25 < b[3] < 115]
    if not cs: return None
    x, y, w, h = max(cs, key=lambda b: b[2] * b[3]); return 80 + y + h // 2


def order_open(im):  # 의뢰 창이 열려 있음 = 갈색 제목 띠 + 오른쪽 위 빨간 X(흰 X 든 빨간 원)
    ox = order_x(im)
    if ox is None or bar_y0(im) is None: return False
    b, g, r = im[max(0, ox - 20):ox + 20, 1080:1250].reshape(-1, 3).mean(0)  # 코디 19:1x: 저녁 조명에서 분홍 토끼를 빨간 X 로 착각해 맨 판을 '창 열림'으로 봄 → X 높이의 왼쪽이 갈색 제목 띠(77,105,155)여야 함(오판 화면은 하늘 215,130,100)
    return bool(b < 115 and 75 < g < 135 and 120 < r < 190)


def card_hash(im):  # 의뢰 카드 줄(손님 그림·품목) 축소 회색 — 카드 바뀜 감지
    return None if im is None else cv2.resize(cv2.cvtColor(im[400:490, 200:1880], cv2.COLOR_BGR2GRAY), (210, 9)).astype(np.float32)  # 00:3x: 손님 움직임·오른쪽 작은 창 빼고 품목 칸 줄만


def card_diff(a, b):  # 00:3x: 오른쪽 작은 창(x≥1900)과 왼쪽 공구함 칸(있으면 카드 줄이 156px 밀림) 때문에 같은 카드를 2~5분씩 다시 읽음 → 창 자리를 빼고 ±224px 밀어 가장 비슷한 값
    if a.shape != b.shape: return 99.0
    n = a.shape[1]; return min(float(np.abs(a[:, max(0, -d):n - max(0, d)] - b[:, max(0, -d) + d:n - max(0, d) + d]).mean()) for d in range(-28, 29))


LVT = {int(f[10:-4]): np.load(T + f) for f in os.listdir(T) if f.startswith('mc_lvbadge') and f.endswith('.npy')} if os.path.isdir(T) else {}


def badge(im, y):  # 의뢰 창 그림 아래 'Lv.N' 배지 숫자 부분(회색, 원본 크기)
    c = im[y + 366:y + 406, 1470:1530]
    return cv2.cvtColor(c, cv2.COLOR_BGR2GRAY) if c.shape[:2] == (40, 60) else None


class _M:
    def __init__(self, v): self.v = str(v)
    def group(self, i=0): return self.v


def lv_badge(im, y, lt):
    b = badge(im, y); m = re.fullmatch(r'\s*L[vV]\.?\s*(\d)\s*', lt or '')
    if m: return _M(int(m.group(1)))  # 코디 09:2x: 배지 그림 자동 저장 끔(큰 창에선 위치가 어긋난 그림이 저장돼 'Lv.S'를 6 으로 오판)
    t1_ = re.sub(r'^.*?[Vv]\W*', '', lt or '').strip()
    if re.fullmatch(r'[SsuUyY]', t1_): return _M(t1_.translate(str.maketrans('SsuUyY', '554444')))  # 한 글자 보정이 그림 대조보다 먼저
    reg = cv2.cvtColor(im[y + 356:y + 416, 1460:1540], cv2.COLOR_BGR2GRAY) if im[y + 356:y + 416, 1460:1540].shape[:2] == (60, 80) else None
    if reg is not None and LVT:  # 위치 ±10px 흔들림 허용 템플릿 대조
        sc = sorted((float(cv2.matchTemplate(reg, v, cv2.TM_SQDIFF_NORMED).min()), k) for k, v in LVT.items())
        if sc[0][0] < 0.02 and (len(sc) == 1 or sc[1][0] > sc[0][0] * 2.5): return _M(sc[0][1])
    t = re.sub(r'^.*?[Vv]\W*', '', lt or '')
    return re.fullmatch(r'([0-9SsuUyY])', t.strip()) and _M(t.strip().translate(str.maketrans('SsuUyY', '554444')))  # 한 글자만 믿음('I$' 같은 건 버림)


SKIPCARD = {}


def mc_pss():  # MC 앱 PSS(MB)
    try: o = subprocess.run([ADB, 'shell', f'dumpsys meminfo {PKG} | grep -m1 "TOTAL PSS"'], capture_output=True, text=True, timeout=60).stdout
    except subprocess.TimeoutExpired: return 0
    m = re.search(r'TOTAL PSS:\s*(\d+)', o); return int(m.group(1)) // 1024 if m else 0


def avail_mb():  # /proc/meminfo MemAvailable(캐시 회수분 포함) — free -m 의 free 칸은 늘 ~150MB 라 판단에 못 씀
    try: o = subprocess.run([ADB, 'shell', 'grep MemAvailable /proc/meminfo'], capture_output=True, text=True, timeout=30).stdout
    except subprocess.TimeoutExpired: return 0
    m = re.search(r'(\d+)', o); return int(m.group(1)) // 1024 if m else 0


def free_mb():
    try: o = subprocess.run([ADB, 'shell', 'free -m'], capture_output=True, text=True, timeout=30).stdout
    except subprocess.TimeoutExpired: return 0
    m = re.search(r'Mem:\s+\d+\s+\d+\s+(\d+)', o); return int(m.group(1)) if m else 0


PSSH = []
def pss_trend():  # 코디 14:2x: MC PSS 추이(시간당 MB)
    if len(PSSH) < 2 or PSSH[-1][0] - PSSH[0][0] < 600: return f'{PSSH[-1][1]}MB' if PSSH else '?'
    return f'{PSSH[-1][1]}MB({(PSSH[-1][1] - PSSH[0][1]) * 3600 / (PSSH[-1][0] - PSSH[0][0]):+.0f}/h)'


def mc_recycle(force=False, early=False):  # 코디 13:5x 사용자 승인: MC PSS 2GB 넘으면(최소 1시간 간격) HOME → am kill MC → am start MC → 판 복귀. force-stop 금지
    if not force and time.time() - getattr(mc_recycle, 'at', 0) < (1800 if early else 3600): return False
    pss = mc_pss(); PSSH.append((time.time(), pss)); del PSSH[:-60]
    if not force and pss < (1500 if early else 2048):  # 코디 14:2x: PSS 1500MB 넘고 할 일 없을 때(에너지 <5·SA 턴 직전) 선제 재시작
        if not early: mc_recycle.at = time.time() - 3000  # 10분 뒤 다시 잼
        return False
    if ad_front(): log('mc recycle skipped: ad/store in front (kill 금지)'); return False
    mc_recycle.at = time.time(); f0 = free_mb()
    subprocess.run([ADB, 'shell', 'input keyevent 3'], timeout=30); time.sleep(4)
    subprocess.run([ADB, 'shell', f'am kill {PKG}'], timeout=30); time.sleep(4)
    alive = bool(subprocess.run([ADB, 'shell', f'pidof {PKG}'], capture_output=True, text=True, timeout=30).stdout.strip())
    f1 = free_mb()
    subprocess.run([ADB, 'shell', f'am start --windowingMode 1 -n {ACT} >/dev/null 2>&1'], timeout=30); main.front_at = time.time()
    msg = f'MC 재시작(am kill): MC PSS {pss}MB, 여유 {f0}→{f1}MB' + (' (am kill 안 먹음 — 프로세스 남음)' if alive else '')
    log('mc recycle', msg); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + msg + '\n'); time.sleep(20); return True


try: EN100 = cv2.imdecode(np.fromfile(os.path.join(REFD, 'mc_en100.png'), np.uint8), 1)
except Exception: EN100 = None
GEM_BAD = re.compile(r'₩|원(?!하는)|KRW|\$|구매|결제|패키지|광고|Google|Play')  # 코디 04:0x: ₩·원·$·구매·결제·패키지 하나라도 있으면 취소
def gem_energy(plan=None):  # 코디 23:5x 사용자 위임: 가진 무료 보석으로 블록 상점 '에너지 100개(보석 10)' — 에너지 20 미만·회복 대기일 때만 1회씩, 결제·패키지·광고 화면이면 닫기, 보석 10 미만이면 중단
    gem_energy.why = 'skip'; gem_energy.price = None  # plan = {'price': 정확히 이 가격일 때만, 'emax': 에너지 상한} — 코디 19:4x 예약 구매(mc_gem.hold 는 그대로 두고 이 호출만 허용)
    if os.path.exists(T + 'pk.win'): return False  # 12/16 09:09: 페코 창이 상점 오른쪽을 가려 에너지 카드를 못 찾음 → 창이 내려간 뒤에
    if EN100 is None or (os.path.exists(T + 'mc_gem.hold') and not plan) or (time.time() < getattr(gem_energy, 'next', 0) and not plan): return False
    gem_energy.next = time.time() + 300
    rd = lambda im_, x: ((en_ocr(im_) if x == 1240 else re.findall(r'\d+', ocr(im_, x, 55, 60, 22) or '')) or [None])[0]
    im = shot(None)  # 코디 03:3x: 스트림 프레임에선 에너지 '19' 판독 실패(read fail 61 None) → 원본 screencap
    if im is None or not on_board(im): return False
    priceguard._cache.clear(); e0 = rd(im, 1240) or (str(main.en_last) if getattr(main, 'en_last', None) is not None else None)
    g0 = num_ocr(im, 1415, 35, 1520, 75)  # 06:1x: 화면에서 직접(세 번 이어 붙여 OCR)
    if g0 is None and not plan:
        try: g0 = int(open(T + 'mc_gems.txt').read().split()[0])
        except Exception: g0 = None
    if g0 is None or e0 is None: log('gem energy: read fail', g0, e0); return False
    if int(g0) < 10: open(T + 'mc_gem.hold', 'w').write(f'gems {g0}'); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f'MC 보석 {g0} < 10 → 보석 충전 중단(mc_gem.hold)\n'); return False
    if int(e0) >= (plan['emax'] if plan else 20): return False
    def close(why):
        s_ = shot(fresh=True); s_ is not None and cv2.imwrite(T + 'mc_gem_last.jpg', cv2.resize(s_, (1472, 920)))
        if s_ is not None and re.search(r'사용 *확인|확인버튼', ocr(s_, 1470, 760, 420, 80) or ''): sh('input tap 1268 1234'); time.sleep(1.5)  # 코디 04:1x: 확인 창은 BACK 으로 안 닫힘(03:58~04:10 갇힘) → 빨간 '취소'
        sh('input keyevent 4'); time.sleep(1.5)
        im3 = shot(fresh=True)
        if im3 is not None and not on_board(im3): sh('input tap 2876 200'); time.sleep(1.5)
        log('gem energy:', why); gem_energy.why = why
    sh('input tap 1176 74'); time.sleep(2.5); sh('input tap 2050 1770'); time.sleep(2.5); hit = None
    for _ in range(5):
        im2 = shot(fresh=True)
        if im2 is None: break
        _, mv, _, ml = cv2.minMaxLoc(cv2.matchTemplate(im2, EN100, cv2.TM_CCOEFF_NORMED))
        if mv > 0.7 and ml[1] + 345 < 1640: hit = ml; break
        if mv > 0.7: sh('input swipe 2700 1300 2700 1000 600'); time.sleep(1.5); continue  # 코디 06:1x: 카드가 화면 아래 끝이면 버튼이 아래 탭 줄(특별 상점)과 겹쳐 탭이 탭 줄로 감 → 조금 올림
        sh('input swipe 2700 1400 2700 700 600'); time.sleep(1.5)
    if hit is None: close('energy card not found'); return False
    priceguard._cache.clear(); lab = ocr(im2, hit[0] + 140, hit[1] + 252, 140, 30) or ''; btn = ocr(im2, hit[0] + 140, hit[1] + 345, 120, 40) or ''
    if '에너' not in lab or GEM_BAD.search(btn): close(f'label/button check fail {lab!r} {btn!r}'); return False
    price = num_ocr(im2, hit[0] + 130, hit[1] + 315, hit[0] + 220, hit[1] + 375, white=True)
    gem_energy.price = price
    if plan:
        cv2.imwrite(T + time.strftime('gem_%m%d_%H%M_before.png'), im2)
        if price != plan['price'] or price > g0: close(f'plan: price {price} != {plan["price"]} or > gems {g0}'); return False
        plan['tap']()  # 탭 전에 시도 기록(중간에 죽어도 다시 안 삼)
    if price is None or price > g0:  # 코디 06:0x: 다음 가격이 보유 보석보다 크면 중단(가격 못 읽으면 안 누름)
        close(f'price {price} > gems {g0} -> stop'); open(T + 'mc_gem.hold', 'w').write(f'price {price} gems {g0}')
        open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f'MC 보석 충전 중단: 에너지 100개 가격 {price} > 보유 보석 {g0} (mc_gem.hold)\n'); return False
    sh(f'input tap {hit[0] + 140} {hit[1] + 345}'); time.sleep(3)
    im4 = shot(None); priceguard._cache.clear()
    e1 = rd(im4, 1240) if im4 is not None else None
    if im4 is not None: cv2.imwrite(T + 'mc_gem_after.jpg', cv2.resize(im4, (1472, 920)))
    g1 = g0 - price; mid = ocr(im4, 1470, 905, 400, 195) if im4 is not None else ''
    if re.search(r'보석을? *사용', mid or '') and not GEM_BAD.search(mid or '') and (not plan or price == plan['price']):  # 00:1x: 뒤 상점의 '첫 구매 2배' 까지 읽어 정상 창을 닫음 → 가운데 창 안만 읽음  # 코디 04:0x: '보석 사용 확인' 창(확인버튼을 클릭하여 보석을 사용합니다) → 초록 '확인'
        sh('input tap 1672 1234'); time.sleep(3); im4 = shot(None); priceguard._cache.clear()
        e1 = rd(im4, 1240) if im4 is not None else None; mid = ocr(im4, 1470, 905, 400, 195) if im4 is not None else ''
        if im4 is not None: cv2.imwrite(T + 'mc_gem_after2.jpg', cv2.resize(im4, (1472, 920)))
    if plan and im4 is not None: cv2.imwrite(T + time.strftime('gem_%m%d_%H%M_after.png'), im4)
    ok = e1 is not None and int(e1) >= int(e0) + 90
    if not ok and GEM_BAD.search(mid or ''):
        close('price/ad text -> close'); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f'⚠ MC 보석 충전 중 결제·광고 글자 → 닫음: {(mid or "")[:40]}\n'); open(T + 'mc_gem.hold', 'w').write('price'); return False
    if not ok:  # 확인 창 등 예상 밖 화면 — 누르지 않고 닫고 멈춤(코디가 화면 확인)
        close('unexpected after tap'); open(T + 'mc_gem.hold', 'w').write(f'unexpected g{g0}->{g1} e{e0}->{e1} {(mid or "")[:40]}')
        open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f'⚠ MC 보석 충전 예상 밖 화면(보석 {g0}, 에너지 {e0}→{e1}) → 닫고 정지(mc_gem.hold, 화면 t1/mc_gem_last.jpg)\n'); return False
    sh('input tap 2876 200'); time.sleep(2)
    im5 = shot(fresh=True); priceguard._cache.clear(); e2 = rd(im5, 1240) if im5 is not None else e1
    if im5 is not None and not on_board(im5): sh('input keyevent 4'); time.sleep(1.5)
    open(T + 'mc_gems.txt', 'w').write(f'{g1} {time.strftime("%m/%d %H:%M")}')
    g1 = (num_ocr(im5, 1415, 35, 1520, 75) if im5 is not None else None) or g1
    msg = f'MC 보석→에너지 충전: 보석 {g0}→{g1}(가격 {price}), 에너지 {e0}→{e2 or e1}'
    log(msg); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + msg + '\n'); open(T + 'mc_quests.log', 'a').write(time.strftime('%m/%d %H:%M ') + msg + '\n')
    gem_energy.why = msg; main.en_last = int(e2 or e1 or e0); main.en_t = time.time(); return True


def gem_step(st, day, hm, energy):  # 예약 구매 다음 단계(순수 함수): 살 가격·에너지 상한 또는 None. 12/16 은 10 → 20(에너지 60 미만) 두 번(보석 30), 그 뒤는 매일 초기화가 확인됐을 때만 하루 10 한 번
    if hm < '00:05' or day < '12/16' or st.get('stop') == day: return None
    n = len(st['tries']) if st.get('day') == day else 0
    if n or not (day == '12/16' or st.get('reset_ok')): return None
    if hm >= '23:00': return (10, 999)  # 코디 00:1x: 에너지 30 미만일 때 하루 1회(보석 10), 그때까지 안 오면 23시에 1회. 20 짜리 두 번째는 보류
    return (10, 30) if energy is not None and energy < 30 else None



def toolbox_shop():  # 블록 구매 찬스 첫 칸의 공구 상자. 코디 02:49: 보석 값 100 이하면 자동 구매(살 때마다 50→60, 값 기록), 현금 표시 금지. 상점을 다시 열 때마다 첫 칸이 다른 상자와 번갈아 보여 3번까지 다시 엶
    if os.path.exists(T + 'hold.on') or time.time() < getattr(toolbox_shop, 'next', 0) or not BUILD.get('mat_short'): return False  # 무인 홀딩 중엔 보석은 에너지 10짜리 한 번만
    im = shot(None)
    if im is None or not on_board(im): return False
    g0 = num_ocr(im, 1415, 35, 1520, 75)
    if g0 is None: return False
    if g0 < 50 or queue_tile(im) or any('공구' in (GNAME.get(k) or '') for k in GENS): toolbox_shop.next = time.time() + 300; return False
    toolbox_shop.next = time.time() + 1500; ok = False; p_ = None; seen = []
    for _ in range(3):
        sh('input tap 1176 74'); time.sleep(2.5); sh('input tap 2050 1770'); time.sleep(2.5); im = shot(None)
        n_ = ocr(im, 1164, 992, 140, 30) or '' if im is not None else ''; p_ = num_ocr(im, 1150, 1050, 1260, 1112, white=True) if im is not None else None; sold = '매진' in (ocr(im, 1164, 1082, 110, 32) or '') if im is not None else False; seen.append((n_, p_, sold))
        if '공구' in n_: break
        sh('input tap 2876 200'); time.sleep(2)
    if '공구' in seen[-1][0] and not sold and p_ and 50 <= p_ <= min(100, g0) and not re.search(r'₩|원|KRW|\$', ocr(im, 1164, 1082, 130, 36) or ''):
        cv2.imwrite(T + 'tbshop_before.png', im); sh('input tap 1164 1082'); time.sleep(3); im = shot(None); d = ocr(im, 1470, 905, 400, 195) or '' if im is not None else ''
        if re.search(r'보석을? *사용', d) and not GEM_BAD.search(d): sh('input tap 1672 1234'); time.sleep(3); ok = True
        elif im is not None and not on_board(im): sh('input tap 1268 1234'); time.sleep(1.5)
    if '공구' in seen[-1][0]: sh('input tap 2876 200'); time.sleep(2)
    im = shot(None); g1 = num_ocr(im, 1415, 35, 1520, 75) if im is not None else None
    txt = f'공구 상자 상점: {"구매" if ok and g1 == g0 - p_ else "안 삼"} 값 {p_} 보석 {g0}→{g1} 본 칸 {seen}'; log(txt); open(T + 'mc_toolbox.log', 'a', encoding='utf-8').write(time.strftime('%m/%d %H:%M ') + txt + '\n'); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + 'MC ' + txt + '\n')
    if ok and g1 != g0 - p_: toolbox_shop.next = time.time() + 86400; log('toolbox shop: gem mismatch -> off 24h')
    return True


GIFT = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', 'mc_gift.png'), np.uint8), 1)


def reddot(im, x, y): return float((cv2.inRange(cv2.cvtColor(im[y - 12:y + 12, x - 12:x + 12], cv2.COLOR_BGR2HSV), (0, 130, 180), (8, 255, 255)) > 0).mean()) > 0.4 or float((cv2.inRange(cv2.cvtColor(im[y - 12:y + 12, x - 12:x + 12], cv2.COLOR_BGR2HSV), (172, 130, 180), (180, 255, 255)) > 0).mean()) > 0.4


def book_gifts():  # 코디 02:49: 아이템 도감(섬 → 메뉴 → 도감)에서 새 품목 선물(보석 1개씩, 무료) 2시간마다 받기. 빨간 점 있는 탭만, 점이 꺼지면 끝. 150초 한도
    t0 = time.time(); im = shot(None); g0 = num_ocr(im, 1415, 35, 1520, 75) if im is not None else None; n = 0
    title = lambda: re.search(r'도감', ocr(im, 1470, 230, 200, 45) or '') if im is not None else None
    sh('input tap 2840 1724'); time.sleep(3.5); sh('input tap 100 1728'); time.sleep(2); im = shot(None)
    if im is not None and reddot(im, 1216, 1399):
        sh('input tap 1164 1450'); time.sleep(2.5); im = shot(None)
        for tx, dx in ((246, 304), (736, 796)):
            if not title() or not reddot(im, dx, 1702): continue
            sh(f'input tap {tx} 1740'); time.sleep(1.5); im = shot(None)
            while title() and time.time() - t0 < 150:
                r_ = cv2.matchTemplate(im[300:1640, 1080:1880], GIFT, cv2.TM_CCOEFF_NORMED); g_ = []
                while len(g_) < 30:
                    _, v, _, (x, y) = cv2.minMaxLoc(r_)
                    if v < 0.6: break
                    g_.append((1138 + x, 366 + y)); r_[max(0, y - 60):y + 60, max(0, x - 60):x + 60] = 0
                for x, y in g_: sh(f'input tap {x} {y}'); time.sleep(0.3)
                n += len(g_); a_ = im
                if g_: time.sleep(1); im = shot(None)
                if im is None or not reddot(im, dx, 1702): break
                a_ = im; sh('input swipe 900 1450 900 750 700'); time.sleep(1.3); im = shot(None)
                if im is None or np.abs(im[300:1600, 1100:1850].astype(int) - a_[300:1600, 1100:1850]).mean() < 1.5: break
        if title(): sh('input tap 2866 228'); time.sleep(1.5)
    sh('input tap 100 1728'); time.sleep(1.5); sh('input tap 2840 1724'); time.sleep(3); im = shot(None); g1 = num_ocr(im, 1415, 35, 1520, 75) if im is not None else None
    txt = f'도감 선물 {n}개 보석 {g0}→{g1} {time.time() - t0:.0f}초'; log(txt); open(T + 'mc_quests.log', 'a', encoding='utf-8').write(time.strftime('%m/%d %H:%M ') + txt + '\n')


def gem_plan():  # 코디 19:4x 승인: 자정 뒤 '에너지 100개' 예약 구매 — 봇이 혼자 실행, 결과는 decision.log + 코디 메시지
    if not os.path.exists(T + 'mc_gemplan.on'): return False  # 코디 01:4x: 보석은 공구 상자 전용, 에너지 구매 취소
    day = time.strftime('%m/%d')
    if time.time() < getattr(gem_plan, 'next', 0): return False
    try: st = json.load(open(T + 'mc_gemplan.json', encoding='utf-8'))
    except FileNotFoundError: st = {}
    step = gem_step(st, day, time.strftime('%H:%M'), getattr(main, 'en_last', None))
    if not step: return False
    if st.get('day') != day: st.update(day=day, tries=[], miss=0)
    save = lambda: json.dump(st, open(T + 'mc_gemplan.json', 'w', encoding='utf-8'), ensure_ascii=False)
    def tap(): st['tries'].append(step[0]); st.update(reset_ok=True); save()
    gem_plan.next = time.time() + 300; ok = gem_energy({'price': step[0], 'emax': step[1], 'tap': tap}); why, pr = gem_energy.why, gem_energy.price
    if not ok and why == 'skip': return False  # 판이 아니거나 화면 숫자 판독 실패 — 상점을 안 열었음, 5분 뒤 다시
    if not ok and pr is None and (st['miss'] + 1) < 3: st['miss'] += 1; save(); return True  # 가격을 못 읽음 → 안 삼, 5분 뒤 다시(3번까지)
    if not ok: st['stop'] = day
    if not ok and pr not in (None, 10) and not st['tries']: st['reset_ok'] = False
    save(); txt = f'에너지 100개 예약 구매 {day} {len(st["tries"])}회째 가격 {pr}: ' + (why if ok else f'안 삼/실패({why}) → 오늘 중단') + f' · 화면 t1/gem_{time.strftime("%m%d")}_*.png'
    log(txt); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + 'MC ' + txt + '\n')
    try: subprocess.Popen(['bash', T + 'gem_notify.sh', txt], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except Exception as e: log('gem notify fail', e)
    return True


def shop_free():  # 코디 04:2x 승인: 블록 상점 '일일 무료 상점'에서 영상 아이콘 없는 '무료!'(낡은 랜덤 상자 등)만 받기 — 영상(광고)·₩·가격 칸은 안 누름
    if EN100 is None or os.path.exists(T + 'pk.win'): return False
    sh('input tap 1176 74'); time.sleep(2.5); sh('input tap 2050 1770'); time.sleep(2.5); hit = None
    for _ in range(5):
        im2 = shot(None)  # 코디 05:2x: 스트림 프레임에선 영상 아이콘 흰 네모가 흐려져 '보석'(영상) 칸을 무료로 보고 광고 재생 → 원본 screencap
        if im2 is None: break
        _, mv, _, ml = cv2.minMaxLoc(cv2.matchTemplate(im2, EN100, cv2.TM_CCOEFF_NORMED))
        if mv > 0.7: hit = ml; break
        sh('input swipe 2700 1400 2700 700 600'); time.sleep(1.5)
    got = []
    if hit is not None:
        for dx in (-14, 292, 598):  # 보석·낡은 랜덤 상자·낡은 선택 상자 칸 버튼(에너지 카드 왼쪽 위 기준)
            bx, by = hit[0] + dx, hit[1] - 325
            if not (0 < bx < 2944 and 0 < by < 1840): continue
            b = im2[by - 40:by + 40, bx - 130:bx + 130]
            if b.size == 0: continue
            hv = cv2.cvtColor(b, cv2.COLOR_BGR2HSV); green = (cv2.inRange(hv, (35, 80, 80), (85, 255, 255)) > 0).mean()
            vid = (b[:, :90].min(axis=2) > 225).mean()  # 영상 아이콘 = 버튼 왼쪽 흰 네모
            priceguard._cache.clear(); t = ocr(im2, bx, by, 130, 40) or ''
            if green > 0.35 and vid < 0.03 and re.fullmatch(r'\s*무료\s*[!！]?\s*', t or '') and '보석' not in (ocr(im2, bx, by - 92, 140, 30) or ''):  # 글자가 정확히 '무료!' 일 때만(영상 아이콘은 '圈' 등으로 붙음), 보석 칸은 늘 영상이라 제외
                lab = ocr(im2, bx, by - 92, 140, 30) or ''
                sh(f'input tap {bx} {by}'); time.sleep(2.5); im3 = shot(None)
                mid = ocr(im3, 1470, 920, 900, 600) if im3 is not None else ''
                if GEM_BAD.search(mid or ''): sh('input keyevent 4'); time.sleep(1.5); log('shop free: price text -> back', (mid or '')[:30]); break
                if re.search(r'보석을? *사용|확인버튼', mid or ''): sh('input tap 1268 1234'); time.sleep(1.5); log('shop free: gem confirm -> cancel'); break
                got.append(lab or f'칸{dx}'); log('shop free claim', lab, t)
                if im3 is not None and not re.search(r'일일 *무료|에너지', ocr(im3, 1470, 460, 300, 40) or ''): sh('input tap 1470 1500'); time.sleep(1.5)  # 획득 연출 창이면 아래 탭으로 닫기
    sh('input tap 2876 200'); time.sleep(2)
    im5 = shot(fresh=True)
    if im5 is not None and not on_board(im5): sh('input keyevent 4'); time.sleep(1.5)
    if got: open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f'MC 블록 상점 일일 무료(영상 없음) 받기: {got}\n'); open(T + 'mc_quests.log', 'a').write(time.strftime('%m/%d %H:%M ') + f'상점 무료 받기 {got}\n')
    return True


SA_PKG = 'com.potatoplay.supermarketaffairs'
def memo_turn():  # 코디 18:1x 결정: '만디와 짝 맞추기' 무료 뒤집기 표 — 10시간마다(하루 2회 꼴) memo.py 로 풀이, 표 2장 미만·창 아님이면 바로 닫음
    try: last = float(open(T + 'memo_at.txt').read().strip())
    except (OSError, ValueError): last = 0
    if time.time() - last < 10 * 3600 or os.path.exists(T + 'memo.off'): return False
    open(T + 'memo_at.txt', 'w').write(str(time.time()))
    sh('input tap 596 440'); time.sleep(3); im = shot(None)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import memo as memo_
    if im is None or not memo_.is_memo(im): log('memo: window not found -> BACK'); sh('input keyevent 4'); time.sleep(1.5); return True
    tk = memo_.tokens(im); log('memo: tokens', tk)
    if tk and tk >= 2:
        r = subprocess.run([sys.executable, '-X', 'utf8', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'memo.py'), str(tk)], capture_output=True, text=True, timeout=900)
        tail = [l for l in (r.stdout or '').splitlines() if l.strip()][-3:]; log('memo done', tail)
        open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f'MC 짝 맞추기(무료 표 {tk}장) 풀이: {" / ".join(tail)[:120]}\n')
    sh('input tap 1931 56'); time.sleep(2); return True


def sa_turn():  # 코디 08:3x 결정: MC 에너지 5 미만(보석 충전 뒤 고갈)이면 Supermarket Affairs 턴(sabot, 자체 에너지 0 또는 20분) → MC 복귀
    if os.path.exists(T + 'sa.off') or time.time() < getattr(main, 'sa_next', 0): return False
    e0 = getattr(main, 'en_last', None) or 0
    secs = int(min(3600, max(600, (40 - e0) * 100)))  # 코디 09:3x: MC 가 에너지 <20 으로 쉬는 동안 SA, MC 에너지 40(회복 1/100초) 될 만큼만 — 최대 60분
    mc_recycle(early=True)  # 코디 14:2x: SA 턴 직전 MC PSS 1500MB 넘으면 선제 재시작
    f0 = avail_mb()
    if f0 < 1000:  # 여유 1GB 아래면 Disney 화면(task)을 최근 앱에서 정리(am kill·force-stop 아님)
        rec = subprocess.run([ADB, 'shell', 'dumpsys activity recents | grep -E "Recent #|realActivity"'], capture_output=True, text=True, timeout=20).stdout
        m_ = re.search(r'id=(\d+)[^\n]*\n[^\n]*disneysolitaire', rec)
        if m_: subprocess.run([ADB, 'shell', f'am stack remove {m_.group(1)}'], timeout=20); time.sleep(3); log('sa turn: removed Disney task', m_.group(1)); f0 = avail_mb()
    if f0 < 500: log('sa turn skipped: avail', f0, 'MB'); main.sa_next = time.time() + 1800; return False
    main.sa_at = time.time(); log('sa turn start: free', f0, 'MB')
    subprocess.run([ADB, 'shell', f'monkey -p {SA_PKG} -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1'], timeout=30); time.sleep(20)
    with open('D:/Temp/freecash-work/sa_turn.log', 'a', encoding='utf-8') as fo:  # 코디 10:3x: sabot 살아 있음 신호(sa_state.txt) 2분 안 갱신이면 턴 취소
        pr = subprocess.Popen([sys.executable, '-X', 'utf8', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sabot.py'), str(secs)], stdout=fo, stderr=subprocess.STDOUT, env={**os.environ, 'PYTHONUTF8': '1'})
        t_s = time.time()
        while pr.poll() is None:
            time.sleep(15)
            try: hb = os.path.getmtime(T + 'sa_state.txt')
            except OSError: hb = 0
            if (time.time() - max(hb, t_s) > 120) or time.time() - t_s > secs + 180:
                pr.kill(); log('sa turn: sabot no heartbeat 2min / timeout -> kill'); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + '⚠ SA 턴: sabot 2분 무응답(또는 시간 초과) → 취소, MC 복귀\n'); break
    subprocess.run([ADB, 'shell', f'am start --windowingMode 1 -n {ACT} >/dev/null 2>&1'], timeout=30); main.front_at = time.time()
    st = (open(T + 'sa_state.txt', encoding='utf-8').read().strip() if os.path.exists(T + 'sa_state.txt') else '')
    mins = int((time.time() - main.sa_at) / 60); e1 = min(100, e0 + mins * 60 // 100)
    main.en_last = e1; main.en_t = time.time()
    main.sa_next = time.time() + (1800 if mins * 60 < secs - 120 else 300)  # SA 에너지가 먼저 바닥나 일찍 끝났으면 30분 쉬고, 아니면 MC 가 다시 <20 될 때 바로
    msg = f'SA 턴 {mins}분(예정 {secs // 60}분) → MC 복귀, MC 에너지 {e0}→약 {e1} ({st})'; log(msg); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + msg + '\n')
    time.sleep(10); return True


DS_PKG = 'com.superplaystudios.disneysolitairedreams'
def disney_turn():  # 코디 17:2x 승인: MC 에너지 20 미만 + 여유 500MB 이상일 때만 Disney 최대 20분(dbot, 결제 가드 유지) → MC am start(Disney am kill 금지)
    if os.path.exists(T + 'disney.off') or time.time() - getattr(main, 'ds_at', 0) < 600: return False
    try: done_day = open(T + 'ds_day.txt').read().strip()
    except OSError: done_day = ''
    if done_day == time.strftime('%Y-%m-%d'): return False  # 코디 08:0x 결정: Disney 는 일일 플레이 출석(₩40/80/240)용 하루 1회 짧은 턴만, 화끈한 장면 포기
    if (getattr(main, 'en_last', 99) or 99) >= 10 and time.strftime('%H') < '23': return False  # MC 에너지 10 미만(보석 충전 뒤에도 고갈)일 때만, 23시까지 못 했으면 그때 1회
    try:
        if time.time() - float(open(T + 'ds_floor_at').read()) < 3300: return False  # 19:5x: 코인 하한 멈춤 뒤 맵 보너스(60분)까지는 헛전환 안 함
    except (OSError, ValueError): pass  # MC 복귀 뒤 10분은 MC(합치기·납품)
    main.ds_at = time.time(); f0 = avail_mb()
    if f0 < 500: log('disney turn skipped: avail', f0, 'MB'); return False
    act = subprocess.run([ADB, 'shell', f'cmd package resolve-activity --brief {DS_PKG} | tail -1'], capture_output=True, text=True, timeout=30).stdout.strip()
    if '/' not in act: log('disney turn: no activity', act); return False
    log('disney turn start: free', f0, 'MB'); subprocess.run([ADB, 'shell', f'am start --windowingMode 1 -n {act} >/dev/null 2>&1'], timeout=30); time.sleep(15)
    try:
        with open('D:/Temp/freecash-work/ds_turn.log', 'a', encoding='utf-8') as fo:
            subprocess.run([sys.executable, '-X', 'utf8', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dbot.py'), '300'], stdout=fo, stderr=subprocess.STDOUT, timeout=420, env={**os.environ, 'PYTHONUTF8': '1'})
    except subprocess.TimeoutExpired: log('disney turn: dbot timeout')
    subprocess.run([ADB, 'shell', f'am start --windowingMode 1 -n {ACT} >/dev/null 2>&1'], timeout=30); main.front_at = time.time()
    open(T + 'ds_day.txt', 'w').write(time.strftime('%Y-%m-%d'))
    f1 = avail_mb(); msg = f'Disney 출석 턴 {int((time.time() - main.ds_at) / 60)}분 → MC 복귀, MemAvailable {f0}→{f1}MB'
    log(msg); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + msg + '\n'); main.ds_at = time.time(); time.sleep(10); return True


def mission_claim():  # 코디 23:2x 승인: '오늘의 임무' 무료 받기만(왼쪽 보상 열 x≈1600). 오른쪽 열(임무 패스 ₩ 잠금)·위쪽 패스/광고 새로고침 버튼은 절대 안 누름
    sh('input tap 75 262'); time.sleep(2.5); n = 0; opened = True
    for sweep in range(3):
        im = shot(None)
        if im is None: break
        if not re.search(r'오늘의|임[무부]', ocr(im, 1470, 115, 300, 60) or ''): log('mission: window not open'); opened = sweep > 0; break  # '임무'를 '임부'로 읽음
        hsv = cv2.cvtColor(im[740:1500, 1540:1660], cv2.COLOR_BGR2HSV)
        m_ = cv2.inRange(hsv, (80, 120, 150), (95, 255, 255))  # 청록 '받기' 띠
        rows = [y for y in range(0, m_.shape[0], 4) if (m_[y] > 0).mean() > 0.5]
        ys = []
        for y in rows:
            if not ys or y - ys[-1][-1] > 12: ys.append([y])
            else: ys[-1].append(y)
        for g in ys:
            y = 740 + (g[0] + g[-1]) // 2
            if 700 < y < 1500: sh(f'input tap 1600 {y}'); time.sleep(2.0); n += 1
        sh('input swipe 1470 1350 1470 950 700'); time.sleep(1.5)
    if opened: sh('input tap 1878 108'); time.sleep(1.5)  # 창이 열렸을 때만 X
    log('mission claim', n); open(T + 'mc_quests.log', 'a').write(time.strftime('%m/%d %H:%M ') + f'오늘의 임무 무료 받기 {n}회\n')
    return n


try: CARDC = [(w_, np.array(i_, np.int16), n_) for w_, i_, n_ in json.load(open(T + 'mc_cardcache.json', encoding='utf-8'))]
except Exception: CARDC = []


def ad_wait(im):  # 광고가 앞에 있는 동안은 popup 의 광고 처리(8초 뒤 뒤로 키, 60초 넘으면 다시 띄움)만
    while ad_front(): popup(im); time.sleep(2)


def multi_tap(g, n):  # 묶음 탭: 한 번 누를 때마다 태블릿 안에서 앞 화면이 게임인지 확인(12/16 12:34 막 뜬 광고에 탭이 들어가 Play 스토어가 열림)
    pk_edge(); pk_wait()
    sh("for i in " + ' '.join(map(str, range(n))) + f"; do dumpsys activity activities 2>/dev/null | grep -m1 topResumedActivity | grep -q SingularUnityActivity || break; input tap {XS[g[0]]} {YS[g[1]]}; sleep 0.3; done")


def card_pic(im, a, b): return cv2.resize(im[400:490, a + 8:b - 8], (56, 12), interpolation=cv2.INTER_AREA).astype(np.int16)


def card_tiles(im, a, b):  # 카드 안 품목 칸 수(흰 틈으로 나뉨)
    runs = ln = 0
    for v in list(im[395:500, a:b].mean(axis=(0, 2))) + [255]:
        if v < 228: ln += 1
        else: runs += ln > 50; ln = 0
    return runs


def tile_centers(im, a, b):  # 카드 안 품목 칸 가운데 x 들
    out = []; st = None
    for i, v in enumerate(list(im[395:500, a:b].mean(axis=(0, 2))) + [255]):
        if v < 228: st = i if st is None else st
        elif st is not None:
            if i - st > 50: out.append(a + (st + i) // 2)
            st = None
    return out


def card_flat(p):  # 품목이 판에 있으면 칸 배경이 베이지→파랑·청록으로 바뀌어 같은 카드를 모르는 카드로 봄(12/16 12:30) → 밝은 배경색은 모두 흰색으로
    q = np.asarray(p).astype(np.int16); b, g, r = q[..., 0], q[..., 1], q[..., 2]
    m = ((abs(b - 203) < 34) & (abs(g - 219) < 30) & (abs(r - 227) < 30)) | ((abs(b - 222) < 24) & (abs(g - 190) < 24) & (abs(r - 138) < 26)) | ((abs(b - 190) < 24) & (abs(g - 203) < 24) & (abs(r - 72) < 34)) | ((b > 205) & (g > 225) & (r > 235))
    q = q.copy(); q[m] = 235; return q


def card_known(im, a, b):  # 00:5x: 카드마다 창을 5번씩 열어 2~5분 걸리던 판독 → 한 번 읽은 카드 그림이면 그 품목 목록을 그대로 씀
    now_ = time.time(); d_ = [(float(np.abs(card_flat(card_pic(im, a + o_, b + o_)) - card_flat(i_)).mean()), n_) for w_, i_, n_ in CARDC + [e_[:3] for e_ in CARDP if now_ - e_[3] < 900] if abs(w_ - (b - a)) < 16 for o_ in range(-8, 9, 2)]  # 4px 만 어긋나도 값이 두 배라 좌우로 맞춰 봄
    return next((list(n_) for v, n_ in [min(d_, key=lambda t: t[0])] if v < 10), None) if d_ else None


CARDNEW = {}  # 크게 다른 새 코인 값(한 번 읽음)
CARDCOIN = {}  # 카드 품목 → 마지막으로 읽은 (코인, 에너지). 못 읽었을 때만 씀
try:
    for l_ in open(T + 'mc_cards.log', encoding='utf-8', errors='ignore').read().splitlines()[-400:]:
        m_ = re.search(r'새 카드 (.+?) 코인(\d+) 에너지(\d+)', l_)
        if m_ and 10 <= int(m_.group(2)) <= 600: CARDCOIN[tuple(m_.group(1).split('+'))] = (int(m_.group(2)), int(m_.group(3)))
except OSError: pass
CARDP = []  # 한 번만 읽은 카드 (폭, 그림, 품목, 읽은 시각: 15분 동안은 다시 안 열고 씀) — 다음 판독에서 같은 이름이면 그때 저장


def card_learn(im, a, b, items):  # 12/16: 한 번의 오독(푸딩×3, 레몬→도넛)이 저장돼 집중이 계속 틀림 → 두 번 같은 이름일 때만 저장
    if not items or not any(any(n_ in ch for ch in CHAINS) for n_ in items) or not all(re.fullmatch(r'[가-힣0-9 ]{2,14}', n_) or n_ in ('연', '게') for n_ in items) or any(list(e_[2]) == list(items) and time.time() - e_[3] < 900 for e_ in CARDP) or (card_known(im, a, b) is not None) or card_tiles(im, a, b) != len(items) or b - a > 430: return False
    pic_ = card_pic(im, a, b); same_ = next((e_ for e_ in CARDP if abs(e_[0] - (b - a)) < 16 and e_[1].shape == pic_.shape and float(np.abs(card_flat(e_[1]) - card_flat(pic_)).mean()) < 12), None)
    if same_ is None or same_[2] != list(items):
        if same_ is not None: CARDP[:] = [e_ for e_ in CARDP if e_ is not same_]
        CARDP.append((b - a, pic_, list(items), time.time())); del CARDP[:-12]; return False
    CARDP[:] = [e_ for e_ in CARDP if e_ is not same_]
    CARDC.append((b - a, pic_, list(items))); del CARDC[:-60]
    json.dump([[w_, i_.tolist(), n_] for w_, i_, n_ in CARDC], open(T + 'mc_cardcache.json', 'w', encoding='utf-8'), ensure_ascii=False); return True


def head_nums(t):  # 카드 머리줄 숫자. '0+215 -11' 처럼 뒤에 붙은 잡음은 버리고 마지막 '+숫자' 까지만
    t = t or ''; m_ = list(re.finditer(r'\+\s*\d+', t)); return re.findall(r'\d+', t[:m_[-1].end()] if m_ else t)


def read_order():  # 코디 18:5x: 의뢰 카드 탭 → 창 제목이 의뢰 품목 이름 → 닫기. 5분마다·납품 직후. 20:0x: 카드 2장(두 번째 x=640)
    names = []
    if time.time() - getattr(main, 'lastq', 0) < 8: time.sleep(5)  # 코디 19:5x: 납품 직후 카드 줄이 밀리는 중에 읽어 품목·코인이 한 칸 어긋남(초콜릿 +80 이 오렌지+가지로) → 멈춘 뒤 읽기
    if getattr(main, 'lastq', 0) > getattr(read_order, 'skq', 0): SKIPCARD.clear(); read_order.skq = time.time()  # 자리가 바뀌었으니 건너뛰기 표시도 지움
    im0 = shot(None)
    if ad_front(): sh.blocked = time.time(); return
    if im0 is not None and not on_board(im0): log('read_order: not board -> later'); read_order.wide = 0; return
    xs = []; cid = []; ncard = 0; cards = {}; spans = []
    if im0 is not None:  # 20:3x Lv4 에서 카드 위치가 바뀜(왼쪽에 보상 상자) → 카드 아래 흰 띠(y≈504)로 카드 찾고, 카드마다 왼쪽·오른쪽 1/3 지점 탭(2품목 카드)
        med = np.median(im0[502:511, 200:2600].mean(axis=2) > 225, axis=0) > 0.5; seg = []; st = None  # 코디 07:5x: Lv11 이벤트 칸이 생겨 카드가 오른쪽(x 2,100 까지)으로 밀림 → 띠를 화면 폭 전체로, 9줄 중앙값으로 카드 사이 테두리에서 끊고
        for i, v in enumerate(list(med) + [False]):
            if v and st is None: st = i
            if not v and st is not None:
                if i - st > 20: seg.append([200 + st, 200 + i])
                st = None
        out_ = []
        for sg in seg:  # 빨간 배지(아이템 왼쪽 아래)로 끊긴 틈은 이어 붙임, 카드 사이 테두리 틈은 그대로
            if out_:
                g_ = im0[500:514, out_[-1][1]:sg[0]]; red_ = ((g_[..., 2] > 170) & (g_[..., 1] < 110)).mean() if g_.size else 0
                if (sg[0] - out_[-1][1] < 60 and red_ > 0.05) or sg[0] - out_[-1][1] < 12: out_[-1][1] = sg[1]; continue
            out_.append(sg)
        tb_ = np.median(im0[389:395, 200:2600].astype(int), axis=0); tops_ = []  # 코디 19:2x: 카드 위쪽 여백(품목 칸보다 위·배지 안 닿음)이 스트림 잡음에도 안 끊김 — 크림색(보통)·청록(이야기 카드). 아래 띠 방식은 예비
        for mk_ in ((tb_[:, 0] > 205) & (tb_[:, 1] > 220) & (tb_[:, 2] > 225), (tb_[:, 0] > 195) & (tb_[:, 1] > 195) & (tb_[:, 2] < 170) & (abs(tb_[:, 0] - tb_[:, 1]) < 25)):
            st = None; rs_ = []
            for i, v in enumerate(list(mk_) + [False]):
                if v and st is None: st = i
                if not v and st is not None:
                    if rs_ and 200 + st - rs_[-1][1] < 8: rs_[-1][1] = 200 + i
                    else: rs_.append([200 + st, 200 + i])
                    st = None
            tops_ += [r_ for r_ in rs_ if r_[1] - r_[0] > 180]
        if len(tops_) >= 2: out_ = sorted(tops_)
        for sg in out_:  # 코디 19:1x: 빨간 배지가 카드 오른쪽 끝이면 흰 띠가 배지 앞에서 끊겨 폭 177 → 180 미만으로 카드째 버려짐(오렌지+가지·대파+푸딩 누락) → 배지만큼 오른쪽으로 넓힘
            r_ = im0[492:506, sg[1]:sg[1] + 60]
            if len(tops_) < 2 and r_.size and ((r_[..., 2] > 170) & (r_[..., 1] < 110)).mean() > 0.3: sg[1] += 62
        if any(b0 - a0 > 430 for a0, b0 in out_) and getattr(read_order, 'wide', 0) < 2:  # 12/16 10:06: 카드 둘이 한 장(폭 641)으로 붙어 읽힘(실제 최대 381) → 새 화면으로 다시
            read_order.wide = getattr(read_order, 'wide', 0) + 1; log('card too wide', [tuple(x) for x in out_], '-> retake'); time.sleep(2); return read_order()
        if getattr(read_order, 'wide', 0) >= 2:
            sp_ = []
            for a0, b0 in out_:
                w_ = next((w2 for w2 in sorted({c_[0] for c_ in CARDC + CARDP}) if b0 - a0 > 430 and b0 - a0 - w2 > 200 and card_known(im0, a0, a0 + w2)), None)
                if w_: sp_ += [[a0, a0 + w_], [a0 + w_ + 23, b0]]
                elif even_split(a0, b0): sp_ += even_split(a0, b0)  # 12/16 16:21: 새 카드(레몬+오렌지)가 +40 카드와 붙어(827~1341) 아는 폭이 없어 둘 다 버려짐
                elif b0 - a0 <= 430: sp_.append([a0, b0])  # 끝내 안 나뉘면 그 덩어리만 이번엔 건너뜀
            log('card too wide x2 -> split', [tuple(x) for x in sp_]); out_ = sp_
        read_order.wide = 0
        for a0, b0 in out_:
            if b0 - a0 > 180: tc_ = tile_centers(im0, a0, b0); xs_ = tc_ if 1 <= len(tc_) <= 3 else [a0 + (b0 - a0) * f // 10 for f in (5, 3, 7, 2, 8)]; xs += xs_; cid += [ncard] * len(xs_); ncard += 1; spans.append((a0, b0))  # 02:3x: 새 카드 하나에 5번 눌러 1분 24초 → 품목 칸 가운데만 한 번씩
             # 1품목 카드는 가운데, 2·3품목 카드는 좌우  # 코디 13:0x: 1품목 카드(초콜릿)는 2·3/10 탭이 여백이라 두 번 헛탭 → 10분 건너뜀 → 가운데 먼저
    coins = []; ens = []; again_ = None
    for (a_, b_) in spans:  # 카드 머리줄 '+20 ⚡ +135' 의 마지막 숫자 = 코인 보상
        nums = head_nums(ocr(im0, (a_ + b_) // 2 + 20, 362, (b_ - a_) // 2 + 40, 26)) if im0 is not None else []  # 오른쪽 끝 숫자가 잘리지 않게 40px 넓힘
        if nums and int(nums[-1]) < 10 and CARDCOIN.get(tuple(card_known(im0, a_, b_) or ()), (0, 0))[0] >= 20: nums = []  # '+215' 를 5 로 읽음 → 지난 값
        if not nums and im0 is not None:  # 12/16 07:53: 재시작 직후 한 번 못 읽어 215·40 코인 카드가 0 으로 남음 → 새 화면으로 한 번 더
            kc_ = CARDCOIN.get(tuple(card_known(im0, a_, b_) or ()))  # 12/16 12:3x: 원본 화면 한 장에 10초 — 코인 표시가 없는 카드마다 4장씩 받던 것을 판독당 1장으로
            if kc_: coins.append(kc_[0]); ens.append(kc_[1]); continue
            if again_ is None: time.sleep(0.5); again_ = shot(None)
            im1_ = again_; nums = head_nums(ocr(im1_, (a_ + b_) // 2 + 20, 362, (b_ - a_) // 2 + 40, 26)) if im1_ is not None else []
        for dx_, rx_, ry_ in ((-100, 130, 26), (-100, 130, 32), (-60, 100, 24)):  # 코인 0 이면 카드 오른쪽 머리만 좁혀 다시
            if nums or im0 is None: break
            im1_ = again_; nums = head_nums(ocr(im1_, b_ + dx_, 362, rx_, ry_)) if im1_ is not None else []
        cv_ = int(nums[-1]) if nums else 0
        if 700 <= cv_ < 800: log('card coin', cv_, '->', cv_ - 600, '(1 을 7 로 읽음)'); cv_ -= 600  # 00:1x: '+120' 을 720 으로 읽어 점수 65 로 튐. 실측 최고 195
        coins.append(cv_ if cv_ <= 600 else 0)  # 12/16 22:54: '+380' 카드가 300 상한에 걸려 0코인으로 밀림
        e5_ = next((int(x) // 10 for x in nums if x in ('200', '300', '500')), 0) if len(nums) >= 2 and int(nums[-1]) <= 5 else 0  # 00:2x: 출석 카드 '⚡+50 물뿌리개+1' 을 '9+500+1' 로 읽음(그림이 0 으로 붙음)
        ens.append(e5_ or int(nums[0]) if len(nums) >= 2 and int(nums[0]) <= (60 if int(nums[-1]) <= 5 else 30) else 0)  # 코디 21:2x: 머리줄 첫 숫자(≤30)는 ⚡ 에너지 보상
    ens = [e_ if e_ % 5 == 0 else 0 for e_ in ens]  # 에너지 보상은 5 단위. 상자 그림을 9 로 읽어 보석 1개 카드가 에너지 카드로 통과
    ORDER['coins'] = coins; ORDER['ens'] = ens
    lk_ = []
    for (a_, b_) in spans:  # 코디 14:1x: '잠겨있음!' 카드(오렌지+가지) — 흰 글씨 진갈색 테두리 비율(잠김 0.15, 보통 ≤0.01)
        r_ = im0[450:495, a_:b_].astype(int) if im0 is not None else None
        lk_.append(bool(r_ is not None and ((r_.max(2) < 90) & (r_[..., 2] > r_[..., 0])).mean() > 0.06))
    ORDER['locked'] = lk_
    unread = 0; nonord = {}; kn_ = {}; tapn = {}  # tapn: 카드별 칸마다 읽은 이름(중복 포함)
    for i_, (a_, b_) in enumerate(spans):
        k_ = card_known(im0, a_, b_)
        if k_: kn_[i_] = k_; cards[i_] = k_; names += [n_ for n_ in dict.fromkeys(k_) if n_ not in names]
    log('cards known', len(kn_), 'of', len(spans))
    for ci, cx in list(zip(cid, xs))[:25]:  # 코디 12:2x: 카드 5장(탭 5회씩)이면 넷째 카드(오징어×3)가 15회 제한에 잘림
        if locked(): log('read_order stopped (lock)'); return  # 헌터W 가 앞에 올라오면 판독 중단
        if ci in kn_ or spans[ci][1] - spans[ci][0] < 225 or nonord.get(ci, 0) >= 2 or SKIPCARD.get(spans[ci][0] // 60, 0) > time.time(): continue  # 코디 13:3x: 카드 탭이 재료 정보 창만 열면 그 카드 건너뜀(10분)  # 코디 09:2x: 3품목 카드 첫 칸(프레첼)이 3/10 탭에 빗나감 → 2·3·5·7·8/10  # 코디 00:0x: 카드 3장째(사탕 2+볼)가 6번 탭 상한에 잘림
        sh(f'input tap {cx} 445'); time.sleep(1.5); im = shot(fresh=True)
        if im is not None and not order_open(im): time.sleep(1.2); im = shot(fresh=True)
        if im is not None and not order_open(im): time.sleep(1.5); im = shot(None)  # 코디 10:5x: 3줄짜리 큰 의뢰 창(초콜릿 Lv9)은 늦게 열려 '정보 창만'으로 건너뛰던 것 — 원본 캡처로 한 번 더  # 코디 09:2x: 탭 직후 프레임이 아직 판이라 '의뢰 창 아님'으로 BACK(프레첼 2번)
        if im is None or not order_open(im):  # 코디 08:0x: 출석 상자 카드(7일 선물 상자)도 카드 줄에 있어 누르면 정보 창이 열림 — 의뢰 창이 아니면 BACK(이 창은 X 가 안 먹음)
            it_ = ocr(im, 1470, 305, 500, 50) if im is not None else ''
            if im is not None and not re.search(r'[가-힣]{2}', it_ or '') and (bar_y(im) or 999) < 260:  # 코디 13:0x: 3줄 큰 정보 창(초콜릿 Lv9)은 제목이 y≈160·글씨 OCR 깨짐 → 스낵 계열 + 'Lv.N' 배지(y 548)
                lvm = re.search(r'(\d+)', (ocr(im, 1472, 548, 160, 45) or '').replace('S', '5').replace('u', '4'))
                if lvm and 1 <= int(lvm.group(1)) <= len(CHAINS[2]):
                    n_ = CHAINS[2][int(lvm.group(1)) - 1]; sh('input tap 1842 162'); time.sleep(1.2); log('big info window -> snack chain Lv', lvm.group(1), n_)
                    cards.setdefault(ci, []); n_ in cards[ci] or cards[ci].append(n_); n_ in names or names.append(n_); nonord[ci] = 9; continue
            if im is not None:
                if re.search(r'마리|오래|리의', it_) and canon(it_) != '오래된 전투기':  # 15:5x: 이야기 카드는 품목 정보 창이 열림 — 제목·Lv 가 곧 의뢰 품목(아래 유료 배너는 안 누름) → X
                    lvm = re.search(r'(\d+)', (ocr(im, 1472, 691, 160, 45) or '').replace('S', '5').replace('u', '4')); n_ = canon(it_)
                    if lvm and 1 <= int(lvm.group(1)) <= 10: n_ = CHAINS[-1][int(lvm.group(1)) - 1]
                    sh('input tap 1842 304'); time.sleep(1.2); log('story item info', repr(it_), '->', n_)
                    cards.setdefault(ci, []); n_ in cards[ci] or cards[ci].append(n_); n_ in names or names.append(n_); nonord[ci] = 9; continue
                cn_i = canon(it_.strip()) if it_ else ''
                if cn_i and any(cn_i in ch for ch in CHAINS):  # 코디 08:4x: 1품목 카드(초콜릿 Lv9 등)는 탭하면 의뢰 창 대신 품목 정보 창 — 제목이 계열표에 있으면 그 품목으로
                    lvm = re.search(r'(\d+)', (ocr(im, 1472, 691, 160, 45) or '').replace('S', '5').replace('u', '4')); k_i = next(i for i, ch in enumerate(CHAINS) if cn_i in ch)
                    if lvm and 1 <= int(lvm.group(1)) <= len(CHAINS[k_i]): cn_i = CHAINS[k_i][int(lvm.group(1)) - 1]
                    sh('input tap 1842 304'); time.sleep(1.2); log('item info as order', repr(it_), '->', cn_i)
                    cards.setdefault(ci, []); cn_i in cards[ci] or cards[ci].append(cn_i); cn_i in names or names.append(cn_i); nonord[ci] = 9; continue
                if not on_board(im): sh('input keyevent 4'); time.sleep(1.2); log('order tap opened non-order window -> BACK')
            nonord[ci] = nonord.get(ci, 0) + 1
            if nonord[ci] >= 3 or (nonord[ci] >= 2 and ci not in cards): SKIPCARD[spans[ci][0] // 60] = time.time() + 600; log('card', ci, 'opens item info only -> skip 10min')
            continue
        y = bar_y(im) or 372; sh(f'input tap 1842 {order_x(im) or y}')  # 코디 23:1x: 화면만 잡고 바로 닫기(판독은 잡은 화면으로) — 창이 판을 오래 덮던 것
        t = title_ocr(im)
        n = canon(t)  # 코디 22:5x: 이름은 계열(제목 근사 또는 계열 첫 칸 그림) + 그림 아래 'Lv.N' 으로 확정 — '초콜리보'가 '초콜릿'(Lv9)로 붙던 것 방지
        k = next((i for i, ch in enumerate(CHAINS) if n in ch), None)
        if k is not None and k not in (4, 5, 6) and n == t.strip(): chain_learn(im, y, n)  # 그림 기준은 제목이 정확히 읽힌 창에서만
        k = k if k in (4, 5, 6) or '꽃' in (t or '') else chain_by_icon(im, y) if chain_by_icon(im, y) is not None else k  # 꽃·장난감 줄은 첫 칸이 '?' 로 바뀔 수 있어 제목만 믿음
        if k is None and not (t or '').strip() and src_toy(im): k = 5  # 장난감 줄(비행기 줄은 제목이 길어 읽힘)
        if k is None and not re.search(r'[가-힣]{2}', t or ''):  # 제목 못 읽음 + 생산지 아이콘이 보라 산호면 바다 체인
            ci_ = cv2.inRange(cv2.cvtColor(im[1127:1207, 1502:1582], cv2.COLOR_BGR2HSV), (125, 60, 80), (165, 255, 255))
            if (ci_ > 0).mean() > 0.5: k = len(CHAINS) - 2
        if k is None and re.search(r'오래|리의|마리|놀이공원', t or ''): k = len(CHAINS) - 1
        if k is None and re.search(r'새우|초밥|튀김|위김', t or ''): k = len(CHAINS) - 3  # 초밥 계열  # 15:5x: 이야기 품목 제목이 '의 오래된'처럼 잘리면 이야기 체인 + Lv 배지로 단계
        if k is None and y < 260 and not FLOWER.search(t or '') and not DOLL.search(t or ''): k = 2  # 12/16 02:3x: '크궡I ZCI'(초콜릿 푸딩)처럼 한글이 섞여 깨진 제목도 스낵 줄로  # 코디 09:2x: 스낵 줄 창은 3줄(14칸)+'상점으로 이동'이라 가장 큼(제목 띠 y≈190~215)
        if k is None and y > 450 and not re.search(r'[가-힣]{2}', t or ''): k = 1  # 코디 23:3x: 제목 못 읽은 작은 창(y≈518)은 채소 줄로 — 사탕 줄도 작은 창이라 제목 읽히면 제목 우선(23:47 체리 캔디 스틱→대파 오판)
        lt = ''
        for dy in (386, 376, 396, 366, 406):  # 제목 띠 위치 추정이 10px 안팎 어긋남(큰 창)
            priceguard._cache.clear(); lt = priceguard.price_near(1470, y + dy, 200, 60, img=im, log=lambda *a: None, pat=re.compile(r'.+')) or ''
            if re.search(r'L\S{0,2}\.?\s*\S', lt) or not lt: break  # 코디 12:1x: OCR '' (실패·시간 초과)면 위치 바꿔 재시도하지 않음
        lv = lv_badge(im, y, lt)  # 코디 01:1x: 'LV.I$' 를 1 로 읽어 볼(4)→사탕(1) — 깨끗한 숫자만 OCR, 나머진 배지 그림 대조
        if lv and k is not None and 1 <= int(lv.group(1)) <= len(CHAINS[k]): n = CHAINS[k][int(lv.group(1)) - 1]
        if n != t or not any(n in ch for ch in CHAINS): log('order title fix', repr(t), '->', n, 'lv', repr(lt), 'chain', k, 'y', y)
        if not any(n in ch for ch in CHAINS) or n != t: cv2.imwrite(T + f'mc_ord_{cx}.png', im)  # 계열표에 없는 품목·보정한 창 저장(cv2 는 한글 경로 저장 못 함)
        if not any(n in ch for ch in CHAINS) and not re.search(r'[가-힣]{2}', n or ''): unread += 1; continue  # 끝내 못 읽은 이름은 넣지 않음
        if len(n) <= 14: cards.setdefault(ci, []); tapn.setdefault(ci, []).append(n)
        if len(n) <= 14 and n not in cards[ci]: cards[ci].append(n)  # 코디 01:2x: 카드별 품목(2품목 카드는 둘 다 있어야 납품)
        if len(n) <= 14 and n not in names: names.append(n)  # 같은 품목 두 장은 한 번만
        time.sleep(1.6)  # 코디 09:2x: 창 닫히는 중에 다음 카드를 누르면 탭이 씹혀 다음 칸(프레첼)을 못 읽음
    im1 = shot(fresh=True)
    if im1 is not None and order_open(im1): sh(f'input tap 1842 {order_x(im1) or bar_y(im1) or 372}'); log('order window still open -> X')
    ORDER['hash'] = card_hash(im1 if im1 is not None else im0)
    ORDER['at'] = time.time(); prev = ORDER.get('all') or []; ORDER['all'] = names
    if True:  # 코디 13:0x: 한 탭만 못 읽어도(unread) 카드 목록을 안 바꿔 12:30 옛 순서(게+프레첼이 둘째)가 새 코인 줄과 어긋남 → 카드별 목록은 늘 새로
        cl_ = [cards.get(k, []) for k in range(ncard)]
        for k in range(ncard):  # 코디 12:2x: '오징어×3' 카드를 오징어 1개로 읽어 '모자람 없음' → 카드 칸 수(흰 틈으로 나뉜 품목 칸)를 세어 한 품목 카드는 그 수만큼
            if im0 is not None and k < len(spans) and len(set(cl_[k])) == 1:
                prof = im0[395:500, spans[k][0]:spans[k][1]].mean(axis=(0, 2)); runs = 0; ln = 0
                for v in list(prof) + [255]:
                    if v < 228: ln += 1
                    else: runs += ln > 50; ln = 0
                if runs > 1: cl_[k] = cl_[k][:1] * runs
            elif im0 is not None and len(set(cl_[k])) > 1 and len(tapn.get(k, [])) == card_tiles(im0, *spans[k]) > len(cl_[k]): cl_[k] = tapn[k]  # 12/16 22:54: '화이트 초콜릿+롤리팝×2' 의 롤리팝을 1개로 셈
        ORDER['cards'] = cl_; ORDER['spans'] = spans
        for k in range(ncard):
            if not cl_[k] or k >= len(coins): continue
            key_ = tuple(cl_[k]); old_ = CARDCOIN.get(key_)  # 12/16 14:11: +215 를 5 로 읽어 집중이 100 카드로 옮겨감 → 같은 품목 카드의 값이 크게 다르면 두 번 같게 읽혀야 바꿈
            if old_ and old_[0] >= 20 and not 0.6 * old_[0] <= coins[k] <= 1.6 * old_[0]:
                if CARDNEW.get(key_) != coins[k]: CARDNEW[key_] = coins[k]; log('card coin', key_, coins[k], '-> keep', old_[0]); coins[k], ens[k] = old_; continue
            CARDNEW.pop(key_, None); CARDCOIN[key_] = (coins[k], ens[k])
        if im0 is not None:
            tl_ = ORDER['tool'] = tool_cards(im0, spans)
            for k in range(ncard):
                if k in kn_ or not cl_[k]: continue
                card_learn(im0, *spans[k], cl_[k]); open(T + 'mc_cards.log', 'a', encoding='utf-8').write(time.strftime('%m/%d %H:%M ') + f"새 카드 {'+'.join(cl_[k])} 코인{coins[k]} 에너지{ens[k]} 공구상자{int(k in tl_)}\n")  # 카드 몇 장당 공구 상자 1개인지 실측
    seen = ORDER.setdefault('seen', {})
    for n in names: seen.setdefault(n, time.time())
    if unread and not names: names += [n for n in prev if n not in names]  # 못 읽은 창이 있으면 직전 품목 유지(거짓 완료 방지) — 12/14: 새로 읽힌 게 하나라도 있으면 옛 품목(납품한 와플·롤리팝) 안 붙임
    if (names or not xs) and not unread:  # 카드가 하나도 없거나 읽힌 경우만 비교(판독 실패로 사라진 것처럼 보이는 것 방지)
        for n in prev:
            if n not in names and n in seen:  # 코디 21:0x: 카드별 완료 시간(처음 본 뒤 사라질 때까지)
                open(T + 'mc_quests.log', 'a').write(time.strftime('%m/%d %H:%M ') + f'의뢰완료시간 {n} Lv{olv(n)} {int((time.time() - seen.pop(n)) / 60)}분\n')
    if names:
        ORDER['name'] = min(names, key=olv)  # 필요 레벨 낮은(빨리 끝나는) 카드 품목을 합치기 1순위로
        log('orders', names, '-> focus', ORDER['name'])
        if not unread and ORDER.get('hash') is not None:
            json.dump({'name': ORDER['name'], 'all': ORDER['all'], 'cards': ORDER.get('cards') or [], 'spans': ORDER.get('spans') or [], 'coins': ORDER.get('coins') or [], 'ens': ORDER.get('ens') or [], 'locked': ORDER.get('locked') or [], 'hash': ORDER['hash'].tolist()}, open(T + 'mc_order.json', 'w', encoding='utf-8'), ensure_ascii=False)


SNACK = re.compile(r'무키|쿠키|도넛|초콜|케이크|사탕|과자|빵|젤리|마카롱|캔디')


def gen_for(order):  # 의뢰 품목 → 그걸 내는 생산기 이름 쪽(스낵류는 스낵 바구니, 나머지는 과일 채소 바구니)
    if re.search(r'사진|액자|리의 오래|추억|놀이공원|마리의', order or ''): return '추억'  # 코디 15:1x: 이야기 카드 '마리의 오래된 사진'(10단계) 생산지 = '마리의 추억상자'(이야기 보상 상자에서 나온 생성기, 무료)
    if re.search(r'초밥|튀김|위김|새우|김밥|주먹밥', order or ''): return '람스터'  # 초밥 계열은 랍스터 생산기
    if re.search(r'오징어|게$|해마|랍스터|람스터|조개|불가사리|문어|물고기|해초|산호', order or ''): return '산호초'  # 코디 21:5x: 바다 품목은 산호초 생산기(오징어 → None 이라 배정 안 됨)
    if canon(order) in CHAINS[4]: return None  # 꽃은 나무가 저절로 냄(에너지 생산기 없음)
    if canon(order) in CHAINS[5] + CHAINS[6]: return '장난감'
    if canon(order) in CHAINS[2] + CHAINS[3] or SNACK.search(order or ''): return '스낵'
    return '과일' if any(canon(order) in ch for ch in CHAINS[:2]) else None  # 코디 23:2x: 못 읽은 이름이 과일 쪽 생산으로 새던 것


def prio(n):  # 의뢰 품목 계열에서 의뢰보다 낮은 단계는 높은 단계부터 1순위, 그 밖은 낮은 레벨부터
    o = ORDER['name']
    if BUILD.get('mat_short') and MATR.search(n or '') and (n or '').strip() != '나무': return (-1, LVL.get(n, 0))  # 코디 15:0x: 건설 재료(목재·볼트 Lv5) 합치기가 카드보다 먼저(건설=경험치)
    for ch in CHAINS:
        if o in ch and canon(n) in ch and ch.index(canon(n)) < ch.index(o): return (0, -ch.index(canon(n)))
    return (1, LVL.get(n, 9))



try: NOSELL = set(json.load(open(T + 'mc_nosell.json', encoding='utf-8')))
except Exception: NOSELL = set()


def reward_popup(im):  # 코디 20:1x: 건설 뒤 '축하해요! 보상을 획득했어요'(청록 받기)·'바다의 편지'(X)에서 BACK 만 9분 반복
    if im is None: return False
    t = ocr(im, 1470, 330, 500, 90) or ''
    if re.search(r'축하|보상을 *획득', t): sh('input tap 1471 1651'); time.sleep(3); log('reward popup -> 받기', t[:20]); return True
    if re.search(r'바다의 *편지|편지', t): sh('input tap 1886 323'); time.sleep(2); log('letter popup -> X', t[:20]); return True
    return False


def rare_dialog(im):  # 코디 17:5x: '특별한/희귀한 아이템입니다! 정말 판매하실 건가요?' → 항상 초록 '아니요'(예 금지)
    if im is None: return False
    t = ocr(im, 1470, 960, 420, 140) or ''
    if not re.search(r'판매하실|특별한 *아이템|희귀한', t): return False
    sh('input tap 1270 1232'); time.sleep(1.5); log('rare sell dialog -> 아니요', t[:30]); return True


def alike_name(n):  # 12/21 22:1x 코디 결정(판 가득 참 완화): 의뢰 줄 전체가 아니라 지금 의뢰 품목 이름과만 비교 — alike_order 가 판 위 거의 전부를 막아 21:3x~ 팔 것 0
    a = jamo(n)
    for x in ORDER.get('all') or []:
        if canon(n) == canon(x) or (len(a) >= 4 and (n[:2] == x[:2] or edist(a, jamo(x)) < 0.5 * min(len(a), len(jamo(x))))): return True
    return False


def alike_order(n):  # 코디 19:3x: 이름이 조금 깨져 canon 이 놓쳐도 의뢰 계열 이름과 비슷하면(앞 두 글자 같음 또는 자모 편집거리 50% 이하) 판매 금지
    a = jamo(n)
    if len(a) < 4: return False
    for ch in CHAINS:
        if not any(o in ch for o in ORDER.get('all') or []): continue
        for x in ch:
            if n[:2] == x[:2] or edist(a, jamo(x)) < 0.5 * min(len(a), len(jamo(x))): return True
    return False


def remain_cost(miss, have):  # 코디 19:3x: 품목 Lv n = 2^(n-1), 판에 있는(안 잠긴) 같은 계열 낮은 레벨만큼 뺀 '남은' 에너지. have = {이름: 개수}, 높은 품목부터 재료를 소모
    left = dict(have); tot = 0
    for o in sorted(miss, key=lambda o: -olv(o)):
        ch = next((c for c in CHAINS if canon(o) in c), None); need = 2 ** (min(olv(o), 10) - 1) if gen_for(o) or ch is CHAINS[4] else 256
        for i in range(min(olv(o), 10) - 2, -1, -1) if ch else ():
            use = min(left.get(ch[i], 0), need // 2 ** i)
            left[ch[i]] = left.get(ch[i], 0) - use; need -= use * 2 ** i
        tot += 256 if need and ch is CHAINS[4] else need  # 꽃은 모자라면 에너지로 못 만듦
    return max(1, tot)


def sell_x(im):  # 12/16 08:07: 최대 레벨 물건은 '교환하기' 때문에 판매 버튼이 2420 으로 밀려 2260 탭이 빗나가고, 다시 누르면 '블록 교환소' 창이 떠 생산이 막힘 → 청록 버튼 가운데를 찾아 누름
    m_ = cv2.morphologyEx(cv2.inRange(cv2.cvtColor(im[1690:1780, 2100:2560], cv2.COLOR_BGR2HSV), (80, 100, 130), (100, 255, 255)), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
    b_ = [cv2.boundingRect(c) for c in cv2.findContours(m_, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]]; b_ = [b for b in b_ if b[2] >= 70 and b[3] >= 50]
    return 2100 + max(b_, key=lambda b: b[0])[0] + max(b_, key=lambda b: b[0])[2] // 2 if b_ else 2260


def sell_btn(im):  # 정보줄 오른쪽 작은 청록 '$' 버튼 가운데 x (폭 60~160). 넓은 청록(취소·열기)은 제외
    if im is None: return None
    h = cv2.cvtColor(im[1685:1785, 2150:2560], cv2.COLOR_BGR2HSV); xs = np.where((cv2.inRange(h, (78, 90, 130), (98, 255, 255)) > 0).mean(axis=0) > 0.5)[0]
    return 2150 + int(xs.mean()) if 60 <= len(xs) <= 160 and xs[-1] - xs[0] < 170 else None


GENOK = set()  # 이번 실행에서 실제로 생산한 칸


def excl_s(g):  # 생산 3번 실패한 생산기를 빼 둘 초. 12/17 20:50: 다 쓴 장난감 상자(충전 중)가 1시간 빠져 +280 카드가 멈춤 → 방금까지 생산하던 칸은 5분, 돌에 잠긴 칸은 그대로 1시간
    return 300 if g in GENOK or re.search(r'스낵|과일|채소|산호|스터', GNAME.get(g, '')) else 3600


def item_lv(n):  # 12/17 20:35: LVL 은 재시작하면 비고 이름은 저장된 그림으로 붙어, 팔 물건이 모두 '레벨 모름(0)' 으로 빠져 판이 꽉 찬 채 멈춤 → 단계표 순번으로
    return LVL.get(n) or next((ch.index(canon(n)) + 1 for ch in CHAINS if canon(n) in ch), 0)


def gem_latch(n, bar):  # 보라(젬) 버튼이 보일 때 판매를 통째로 끌지(어느 쪽이든 누르지는 않음). 12/18 00:37: 옆 칸 생산기가 선택된 채 그 보석 버튼을 당근 것으로 보고 판매가 꺼져 2시간 뒤 판이 꽉 참 → 정보줄이 다른 물건으로 분명히 읽히면 그 칸만 건너뜀
    b = re.split(r'\(', bar or '')[0].strip(); return not re.search(r'[가-힣]{2}', b) or canon(b) == canon(n) or edist(jamo(b), jamo(n)) < 0.5 * max(len(jamo(b)), len(jamo(n)))


def lob_sell(gens, free):  # 12/21 02:1x: 게+게 경로로 랍스터 Lv5 생산기가 12개 쌓여 빈칸 3~5 → 에너지 90 남음. 4개 넘으면 남는 것을 '$ +4'(코인)로 팔아 칸 확보
    lob = [k for k in gens if '스터' in (GNAME.get(k) or '') and GLV.get(k) == '5']
    if free >= 8 or len(lob) <= 4 or time.time() < getattr(lob_sell, 'off', 0): return False
    k = lob[-1]; sh(f'input tap {XS[k[0]]} {YS[k[1]]}'); time.sleep(1.2); im = shot(None)
    nm = ocr(im, 700, 1725, 450, 45) if im is not None else ''
    if not re.search(r'[랍람]스터\s*\(L.{0,3}5', nm or '') or (im is not None and (cv2.inRange(cv2.cvtColor(im[1670:1790, 2100:2420], cv2.COLOR_BGR2HSV), (130, 120, 120), (160, 255, 255)) > 0).mean() > 0.02):
        lob_sell.off = time.time() + 600; log('lobster sell: name/gem check failed', k, (nm or '')[:20]); return False
    sh(f'input tap {sell_x(im)} 1724'); time.sleep(1.5); GENS.discard(k); GNAME.pop(k, None); PROBED.pop(k, None)
    open(T + 'mc_quests.log', 'a', encoding='utf-8').write(time.strftime('%m/%d %H:%M ') + f'남는 랍스터 Lv5 생산기 판매 {k} (+4 코인, {len(lob) - 1}개 남음)' + chr(10)); log('lobster gen sold', k, len(lob) - 1, 'left'); return True


SOLDN = {}
def coin_sell(named, space=True):  # 코디 19:0x 승인: 빈칸 ≤2 일 때 과일 줄·의뢰 품목 외, 짝 없는 아이템을 높은 레벨부터 '$ +N'(게임 코인)으로 판매. 젬·가격 글자면 중단
    if time.time() - getattr(coin_sell, 'dbg_at', 0) > 120: coin_sell.dbg_at = time.time(); log('coin sell enter space', space, 'free', getattr(main, 'free_last', None), 'off', int(getattr(coin_sell, 'off', 0) - time.time()), 'full', int(time.time() - (getattr(main, 'full_since', 0) or time.time())))
    if os.path.exists(T + 'mc_sell.hold') or time.time() < getattr(coin_sell, 'off', 0): return False
    fruit = set(sum(CHAINS, []))  # 과일·채소 줄 전부 판매 금지(합치기만)
    if space and (getattr(main, 'free_last', 9) < 5 or (BUILD.get('mat_short') and getattr(main, 'free_last', 9) < 6)):  # 코디 18:1x: 재료 모드면 빈칸 6 유지  # 코디 15:5x: 판 가득 참 → 지금 카드 계열이 아닌 줄의 Lv1~2 는 판매 허용(빈칸 확보)
        fruit = set(sum([ch for ch in CHAINS if any(o in ch for o in ORDER.get('all') or [])], []))
        fruit -= {n_ for ch in CHAINS[:2] if ORDER.get('name') not in ch for n_ in ch[:4] if n_ not in (ORDER.get('all') or [])}  # 12/16 12:51 빈칸 2 로 생산 정지: 집중 카드가 과일·채소가 아니면 그 줄 1~4단계는 팔아 칸 확보
    if space and getattr(main, 'free_last', 9) <= 1: fruit = {canon(o) for o in ORDER.get('all') or []}  # 12/18 11:27~12:2x: 카드 4장이 과일·채소·스낵·꽃 줄을 다 써서 팔 것이 0 → 빈칸 0~1 로 합치기·판매 0 이 50분. 빈칸 1 이하면 카드 품목 이름만 지킴
    relax = space and getattr(main, 'full_since', 0) and time.time() - main.full_since > 600  # 코디 12/21 21:1x 승인: 빈칸 ≤2 가 10분 넘으면 의뢰 품목만 지키고 최대 레벨·짝 없는 아이템 판매(19:44~21:0x 판 가득 참으로 생산 0, 에너지 77 남음)
    ochain_r = set(sum([ch for ch in CHAINS if any(o in ch for o in ORDER.get('all') or [])], [])) if relax else set()
    if relax:
        fruit = {canon(o) for o in ORDER.get('all') or []}
        if time.time() - getattr(coin_sell, 'relax_at', 0) > 300: coin_sell.relax_at = time.time(); log('coin sell: board full', int(time.time() - main.full_since), 's -> relax (order items only kept)')
    cand = [(item_lv(n), lst[0][0], n) for n, lst in named.items() if (len(lst) == 1 or any(canon(n) == x[-1] for x in CHAINS) or (relax and canon(n) not in ochain_r)) and not MATR.search(n) and canon(n) not in fruit and canon(n) != ORDER['name'] and SOLDX.get(lst[0][0], 0) < time.time() and not rocky(lst[0][1][2]) and not (alike_name(n) if relax else alike_order(n)) and not held(n) and not re.search(r'골드|코인|^드$|마리|상자|블록|방울', n) and not (FLOWER.search(n) and getattr(main, 'free_last', 9) >= 5) and n not in NOSELL and re.match(r'[가-힣]{2}', n)]  # 12/16 13:54: '게' 를 'Tfl' 로 읽어 손님이 원한 게를 팔았음 → 한글 두 글자 이상으로 읽힌 이름만  # 17:1x: 이야기(마리) 품목·판매 버튼 없는 품목(게·해마 등) 제외  # 14:5x: 돌 위 잠긴 아이템(회색)·골드 동전은 판매 버튼 없음 — 3연속 실패로 20분 꺼짐
    if not cand:
        if space and time.time() - getattr(coin_sell, 'none_at', 0) > 300: coin_sell.none_at = time.time(); log('coin sell: nothing sellable, free', getattr(main, 'free_last', None), {n: (len(l_), item_lv(n), canon(n) in fruit, held(n), n in NOSELL, alike_order(n)) for n, l_ in named.items()} if relax else '')
        return False
    if not space:  # 코디 20:2x: 코인 목적 판매는 높은 레벨부터, Lv3 미만은 안 팖(합쳐서 비싸게)
        if not (0 < (BUILD.get('need') or 0) - coin_now() <= 10): cand = [c_ for c_ in cand if c_[0] >= 3]  # 코디 20:4x: 건설까지 10 이하면 Lv1~2 잉여도 판매
        if not cand: return False
    maxed = lambda n_: any(canon(n_) == x[-1] for x in CHAINS)
    lv0_ = [c_ for c_ in cand if c_[0] == 0 and not maxed(c_[2])]
    cand = [c_ for c_ in cand if 1 <= c_[0] <= 5 or maxed(c_[2]) or (relax and c_[0] and canon(c_[2]) not in ochain_r)] or (lv0_ if relax else [])  # 12/21 21:2x: 판 가득 참 완화 중엔 레벨을 못 읽은(0) 짝 없는 아이템도 후보(판매가 ≥5 면 아래 가격 검사가 지킴) — 19:44~ 후보가 전부 Lv0 이라 조용히 빠짐  # 코디 21:3x: 레벨을 모르거나(0) Lv6 이상이면 안 팖(합치는 데 든 에너지가 판매가보다 훨씬 큼)
    if not cand: return False
    lv, k, n = min(cand) if space else max(cand)  # 21:3x: 칸 비우기는 낮은 레벨부터
    sh(f'input tap {XS[k[0]]} {YS[k[1]]}'); time.sleep(1.2); im = shot(fresh=True)
    t = ocr(im, 2260, 1735, 200, 50) if im is not None else ''
    m = re.search(r'\+\s*(\d+)', t)
    if not m:  # 12/16 12:52: 흐린 스트림 화면에서 '+3' 을 못 읽어 3번 실패 → 20분 꺼짐. 원본 화면으로 한 번 더, 이름이 맞고 작은 $ 버튼이 있으면 값 숫자는 못 읽어도 됨
        im = shot(None); bx_ = sell_btn(im); nm_ = ocr(im, 700, 1725, 450, 45) if im is not None else ''
        if bx_: t = ocr(im, bx_, 1762, 75, 26) or ''; m = re.search(r'(\d{1,2})', t) or (_M(1) if re.search(r'\(L', nm_ or '') and lv <= 4 and canon(re.split(r'\(', nm_)[0].strip()) == canon(n) else None)
        if m and re.search(r'\(L', nm_ or '') and canon(re.split(r'\(', nm_)[0].strip()) != canon(n): SOLDX[k] = time.time() + 300; log('coin sell: other item selected', k, n, nm_[:12]); return False
    pur = im is not None and (cv2.inRange(cv2.cvtColor(im[1670:1790, 2100:2420], cv2.COLOR_BGR2HSV), (130, 120, 120), (160, 255, 255)) > 0).mean() > 0.02  # 젬(보라) 아이콘
    if not m and not pur and im is not None and (cv2.inRange(cv2.cvtColor(im[1670:1780, 1900:2600], cv2.COLOR_BGR2HSV), (80, 100, 150), (100, 255, 255)) > 0).mean() > 0.3:  # 17:1x: '$' 대신 청록 휴지통 버튼 = 판매 불가 품목 → 기억하고 실패로 안 셈
        NOSELL.add(n); json.dump(sorted(NOSELL), open(T + 'mc_nosell.json', 'w', encoding='utf-8'), ensure_ascii=False); log('coin sell: not sellable (trash only)', k, n); return False
    if not m or pur or BAD.search(t):
        SOLDX[k] = time.time() + 1800; log('coin sell: no free $ button', k, n, t[:15], 'gem' if pur else ''); coin_sell.fails = getattr(coin_sell, 'fails', 0) + (0 if relax and not pur else 1); (NOSELL.add(n), json.dump(sorted(NOSELL), open(T + 'mc_nosell.json', 'w', encoding='utf-8'), ensure_ascii=False)) if relax and not pur and SOLDN.setdefault(n, 0) >= 1 else None; SOLDN[n] = SOLDN.get(n, 0) + 1  # 12/21 23:1x: 노래하는 피리(무료 $ 없음)를 30분마다 눌러 실패가 쌓여 판 가득 찬 채 판매 20분 꺼짐 → 완화 중엔 실패로 안 세고 2번째면 판매 불가 목록
        if coin_sell.fails >= 3: coin_sell.off = time.time() + 1200; coin_sell.fails = 0; log('coin sell: 3 fails in a row -> off 20min')  # 코디 02:1x: 무료 $ 없는 칸을 계속 눌러 루프 소모
        if pur and gem_latch(n, ocr(im, 700, 1725, 450, 45)): open(T + 'mc_sell.hold', 'w').write('gem')
        return False
    ochain_ = set(sum([ch for ch in CHAINS if any(o in ch for o in ORDER.get('all') or [])], []))  # 12/21 21:3x 코디: 의뢰 품목 줄(다음 의뢰 재료)
    if int(m.group(1)) >= 5 and not maxed(n) and not (relax and not alike_name(n)): SOLDX[k] = time.time() + 3600; log('coin sell: price', m.group(1), 'too high for', n, 'lv', lv, '-> misread, keep'); return False  # 판매가 실측 Lv4=3·Lv7=6·Lv8=7 → 5 이상이면 높은 레벨을 잘못 읽은 것
    nm2_ = re.split(r'\(', ocr(im, 700, 1725, 450, 45) or '')[0].strip()
    if canon(nm2_) != canon(n) or any(canon(nm2_) == canon(o) for o in ORDER.get('all') or []): SOLDX[k] = time.time() + 900; log('coin sell: name check failed -> keep', k, n, nm2_[:12]); return False  # 누르기 직전 정보줄 이름이 같고 지금 카드 품목이 아닐 때만
    sx_ = sell_x(im); sh(f'input tap {sx_} 1724'); time.sleep(1.5)
    if rare_dialog(shot(fresh=True)):
        NOSELL.add(n); json.dump(sorted(NOSELL), open(T + 'mc_nosell.json', 'w', encoding='utf-8'), ensure_ascii=False); log('coin sell: rare item -> nosell', k, n); return False
    open(T + 'mc_quests.log', 'a').write(time.strftime('%m/%d %H:%M ') + f'판매 {n} Lv{lv} +{m.group(1)}\n'); log('coin sell', k, n, '+' + m.group(1)); coin_sell.fails = 0; return True


SOLDX = {}
OWNT = {}  # 카드 품목 → (판에 있던 개수, 마지막으로 본 시각)


def own_smooth(have, names, now, lastq):  # 12/16 15:14·15:43: 이름표를 다시 읽는 동안 푸딩 2개가 '모자람' 으로 떠 집중이 푸딩으로 바뀜 → 한 번 덜 보인 것은 두 번 연속(20초 넘게)일 때만 모자람으로. 납품 뒤엔 새로 셈
    for o in names:
        n = have.get(o, 0); c, t, miss = OWNT.get(o, (0, 0, 0))
        if n >= c or t < lastq or now - t > 90: OWNT[o] = (n, now, 0); continue
        if not miss: OWNT[o] = (c, t, now); have[o] = c
        elif now - miss < 20: have[o] = c
        else: OWNT[o] = (n, now, 0)
    return have


def even_split(a, b):  # 2품목 카드 폭 245 + 틈 23 이 딱 맞게 n장이면 똑같이 나눔
    n = round((b - a + 23) / 268)
    if n < 2 or abs(b - a + 23 - 268 * n) > 24: return []
    w = (b - a - 23 * (n - 1)) / n; return [[round(a + i * (w + 23)), round(a + i * (w + 23) + w)] for i in range(n)]


def for_focus(cn, miss, items):  # 12/16 15:57: 와플 2개가 +40 카드 품목이라 안 합쳐져 화이트 초콜릿(+215)이 30분 막힘 → 집중 카드에 안 드는 품목이고, 집중 품목이 같은 줄의 더 높은 단계면 합침
    f = ORDER.get('name'); return bool(f in miss and cn not in items and any(cn in ch and f in ch and ch.index(cn) < ch.index(f) for ch in CHAINS))


def own_used(n):  # 합치기·판매로 실제로 쓴 물건은 기억을 지움
    OWNT.pop(canon(n), None)


SOFTX = {}  # 생산기 → (60초 쉰 횟수, 시각)
FLOWER = re.compile(r'씨앗|새싹|민들레|코스모스|튤립|양지꽃|수국|꽃')  # 코디 12/16 11:13: 나무 꽃은 유리병 편지(수국 Lv8, +348)용으로 모음. 빈칸 5 미만이면 낮은 것부터 판매 허용
MAXED = set()  # 정보줄에 '최대 레벨' 이라 나온 물건(합치기 헛끌기 방지)
SOLO = set()  # 묶음 합치기에서 안 된 짝 → 하나씩 다시



def tree_move(tree, free, flowers):  # 나무 옆 칸이 2개 넘게 비도록 옮길 (꽃 칸, 빈칸). 옮길 게 없거나 다른 빈칸이 3개 미만이면 None
    nb = {(tree[0] + a, tree[1] + b) for a in (-1, 0, 1) for b in (-1, 0, 1)} - {tree}; out = [k for k in free if k not in nb]
    src = sorted(k for k in flowers if k in nb)
    if not src or len(out) < 3 or len(nb & set(free)) >= 2: return None
    return src[0], max(out, key=lambda k: (abs(k[0] - tree[0]) + abs(k[1] - tree[1]), k))


def tree_turn(named, cs):  # 12/18 03:20: 씨앗은 나무에 맞닿은 칸에만 저절로 떨어지는데 그 세 칸을 꽃이 다 차지해 21시부터 새 씨앗 0 → 양지꽃 카드(+260·공구 상자)가 6시간 멈춤
    if time.time() < getattr(tree_turn, 'next', 0) or len(named.get('나무', [])) != 1: return False
    mv = tree_move(named['나무'][0][0], [k for k, v in cs.items() if v[0] == 'open' and not v[1]], [k for n, l_ in named.items() if FLOWER.search(n) for k, _ in l_])
    if not mv: return False
    drag(*mv); im = shot(fresh=True); ok = im is not None and on_board(im) and bool(cells(im)[mv[1]][1])  # 비운 칸엔 새 씨앗이 곧바로 떨어져 목적지 칸으로 판정
    for k in mv: NAMES.pop(k, None); PROBED.pop(k, None)
    tree_turn.next = time.time() + (20 if ok else 600); log('tree room: flower', mv[0], '->', mv[1], 'ok' if ok else 'no'); return True


def qtotal():  # 코디 19:2x: 재시작마다 0 이 되던 카운터 대신 mc_quests.log 의 납품 줄 누계(판매·건설 줄 제외)
    try: return sum(1 for l in open(T + 'mc_quests.log', encoding='utf-8') if l.strip() and not re.search(r'판매|건설|의뢰완료시간|레벨업|생산기|무료 에너지|섬 생산|거짓', l))
    except Exception: return 0



BUILD = {'need': 45, 'at': 0}
try: BUILD['last_need'] = int(open(T + 'mc_build_need.txt').read().split()[0])  # 재시작해도 이전 건설 필요량 기억
except Exception: pass
try: BUILD['need'] = int(open(T + 'mc_build_need_cur.txt').read().split()[0])  # 코디 21:0x: 마지막으로 읽은 현재 필요량(425) 유지
except Exception: pass
BUILD['need'] = max(BUILD['need'], BUILD.get('last_need', 0))  # 판독 실패해도 이전 필요량보다 작게 보지 않음
BUILD['reread'] = True  # 코디 00:2x: 재시작 때도 건설 창 한 번 열어 현재 필요량 확인(건설 뒤 옛 필요량이 남는 것 방지)


COINS = []


try: COINS[:] = [tuple(x) for x in json.load(open(T + 'mc_coins.json')) if time.time() - x[0] < 6 * 3600]
except Exception: pass


def coin_ocr(im):  # 12/18 02:39: '1490' 을 '1바9으' 로 읽어 첫 숫자 1 만 씀 → 코인 1 로 알고 벌이·L21 예상이 틀어짐. 숫자만 읽힌 게 아니면 키워서 다시
    t = ocr(im, 1680, 56, 70, 24) or ''
    if re.fullmatch(r'\s*\d+\s*', t): return [t.strip()]
    v = num_ocr(im, 1620, 34, 1745, 80) if t.strip() else None
    return [str(v)] if v is not None else []


def coin_cut(v, prev):  # 앞자리만 남은 오독인가(460→46·45, 1489→1)
    return 0 <= prev // 10 - v <= 1 or len(str(v)) < len(str(prev)) and str(prev).startswith(str(v))


def coin_now():  # 코디 18:5x: 코인 판독이 370 을 270 으로 자주 읽음(3→2) → 최근 5분 판독 최댓값
    v = [c for t, c in COINS if time.time() - t < 300]
    return max(v) if v else 0


def coin_stats():  # 코디 18:0x: 최근 1시간 코인 증가(납품·판매 분리) → 건설 ETA
    now = time.time(); pts = [(t, v) for t, v in COINS if now - t <= 3600]
    if len(pts) < 2: return None
    gain = sum(max(0, b[1] - a[1]) for a, b in zip(pts, pts[1:]) if b[1] - a[1] < 500)  # 건설로 줄어든 구간·오독 큰 점프 제외
    hrs = max((pts[-1][0] - pts[0][0]) / 3600, 0.25)
    sale = 0
    try:
        cut = time.strftime('%m/%d %H:%M', time.localtime(now - 3600))
        for l in open(T + 'mc_quests.log', encoding='utf-8'):
            if l[:11] >= cut and '판매' in l:
                mm = re.search(r'\+(\d+)', l); sale += int(mm.group(1)) if mm else 0
    except Exception: pass
    sale = min(sale, gain); rate = gain / hrs; cur = coin_now() or pts[-1][1]; need = BUILD.get('need') or 0
    eta = 0 if cur >= need else (round((need - cur) / rate, 1) if rate > 0 else '∞')
    me_ = BUILD.get('mat_eta', 0) if BUILD.get('mat_short') else 0  # 코디 19:5x: 재료 완성 예상과 코인 예상 중 늦은 쪽
    return f'coin {cur}/{need} coin/h {int(rate)} (납품 {int((gain - sale) / hrs)}·판매 {int(sale / hrs)}) build_eta {eta if eta == "∞" else max(eta, me_)}h (코인 {eta}h·재료 {me_}h)'


def need_ok(have, need, coin):  # 코디 19:3x: 건설 필요량 검증 — 건설 직후에만 새 값 인정, 3배 넘거나 1/3 미만이면 버림('335/490' 을 '335/4490'·'4/334' 로 읽음). 건설 전 다른 값은 세 번 연속 같고 보유 코인도 맞을 때만
    prev = BUILD.get('last_need') or 0
    if prev < 100 or need == prev: BUILD['alt'] = []; return True
    if need > 3 * prev or 3 * need < prev or need == have: return False
    if BUILD.get('built'): return coin is None or have == coin or have == 0
    BUILD['alt'] = (BUILD.get('alt') or [])[-2:] + [need]
    return have == coin and BUILD['alt'][-2:] == [need] * 2  # 23:4x: 손으로 지은 뒤 새 필요량 700 을 계속 버림 → 두 번 연속 같고 보유 코인이 맞으면 인정


def read_need(im2):  # 건설 창 '보유/필요' 숫자: 3배 확대 판독, 이전 건설 필요량보다 작으면 의심 → 원본 크기 판독과 비교해 큰 쪽
    c = cv2.resize(im2[742:802, 1042:1222], None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)
    pad = np.full((600, 1200, 3), 255, np.uint8); pad[:180, :540] = c
    got = []
    for img_, args in ((pad, (270, 90, 280, 100)), (im2, (1132, 772, 90, 30))):
        mm = re.search(r'(\d+)\s*\D\s*(\d{2,4})', ocr(img_, *args) or '')
        if mm: got.append(mm)
        if mm and int(mm.group(2)) >= BUILD.get('last_need', 0): return mm
    if got: log('build need suspicious', [g.group(0) for g in got], 'last', BUILD.get('last_need'))
    return max(got, key=lambda g: int(g.group(2))) if got else None


def one_digit(c):  # 숫자 칸에 글자가 하나뿐인가(한 자리 숫자는 OCR 이 빈 글자). 값은 5 로 침
    m_ = (cv2.cvtColor(c, cv2.COLOR_BGR2GRAY) < 130).astype(np.uint8); n_, _, st_, _ = cv2.connectedComponentsWithStats(m_)
    b_ = [tuple(st_[i][:5]) for i in range(1, n_) if st_[i][3] > 18 and st_[i][4] > 60]
    return len(b_) == 1 and 8 < b_[0][2] < 32


def build_check(im):  # 코디 19:4x: 코인이 건설 의뢰 필요량 이상이면 왼쪽 위 집 아이콘 → '방문' → 마을 '건설하기'(위 처리). 10분마다
    if os.path.exists(T + 'pk.win') and os.path.exists(T + 'pk.busy') and time.time() - os.path.getmtime(T + 'pk.busy') < 20: return False  # 12/16 10:55: 페코 차례와 겹쳐 재료를 '목재 3' 으로 오독, 다 모인 우물을 못 지음
    if time.time() - BUILD['at'] < 40: return False  # 판독 전에 간격부터(원본 screencap 비용)
    imc = shot(None)  # 코디 19:1x: 스트림 JPEG 프레임은 370 을 270 으로 읽음(원본 screencap 은 370 정상)
    c = coin_ocr(imc if imc is not None else im)
    if not c and imc is not None: c = ['5'] if one_digit(imc[34:80, 1625:1745]) else []  # 12/16 13:42: 건설 뒤 코인 '5'(한 자리)를 못 읽어 옛값 605 를 들고 있었음
    if c:  # 코디 13:2x: 377 을 3771 로(끝자리 노이즈) → 직전 값 대비 +600 넘게 뛰면 끝자리 떼서 범위 맞으면 채택, 아니면 버림(5분 최댓값 오염 방지)
        v_ = int(c[0]); pv_ = COINS[-1][1] if COINS else 0  # 12/24 08:22: 8168→8769(+601)를 876 으로 잘라 받아 이후 8179 를 계속 817 로 고정 → 건설 필요량 기준 비교 빼고, 잘린 값은 직전의 70% 이상일 때만
        if pv_ and v_ > pv_ + 600:
            build_check.jump = (getattr(build_check, 'jump', []) + [v_])[-12:]
            if build_check.jump == [v_] * 12: log('coin read jump stable 12x, accept', v_, 'prev', pv_); build_check.jump = []  # 12/24 09:1x: 잘린 817 이 mc_coins.json 으로 재시작을 넘어 남음 → 같은 큰 값이 12번 이어지면 그 값이 진짜
            else:
                v2_ = v_ // 10; ok_ = 0.7 * pv_ <= v2_ <= pv_ + 600; log('coin read jump', v_, 'prev', pv_, '->', v2_ if ok_ else 'drop'); v_ = v2_ if ok_ else None
        if v_ is not None and COINS and v_ < 0.3 * COINS[-1][1]:  # 코디 20:4x: 458 → '45' 오독이 이력에 들어가 coin/h 545. 건설 탭 때는 COINS 를 비우므로, 이력이 있는데 70% 넘게 줄면 오독(같은 값이 6번 이어질 때만 인정)
            cut_ = coin_cut(v_, COINS[-1][1])  # 06:13: 460 의 끝자리가 빠진 45 를 3번 읽고 받아들임 → 자릿수만 준 꼴은 건설 직후가 아니면 거부
            build_check.low = (build_check.low + [v_])[-3:] if hasattr(build_check, 'low') else [v_]
            if build_check.low != [v_] * 3 or (cut_ and not BUILD.get('built')): log('coin read drop ignored', v_, 'prev', COINS[-1][1]); v_ = None
        else: build_check.low = []
        c = [str(v_)] if v_ is not None else []
    if c and int(c[0]) < 100000 and (not COINS or time.time() - COINS[-1][0] > 60 or COINS[-1][1] != int(c[0])):  # 코디 14:0x: 5~10초마다 쌓여 200개=20분뿐 → 1분 간격(값 바뀌면 즉시), 600개≈10h
        COINS.append((time.time(), int(c[0]))); del COINS[:-600]  # 코디 18:0x: coin/h·건설 ETA
        try: json.dump(COINS[-600:], open(T + 'mc_coins.json', 'w'))  # 코디 13:3x: 재시작 넘어 coin/h
        except OSError: pass
        if BUILD.get('coin_wait'): BUILD['coin_wait'] = False; open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f'MC 건설 뒤 코인 판독 재개: {c[0]}\n')  # 코디 00:2x: 건설 뒤 coin '?' 확인용
    if c: c = [str(coin_now())]  # 코디 18:5x: 3→2 오독(370→270) 때문에 건설 판정은 최근 5분 최댓값
    near = c and BUILD.get('need') and int(c[0]) >= BUILD['need'] * 0.9
    if BUILD.get('mat_short') and imc is not None and reddot(imc, 172, 374): BUILD['mat_chk'] = True; log('build icon red dot -> check')  # 04:01: 재료가 다 모여 집 아이콘에 빨간 점이 떴는데 10분 간격 때문에 못 지음
    if BUILD.get('mat_short') and not BUILD.get('mat_chk') and not BUILD.get('built') and time.time() - BUILD.get('mat_at', 0) < 600: return False  # 23:5x: 코인은 찼고 재료만 모자라면 45초마다 창을 열어 생산이 1분에 1번으로 떨어짐 → Lv5 재료를 만들었을 때나 10분마다만
    if time.time() - BUILD['at'] < (45 if near else 120): return False  # 코디 16:4x: 건설 코인 가까우면 45초마다 확인(즉시 건설)
    BUILD['at'] = time.time()
    if c and BUILD.get('need') and int(c[0]) >= BUILD['need'] and time.time() - getattr(main, 'lvb_at', 0) > 300: main.lvb_at = time.time(); level_check(im); main.post_build = True  # 코디 16:4x: 레벨 링=건설 기준 가설 — 건설 직전 링 %
    if ORDER.get('all') and (not c or int(c[0]) < BUILD['need']) and not BUILD.get('reread') and not (BUILD.get('mat_short') and (BUILD.get('mat_chk') or time.time() - BUILD.get('mat_at', 0) > 1800)): return False  # 코디 19:5x: 재료 Lv5 를 만들었거나 30분 지나면 코인이 모자라도 창을 열어 재료 칸 다시 읽기  # 코디 00:2x: 건설 직후엔 의뢰 카드가 있어도 창을 한 번 열어 새 필요량 판독  # 21:5x: 재시작 후 기본값 45 가 실제 필요(35)보다 커서 9분 교착 → 의뢰 카드 없으면 코인 수 무관하게 창 열어 초록 칸으로 판정
    if c and BUILD.get('need') and int(c[0]) < 0.9 * BUILD['need'] and not BUILD.get('mat_chk') and not BUILD.get('built') and time.time() - BUILD.get('mat_at', 0) < 1800: return False  # 코디 22:3x: 코인 92/650 인데 2분마다 창을 열던 것 → 90% 이상·재료 완성·건설 직후·30분마다만
    sh('input tap 110 430'); time.sleep(2.5); im2 = shot(None)  # 원본 screencap(스트림 JPEG 은 '133/425' 를 못 읽음)
    m = read_need(im2) if im2 is not None else None  # 코디 20:5x: '133/425' 를 '45' 로 읽음 → 3배 확대 판독 + 이전 필요량보다 작으면 재판독
    if m and not need_ok(int(m.group(1)), int(m.group(2)), int(c[0]) if c else None): log('build need misread, ignored', m.group(0), 'last', BUILD.get('last_need'), 'built', BUILD.get('built')); m = None
    if m and BUILD.get('reread') and int(m.group(2)) >= 100:  # 00:41 '47/290' 을 '7/29' 로 읽음 — 레벨 9+ 필요량은 세 자리, 두 자리면 다시 읽기  # 건설 직후 첫 판독: 이전 필요량(last_need) 하한 없이 새 값으로
        BUILD['reread'] = False; BUILD['needs'] = [int(m.group(2))]; BUILD['last_need'] = int(m.group(2)); open(T + 'mc_build_need.txt', 'w').write(m.group(2))
        h_ = int(m.group(1)); h_ = h_ // 10 if h_ > int(m.group(2)) + 600 else h_  # 코디 13:2x: '3771/490' 끝자리 노이즈
        open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f"MC {'건설 뒤' if BUILD.get('built') else '재시작 뒤'} 필요량 판독 {h_}/{m.group(2)}\n"); BUILD['built'] = False
    if m and int(m.group(2)) >= 100: BUILD.setdefault('needs', []).append(int(m.group(2))); del BUILD['needs'][:-5]; BUILD['need'] = max(BUILD['needs'] + [BUILD.get('last_need', 0)]); open(T + 'mc_build_need_cur.txt', 'w').write(str(BUILD['need']))  # 18:0x: 380 을 280 으로 번갈아 읽고, 옛 코드는 세 자리를 끝 두 자리(80)로 잘랐음 → 세 자리 허용·최근 5회 최댓값
    p = im2[690:710, 1080:1100].reshape(-1, 3).mean(0) if im2 is not None else (0, 0, 0)
    mat_ = []  # 코디 14:5x: Lv11 건설 의뢰에 재료 칸(큰 목재 더미 Lv5 ×2·볼트&너트 버킷 Lv5 ×1) — 칸이 초록(다 모임)이 아니고 무늬 있으면 모자람
    for i_ in (1, 2, 3):
        if im2 is None: break
        q_ = im2[690:710, 1080 + 150 * i_:1100 + 150 * i_].reshape(-1, 3).mean(0); g_ = cv2.cvtColor(im2[670:750, 1074 + 150 * i_:1194 + 150 * i_], cv2.COLOR_BGR2GRAY)
        if cv2.Laplacian(g_, cv2.CV_64F).var() > 300 and not (q_[0] < 130 and q_[1] > 200): mat_.append(i_)
    if im2 is not None:  # 코디 19:5x: 칸별 '보유/필요'(0/1·1/2)와 계열(파란 공구통 = 볼트, 아니면 목재)
        mats_ = {}
        for i_ in mat_:
            mt_ = slot_count(im2, 1132 + 150 * i_)
            hs_ = cv2.cvtColor(im2[664:750, 1074 + 150 * i_:1194 + 150 * i_], cv2.COLOR_BGR2HSV); ch_ = int(((hs_[..., 0] > 95) & (hs_[..., 0] < 125) & (hs_[..., 1] > 90)).mean() > 0.1)
            mats_[ch_] = mats_.get(ch_, 0) + (max(1, int(mt_.group(2)) - int(mt_.group(1))) if mt_ else 1)
        BUILD['mats'] = mats_; BUILD['mat_at'] = time.time(); BUILD['mat_chk'] = False; log('build mats missing', {('목재더미Lv5', '볼트버킷Lv5')[k]: v for k, v in mats_.items()})
    if mat_ != BUILD.get('mat_short'):
        BUILD['mat_short'] = mat_; log('build materials short slots', mat_)
        if mat_ and getattr(main, 'built_at', 0) and time.time() - main.built_at < 1800: cv2.imwrite(T + 'mc_next_req.jpg', cv2.resize(im2, (1472, 920))); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f'MC 다음 건설 의뢰: 코인 {m.group(0) if m else "?"} + 재료 칸 {len(mat_)}개 모자람(화면 t1/mc_next_req.jpg)\n'); main.built_at = 0
        if mat_: [PROBED.pop(k_, None) for k_ in list(PROBED) if k_ not in GENS]  # 공구 상자(건설재료 생산기)를 다시 찾게 칸 재조사
        open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f"MC 건설 재료 {'모자람 칸 ' + str(mat_) + ' → 공구 상자 생산 우선' if mat_ else '다 모임'}\n")
    if mat_ and p[0] < 130 and p[1] > 200: BUILD['short'] = True; sh('input tap 1872 152'); log('build: coins ok, materials short', mat_); time.sleep(1.5); return True
    if p[0] < 130 and p[1] > 200 and p[1] > p[0] + 100:  # 20:0x: 다 모인 칸은 초록+체크(93,240,203). '방문' 글자는 흰 글씨라 OCR 불가 → 칸 색으로
        BUILD['short'] = False; sh('input tap 1780 726'); log('build: visit village', m.group(0) if m else ''); time.sleep(6); return True
    BUILD['short'] = True; sh('input tap 1872 152'); log('build: not yet', m.group(0) if m else '?'); time.sleep(1.5); return True


def gloves(m):  # 흰 장갑: 넓이 5000~9000·볼록도 0.81~0.88(손가락 오목) — 밤하늘 거품·카드 아이콘 제외(22:4x 오끌기)
    out = []
    for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        a = cv2.contourArea(c)
        if 5000 < a < 9000:
            x, y, w, h = cv2.boundingRect(c); sol = a / max(1, cv2.contourArea(cv2.convexHull(c)))
            if 0.6 < w / h < 1.6 and 0.81 < sol < 0.88: out.append((x, y, w, h))
    return out


def hand_tap(im):  # 손가락(흰 장갑)이 있으면 끝을 탭하고 True. 없으면 아무것도 안 함
    m = cv2.inRange(im, (225, 225, 225), (255, 255, 255))
    cs = gloves(m)
    if not cs: return False
    x, y, w, h = max(cs, key=lambda b: b[2] * b[3])
    pts = cv2.findNonZero(m[y:y + h, x:x + w]); top = min(np.asarray(pts).reshape(-1, 2).tolist(), key=lambda p: p[1])
    tip = (x + top[0], max(0, y + top[1] - 15))
    if tip[0] > 2550 and tip[1] < 300:  # 코디 02:5x: 오른쪽 위 상점 아이콘(2860,72) 금지 구역 — 상점 튜토리얼은 손으로(무료·광고 없는 칸만), 결제·패키지 위험
        if time.time() - getattr(hand_tap, 'shop_at', 0) > 600:
            hand_tap.shop_at = time.time(); log('guide points to SHOP -> skip (manual)')
            open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M') + ' ⚠ MC 손가락 안내가 상점 아이콘을 가리킴 → 봇은 안 누름(손 처리 필요)\n')
        return False
    tips = [tip]  # 21:2x 끌기 안내(에너지 둘 합치기): 손가락이 두 칸 사이를 오감 → 0.5초 간격 4장에서 끝점 모아 멀리 떨어지면 끌기
    for _ in range(4):
        time.sleep(0.5); im2 = shot(fresh=True)
        if im2 is None: break
        m2 = cv2.inRange(im2, (225, 225, 225), (255, 255, 255))
        c2 = gloves(m2)
        if c2:
            bx, by, bw, bh = max(c2, key=lambda b: b[2] * b[3]); p2 = cv2.findNonZero(m2[by:by + bh, bx:bx + bw]); t2 = min(np.asarray(p2).reshape(-1, 2).tolist(), key=lambda p: p[1]); tips.append((bx + t2[0], max(0, by + t2[1] - 15)))
    snap = lambda p: min(((i, j) for i in range(7) for j in range(9)), key=lambda k: (XS[k[0]] - p[0]) ** 2 + (YS[k[1]] - p[1]) ** 2)
    far = max(tips, key=lambda p: (p[0] - tips[0][0]) ** 2 + (p[1] - tips[0][1]) ** 2)
    inb = lambda p: 1050 < p[0] < 1890 and 520 < p[1] < 1660  # 판 영역
    pa, pb = min(tips, key=lambda p: p[0]), max(tips, key=lambda p: p[0])
    if ((far[0] - tips[0][0]) ** 2 + (far[1] - tips[0][1]) ** 2) > 90 ** 2:
        if inb(pa) and inb(pb) and snap(pa) != snap(pb):
            drag(snap(pa), snap(pb)); log('guide -> drag', snap(pa), '->', snap(pb)); return True
        if inb(pa) != inb(pb):  # 22:0x 보관함 튜토리얼: 판 칸 → 판 밖 상자로 끌기
            src, dst = (pa, pb) if inb(pa) else (pb, pa); k = snap(src)
            sh(f'input swipe {XS[k[0]]} {YS[k[1]]} {dst[0]} {dst[1] + 60} 1200'); log('guide -> drag out', k, '->', dst); return True
    k_ = (tip[0] // 40, tip[1] // 40); hand_tap.rep = (k_, getattr(hand_tap, 'rep', (None, 0))[1] + 1) if getattr(hand_tap, 'rep', (None, 0))[0] == k_ else (k_, 1)
    if hand_tap.rep[1] > 8:  # 코디 05:4x: 같은 자리 손가락 끝 116번 헛탭(할아버지의 부탁 창) → 8번 넘으면 빨간 X 로 닫기
        hand_tap.rep = (None, 0); log('guide same tip 8x -> close'); return bool(red_x(im)) or (sh('input keyevent 4') or True)
    if re.search(r'₩|KRW|\d+,\d{3}|구매|결제', ocr(im, tip[0], tip[1], 320, 140) or ''):  # 코디 00:2x: 크리스마스 패스(₩24,900·₩14,900) 튜토리얼 — 손가락 끝 근처에 가격·구매 글자면 안 누르고 닫기
        log('guide tip near price -> close'); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M') + ' ⚠ MC 손가락 안내 근처에 가격 글자 → 안 누르고 닫음\n'); return bool(red_x(im)) or (sh('input keyevent 4') or True)
    sh(f'input tap {tip[0]} {tip[1]}'); log('guide -> tap hand tip', *tip); return True



def red_x(im):  # 공통 탈출(코디 22:2x): 창 오른쪽 위 빨간 원 안 흰 X — 빨간 덩어리 중 가운데에 흰색 있는 것, 가장 위·오른쪽
    h = cv2.cvtColor(im[:1000], cv2.COLOR_BGR2HSV)
    m = cv2.inRange(h, (0, 150, 170), (8, 255, 255)) | cv2.inRange(h, (172, 150, 170), (180, 255, 255))
    best = None
    for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        x, y, w, hh = cv2.boundingRect(c)
        if not (1500 < cv2.contourArea(c) < 12000 and 0.7 < w / hh < 1.4): continue
        ctr = im[y + hh // 4:y + 3 * hh // 4, x + w // 4:x + 3 * w // 4]
        if (ctr.min(axis=2) > 220).mean() < 0.1: continue  # 사과 같은 빨간 아이템 제외
        if best is None or (y, -x) < (best[1], -best[0]): best = (x + w // 2, y + hh // 2)
    if best:
        last = getattr(red_x, 'last', (None, 0))
        if last[0] and abs(last[0][0] - best[0]) < 30 and abs(last[0][1] - best[1]) < 30 and time.time() - last[1] < 600:  # 코디 08:0x: '7일 선물 상자' 창은 X 가 안 먹음 — 10분 안에 같은 X 다시면 BACK
            sh('input keyevent 4'); red_x.last = (None, 0); log('escape -> same red X again -> BACK', best); return True
        red_x.last = (best, time.time()); sh(f'input tap {best[0]} {best[1]}'); log('escape -> red X', best); return True
    return False


def stuck_fix(im):  # 코디 19:4x: 같은 화면 3분+ → 손가락(흰 장갑) 끝 탭, 없으면 가운데 흰 말풍선 탭
    m = cv2.inRange(im, (225, 225, 225), (255, 255, 255))
    cs = [cv2.boundingRect(c) for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0] if 2500 < cv2.contourArea(c) < 25000]
    cs = [b for b in cs if 0.6 < b[2] / max(1, b[3]) < 1.6]
    if cs:
        x, y, w, h = max(cs, key=lambda b: b[2] * b[3])
        pts = cv2.findNonZero(m[y:y + h, x:x + w]); top = min(np.asarray(pts).reshape(-1, 2).tolist(), key=lambda p: p[1])  # 손가락 끝 = 장갑의 가장 위 점, 그보다 조금 위를 탭
        sh(f'input tap {x + top[0]} {max(0, y + top[1] - 15)}'); log('guide -> tap hand tip', x + top[0], y + top[1] - 15); return True
    if re.search(r'상점|무료 *상점|보석|패키지', (ocr(im, 1470, 190, 300, 50) or '') + (ocr(im, 1470, 500, 400, 60) or '')):  # 코디 18:3x: 상점 화면에서 가운데 탭이 '에너지 100(보석)' 을 눌러 보석 사용 확인 창 → 상점이면 X 로 닫기
        sh('input tap 2876 198'); log('stuck in shop -> X'); return False
    sh('input keyevent 4'); log('stuck -> BACK'); return False  # 12/16 17:1x 코디: 가운데 누르기 제거



CF = T + 'mc_counts.json'  # 코디 21:2x: 재시작해도 이어지는 누계 + 최근 10분 사건 시각
try:
    import json; CNT = json.load(open(CF, encoding='utf-8'))
except Exception: CNT = {'merges': 0, 'produce': 0, 'gens': {}, 'ev': []}


def bump(kind, n=1, gen=None):
    CNT[kind] = CNT.get(kind, 0) + n
    if gen: CNT['gens'][gen] = CNT['gens'].get(gen, 0) + n
    now = time.time(); CNT['ev'] = [e for e in CNT.get('ev', []) if now - e[0] < 600] + [[now, kind, n]]
    try: json.dump(CNT, open(CF, 'w', encoding='utf-8'), ensure_ascii=False)
    except Exception: pass


def lv_eta(lv):  # 코디 13:3x: 경험치는 건설에서만 오름 → coin/h(최근 1h) ÷ 건설 비용 × 건설당 링%. 비용 증가분은 건설 기록(mc_buildcost.log) 최근 두 값 차
    try:
        if not str(lv).isdigit(): return '?'
        now = time.time(); pts = [(t, v) for t, v in COINS if now - t <= 3 * 3600]  # 코디 14:0x: 레벨 예상은 3시간 창(1시간 납품 0 구간에 '?' 되던 것)
        if len(pts) < 2: return '?'
        gain = sum(max(0, b[1] - a[1]) for a, b in zip(pts, pts[1:]) if b[1] - a[1] < 500); rate = gain / max(sum(min(b[0] - a[0], 600) for a, b in zip(pts, pts[1:])) / 3600, 0.25)  # 코디 17:5x: 절전 정지 구간(10분 넘는 빈틈)은 시간에서 뺌
        if rate <= 0: return '? (coin/h 0)'
        try: ds = [int(m_.group(1)) for m_ in re.finditer(r'건설 1회 링 \+(\d+)%', open(T + 'mc_lvxp.log').read()) if 5 <= int(m_.group(1)) <= 60][-5:]
        except OSError: ds = []
        ring = sum(ds) / len(ds) if ds else 20  # 기록 없으면 실측 근사(09:35 건설 0→25, 17:0x 40→57) 20%
        try: cs = [int(l.split()[-1]) for l in open(T + 'mc_buildcost.log') if l.split()[-1].isdigit()]
        except OSError: cs = []
        need = BUILD.get('need') or (cs[-1] if cs else 0); inc = max(0, cs[-1] - cs[-2]) if len(cs) >= 2 else 0
        cur = coin_now() or pts[-1][1]; px = getattr(main, 'lvxp', None) or 0; out = []
        try: bts = [time.mktime(time.strptime(time.strftime('%Y/') + ' '.join(l.split()[:2]), '%Y/%m/%d %H:%M')) for l in open(T + 'mc_buildcost.log') if len(l.split()) >= 2]
        except (OSError, ValueError): bts = []
        slp = []  # 코디 18:2x: 절전 정지(<15% 화면 끔 ~ 충전 복귀) 구간은 건설 간격에서 뺌
        try:
            st_ = None
            for l in open(T + 'power_save.log', encoding='utf-8'):
                tm_ = time.mktime(time.strptime(time.strftime('%Y/%m/%d ') + l[:5], '%Y/%m/%d %H:%M'))
                if '<15' in l: st_ = tm_
                elif '화면 켬' in l and st_: slp.append((st_, tm_)); st_ = None
        except (OSError, ValueError): pass
        ov_ = lambda a, b: sum(max(0, min(b, y) - max(a, x)) for x, y in slp)
        dif = [b - a - ov_(a, b) for a, b in zip(bts, bts[1:]) if b > a][-3:]  # 코디 17:5x: 건설 1회 실측 소요(직전 건설~다음 건설, 재료 대기 포함)
        per = sum(dif) / len(dif) if dif else max(3 * 3600, need / rate * 3600)  # 코디 18:2x: 실측 간격 우선(코인 속도는 재료 대기·정지로 왜곡) — 실측 없을 때만 코인 시간
        el = now - bts[-1] if bts else 0
        # 코디 19:3x: 건설 기록(비용 포함)으로 코인 벌이를 재고 낙관/중간/보수 — 낙관: 기록 벌이·비용 그대로·큰 링, 보수: 최근 3h 벌이(낮은 쪽)·비용 레벨당 +45·작은 링
        rec = [(b, int(l.split()[-1]) if l.split()[-1].isdigit() else 0) for b, l in zip(bts, [l for l in open(T + 'mc_buildcost.log') if len(l.split()) >= 2])][-4:]
        earn = (sum(c for _, c in rec[1:]) + cur) / max(1, (now - rec[0][0] - ov_(rec[0][0], now)) / 3600) if len(rec) > 1 else rate
        hi_, lo_ = max(earn, rate), min(earn, rate)
        def eta_(t, r, g, inc_):
            need_pct = max(0, (t - int(lv)) * 100 - px); nb = math.ceil(need_pct / g)
            return time.strftime('%m/%d_%H', time.localtime(now + max(0, sum(need + inc_ * ((px + k_ * g) // 100) for k_ in range(nb)) - cur) / r * 3600))
        rmx = rmn = ring if ds else 33  # 코디 21:1x: Lv11 = 건설 3회(25·32·43%) 로 딱 채우고 Lv12 가 0% 에서 시작 → 레벨당 약 3회, 평균으로
        for t in (15, 21): out.append(f'L{t}~' + eta_(t, (hi_ + lo_) / 2, (rmx + rmn) / 2, 45) + f'시(낙관 {eta_(t, hi_, rmx, 0)}·보수 {eta_(t, lo_, rmn, 45)})')
        return ' '.join(out) + f' (건설 간격 {per / 3600:.1f}h 실측 {len(dif)}·링 평균 {rmx:.0f}%/회·코인 벌이 {int(lo_)}~{int(hi_)}/h)'
    except Exception as e: return f'? ({e})'


def last10(kind):
    now = time.time(); return sum(e[2] for e in CNT.get('ev', []) if e[1] == kind and now - e[0] < 600)



def gifts(im):  # 도감 분홍 선물상자(H 140~170) 중심들 — 리본에 갈라진 조각은 80px 안이면 하나로
    h = cv2.cvtColor(im[300:1640], cv2.COLOR_BGR2HSV)
    m = cv2.dilate(cv2.inRange(h, (140, 110, 150), (170, 255, 255)), np.ones((25, 25), np.uint8))
    pts = [(x + w // 2, 300 + y + hh // 2) for x, y, w, hh in (cv2.boundingRect(c) for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0] if cv2.contourArea(c) > 4000)]
    out = []
    for p in sorted(pts):
        if all(abs(p[0] - q[0]) > 80 or abs(p[1] - q[1]) > 80 for q in out): out.append(p)
    return out


def dex(im):  # 코디 22:0x: '도감' 창(청록 제목 띠·오른쪽 위 빨간 X) → 선물상자(새 아이템 보상: 젬·에너지·코인, 무료) 모두 탭 → 아래로 넘기며 반복 → X
    if (cv2.inRange(cv2.cvtColor(im[190:270, 100:2800], cv2.COLOR_BGR2HSV), (75, 60, 150), (100, 255, 255)) > 0).mean() < 0.8: return False
    priceguard._cache.clear()
    if not re.search(r'도감', ocr(im, 1470, 230, 300, 50) or ''): return False  # 코디 08:1x: 아침 하늘이 청록이라 판 화면을 도감으로 오인 → 분홍 물체 72번·판 쓸기·오른쪽 위(2866,228 패키지 아이콘 근처) 탭 — 제목 '도감' 글자 필수  # 화면 폭 전체 청록 제목 띠 = 도감 창(제목 흰 글씨 OCR 불가)
    n = 0
    for page in range(6):
        for _ in range(12):
            im2 = shot(fresh=True)
            g = gifts(im2) if im2 is not None else []
            if not g: break
            sh(f'input tap {g[0][0]} {g[0][1]}'); n += 1; time.sleep(1.5)
            im3 = shot(fresh=True)
            if im3 is not None and BAD.search(ocr(im3, 1471, 1100, 520, 420) or '') and im3[1200, 300, 1] <= 140: sh('input keyevent 4'); log('dex: BAD popup -> back'); break
        sh('input swipe 1470 1450 1470 650 600'); time.sleep(1.5)
    sh('input tap 2866 228'); time.sleep(2)
    log('dex gifts', n); open(T + 'mc_quests.log', 'a').write(time.strftime('%m/%d %H:%M ') + f'도감 선물 {n}개 수령\n'); return True


def story_run():  # 이야기 장면: 대사·선택지(청록 말풍선) 탭으로 넘기고 '획득하기!' 누르고 판 복귀까지(최대 40회)
    for i in range(40):
        im = shot(fresh=True)
        if im is not None and re.search(r'획득', ocr(im, 1472, 1569, 220, 60)): sh('input tap 1472 1569'); log('story reward 획득하기'); time.sleep(4); continue  # 15:4x: 보상 창도 판이 보여 '끝남'으로 오판 — 획득 먼저 확인
        if im is not None and on_board(im) and im[1200, 300, 1] > 140: log('story done', i); return
        sh('input tap 1472 1320'); time.sleep(2.5)
    log('story_run: 40 taps, not back on board')


def sell(im):  # 주문 카드 '팔기' 노란 버튼(왼쪽 위 손님 영역)
    h = cv2.cvtColor(im[150:1000, 180:2160], cv2.COLOR_BGR2HSV)  # 코디 07:5x: 카드가 x 2,150 까지 밀림(출석 상자·왕관 금색 x 2,170~ 은 제외)  # 코디 01:3x: 카드 줄 전체(둘째·셋째 카드 '팔기!'를 00:15부터 못 봤음 — x 620 까지만 찾았음)
    m = cv2.inRange(h, (20, 160, 200), (34, 255, 255))
    cs = [c for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0] if 2500 < cv2.contourArea(c) < 30000]
    def hc_(c):  # 카드 머리줄 코인
        x, y, w, hh = cv2.boundingRect(c); priceguard._cache.clear(); d = re.findall(r'\d+', ocr(im, 180 + x + w // 2 + 20, 362, 120, 26) or ''); return int(d[-1]) if d else 0
    if len(cs) > 1: cs.sort(key=lambda c: -hc_(c))  # 코디 22:0x: 오렌지+가지 카드가 +75·+29 둘 → 코인 큰 카드부터 납품
    for c in cs:
        x, y, w, hh = cv2.boundingRect(c)
        cx, cy = 180 + x + w // 2, 150 + y + hh // 2
        priceguard._cache.clear()  # 01:4x: 캐시에 남은 첫 실패('')가 계속 재사용돼 '팔기!' 를 못 봤음
        bt_ = ocr(im, cx, cy, w // 2 + 10, hh // 2 + 8)
        if re.search(r'이야|야기|시작', bt_):  # 12/14 14:1x Lv8: 이야기 손님 카드는 '팔기' 대신 '이야기 시작'(무료) — 누르면 납품 + 대화 장면 + '획득하기!'(보석·상자 무료)
            sh(f'input tap {cx} {cy}'); log('story card -> 이야기 시작', cx, cy); time.sleep(5); story_run()
            sell.what = '이야기 카드'; ORDER['spans'] = []; return True
        if re.search(r'팔|파기|기[!1lI]|열기|열 기', bt_):  # 01:3x '팔기!'를 '파기!'·'팔기1' 로 읽음  # 22:1x '출석 임무' 카드는 '열기'(무료 에너지)
            cn_ = re.findall(r'\d+', ocr(im, cx + 20, 362, 120, 26) or ''); cn_ = int(cn_[-1]) if cn_ else None  # 코디 19:2x: 납품 가능한 카드는 맨 앞으로 옮겨 와 위치로 이름을 붙이면 틀림(가지+오징어 → '초콜릿') → 머리줄 코인이 같은 카드 중 모자란 것 가장 적은 것
            cd_ = ORDER.get('cards') or []; co_ = ORDER.get('coins') or []; ms_ = getattr(main, 'cm0', [])
            hit_ = sorted([k for k in range(len(cd_)) if cd_[k] and cn_ and k < len(co_) and co_[k] == cn_], key=lambda k: len(ms_[k]) if k < len(ms_) else 9)
            sell.what = ('+'.join(cd_[hit_[0]]) if hit_ else '+'.join(cd_[0]) + '(추정)' if cd_ and cd_[0] else '?') + (f' (+{cn_})' if cn_ else '')
            sh(f'input tap {cx} {cy}'); log('sell', cx, cy, sell.what); ORDER['spans'] = []; time.sleep(2.5); return True  # 코디 04:2x: 납품 뒤 카드가 당겨져 옛 위치로 이름을 붙이면 틀림(04:24) — 다시 읽기 전까진 이름 모름
    return False


def level(im):  # 왼쪽 위 아이콘 숫자는 winocr 가 못 읽음(16:4x) — 숫자 칸 그림이 바뀔 때마다 +1 (12/13 16:47 프로필 확인 Lv1)
    c = cv2.cvtColor(im[100:148, 22:66], cv2.COLOR_BGR2GRAY).astype(np.float32)
    lv = getattr(level, 'lv', None)
    try:  # 코디 03:0x: 손으로 확인해 mc_lv.txt 를 올리면 실행 중에도 따름(Lv6 축하 창 뒤 5 로 남음)
        fv = int(open(T + 'mc_lv.txt').read().split()[0])
        if lv is not None and fv > lv: lv = fv; level.ref = c
    except Exception: pass
    if lv is None:
        try: lv = int(open(T + 'mc_lv.txt').read().split()[0])
        except Exception: lv = 1
        level.ref = c
    elif np.abs(c - level.ref).mean() > 12 and cv2.matchTemplate(c, level.ref, cv2.TM_CCOEFF_NORMED).max() < 0.9:  # 17:33 팝업이 어둡게 덮은 '1' 을 레벨업으로 셌음 — 밝기만 바뀐 건 제외  # 팝업이 가린 경우 빼려고 1분 뒤 같은 그림이면 인정
        pend = getattr(level, 'pend', None)
        if pend is not None and np.abs(c - pend).mean() < 6 and time.time() - getattr(level, 'pend_at', 0) < 45: pass  # 12/16 12:01 거짓 17: 45초 넘게 같은 그림일 때만 올림
        elif pend is not None and np.abs(c - pend).mean() < 6:
            lv += 1; level.ref = c; level.pend = None; log('mc level up ->', lv); cv2.imwrite(T + f'mc_lv{lv}.png', im[90:160, 10:80])
        else: level.pend = c; level.pend_at = time.time()
    else: level.pend = None
    if getattr(level, 'lv', None) is not None and lv > level.lv: open(T + 'mc_levels.log', 'a').write(time.strftime('%m/%d %H:%M ') + f'Lv {lv}\n')  # 코디 08:3x: 레벨업 시각 기록(lv_eta 용)
    level.lv = lv; open(T + 'mc_lv.txt', 'w').write(f'{lv} {time.strftime("%m/%d_%H:%M")}\n')
    return lv


def main(dur):
    end = time.time() + dur; tried = {}; stall = 0; lv_at = 0; last = None
    lt = []; t_prev = time.time(); main.t_start = time.time()
    while time.time() < end:
        now = time.time(); lt.append(now - t_prev)
        if not ORDER.get('all') and ORDER.get('at'): main.nocard_s = getattr(main, 'nocard_s', 0) + (now - t_prev)  # 코디 21:4x: 의뢰 카드 없는 시간
        t_prev = now
        if len(lt) >= 30: log('loop avg %.1fs' % (sum(lt) / len(lt))); lt = []
        if os.path.exists(T + 'mc.yield'):
            try: until = float(open(T + 'mc.yield').read())
            except Exception: until = 0
            if time.time() < until: time.sleep(30); main.idle_s = getattr(main, 'idle_s', 0) + 30; continue
            os.remove(T + 'mc.yield'); main.top_at = 0; log('yield over -> back to merge camp')
        if time.time() - getattr(main, 'stale_at', 0) > 30: main.stale_at = time.time(); stale_locks()
        if time.time() - getattr(main, 'adb_at', 0) > 20:
            main.adb_at = time.time()
            if not adb_ok(): main.adb_at = 0; time.sleep(10); continue
        if locked():  # 코디 00:5x: 헌터W 가 화면 쓰는 동안에도 상태 1분마다(양보 중 표시)
            if time.time() - lv_at > 60:
                lv_at = time.time(); st = open(T + 'mc_state.txt', encoding='utf-8').read().split(' ', 1)[-1].split(' (양보')[0].strip() if os.path.exists(T + 'mc_state.txt') else ''
                open(T + 'mc_state.txt', 'w', encoding='utf-8').write(time.strftime('%m/%d_%H:%M ') + st + ' (양보 중: ' + '·'.join(f for f in ('hw.busy', 'hw.manual', 'hw.pause', 'mc.manual') if os.path.exists(T + f)) + ')\n')
            time.sleep(5); continue
        if time.time() - getattr(main, 'top_at', 0) > 15 and (setattr(main, 'top_at', time.time()) or PKG not in subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep topResumedActivity'], capture_output=True, text=True).stdout):  # 앞화면 확인은 15초마다(매 루프 0.5초)
            alive = bool(subprocess.run([ADB, 'shell', f'pidof {PKG}'], capture_output=True, text=True).stdout.strip())
            sh(f'am start --windowingMode 1 -n {ACT} >/dev/null 2>&1'); log('bring MC front', '' if alive else '(앱이 메모리에서 내려가 있었음 -> 새로 시작)'); main.front_at = time.time(); time.sleep(6); continue
        im = shot()
        if im is None: time.sleep(5); continue
        if not on_board(im) and ad_front(): main.offb = 0; ad_wait(im); continue  # 12/17 23:00: 손가락 안내·섬 지도 분기가 광고 사이에 끼어 30초 넘게 비면 광고 시간이 0 부터 다시 세어져 ×·3분 홈 왕복까지 못 감 → 광고면 다른 분기보다 먼저 광고 처리만
        if getattr(main, 'front_at', 0):  # 코디 00:5x: 복귀 뒤 판 화면까지 걸린 시간, 2분 넘으면 다시 am start
            if on_board(im): log('MC board after %ds' % (time.time() - main.front_at)); main.front_at = 0
            elif time.time() - main.front_at > 120: log('MC not on board 2min after front -> am start again'); sh(f'am start --windowingMode 1 -n {ACT} >/dev/null 2>&1'); main.front_at = time.time()
        sea0 = im[1500:1560, 60:200].reshape(-1, 3).mean(0)
        if thanks_sell(im): continue
        if order_open(im) and not (sea0[0] > 170 and sea0[1] < 170 and sea0[2] < 120) and time.time() > getattr(main, 'stray_off', 0):
            main.stray = [t_ for t_ in getattr(main, 'stray', []) if time.time() - t_ < 60] + [time.time()]
            if len(main.stray) > 3: main.stray = []; main.stray_off = time.time() + 120; sh('input keyevent 4'); log('stray order X x3 in 60s -> BACK, skip check 2min'); time.sleep(1.5); continue  # 코디 12:4x: 같은 동작 3회 넘으면 끊기
            sh(f'input tap 1842 {order_x(im)}'); log('stray order window -> X'); time.sleep(1); continue  # 코디 23:1x: 의뢰 창 열린 채면 닫고, 그 화면으로는 상태·판독 안 함  # 코디 12:4x: 섬 지도(바다)의 빨간 등대를 의뢰 창 X 로 오인해 23회 헛탭
        if time.time() - lv_at > 60:  # 21:2x: 상태는 1분마다 항상 기록, 레벨 판정만 밝은 판에서(21:17 마을 화면 '레벨 5' 오탐)
            lv_at = time.time(); priceguard._cache.clear()
            lv = level(im) if on_board(im) and im[45:70, 1290:1320].mean() > 180 else getattr(level, 'lv', None) or (open(T + 'mc_lv.txt').read().split() or ['?'])[0]  # 코디 23:2x: 확정값 유지(재시작 직후 '?' 흔들림)
            if not PSSH or time.time() - PSSH[-1][0] > 600: PSSH.append((time.time(), mc_pss())); del PSSH[:-60]  # 코디 14:2x: PSS 10분 표본
            open(T + 'mc_state.txt', 'w', encoding='utf-8').write(time.strftime('%m/%d_%H:%M ') + f'mc Lv {lv} merges {CNT.get("merges", 0)} produce {CNT.get("produce", 0)} last10m merges {last10("merges")} produce {last10("produce")} recycle {getattr(main, "nrcy", 0)} quests {qtotal()} energy {getattr(main, 'en_last', None) or (open(T + 'mc_energy.txt').read().strip() if os.path.exists(T + 'mc_energy.txt') else '?')} lvxp {getattr(main, 'lvxp', '?')}% lv_eta {lv_eta(lv)} pss {pss_trend()} mat {getattr(main, 'matsum', '-')} {coin_stats() or 'coin ?'} idle_s {getattr(main, "idle_s", 0)} nocard_s {int(getattr(main, "nocard_s", 0))} gens {CNT.get("gens", {})} order {'+'.join(ORDER.get('all') or []) or '없음(카드 없음)'}\n')
        calm = on_board(im) and im[1200, 300, 1] > 140 and time.time() - getattr(main, 'chk_at', 0) < (300 if LITE['until'] > time.time() else 90)  # 코디 12:2x: 밝은 판(창 없음)이면 스토리·마을·도감·팝업 OCR(PC 바쁠 때 1회 8~20초) 건너뜀 — 90초마다 한 번은 전부 확인
        if not calm: main.chk_at = time.time()
        if not calm and re.search(r'건너|너.{0,2}기|스킵|Skip', ocr(im, 2798, 176, 130, 45)):  # 18:5x 레벨업 뒤 마을 스토리 장면 — 오른쪽 위 '건너뛰기'
            sh('input tap 2798 176'); log('story skip'); time.sleep(3); continue
        if not calm and not on_board(im) and (xd_ := exit_dialog(im)): sh(f'input tap {xd_[0]} {xd_[1]}'); log('exit dialog -> 더 머물래요'); time.sleep(2); continue
        if not calm and not on_board(im) and not ad_front() and (xd_ := start_popup(im)): sh(f'input tap {xd_[0]} {xd_[1]}'); log('event intro -> 시작하기'); time.sleep(3); continue
        sea = im[1500:1560, 460:600].reshape(-1, 3).mean(0)  # 12/19 00:4x: 왼쪽 아래 슬라임 작은 창(5~406,1180~1830)이 60~200 자리를 가려 섬을 못 알아봄 → 창 오른쪽 바다
        if not on_board(im) and (on_map(im) or sea[0] > 170 and sea[1] < 170 and sea[2] < 120 and im[1700:1760, 2800:2880, 2].mean() > 120) and not ad_front():  # 12/17 22:02: 파란 광고 화면을 섬 지도로 보고 7분 동안 닫기 절차(뒤로·×·홈 왕복)에 못 들어감 → 광고면 아래 popup 으로  # 19:5x 섬 지도(바다 배경) → 오른쪽 아래 버튼으로 판 복귀
            if not on_map(im) and (b_ := map_story(shot(None))): sh(f'input tap {b_[1]} {b_[2]}'); log('story on island -> button', *b_); time.sleep(3); continue
            if hand_tap(im): time.sleep(2.5); continue  # 22:0x 섬에서 손가락 안내(집 '생산 완료' 에너지 받기)가 있으면 먼저
            main.mapn = getattr(main, 'mapn', 0) + 1 if time.time() - getattr(main, 'mapt', 0) < 30 else 1; main.mapt = time.time()
            if main.mapn > 5: main.mapn = 0; sh('input keyevent 4'); log('island map tap x5 no effect -> BACK'); time.sleep(3); continue  # 무언가 덮여 있음
            sh('input tap 2840 1724'); log('island map -> board'); time.sleep(4); continue
        bt = '' if calm else ocr(im, 1470, 1570, 220, 45)
        gb = im[1550:1590, 1100:1840].reshape(-1, 3).mean(0)
        if re.search(r'건설', bt) or (not on_board(im) and gb[0] < 120 and gb[1] > 180 and 120 < gb[2] < 200 and time.time() - getattr(main, 'vb_at', 0) > 60):  # 14:4x: 건설 연출의 초록 잔디를 버튼으로 오인해 6회 — 색만으로는 1분에 1번  # 21:1x 밤 마을에선 '건설하기' 흰 글씨 OCR 실패 → 초록 큰 버튼 색(91,201,154)으로  # 19:4x 마을 '나의 집' 창 코인 다 모임 → '건설하기'(게임 코인, 무료)
            main.vb_at = time.time(); main.built_at = time.time(); re.search(r'건설', bt) and (time.time() - getattr(main, 'bc_at', 0) > 1200) and (setattr(main, 'bc_at', time.time()) or open(T + 'mc_buildcost.log', 'a').write(time.strftime('%m/%d %H:%M ') + f'Lv{getattr(level, "lv", "?")} {BUILD.get("need") or "?"}\n')); main.lvx_at = time.time() - 540; BUILD['reread'] = BUILD['coin_wait'] = True; sh('input tap 1470 1570'); log('village build'); re.search(r'건설', bt) and open(T + 'mc_quests.log', 'a').write(time.strftime('%m/%d %H:%M ') + '건설 (건설하기)\n'); time.sleep(6); continue  # 건설 직후 1분 뒤 링 % 재측정
        if re.search(r'플레', bt):  # 18:5x 마을 '나의 집' 창(코인 a/b 모아 건설 → EXP). 모자라면 '플레이'로 판 복귀, 다 모였으면 코인 칸 탭(첫 회 화면 저장)
            m = re.search(r'(\d+)\s*/\s*(\d+)', ocr(im, 1470, 1024, 90, 28))
            if m and int(m.group(1)) >= int(m.group(2)) > 0:
                cv2.imwrite(T + 'mc_build.jpg', cv2.resize(im, (1472, 920))); sh('input tap 1470 974'); log('village build tap', m.group(0)); main.built_at = time.time(); BUILD['reread'] = BUILD['coin_wait'] = BUILD['built'] = True; BUILD['last_need'] = BUILD.get('need', 0); open(T + 'mc_build_need.txt', 'w').write(str(BUILD['last_need'])); BUILD['needs'] = []; main.ring_pre = (getattr(main, 'lvxp', None), getattr(level, 'lv', None)); COINS.clear(); open(T + 'mc_quests.log', 'a').write(time.strftime('%m/%d %H:%M ') + f'건설 탭 {m.group(0)}\n'); open(T + 'mc_buildcost.log', 'a').write(time.strftime('%m/%d %H:%M ') + f'Lv{getattr(level, "lv", "?")} {m.group(2)}\n'); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + 'MC 건설 탭 — 직전 건설 뒤 ' + (lambda ls: f'{(time.time() - time.mktime(time.strptime(time.strftime("%Y/") + " ".join(ls[-2].split()[:2]), "%Y/%m/%d %H:%M"))) / 3600:.1f}h' if len(ls) >= 2 else '?')(open(T + 'mc_buildcost.log').read().strip().splitlines()) + '\n'); time.sleep(3); continue
            sh('input tap 1470 1570'); log('village -> play', m.group(0) if m else ''); time.sleep(4); continue
        if not calm and dex(im): continue
        if not calm and grandpa(im): continue
        if not calm and not on_board(im) and re.search(r'생일|생년월일|태어난', ocr(im, 1470, 920, 520, 700) or ''): story(im); continue
        if not calm and popup(im): continue
        if tutorial(im): continue
        hm_ = time.strftime('%H:%M')
        if on_board(im) and (time.time() - getattr(main, 'mis_at', 0) > 3600 or (hm_ in ('23:30', '23:31', '23:50', '23:51') and time.time() - getattr(main, 'mis_at', 0) > 300)):
            main.mis_at = time.time(); mission_claim(); continue  # 코디 23:2x: 매시간 + 23:30·23:50 오늘의 임무 무료 받기
        if on_board(im) and time.strftime('%H') == '23' and disney_turn(): continue  # 코디 08:0x: 그날 Disney 출석 턴을 못 했으면 23시에 1회
        if not hasattr(main, 'shf_at'): main.shf_at = time.time() - 3000  # 기동 10분 뒤 첫 수령
        if on_board(im) and (gem_plan() or toolbox_shop()): continue
        if on_board(im) and not getattr(main, 'side_off', False) and time.time() - main.shf_at > 3600: main.shf_at = time.time(); shop_free(); continue  # 코디 04:2x: 매시간 블록 상점 무료(영상 없음) 받기
        if not on_board(im) and ad_front(): main.offb = 0; ad_wait(im); continue  # 판이 아니면 광고인지부터 — 광고면 어떤 대비책도 안 돌림
        if not on_board(im) and rare_dialog(im): continue
        if not on_board(im) and reward_popup(im): continue
        if not on_board(im):  # 코디 08:1x: 판이 창에 가려진 채(7일 선물 상자) 그 아래 칸을 계속 조사 — 판 아닌 화면 20초 넘으면 BACK(30초마다)
            main.offb = getattr(main, 'offb', 0) or time.time()
            if time.time() - main.offb > 5 and (tap_text(im) or dim_ok(im)): continue
            if time.time() - main.offb > 120 and getattr(main, 'offb_warn', 0) != main.offb:  # 코디 20:2x: '판 아님' 2분 → 화면 저장 + 경보
                main.offb_warn = main.offb; f_ = T + time.strftime('offboard_%m%d_%H%M.jpg'); cv2.imwrite(f_, cv2.resize(im, (1472, 920))); w_ = f'판이 2분째 가려짐 — 화면 {f_}'; log(w_)
                open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + '⚠ MC ' + w_ + '\n')
                try: subprocess.Popen(['bash', T + 'gem_notify.sh', w_, 't1 MC 판 가림 경보'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                except Exception as e: log('notify fail', e)
            if time.time() - main.offb > 20 and time.time() - getattr(main, 'offb_back', 0) > 30:
                main.offb_back = time.time()
                g_ = cv2.resize(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (46, 29)).astype(int); same_ = getattr(main, 'offb_img', None) is not None and np.abs(g_ - main.offb_img).mean() < 12; main.offb_img = g_; main.offb_n = getattr(main, 'offb_n', 0) + 1 if same_ else 0
                main.offb_b = getattr(main, 'offb_b', 0) + 1 if getattr(main, 'offb_id', None) == main.offb else 1; main.offb_id = main.offb
                if main.offb_b > 2 and story(im): continue
                if on_map(im): sh('input tap 2840 1724'); log('island -> board (no BACK)'); time.sleep(3); continue
                sh('input keyevent 4'); log('not board 20s -> BACK'); time.sleep(1.5); continue
        else: main.offb = 0
        hsh = cv2.resize(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (46, 29)).astype(int)
        if getattr(main, 'hsh', None) is not None and np.abs(hsh - main.hsh).mean() < 3:
            if time.time() - main.same_at > 60 and hand_tap(im): main.same_at = time.time(); continue  # 22:1x 밝은 판에서도 손가락 안내(보관함 버튼 등)가 1분 그대로면 따라 탭
            if time.time() - main.same_at > 180 and (not on_board(im) or im[1200, 300, 1] <= 140): (red_x(im) or stuck_fix(im)); main.same_at = time.time(); continue  # 22:2x 판 아닌 창에 3분 → 빨간 X 먼저  # 판이 평소 밝기면(에너지 대기 등) 손대지 않음
        else: main.hsh = hsh; main.same_at = time.time()
        if on_board(im) and (os.path.exists(T + 'mc.recycle_now') or time.time() - getattr(mc_recycle, 'at', 0) > 3600):
            fr = os.path.exists(T + 'mc.recycle_now'); fr and os.remove(T + 'mc.recycle_now')
            if mc_recycle(force=fr): continue
        if on_board(im) and (getattr(main, 'en_last', 99) or 99) < 5 and time.time() - getattr(main, 'pss_at', 0) > 600:
            main.pss_at = time.time()
            if mc_recycle(early=True): continue  # 코디 14:2x: 에너지 <5(할 일 없음) + PSS 1500MB 넘으면 선제 재시작
        if time.time() - getattr(sh, 'blocked', 0) < 60: sh.blocked = 0; ad_wait(im); continue
        if on_board(im) and LITE['until'] < time.time() and build_check(im): continue
        if on_board(im) and not getattr(main, 'side_off', False) and int(time.strftime('%H')) >= 8 and memo_turn(): continue
        if not hasattr(main, 'lvx_at'): main.lvx_at = time.time() - 540  # 기동 1분 뒤 첫 판독(기본값을 매번 다시 계산하면 영원히 안 돎)
        if on_board(im) and calm and time.time() - main.lvx_at > 600: main.lvx_at = time.time(); level_check(im); continue
        if not hasattr(main, 'isl_at'): main.isl_at = time.time() - 1500  # 기동 5분 뒤 첫 섬 수령(10:3x 이후 같은 버그로 한 번도 안 돌았음)
        if on_board(im) and not getattr(main, 'side_off', False) and time.time() - main.isl_at > 1800: main.isl_at = time.time(); island_collect(); continue
        if on_board(im) and not getattr(main, 'side_off', False) and (not os.path.exists(T + 'mc_book.at') or time.time() - os.path.getmtime(T + 'mc_book.at') > 7200): open(T + 'mc_book.at', 'w').close(); book_gifts(); continue  # 코디 10:3x: 30분마다 섬 생산 보상(무료 에너지)
        if on_board(im) and getattr(main, 'free_last', 0) >= 6 and time.time() - getattr(main, 'rb_at', 0) > 60 and queue_tile(im):  # 20:3x 건설 보상 상자(노란 칸, 카드 왼쪽) → 탭해서 판에 받기
            sh('input tap 270 436'); main.rb_at = time.time(); log('reward box tap'); time.sleep(2); continue
        if sell(im): main.nq = getattr(main, 'nq', 0) + 1; main.lastq = time.time(); ORDER['at'] = 0; open(T + 'mc_quests.log', 'a').write(time.strftime('%m/%d %H:%M ') + '납품 ' + str(getattr(sell, 'what', ORDER['name'])) + '\n'); continue
        if on_board(im):  # 코디 23:1x: 재판독은 납품 직후·카드 그림 바뀜·10분 간격만
            ch_ = ORDER.get('hash') is not None and card_diff(card_hash(im), ORDER['hash']) > 20
            if ORDER.get('cached'):
                ORDER['cached'] = False
                if ch_ or CARDC: ORDER['at'] = 0; log('cached orders -> quick read')  # 카드 그림 기억이 있으면 1~2초라 재시작마다 코인·보상 줄까지 새로 읽음
                else: log('orders from cache', ORDER.get('all'), '-> focus', ORDER.get('name'))
            if time.time() - ORDER['at'] > 3600 or (ch_ and time.time() - ORDER['at'] > 90):  # 코디 12:1x: 판독은 재시작 직후 1회·납품 직후·카드 줄 그림 변화 때만(10분 주기 재판독 → 1시간 안전 주기)
                if ch_: log('order cards changed -> reread')
                g_ = getattr(main, 'last_g', None)  # 12/16 12:3x: 카드 읽는 1.5~2분 동안 생산 0 → 에너지 30 이상·빈칸 7 이상이면 마지막 생산기를 5번 먼저
                if g_ in GENS and (getattr(main, 'en_last', 0) or 0) >= 30 and sum(1 for v_ in cells(im).values() if v_[0] == 'open' and not v_[1]) >= 7 and not pk_touched(getattr(sh, 't', 0)) and not os.path.exists(T + 'pk.win') and COOL.get(g_, 0) < time.time():
                    multi_tap(g_, 5); time.sleep(1.2); log('pre-read burst', g_, GNAME.get(g_)); bump('produce', 4, GNAME.get(g_, '?').replace(' ', ''))
                if LITE['until'] < time.time(): read_order(); continue
        cs = cells(im); items = [(k, v) for k, v in cs.items() if v[1]]
        gk = [k for k, v in items if (GOLD is not None and same(v[2], GOLD) > 0.85) or any(same(v[2], r_) > 0.85 for r_ in EREF)] if on_board(im) else []  # 골드·에너지 아이템
        if gk:  # 코디 20:2x: 판의 골드 아이템 즉시 수령(탭 2번 — 첫 탭은 선택)
            for _ in range(2): sh(f'input tap {XS[gk[0][0]]} {YS[gk[0][1]]}'); time.sleep(1.2)
            log('gold item collect', gk[0]); open(T + 'mc_quests.log', 'a').write(time.strftime('%m/%d %H:%M ') + f'골드 아이템 수령 {gk[0]}\n'); continue
        bright = [(k, v) for k, v in items if v[0] == 'open']
        free0 = sum(1 for k, v in cs.items() if v[0] == 'open' and not v[1])
        if GENS and time.time() - getattr(main, 'gsave_at', 0) > 60: main.gsave_at = time.time(); json.dump([[k[0], k[1], GNAME.get(k, '?'), GLV.get(k, '?')] for k in sorted(GENS)], open(T + 'mc_gens.json', 'w', encoding='utf-8'), ensure_ascii=False)
        if time.time() - getattr(main, 'en_at', 0) > (30 if LITE['until'] > time.time() else 20):  # 코디 13:5x: 에너지 판독을 상태(mc_state)·생산 우선 규칙에 바로 반영, 부하 모드는 2분마다
            priceguard._cache.clear(); e_ = en_ocr(im); main.en_at = time.time()
            if e_: main.en0 = main.en_last = int(e_[0]); open(T + 'mc_energy.txt', 'w').write(f'{e_[0]} {time.strftime("%H:%M")}')
        if LITE['until'] > time.time() and on_board(im):
            if not lite_step(cs, bright, free0): time.sleep(3)
            continue
        main.alt = not getattr(main, 'alt', False)
        skip_merge = getattr(main, 'en0', 0) > 100 and free0 > 3 and main.alt  # 코디 02:1x: 빈칸 3 이하면 합치기 건너뛰지 않음(칸 확보)  # 코디 21:3x: 에너지 100 초과·빈칸 3+ 이면 합치기·생산 번갈아(합치기만 계속돼 에너지 120 정체)
        if getattr(main, 'psince', 0) >= 3 or free0 <= 4: skip_merge = False  # 코디 07:5x: 생산 3회마다 합치기 패스 강제, 빈칸 ≤4 면 합치기 우선
        if getattr(main, 'en0', 0) >= 100 and free0 > 4: skip_merge = True  # 코디 13:1x: 에너지 상한(100) 넘으면 회복이 멈춤 → 생산 우선으로 상한 아래 유지
        if getattr(main, 'msince', 0) >= 2 and free0 > 4: skip_merge = True  # 코디 11:1x: 태블릿 느릴 때(adb 4초) 합치기만 25분 이어져 생산 0·에너지 쌓임 → 합치기 2번마다 생산 1번 보장
        done = False  # 코디 17:2x: 짝은 정보줄 이름으로 찾음(잠긴 회색 아이템은 그림 유사도가 낮아 못 찾았음 — '잠겨있음!' 은 같은 이름 색 있는 쪽을 끌어다 놓아 풀기)
        sat = lambda c: float(cv2.cvtColor(c, cv2.COLOR_BGR2HSV)[..., 1].mean())
        if not on_board(im): time.sleep(2); continue  # 코디 08:1x: 판이 가려졌으면 칸 조사·합치기·생산 안 함(창 아래 헛조사)
        named = {}; np_ = 0
        for k, v in bright:  # 글자보다 그림 먼저: 기준 그림과 같으면 바로 생산기로
            gp_ = gen_pic(v[2]) if k not in GENS and BADG.get(k, 0) < time.time() else None
            if gp_: GENS.add(k); GNAME[k] = gp_; GLV.setdefault(k, '?'); GPIC[k] = v[2]; NAMES.pop(k, None); PROBED[k] = time.time() + 3600; log('generator by picture', k, gp_)
        if bright and time.time() - getattr(main, 'prod_t', T0) > 180 and time.time() - getattr(main, 'galarm', 0) > 900:
            no_ = [n_ for n_ in ('스낵', '과일', '산호초') if not any(n_ in (GNAME.get(k) or '') for k in GENS)]
            if no_: main.galarm = time.time(); log('ALARM generator missing', no_, 'no production 3min'); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f'⚠ MC 필수 생산기 없음 {no_}, 3분간 생산 0\n')
        for k, v in bright:  # 전에 생산기였고 그림도 그대로인데 목록에서 빠진 칸 → 1분 안에 다시 눌러 확인
            if k not in GENS and k in GPIC and same(GPIC[k], v[2]) > 0.85 and (gen_pic(v[2]) or not re.search(r'스낵|과일|채소|람스터', GNAME.get(k) or '')) and BADG.get(k, 0) < time.time() and time.time() - LOSTG.get(k, 0) > 60: LOSTG[k] = time.time(); NAMES.pop(k, None); PROBED.pop(k, None); log('lost generator -> recheck', k, GNAME.get(k))
        for k, v in bright:
            if k in GENS:  # 코디 20:2x: 생산통이 다 써서 사라진 자리에 다른 물건이 오면(코인을 공구 상자로 봄) 다시 조사
                if gen_pic(v[2]) == GNAME.get(k): CHG.pop(k, None); GPIC[k] = v[2]; continue  # 12/16 11:13: x2 번개 반짝임으로 멀쩡한 생산기를 되풀이해 다시 읽음 → 기준 그림과 맞으면 그대로, 아니면 두 번 연속일 때만
                if k in GPIC and same(GPIC[k], v[2]) < 0.55 and CHG.get(k, 0) < 1: CHG[k] = 1; continue
                if k in GPIC and same(GPIC[k], v[2]) < 0.55: CHG.pop(k, None); log('generator cell changed -> reprobe', k, GNAME.get(k)); GENS.discard(k); GNAME.pop(k, None); GPIC.pop(k); PROBED.pop(k, None); NAMES.pop(k, None)
                else: GPIC.setdefault(k, v[2]); continue
            if BADG.get(k, 0) > time.time(): continue
            n = name_of(k, v[2])
            if n is None and PROBED.get(k, 0) < time.time() + 3000:  # 12/16 08:34: 한 칸 읽을 때마다 판 전체를 다시 읽던 것 → 3칸까지 이어서
                probe(k); done = True; np_ += 1
                if np_ >= 3 or getattr(main, 'lvup', None): break
                continue
            if n:  # 코디 21:2x: 같은 물건을 '흰 동가리'·'동가리', '초콜렛 불'·'초콜렛 S' 로 다르게 읽으면 안 합쳐짐 → 레벨이 계열 순번과 맞으면 계열 이름으로 묶음
                c_ = canon(n); ch_0 = next((x for x in CHAINS if c_ in x), None)
                if c_ != n and ch_0 and LVL.get(n) == ch_0.index(c_) + 1: LVL[c_] = LVL[n]; n = c_
            if n and '바구니' not in n: named.setdefault(n, []).append((k, v))
        if done: continue
        named = by_pic(named)
        if on_board(im) and tree_turn(named, cs): continue
        if time.time() - getattr(main, 'onb_at', 0) > 300: main.onb_at = time.time(); log('onboard map', {o: [(n, [k for k, _ in named[n]]) for n in named if canon(n) == o] for o in ORDER.get('all') or []})  # 코디 22:0x: 판에 없는 가지·키위를 '있음'으로 본 원인 추적
        side_ = (getattr(main, 'en_last', 0) or 0) < (60 if getattr(main, 'side_off', False) else 80); main.side_off = not side_  # 코디 22:3x: 에너지 80 이상이면 생산·합치기 먼저, 60 아래로 내려가면 다시 허용
        if side_ and on_board(im) and box_turn(named, sum(1 for k_, v_ in cs.items() if v_[0] == 'open' and not v_[1])): continue
        if side_ and any(BANK.search(GNAME.get(k) or '') and BANKX.get(k, 0) < time.time() for k in GENS) and sum(1 for k_, v_ in cs.items() if v_[0] == 'open' and not v_[1]) >= 3 and bank_turn(named): continue
        cn_ = lambda n: canon(n) if (' ' in canon(n) or ' ' not in n.strip()) else n  # 코디 14:1x: '초콜렛 S'(볼·집 오독)가 한 단어 '초콜릿'(Lv9)으로 붙어 '모자람 없음' → 두 단어 이름은 한 단어 품목으로 안 붙임
        def lock_(k):  # 코디 19:0x: 돌무더기에 잠긴 회색 칸((6,7) 오렌지)은 납품에 못 씀 → 보유로 안 셈(합치기 대상으로는 그대로). 실측: 잠긴 16칸 돌 ≥0.34·채도 ≤0.04, 열린 44칸 돌 ≤0.23
            x_, y_ = XS[k[0]], YS[k[1]]; rb = cv2.inRange(cv2.cvtColor(im[y_ + 28:y_ + 56, x_ - 50:x_ + 50], cv2.COLOR_BGR2HSV), (10, 70, 150), (22, 150, 245)).mean() / 255
            return rb > 0.28 and (cv2.cvtColor(im[y_ - 45:y_ + 20, x_ - 45:x_ + 45], cv2.COLOR_BGR2HSV)[..., 1] > 110).mean() < 0.06
        own_ = {n: [1 for k, _ in l_ if not lock_(k)] for n, l_ in named.items()}
        onb = {cn_(n) for n in named if own_[n]}; miss = [o for o in ORDER.get('all') or [] if o not in onb]  # 코디 23:0x: 판에 이미 있는 의뢰 품목(대파 Lv3)은 납품 대기, 모자란 품목만 focus·생산
        if BUILD.get('mats') and BUILD.get('mat_short'):
            lf_ = mat_left(BUILD['mats'], named); main.matleft = sum(lf_.values())
            tt_ = [t for t in getattr(main, 'mtaps', []) if time.time() - t < 900]; main.mtaps = tt_; gap_ = (time.time() - tt_[0]) / len(tt_) if len(tt_) >= 4 else 40  # 탭 1회 간격(실측, 없으면 40초)
            BUILD['mat_eta'] = round(main.matleft / 1.4 * gap_ / 3600, 1)  # 탭 1회 ≈ Lv1 1.4개 근사
        main.matsum = ('모자람' + str(BUILD.get('mat_short')) + ' ' + ','.join(f'{n_}Lv{LVL.get(n_, "?")}x{len(l_)}' for n_, l_ in named.items() if MATR.search(n_) and n_.strip() != '나무' and not re.search(r'공구', n_)) + f' 남은양{getattr(main, "matleft", "?")} 상자꺼냄{getattr(main, "tbox_n", 0)}') if BUILD.get('mat_short') else '-'  # 코디 15:5x: 재료 현황
        ORDER['ens'] = [0 if i < len(ORDER.get('cards') or []) and any(o in CHAINS[-1] for o in ORDER['cards'][i]) else e for i, e in enumerate(ORDER.get('ens') or [])]  # 코디 20:1x: 이야기 카드 '+1 상자 +1 보석' 을 ⚡ 로 읽어 에너지 20 미만 때 집중이 넘어감
        have_ = {}
        for n_, l_ in own_.items(): have_[cn_(n_)] = have_.get(cn_(n_), 0) + len(l_)
        have_ = own_smooth(have_, ORDER.get('all') or [], time.time(), getattr(main, 'lastq', 0)); miss = [o for o in miss if not have_.get(o)]
        cmiss0 = [sum(([o] * max(0, c.count(o) - have_.get(o, 0)) for o in dict.fromkeys(c)), []) for c in ORDER.get('cards') or []]  # 수량까지(오징어×3 은 판에 3개)
        main.cm0 = cmiss0
        if getattr(main, 'lvup', None) and on_board(im) and levelup_turn({k: cn_(n) for n, l_ in named.items() for k, _ in l_ if not lock_(k)}): continue
        cmiss = [c for c in cmiss0 if c]
        if cmiss:
            cc = ORDER.get('ens') if (getattr(main, 'en_last', 100) or 100) < 20 and any(ORDER.get('ens') or []) else ORDER.get('coins'); cc = cc or []; cv_ = lambda i: cc[i] if i < len(cc) else 0  # 코디 21:2x: 에너지 20 미만이면 ⚡ 보상 큰 카드, 아니면 코인 큰 카드
            pool = [i for i, c in enumerate(cmiss0) if c and cv_(i) > 0] or [i for i, c in enumerate(cmiss0) if c]
            lk2_ = ORDER.get('locked') or []; pool = [i for i in pool if not (i < len(lk2_) and lk2_[i])] or pool  # 잠긴 카드는 집중 안 함
            def can_make(o):  # 코디 22:2x: 모자란 품목의 생산기가 판에 있고 막힘(BADG)·쿨다운이 아니어야 그 카드에 집중
                g_ = gen_for(o); now_ = time.time()
                if canon(o) in CHAINS[4]: return remain_cost([o], have_) < 256  # 판의 꽃을 합치기만 하면 되는 카드만
                if g_ == '람스터' and not any(re.search(r'람스터|랍스터', GNAME.get(k2, '')) for k2 in GENS): g_ = '산호초'  # 코디 03:1x: 랍스터 생산기 소진 → 산호초 탭 → 게+게 = 랍스터(생산기) 경로(게임 '아이템 획득 경로' 창 확인)
                return any(re.search({'추억': r'추억|억상자|역상자|리의', '과일': r'과일|채소|개소', '스낵': r'스낵|스택|스넥', '산호초': r'산호', '람스터': r'람스터|랍스터', '장난감': r'장난감'}.get(g_, '^$'), GNAME.get(k_, '')) and BADG.get(k_, 0) < now_ and COOL.get(k_, 0) < now_ for k_ in GENS)
            pool = [i for i in pool if all(can_make(o) for o in cmiss0[i])] or pool  # 틴케이스(추억상자 막힘) 카드만 붙잡고 생산 0 이던 것  # 코디 20:2x: 코인 보상 있는 카드 먼저, 별·이야기만 주는 카드는 후순위
            need_, cn0_ = BUILD.get('need') or 0, coin_now() or 0; co_ = ORDER.get('coins') or []
            if need_ and 0.9 * need_ <= cn0_ < need_:  # 코디 23:4x: 건설 직전(코인 90%+) — 차액을 채우는 코인 카드 재료에 먼저 집중, 다른 의뢰는 뒤로
                gap_ = need_ - cn0_; fill_ = [i for i in pool if i < len(co_) and co_[i] >= gap_] or [i for i in pool if i < len(co_) and co_[i] > 0]
                if fill_:
                    pool = fill_; cc = co_
                    if time.time() - getattr(main, 'bfill_at', 0) > 300: main.bfill_at = time.time(); log('build fill', cn0_, '/', need_, 'gap', gap_, 'cards', [(cmiss0[i], co_[i]) for i in fill_])
            pool = [i for i in pool if (i < len(co_) and (co_[i] or 0) > 5) or i in (ORDER.get('tool') or []) or any((ORDER.get('ens') or [])[i:i + 1])] or pool  # 코디 07:51: 코인 5 이하(공구 상자·에너지 보상 없음) 카드는 다른 카드가 있으면 집중 안 함 — 와플+도넛이 30분 납품 0 으로 밀리자 1코인 이야기 카드로 감
            try: fx_ = open(T + 'mc_focus.txt', encoding='utf-8').read().strip()  # 코디 03:1x: 카드 판독이 꼬일 때 손으로 집중 품목 지정(파일 지우면 해제)
            except Exception: fx_ = ''
            if fx_ and [i for i, c in enumerate(cmiss0) if fx_ in (ORDER.get('cards') or [[]] * 9)[i]]: pool = [i for i, c in enumerate(cmiss0) if c and fx_ in ORDER['cards'][i]] or pool
            def ecost_(i):  # 이 카드가 이미 갖춘 품목은 남겨 두고(다른 품목 재료로 안 셈) 남은 에너지 계산
                h_ = dict(have_)
                for o in (ORDER.get('cards') or [[]] * 9)[i]:
                    if o not in cmiss0[i]: h_[o] = h_.get(o, 0) - 1
                return remain_cost(cmiss0[i], {k_: max(0, v_) for k_, v_ in h_.items()})
            co2_ = ORDER.get('coins') or []; en2_ = ORDER.get('ens') or []
            fast_ = bool(BUILD.get('mat_short')) and (coin_now() or 0) >= (BUILD.get('need') or 1e9)  # 02:3x: 코인은 찼고 재료가 병목 → 코인보다 빨리 끝나는 카드 우선(새 카드가 자주 나와야 공구 상자 카드가 나옴)
            sc_ = lambda i: (10 + 3 * (en2_[i] if i < len(en2_) else 0)) / ecost_(i) if fast_ else 1 / ecost_(i) if any(o in CHAINS[-1] for o in (ORDER.get('cards') or [[]] * 9)[i]) else ((co2_[i] if i < len(co2_) else 0) + 3 * (en2_[i] if i < len(en2_) else 0)) / ecost_(i)  # 코인 + ⚡보상×3(에너지 1 ≈ 생산 1회) ÷ 필요 에너지
            best = sorted(pool, key=lambda i: (-sc_(i), len(cmiss0[i])))[:1]  # 코디 14:1x: 코인÷남은 에너지 최고 카드 집중(에너지가 병목) — 예: 오징어×3(Lv3) 180/12=15, 가지(Lv4) 29/8, 초콜릿(Lv9) 80/256
            cards_ = ORDER.get('cards') or []; key_ = lambda i: tuple(cards_[i]) if i < len(cards_) else ()
            fk_ = getattr(main, 'fc_key', None)
            dem_ = getattr(main, 'demote', {})
            fi_ = next((i for i in pool if key_(i) == fk_), None)
            if fi_ is not None and (getattr(main, 'fc_rem', (None, 0))[0] != fk_ or ecost_(fi_) <= main.fc_rem[1] - 4): main.fc_rem = (fk_, ecost_(fi_)); main.fc_prog = time.time()  # 코디 19:3x: 남은 에너지가 줄고 있으면 긴 카드(Lv9)도 계속 집중
            if fk_ and time.time() - max(getattr(main, 'fc_t', 0), getattr(main, 'lastq', 0), getattr(main, 'fc_prog', 0)) > 1800:  # 코디 10:5x: 한 카드 30분 넘게 납품 0 → 그 카드 1시간 뒤로, 남은 재료 적은 다른 카드로
                dem_[fk_] = time.time() + 3600; main.demote = dem_; main.fc_key = fk_ = None; log('focus card 30min no delivery -> demote')
                open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + 'MC 집중 카드 30분 납품 0 → 1시간 뒤로 미루고 다른 카드로\n')
            alt_ = [i for i in pool if dem_.get(key_(i), 0) < time.time()]
            if alt_ and len(alt_) < len(pool): pool = alt_; best = sorted(pool, key=lambda i: (-sc_(i), len(cmiss0[i])))[:1]
            tb_ = [i for i in (ORDER.get('tool') or []) if i in pool] if ORDER.get('spans') else []; tb_ = [i for i in tb_ if i < len(cmiss0) and all(gen_for(o) for o in cmiss0[i])] or tb_  # 12/25 17:5x 사용자 «공구상자 우선»: 모자란 품목의 생산기를 모르는 공구 카드(구아바)에 집중하면 에너지가 아무 생산기로 흩어짐 → 만들 수 있는 공구 카드(전투기+초콜릿 볼)로  # 04:47: 대기줄 공구 상자가 빠지면 카드가 156px 밀려 지금 화면·옛 자리로는 새우 튀김 카드를 놓치고 키위 3개로 감 → 카드 읽은 순간의 판정 사용
            if ORDER.get('spans') and 0 < (coin_now() or 0) < (BUILD.get('need') or 0):  # 코디 07:46: 코인이 병목이면 '(코인 + 공구 상자 100 + 에너지 보상×3) ÷ 남은 재료' 하나로 순위. 공구 상자 값은 재료가 모자랄 때만
                tv_ = set(tb_) if BUILD.get('mat_short') else set(); tb_ = []
                val_ = lambda i: ((co2_[i] if i < len(co2_) else 0) + 3 * (en2_[i] if i < len(en2_) else 0) + (100 if i in tv_ else 0)) / ecost_(i)
                sc_ = val_; best = sorted(pool, key=lambda i: -val_(i))[:1]
            if tb_:
                pool = tb_; best = sorted(pool, key=lambda i: ecost_(i))[:1]
                if time.time() - getattr(main, 'tblog_at', 0) > 600: main.tblog_at = time.time(); log('toolbox card first', [cards_[i] for i in tb_]); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f'MC 공구 상자 주문 최우선: {[cards_[i] for i in tb_]}\n')
            if fk_ and time.time() - getattr(main, 'fc_t', 0) < 600 and any(key_(i) == fk_ for i in pool): best = [i for i in pool if key_(i) == fk_]  # 코디 05:0x: 한 카드에 최소 10분 고정(대파↔나사 사탕 왕복 금지)
            elif fk_ and best and key_(best[0]) != fk_ and (cur_ := [i for i in pool if key_(i) == fk_]) and (sc_(best[0]) < 1.5 * max(sc_(i) for i in cur_) or time.time() - getattr(main, 'fc_bad', 0) < 60):  # 코디 22:0x: 막 합친 레몬 이름을 아직 안 읽은 순간 오렌지 점수가 떨어져 초콜릿으로 갈아탐(21:54) → 1.5배 넘게 좋고 1분 뒤에도 그럴 때만 바꿈
                if sc_(best[0]) < 1.5 * max(sc_(i) for i in cur_): main.fc_bad = 0
                best = sorted(cur_, key=lambda i: -sc_(i))[:1]
            elif fk_ and best and key_(best[0]) != fk_ and cur_ and not getattr(main, 'fc_bad', 0): main.fc_bad = time.time(); best = sorted(cur_, key=lambda i: -sc_(i))[:1]
            elif best and key_(best[0]) != fk_: main.fc_bad = 0; main.fc_key = key_(best[0]); main.fc_t = time.time()
            main.fscore = sc_(best[0]) if best else 0
            if time.time() - getattr(main, 'cardlog_at', 0) > 600:  # 코디 05:0x: 카드별 품목·모자란 것·코인 한 줄(10분마다)
                main.cardlog_at = time.time(); co_ = ORDER.get('coins') or []
                open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + 'MC 카드: ' + ' | '.join(f"{'+'.join(c) or '(판독 못함)'} 모자람[{','.join(cmiss0[i]) or ('없음' if c else '?')}] 코인{co_[i] if i < len(co_) else '?'}{' 잠김' if i < len(ORDER.get('locked') or []) and ORDER['locked'][i] else ''}{f' 점수{sc_(i):.1f}' if i in pool else ''}{' ★집중' if best and i == best[0] else ''}" for i, c in enumerate(cards_) if i < len(cmiss0)) + '\n')
            miss = [o for i in best for o in cmiss0[i]]  # 코디 01:2x: 모자란 게 가장 적은 카드에 집중(바나나+당근 카드 → 바나나만)  # 코디 01:3x: 그런 카드가 여럿(바나나·체리 각 1개)이면 모두 — 생산기를 번갈아(스낵만 돌던 것)
        if miss and ORDER['name'] != min(miss, key=olv):
            ORDER['name'] = min(miss, key=olv); log('focus ->', ORDER['name'], 'missing', miss, 'no delivery %d min' % ((time.time() - getattr(main, 'lastq', main.t_start)) / 60))
        best_items = next((set(c) for i_, c in enumerate(ORDER.get('cards') or []) if ORDER.get('name') in c and i_ < len(cmiss0) and ORDER['name'] in cmiss0[i_]), set())
        plan = []
        for n, lst in ([] if skip_merge else sorted(named.items(), key=lambda kv: prio(kv[0]))):
            cn_ = canon(n); nxt = next((ch[ch.index(cn_) + 1] for ch in CHAINS if cn_ in ch and ch.index(cn_) + 1 < len(ch)), None)
            if len(lst) < 2 or cn_ in MAXED: continue
            if (cn_ == ORDER['name'] or cn_ in (ORDER.get('all') or [])) and not (len(lst) >= 3 or nxt in miss or for_focus(cn_, miss, best_items)): continue  # 의뢰 품목 자체는 납품용으로 둠 — 코디 02:3x: 3개 이상이면 둘 합쳐도 1개 남고, 다음 단계가 모자란 의뢰(소다 2→체리)면 합침(교착)
            if not ORDER.get('all') and any(canon(n) in ch and ch.index(canon(n)) + 1 >= 5 for ch in CHAINS): continue  # 코디 21:4x: 카드 없을 땐 과일·채소 줄을 Lv5 까지만 쌓아 두기(다음 의뢰 대비)
            lst.sort(key=lambda kv: -sat(kv[1][2]))  # 색 진한(풀린) 쪽이 원본, 회색(잠김) 쪽이 대상
            lst = [kv for kv in lst if BADM.get(f'{kv[0]}|{cn_}', 0) < time.time()]  # 00:2x: 돌 위 칸(마른 나무)을 그루터기로 잘못 이름 붙여 재시작마다 같은 실패 → 6시간 제외(파일에 남김)
            if len(lst) < 2: continue
            pr_ = next(((a_, b_) for i_, a_ in enumerate(lst) for b_ in lst[i_ + 1:] if lock_(a_[0]) or lock_(b_[0]) or same(a_[1][2], b_[1][2]) > 0.88), None)  # 이름만 같고 그림이 다른 칸(나무판자 Lv1·Lv2)은 안 합침
            if not pr_: continue
            (ka, va), (kb, vb) = pr_
            if tried.get((ka, kb), 0) > time.time() or {ka, kb} & {k_ for q_ in plan for k_ in (q_[1], q_[3])}: continue
            if frozenset((ka, kb)) in SOLO: plan = [(n, ka, va, kb, vb)]; break
            plan.append((n, ka, va, kb, vb))
            if len(plan) >= 4: break
        def merged(n, ka, kb, vb, moved, bad=True):
            cn_ = canon(n)
            if moved:
                ci_ = next((i for i, ch in enumerate(CHAINS) if cn_ in ch), None)
                for k in (ka, kb): NAMES.pop(k, None); PROBED.pop(k, None)
                if ci_ is not None and CHAINS[ci_].index(cn_) + 1 < len(CHAINS[ci_]): PENDING[kb] = (ci_, CHAINS[ci_].index(cn_) + 2)
                if (mat_lv(n) or (0, 0))[1] == 4: BUILD['mat_chk'] = True; BUILD['at'] = 0  # 재료 Lv5 완성 → 건설 창에서 남은 개수 다시 읽기
                main.nmerge = getattr(main, 'nmerge', 0) + 1; bump('merges')
            elif bad: BADM[f'{kb}|{cn_}'] = time.time() + (300 if mat_lv(cn_) else 21600 if rocky(vb[2]) else 1800); json.dump(BADM, open(T + 'mc_badmerge.json', 'w', encoding='utf-8'), ensure_ascii=False)
            own_used(n); log('merge', n, ka, '->', kb, 'ok' if moved else 'no' if bad else 'no -> solo', 'total', getattr(main, 'nmerge', 0))
            if moved or bad: SOLO.discard(frozenset((ka, kb))); tried[(kb, ka)] = tried[(ka, kb)] = time.time() + (5 if moved else 1800)  # 18:0x: 잠긴 블루베리 둘은 5분마다 재시도·재탐지로 시간 낭비 → 30분
        if len(plan) >= 2:  # 12/16 08:34: 짝 하나마다 판을 다시 읽어 8초 → 겹치지 않는 짝 4개까지 이어서 끌고 한 번만 확인. 안 된 짝은 하나씩(아래 길)
            if os.path.exists(T + 'pk.win'): sh('input tap 300 1100'); time.sleep(0.3)
            sh(' ; '.join(f'input swipe {XS[a_[0]]} {YS[a_[1]]} {XS[b_[0]]} {YS[b_[1]]} 700 ; sleep 0.35' for _, a_, _, b_, _ in plan)); time.sleep(2.2); im2 = shot(fresh=True)
            if im2 is not None and on_board(im2) and not pk_touched(getattr(sh, 't', 0)):
                c2 = cells(im2)
                for n, ka, va, kb, vb in plan:
                    mv_ = not c2[ka][1] and same(vb[2], c2[kb][2]) < 0.9
                    if not mv_: SOLO.add(frozenset((ka, kb)))
                    merged(n, ka, kb, vb, mv_, bad=False)
            else:
                for _, ka, _, kb, _ in plan: NAMES.pop(ka, None); NAMES.pop(kb, None)
                log('merge batch: board hidden/peko -> recheck')
            done = True
        for n, ka, va, kb, vb in (plan if len(plan) == 1 else []):
            def ok_after(src, dst, vd):  # 17:58: 잠긴 블루베리 둘을 끌어 '원본 빔'만 보고 거짓 ok — 1.5초 더 기다려 원본 빔 + 대상 그림 바뀜 둘 다
                time.sleep(1.5); im2 = shot()
                if im2 is None: return False
                c2 = cells(im2)
                return not c2[src][1] and same(vd[2], c2[dst][2]) < 0.9
            drag(ka, kb); moved = ok_after(ka, kb, vb)
            if not moved and sat(vb[2]) > 0.8 * sat(va[2]):
                drag(kb, ka); moved = ok_after(kb, ka, va)
            if not moved and (im3_ := shot(None)) is not None and not on_board(im3_): log('merge interrupted (window/ad) -> retry later', n); done = True; break  # 12/16 11:15: 휴식 광고에 끊긴 합치기를 '안 됨' 으로 30분 막던 것
            merged(n, ka, kb, vb, moved)
            done = True; break
        if not done:  # 코디 20:0x: 같은 이름·같은 레벨 생산기 둘이면 합쳐 상위 생산기(20:04 과일 채소 바구니 Lv3+Lv3→Lv4 확인)
            gl = [k for k, v in bright if k in GENS]  # 코디 17:3x: 캐시에서 온 생산기는 레벨 '?' → 같은 이름 짝이면 정보 탭으로 레벨부터 읽음(짝마다 30분 1회)
            for a_ in range(len(gl)):
                for b_ in range(a_ + 1, len(gl)):
                    ka, kb = gl[a_], gl[b_]
                    if GNAME.get(ka) == GNAME.get(kb) and '?' in (GLV.get(ka, '?'), GLV.get(kb, '?')) and tried.get(('lv', ka, kb), 0) < time.time():
                        tried[('lv', ka, kb)] = time.time() + 1800; probe(ka); probe(kb); log('generator level read', GNAME.get(ka), ka, GLV.get(ka), kb, GLV.get(kb))
            gl = [k for k in gl if GLV.get(k, '?') != '?']
            for a in range(len(gl)):
                for b in range(a + 1, len(gl)):
                    ka, kb = gl[a], gl[b]
                    if GNAME.get(ka) == GNAME.get(kb) and GLV[ka] == GLV[kb] and GMBLK.get((GNAME.get(ka), GLV[ka]), 0) < time.time():
                        if tried.get((ka, kb), 0) > time.time(): continue
                        probe(ka); probe(kb)  # 20:05 옛 탐지 기록(칸 이동 후)으로 헛합치기 — 합치기 직전 두 칸 다시 확인
                        if not (ka in GENS and kb in GENS and GNAME.get(ka) == GNAME.get(kb) and GLV.get(ka) == GLV.get(kb)): tried[(ka, kb)] = time.time() + 1800; done = True; break
                        drag(ka, kb); time.sleep(1.5); im2 = shot(); ok = im2 is not None and not cells(im2)[ka][1]
                        if not ok:  # 20:48 잠긴(회색) Lv7 바구니 (4,2)는 끌리지 않음 → 반대로 풀린 쪽을 잠긴 쪽에
                            ka, kb = kb, ka; drag(ka, kb); time.sleep(1.5); im2 = shot(); ok = im2 is not None and not cells(im2)[ka][1]
                        (GMBLK.__setitem__((GNAME.get(ka), GLV[ka]), time.time() + 10800), json.dump([[k_[0], k_[1], v_] for k_, v_ in GMBLK.items()], open(T + 'mc_gmblk.json', 'w', encoding='utf-8'), ensure_ascii=False)) if not ok else None; tried[(ka, kb)] = time.time() + (5 if ok else 1800); log('merge generators', GNAME.get(ka), 'Lv', GLV[ka], ka, '->', kb, 'ok' if ok else 'no')
                        if ok:
                            lv0 = GLV.get(kb); GENS.discard(ka); PROBED.pop(ka, None); time.sleep(2.5); probe(kb)  # 20:43 합친 직후엔 정보줄이 옛 레벨(Lv.6)을 보여 거짓 '안 합쳐짐' → 2.5초 뒤 확인  # 20:37 합쳐지지 않고 자리만 옮긴 걸 ok 로 셌음 → 대상 레벨이 올랐는지 재확인
                            if GLV.get(kb) == lv0: GMBLK[(GNAME.get(kb), lv0)] = time.time() + 3600; log('generator merge not real (moved only) -> block 1h', GNAME.get(kb), lv0)
                            else: open(T + 'mc_quests.log', 'a').write(time.strftime('%m/%d %H:%M ') + f'생산기 합치기 {GNAME.get(kb)} Lv{lv0}→{GLV.get(kb)} (자동)\n')
                        done = True; break
                if done: break
        if done: stall = 0; main.psince = 0; main.nomerge = 0; main.msince = getattr(main, 'msince', 0) + 1; continue
        main.nomerge = getattr(main, 'nomerge', 0) + (0 if skip_merge else 1)  # 합칠 짝을 못 찾은 루프 수
        free = sum(1 for k, v in cs.items() if v[0] == 'open' and not v[1])
        main.free_last = free
        main.full_since = (getattr(main, 'full_since', 0) or (lambda v_: v_ if time.time() - v_ < 3600 else time.time())(float(open(T + 'mc_full_since').read()) if os.path.exists(T + 'mc_full_since') else time.time())) if free < 6 else 0; open(T + 'mc_full_since', 'w').write(str(main.full_since))  # 코디 12/21 21:1x 승인: 빈칸 ≤2 지속 시간 → 21:3x 코디: 빈칸 6+ 유지(6 미만 10분이면 완화)
        unk = [k for k, v in bright if PROBED.get(k, 0) < time.time()]
        if unk and not GENS & {k for k, v in bright}: probe(unk[0]); continue
        gens = [k for k, v in bright if gen_badge(v[2], k)]
        priceguard._cache.clear(); en = en_ocr(im)
        if not en: priceguard._cache.clear(); im_e = shot(fresh=True); en = en_ocr(im_e) if im_e is not None else []  # 코디 17:2x: 스트림 프레임에서 에너지 빈 값(17:12~) → 원본 screencap 으로 한 번 더
        if en: main.en_t = time.time(); main.en_miss = 0
        else: main.en_miss = getattr(main, 'en_miss', 0) + 1
        if en: main.en_last = int(en[0]); open(T + 'mc_energy.txt', 'w').write(f'{en[0]} {time.strftime("%H:%M")}')  # 코디 08:5x: 재시작 직후 양보 중엔 못 읽어 '?' → 파일에 남겨 상태에 씀
        clear = time.time() - getattr(main, 't_start', time.time()) > 600 and (last10('merges') + last10('produce') < 10 or ((getattr(main, 'en_last', 0) or 0) >= 15 and last10('produce') < 3 and free < 6))  # 코디 14:4x: 에너지 ≥15 인데 10분 생산 <3 이고 빈칸 <6 이면 판 정리  # 코디 22:3x: 합치기·생산 10분 0 → 코디 02:1x: 10분 합 10 미만이면 판 비우기 모드
        if clear and not getattr(main, 'clear_logged', False): log('stall 10min -> board clear mode'); main.clear_logged = True
        if not clear: main.clear_logged = False
        if time.time() - getattr(main, 'dbg_at', 0) > 30: main.dbg_at = time.time(); log('dbg free', free, 'gens', gens, {k: GNAME.get(k) for k in gens}, 'en', en[:1], 'miss', miss, 'cool', {k: int(v - time.time()) for k, v in COOL.items() if v > time.time()}, 'badg', [k for k, v in BADG.items() if v > time.time()], 'skip', skip_merge)  # 코디 23:5x: 스낵 생산 0 원인 추적
        if (free <= 4 or (BUILD.get('mat_short') and free < 6) or clear or (BUILD.get('short') and (not ORDER.get('all') or time.time() - getattr(main, 'cs_at', 0) > (20 if 0 < (BUILD.get('need') or 0) - coin_now() <= 30 else 180)))) and (setattr(main, 'cs_at', time.time()) or coin_sell(named, space=free <= 4 or clear)): continue  # 코디 16:4x: 건설 코인 모자라면 3분마다 의뢰 밖 잉여 1개 무료 판매  # 21:5x: 카드 없고 건설 코인 모자라면 판매로 코인 채우기  # 21:3x: ≤2 → ≤3
        if lob_sell(gens, free): continue
        if gens and free <= 4 and recycle(named): continue  # 코디 14:2x: 빈칸 4 이하면(에너지 무관) 의뢰 체인 밖 Lv1 짝 없는 아이템 무료 재활용으로 칸 확보  # 재활용 뒤 다음 루프에서 바로 생산
        if gens and free > 0 and free <= 4 and getattr(main, 'nomerge', 0) < 2: stall += 1; time.sleep(1); continue  # 코디 07:5x: 빈칸 ≤4 면 생산 멈추고 합치기만(짝 못 찾은 루프 2번이면 생산 허용 — 교착 방지)
        en_now = int(en[0]) if en else getattr(main, 'en_last', None)
        if not en and en_now is not None and getattr(main, 'en_miss', 0) >= 3 and en_now < 100:  # 코디 20:1x: 판독 3회 연속 실패 → 마지막 값 + 경과 시간/100초(회복 실측 1/100초)로 추정
            en_now = min(100, en_now + int((time.time() - getattr(main, 'en_t', time.time())) / 100))  # 17:2x: 'en0' 은 아무도 안 쓰는 이름이라 늘 None → 에너지 18 에서도 생산(회복분 즉시 소모)  # 코디 16:5x: 에너지 판독 실패(None)여도 마지막 값으로 20 미만 판정
        if en_now is not None and en_now < 20 and gem_energy(): continue  # 코디 06:0x: 1개 남은 카드(near1)가 있어도 에너지 20 미만이면 보석 충전 먼저
        near1 = bool(ORDER.get('cards')) and any(len([o for o in c if o in miss]) == 1 for c in ORDER.get('cards') or []) and len(miss) >= 1  # 코디 21:5x: 1개만 모자란 카드가 있으면 에너지 20 미만이어도 그 품목 생산에 집중
        if near1 and en_now is not None and 0 < en_now < 20: miss = [min((o for c in ORDER['cards'] for o in c if o in miss and len([x for x in c if x in miss]) == 1), key=lambda o: (gen_for(o) in ('추억', None), olv(o)))]  # 이야기(추억) 품목은 뒤로
        if en_now is not None and en_now <= 2 and near1 and sa_turn(): continue  # 코디 10:0x: 에너지 0~2 면 near1 이어도 생산 불가 → SA 턴
        matg_ = bool(BUILD.get('mat_short')) and (free >= 4 or coin_now() >= (BUILD.get('need') or 1e9))  # 코디 19:5x: 공구 상자는 에너지를 안 쓰므로 코인을 기다리는 동안 미리 만듦(빈칸 4 이상)  # 코디 15:3x: 건설 재료 생산(공구 상자)은 에너지 안 씀 → 에너지 낮아도
        th_ = 5 if (getattr(main, 'fscore', 0) >= 10 or os.path.exists(T + 'sa.off') or time.time() < getattr(main, 'sa_next', 0)) else 20  # 코디 15:0x: SA 턴 불가(sa.off·쿨다운)면 완충 둘 이유 없음  # 코디 14:5x 결정: 집중 카드 점수 ≥10 이면 완충 20→5(바로 생산, SA 턴은 5 미만에서)
        if en_now is not None and en_now < th_ and not near1:
            if time.time() - getattr(main, 'enlog_at', 0) > 300: main.enlog_at = time.time(); open(T + 'mc_energy_regen.log', 'a').write(time.strftime('%m/%d %H:%M ') + f'{en_now}\n')  # 회복 속도 계측(5분마다)
            if gem_energy(): continue  # 코디 23:5x: 회복 대기면 무료 보석 10 → 에너지 100 먼저
            if sa_turn(): continue  # 코디 09:3x: MC 가 에너지 <20 으로 쉬는 구간 = SA 턴(복귀 기준 MC 40)
            if disney_turn(): continue
            if not done: time.sleep(8)  # 생산 0 구간 — 합치기·납품·판매·건설만, 탭 낭비 줄이게 루프 느리게
        if free <= 2 and not (BUILD.get('mat_short') and free > 0 and any('공구' in (GNAME.get(k_) or '') for k_ in gens)):  # 코디 21:3x: 빈칸 2 이하면 생산 금지(스스로 판을 막음) — 합치기·판매만
            if time.time() - getattr(main, 'full_at', 0) > 120: main.full_at = time.time(); log('free', free, '<=2 -> no production')
            stall += 1; time.sleep(1); continue
        if gens and free > 0 and en_now is not None and (en_now >= th_ or (near1 and en_now > 0) or matg_):  # 코디 14:4x: 에너지 20 아래면 생산 멈추고 합치기·납품만(무료 회복·섬 보상 기다림)
            want = [w_ for w_ in (gen_for(o) for o in (miss or ORDER.get('all', []))) if w_] or [w_ for w_ in (gen_for(o) for o in ORDER.get('all', [])) if w_] or [None]  # 코디 14:3x: 모자란 품목이 이야기 카드(생성기 없음)뿐이면 의뢰 전체 계열로 — 스낵만 돌던 것  # 코디 23:0x: 모자란 품목 계열 생산기만(대파가 판에 있으면 과일채소 생산 멈추고 스낵만)  # 코디 20:0x: 의뢰 계열별 생산기 번갈아, 한 계열이면 그 생산기만
            main.rr = getattr(main, 'rr', 0) + 1; w = want[main.rr % len(want)]
            gcat = lambda k: '장난감' if '장난감' in (GNAME.get(k) or '') else '추억' if re.search(r'추억|억상자|역상자|리의', GNAME.get(k, '')) else '과일' if re.search(r'과일|채소|개소', GNAME.get(k, '')) else '스낵' if re.search(r'스낵|스택|스넥', GNAME.get(k, '')) else GNAME.get(k, '?')  # 코디 23:2x: 새 생산기 '해초'가 스낵으로 잡혀 스낵 몫 탭을 가져감
            gs = [k for k in gens if COOL.get(k, 0) < time.time()] or gens
            allw = {gen_for(o) for o in ORDER.get('all') or []} - {None}
            if BUILD.get('mat_short') and free >= 2 and not any(re.search(r'공구', GNAME.get(k_, '')) for k_ in set(gens) | {k_ for k_, v_ in BADG.items() if v_ > time.time() and k_ in GENS}) and time.time() - getattr(main, 'tbox_at', 0) > 120 and queue_tile(im):  # 코디 22:3x: 대기줄이 비면 그 자리에 크리스마스 이벤트 아이콘이 당겨져 와 이벤트 창을 열고 40초씩 멈춤 → 노란 칸일 때만  # 코디 15:3x: 공구 상자(12개) 다 쓰면 사라짐 → 왼쪽 위 주황 공구함(+N 보관, 무료)을 눌러 판에 새 상자
                main.tbox_at = time.time(); main.tbox_n = getattr(main, 'tbox_n', 0) + 1; sh('input tap 270 430'); time.sleep(2.5); [PROBED.pop(k_, None) for k_ in list(PROBED) if k_ not in GENS]; log('toolbox: take new box from HUD stock'); open(T + 'mc_quests.log', 'a').write(time.strftime('%m/%d %H:%M ') + '공구함에서 공구 상자 꺼냄(무료)\n'); continue
            if matg_ and en_now < th_:  # 에너지 부족 구간엔 공구 상자만 — 없으면 다른 생산기로 새지 않고 쉼
                gs = [k for k in gs if re.search(r'공구', GNAME.get(k, ''))]
                if not gs: stall += 1; time.sleep(1); continue
            if en_now >= 80: main.hi_en = True  # 코디 18:2x: 에너지 ≥80 이면 ≤40 까지 코인 카드 생산기 우선(상한 100 에서 회복분 버림 방지)
            elif en_now <= 40: main.hi_en = False
            if getattr(main, 'hi_en', False):
                hp_ = [k for k in gs if w and gcat(k) == w] or [k for k in gs if gcat(k) in want] or (([k for k in gs if gcat(k) in allw] or [k for k in gs if gcat(k) in ('과일', '스낵', '산호초')] or [k for k in gs if not re.search(r'공구|추억|억상자|역상자', GNAME.get(k, ''))]) if en_now >= 97 or want == [None] else [])
                if hp_ and time.time() - getattr(main, 'hi_log', 0) > 300: main.hi_log = time.time(); log('energy high', en_now, '-> card gens', [(k, GNAME.get(k)) for k in hp_[:2]])
            else: hp_ = []
            tb1_ = [k for k in gs if '공구' in (GNAME.get(k) or '')] if BUILD.get('mat_short') and free >= 2 else []  # 02:3x: 에너지가 높으면 주문 생산만 하고 공구 상자를 안 열던 것 → 판에 있으면 에너지와 상관없이 먼저
            pick = tb1_ or hp_ or ([k for k in gs if re.search(r'공구', GNAME.get(k, ''))] if matg_ and not (en_now >= th_ and main.rr % 2) else []) or [k for k in gs if w and gcat(k) == w] or [k for k in gs if gcat(k) in want] or ([k for k in gs if gcat(k) in ('과일', '스낵')] or gs if want == [None] else [])  # 모자란 품목 생성기가 쉬면 다른 의뢰 품목 계열(옥수수·라임 → 과일채소)  # 코디 16:3x: 의뢰 계열 생성기가 쿨다운이면 다른 계열(스낵)로 새지 않고 생산 쉼  # 코디 17:5x: 에너지 있으면 공구 상자↔카드 생산기 번갈아(19:0x: 이 주석이 줄 가운데 들어가 뒤 코드가 주석 처리됐던 것 복구)
            if time.time() - getattr(main, 'tbl_at', 0) > 600:  # 코디 21:5x: 의뢰 품목별 표(판에 있음·생산기 계열·판의 생산기·쿨다운) 10분마다
                main.tbl_at = time.time(); log('order table', [(o, 'on board' if o not in miss else 'MISSING', gen_for(o), [k for k in gens if gcat(k) == gen_for(o)], [k for k in gens if gcat(k) == gen_for(o) and COOL.get(k, 0) > time.time()]) for o in ORDER.get('all') or []])
            if time.time() - getattr(main, 'asg_at', 0) > 60: main.asg_at = time.time(); log('dbg assign miss', miss, 'want', want, 'w', w, '->', [(k, GNAME.get(k)) for k in pick[:2]], 'cool', [k for k in gens if COOL.get(k, 0) > time.time()])
            absent = [w_ for w_ in want if w_ and not any(gcat(k) == w_ for k in gens)]  # 코디 02:4x: 랍스터 생산기가 소진돼 판에서 사라짐 → 초밥 카드만 붙잡고 14분 생산 0
            if not pick and '람스터' in absent:  # 랍스터 생산기가 없으면 바로 산호초로 게를 만들어 게+게 = 랍스터 생산기
                pick = [k for k in gs if gcat(k) == '산호초']
                if pick and time.time() - getattr(main, 'lob_at', 0) > 600:
                    main.lob_at = time.time(); log('lobster gen absent -> coral for crab->lobster', pick[:2]); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + 'MC 랍스터 생산기 없음 → 산호초 생산(게+게 = 랍스터 생산기 경로)\n')
            if not pick and absent and len(absent) == len([w_ for w_ in want if w_]):
                main.absent_since = getattr(main, 'absent_since', 0) or time.time()
                if time.time() - main.absent_since > 180:  # 3분 넘게 원하는 생산기가 판에 없으면 다른 의뢰 계열 → 과일·스낵 → 아무 생산기로
                    pick = [k for k in gs if gcat(k) in {gen_for(o) for o in ORDER.get('all') or []} - set(absent)] or [k for k in gs if gcat(k) in ('과일', '스낵')] or [k for k in gs if gcat(k) != '추억'] or gs
                    if time.time() - getattr(main, 'abs_at', 0) > 300:
                        main.abs_at = time.time(); log('wanted gen absent', absent, '-> produce other', [(k, GNAME.get(k)) for k in pick[:2]])
                        open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M ') + f'MC 필요한 생산기 {absent} 가 판에 없음(소진·창고) → 다른 생산기로 생산 {[GNAME.get(k) for k in pick[:2]]}\n')
            else: main.absent_since = 0
            if not pick and en_now >= 97:  # 코디 22:5x: 에너지 90 이상(상한 100 직전)이면 회복분 버리지 않게 대기 없이 생산 — 의뢰 계열 → 그 밖(스낵·산호초 등 판매가 높은 쪽)
                pick = [k for k in gs if gcat(k) in {gen_for(o) for o in ORDER.get('all') or []}] or [k for k in gs if gcat(k) != '추억'] or gs
                if pick and time.time() - getattr(main, 'cap_at', 0) > 300: main.cap_at = time.time(); log('energy near cap', en_now, '-> produce anyway', [(k, GNAME.get(k)) for k in pick[:2]])
            if not pick: stall += 1; time.sleep(1); continue
            g = pick[0]; e0 = int(en[0]) if en else None
            for n in range(2):  # 첫 탭은 선택만 될 수 있음 — 같은 칸을 한 번 더
                sh(f'input tap {XS[g[0]]} {YS[g[1]]}'); time.sleep(1.8)
                im_p = shot(fresh=True); priceguard._cache.clear(); e1 = en_ocr(im_p) if im_p is not None else []  # 탭 이후 새 프레임으로(낡은 프레임이면 '에너지 안 줆' 오판)
                f1 = sum(1 for k_, v_ in cells(im_p).items() if v_[0] == 'open' and not v_[1]) if im_p is not None else free
                ok = bool(f1 < free) if re.search(r'공구', GNAME.get(g, '')) else bool(int(e1[0]) < e0) if (e0 is not None and e1) else bool(f1 < free)  # 코디 14:5x: 공구 상자는 에너지 안 씀(빈칸 감소로 성공)  # 코디 22:3x: 에너지를 두 번 다 읽었으면 에너지 감소만 성공(회색 산호초 탭을 빈칸 변화로 '성공' 오판)  # 코디 15:4x: 에너지 못 읽을 때(None) 무조건 ok 로 세던 거짓 집계 — 에너지 감소 또는 빈칸 감소만 ok
                if ok: break
            if not ok:  # 코디 23:2x: 정보줄 오른쪽 위 'N개 남음' / 충전 시간 — 0개·시간이면 그때까지 그 생산기 쉼(광고·젬 즉시 충전 금지)
                priceguard._cache.clear(); rt = ocr(shot(), 2600, 1665, 300, 40) or ''
                mm = re.search(r'(?:(\d+)\s*시간)?\s*(?:(\d+)\s*분)?\s*(?:(\d+)\s*초)?', rt); hm = re.search(r'(\d+):(\d+)(?::(\d+))?', rt)
                sec = (int(hm.group(1)) * 60 + int(hm.group(2)) if not hm.group(3) else int(hm.group(1)) * 3600 + int(hm.group(2)) * 60 + int(hm.group(3))) if hm else sum(int(v or 0) * f for v, f in zip(mm.groups(), (3600, 60, 1))) if mm else 0
                if sec or re.search(r'(^|\D)0\s*개', rt): COOL[g] = time.time() + (sec or 600); log('gen cooldown', g, GNAME.get(g), repr(rt), sec)
            if e1: main.en_last = int(e1[0])  # 18:2x: 탭 뒤 판독값도 마지막 값에 반영
            elif ok and getattr(main, 'en_last', None): main.en_last -= 1  # 못 읽었으면 1 줄었다고 봄(20 에서 연속 생산 방지)
            if not ok and pk_touched(getattr(sh, 't', 0)): log('produce during peko turn -> ignore', g); continue
            if ok: GENOK.add(g)
            FAIL[g] = 0 if ok else FAIL.get(g, 0) + (0 if ((e0 is None or e0 < 2) and not re.search(r'공구', GNAME.get(g, ''))) or free <= 1 else 1)  # 코디 15:5x: 빈칸 ≤1·에너지 판독 실패도 생산기 탓 아님  # 코디 15:4x: 에너지 0~1 에서 헛탭은 생산기 탓 아님(스낵·과일·산호초가 1시간 제외돼 '판에 없음'으로 보이던 것)
            if FAIL.get(g, 0) >= 3 and re.search(r'스낵|과일|채소|산호', GNAME.get(g, '')) and SOFTX.get(g, (0, 0))[0] < 4:  # 12/16 12:50: 다 쓰고 다시 차는 중인 스낵 바구니를 생산기에서 빼 5분 생산 0 → 빼지 않고 60초씩 쉼
                im_x = shot(None); rx_ = ocr(im_x, 2600, 1665, 300, 40) if im_x is not None else ''; SOFTX[g] = (SOFTX.get(g, (0, 0))[0] + 1, time.time()); FAIL[g] = 0; COOL[g] = time.time() + 60; log('gen rest 60s', g, GNAME.get(g), repr(rx_))
            elif FAIL.get(g, 0) >= 3: GENS.discard(g); bt_ = excl_s(g); PROBED[g] = time.time() + bt_; BADG[g] = time.time() + bt_; FAIL[g] = 0; log('generator excluded', g, GNAME.get(g), bt_, 's')  # 18:4x: 한 번 실패로 Lv3 바구니가 1시간 빠져 에너지 100 방치 → 3회 연속일 때만  # 17:1x: 풀숲 칸 Lv7 바구니(4,2)는 탭해도 생산 안 됨 — 1시간 제외
            elif not ok and free > 1 and (e0 or 0) >= 2 and not sec: log('no change once -> reprobe', g); probe(g)  # 00:2x: 다 쓴 랍스터 칸에 상자가 들어왔는데 3번 헛누름 → 1번에 칸을 다시 읽음
            extra = 0
            if ok and e0 and e1 and free >= 8 and e0 > 10 and time.time() > getattr(main, 'noburst', 0) and re.search(r'스낵|과일|채소|산호|스터', GNAME.get(g, '')) and on_board(im_p) and not pk_touched(getattr(sh, 't', 0)):  # 12/16 08:34: 첫 탭이 먹힌 것을 본 뒤 4번까지 이어서 누르고 한 번만 판 읽기(빈칸 5 는 남김)
                nb_ = min(4, f1 - 5, (int(e1[0]) - 6) // max(1, min(2, e0 - int(e1[0]))))
                if nb_ > 0:
                    multi_tap(g, nb_); time.sleep(1.6); im_p = shot(fresh=True); priceguard._cache.clear(); e2 = en_ocr(im_p) if im_p is not None else []
                    f2 = sum(1 for k_, v_ in cells(im_p).items() if v_[0] == 'open' and not v_[1]) if im_p is not None and on_board(im_p) else f1
                    extra = max(0, min(nb_, f1 - f2)); e1 = e2 or e1
                    if e2: main.en_last = int(e2[0])
                    if extra < nb_ - 1: main.noburst = time.time() + 60
                    log('burst', g, 'taps', nb_, 'made', extra, 'free', f1, '->', f2, 'energy', e1[:1])
            if ok: SOFTX.pop(g, None)
            if ok: main.prod_t = time.time(); main.last_g = g if re.search(r'스낵|과일|채소|산호|스터', GNAME.get(g, '')) else getattr(main, 'last_g', None)
            main.psince = getattr(main, 'psince', 0) + (1 if ok else 0)
            if ok: main.msince = 0
            main.nprod = getattr(main, 'nprod', 0) + ((1 + extra) if ok else 0)
            if ok: gn = GNAME.get(g, '?').replace(' ', ''); PCOUNT[gn] = PCOUNT.get(gn, 0) + 1 + extra; bump('produce', 1 + extra, gn)
            if '공구' in (GNAME.get(g) or ''): main.mtaps = getattr(main, 'mtaps', []) + [time.time()]
            log('produce', g, 'ok' if ok else 'no-energy-change', 'free', free, 'energy', e0, '->', e1[:1]); stall = 0; continue
        stall += 1
        if en and int(en[0]) < 10 and stall >= 2 and not os.path.exists(T + 'hwbot.hold'):  # 코디 13:5x: 헌터W 중지(hwbot.hold) 중엔 양보 안 함(MC 60분 공회전 방지)  # 코디 08:5x: 0 → 10 미만  # 코디 19:2x: 에너지 0·합칠 짝 없음 → 헌터W 라운드 당겨 요청하고 에너지 ≥30(약 2분/1) 찰 때까지 화면 양보
            open(T + 'hw.roundnow', 'w').write('mc'); open(T + 'mc.yield', 'w').write(str(time.time() + 30 * 120))
            log('energy 0 -> yield screen to hunterW for 60min'); stall = 0; continue
        log('idle', 'free', free, 'gens', len(gens), 'energy', en[:1], 'est', locals().get('en_now'), 'near1', locals().get('near1'), 'stall', stall)  # 코디 23:1x: 판독 빈 값이어도 실제 판단에 쓴 추정 에너지 기록
        time.sleep(30 if stall > 3 else 8)


if __name__ == '__main__':
    import botlock; botlock.take('mcbot'); botlock._state['busy'] = ad_front; main(int(sys.argv[1]))
