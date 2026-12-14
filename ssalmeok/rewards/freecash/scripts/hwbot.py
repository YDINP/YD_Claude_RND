# 헌터W 리버스(com.lmdl4399kr.google) — 코디 12/11 14:3x 우와 대신. 자동 퀘스트형 MMO 간단 루프:
# 왼쪽 메인 퀘스트 줄을 20초마다 탭(자동 이동·사냥), 허용 글자 노란 버튼만 탭, 가격 글자 근처 금지, 10분마다 'hw Lv N'(t1/hw_state.txt).
import subprocess, time, sys, os, re
import cv2, numpy as np
import priceguard, payguard, hw_precheck

ADB = 'adb'
PKG = 'com.lmdl4399kr.google'
ACT = PKG + '/com.sy4399.yf5lib.MainActivity'
T = 'D:/Temp/freecash-work/t1/'
X0, W = 737, 1470
QUEST = (877, 1140)
OK = re.compile(r'Confirm|CONFIRM|수락|일괄 상승|도전하기|진급|일괄주기|체험하기|재로그인|확인|받기|수령|장착|획득|시작|계속|입장|완료|닫기|스킵|건너뛰기|다음')

def shot():
    try: b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True, timeout=30).stdout  # 코디 16:0x: adb 가 멈추면 봇 전체가 멈춤 → 30초 제한
    except subprocess.TimeoutExpired: return None
    return cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None

def log(*a):
    print(time.strftime('%H:%M:%S'), *a, flush=True)
    k = str(a[0]) if a else ''  # 코디 01:25: 같은 동작 5회 연속이면 BACK 키 + decision ⚠ (예: 가방 창에서 'banner -> X' 19회)
    if k in ('snapshot', 'hw Lv', 'quest', 'power round', 'power round start', 'power round -> quest mode', 'story -> next', 'quest (sub/daily row)', 'sub rows are minigame -> skip'): return
    log.rep = (k, getattr(log, 'rep', ('', 0))[1] + 1) if getattr(log, 'rep', ('', 0))[0] == k else (k, 1)
    if log.rep[1] == 5:
        if time.time() < getattr(main, 'noback', 0): log.rep = ('', 0); return  # 종료 확인창 뒤 3분은 BACK 금지
        subprocess.run([ADB, 'shell', 'input keyevent 4']); print(time.strftime('%H:%M:%S'), 'same action 5x -> BACK', k, flush=True)
        open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M') + f' ⚠ 헌터W 같은 동작 5회 연속({k}) → BACK' + chr(10)); log.rep = ('', 0)

def level(img):  # 아바타 아래 흰 레벨 숫자: 흰 글자만 뽑아 6배 확대·3번 이어 붙여 OCR(한 글자는 못 읽음)
    d = img[192:216, 776:826]; got = []  # 코디 18:4x: 세 자리(103)의 '1'이 786 앞(781~)이라 잘려 '03'·'02'로 읽힘 → 776부터
    for t in (190, 215):
        th = np.where(d.min(axis=2) > t, 0, 255).astype(np.uint8); th = cv2.resize(th, None, fx=6, fy=6, interpolation=cv2.INTER_CUBIC)
        h, w = th.shape; can = np.full((h + 200, w * 3 + 320), 255, np.uint8)
        for k in range(3): can[100:100 + h, 100 + k * (w + 60):100 + k * (w + 60) + w] = th
        c = cv2.cvtColor(can, cv2.COLOR_GRAY2BGR); H2, W2 = c.shape[:2]; priceguard._cache.clear()
        got += re.findall(r'\d+', priceguard.price_near(W2 // 2, H2 // 2, W2 // 2, H2 // 2, img=c, log=lambda *a: None, pat=re.compile(r'.+')) or '')
    got = [x[:3] for x in got if 0 < int(x[:3]) < 400]
    return max(set(got), key=got.count) if got else None

HAND = cv2.imread(T + 'hw_hand.png')  # 튜토리얼 흰 장갑 손(80x100), 손끝 대상은 왼쪽 위 (-24,-55), 15:3x 펫 도전 화면에서 다시 뜸

def hand(img):
    if HAND is None: return None
    r = cv2.matchTemplate(img[:, X0:X0 + W], HAND, cv2.TM_CCOEFF_NORMED); _, v, _, p = cv2.minMaxLoc(r)
    return (X0 + p[0] - 24, max(5, p[1] - 55)) if v > 0.75 else None

def yellow_button(img):
    hsv = cv2.cvtColor(img[:, X0:X0 + W], cv2.COLOR_BGR2HSV)
    m = cv2.inRange(hsv, (12, 110, 150), (35, 255, 255))  # 17:2x 소환 '확인'(연한 금색)을 못 찾음 → 명도 하한 170→150, 면적 8000→5000
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    for c in sorted(cs, key=cv2.contourArea, reverse=True)[:3]:
        x, y, w, h = cv2.boundingRect(c)
        if cv2.contourArea(c) < 5000 or not (1.8 < w / max(h, 1) < 7): continue
        cx, cy = X0 + x + w // 2, y + h // 2
        t = priceguard.price_near(cx, cy, w // 2, h // 2, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''
        if OK.search(t) and not priceguard.PRICE.search(t): return cx, cy, t.strip()[:12]
    return None

def gate_try():  # 코디 22:2x: 관문 도전 결과 기록 — 3초마다 화면: 회색=사망, 보스 'X줄' OCR, 끝나면 관문 번호로 클리어 판정 → decision.log 한 줄
    ocr = lambda im, x, y, rx, ry: priceguard.price_near(x, y, rx, ry, img=im, log=lambda *a: None, pat=re.compile(r'.+')) or ''
    def gate_no():  # 코디 19:1x: '?' 판독 실패 — OCR 캐시(축소 키) 때문에 이전 화면 값이 나오거나 전환 중 화면 → 캐시 비우고 3번까지, 그래도 없으면 hw_status 의 gate
        for _ in range(3):
            priceguard._cache.clear(); im = shot()
            g = re.search(r'(\d+)\s*관', ocr(im, 897, 120, 190, 36)) if im is not None else None
            if g: return g.group(1)
            time.sleep(3)
        if im is not None: cv2.imwrite(T + 'hw_gate_q.jpg', cv2.resize(im[:, X0:X0 + W], (W // 2, 920)))
        try: return re.search(r'gate=(\d+)', open(T + 'hw_status.txt', encoding='utf-8').read()).group(1) + '*'
        except Exception: return '?'
    a = gate_no()
    subprocess.run([ADB, 'shell', 'input tap 1793 1776'], timeout=30)
    t0 = time.time(); bars = []; dead = None; tleft = ''
    while time.time() - t0 < 130:
        time.sleep(3); im = shot()
        if im is None: continue
        sat = cv2.cvtColor(im[300:1500, 900:2050], cv2.COLOR_BGR2HSV)[:, :, 1].mean()
        if sat < 25 and dead is None: dead = int(time.time() - t0)
        priceguard._cache.clear()
        mb = re.search(r'[Xx×]\s*(\d{1,3})', ocr(im, 1672, 382, 45, 20))  # 보스 이름 줄 오른쪽 'X84'
        if mb: bars.append((int(time.time() - t0), int(mb.group(1))))
        if time.time() - t0 > 20 and re.search(r'관문', ocr(im, 897, 120, 170, 30)) and not mb: break  # 관문 방치 화면으로 돌아옴
    time.sleep(8); b = gate_no()
    na, nb = a.rstrip('*'), b.rstrip('*')
    res = '클리어' if na.isdigit() and nb.isdigit() and int(nb) > int(na) else ('사망' if dead is not None and dead < 88 else '시간초과')  # 관문 제한 시간 약 1분34초 — 88초 이후 회색은 시간 종료 화면
    last = bars[-1] if bars else None
    line = f'관문 도전 {a}→{b} {res}' + (f' (회색 {dead}초)' if dead is not None else '') + (f' 보스 남은 x{last[1]}({last[0]}초)' if last else '') + (f' 남은시간 {tleft}' if tleft else '')
    open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%m/%d %H:%M ') + line + chr(10)); log(line)
    if res == '클리어':
        try: os.remove(T + 'hw_gate_fail.txt')
        except OSError: pass
    else: open(T + 'hw_gate_fail.txt', 'w').write(cur_lv())  # 코디 19:1x: 실패하면 레벨이 오른 뒤에만 재도전


def cur_lv():
    try: return re.search(r'lv=(\d+)', open(T + 'hw_status.txt', encoding='utf-8').read()).group(1)
    except Exception: return '0'


def gate_due():
    try: return int(cur_lv()) > int(open(T + 'hw_gate_fail.txt').read().strip() or 0)
    except Exception: return True

def gift_close():  # 코디 03:2x: '주간접속 넘치는 선물' 창(그날 칸은 사전 점검에서 이미 수령) — 라운드 중 뜨면 BACK 으로 닫음(구매 칸 없음)
    try:
        im = cv2.imread('D:/Temp/freecash-work/live/last.jpg'); im = cv2.resize(im, (2944, 1840)) if im is not None else None
    except Exception: im = None
    if im is not None and re.search(r'주간|접속|넘치는', priceguard.price_near(1473, 300, 400, 120, img=im, log=lambda *a: None, pat=re.compile(r'.+')) or ''):
        subprocess.run([ADB, 'shell', 'input keyevent 4'], timeout=30); time.sleep(2); log('weekly gift window -> BACK')


def chat_fold():  # 코디 01:1x: 필드 채팅창이 크게 열리면 퀘스트·버튼을 가려 라운드가 헛돎 → 접기(위쪽 ⌄ 단추)
    try:
        im = cv2.imread('D:/Temp/freecash-work/live/last.jpg'); im = cv2.resize(im, (2944, 1840)) if im is not None else None
    except Exception: im = None
    if im is not None and re.search(r'발언|시스템|채널|시스.{0,30}수 [없업]', priceguard.price_near(1520, 1760, 300, 40, img=im, log=lambda *a: None, pat=re.compile(r'.+')) or ''):
        subprocess.run([ADB, 'shell', 'input tap 1808 1048'], timeout=30); time.sleep(1.5); log('chat panel -> fold')


def power_round():  # 코디 20:51: 30분마다 전투력 라운드 — 관문 방치 상자, 탈것 일괄 상승, 펫 일괄주기, 도감(빨간 점일 때 활성화·Lv업 원형 버튼). 가격 글자 근처는 안 누름
    def t(x, y, w=2):
        if os.path.exists(T + 'hw.manual') or os.path.exists(T + 'hw.pause'): raise RuntimeError('hw.manual/pause')  # 손작업 시작하면 라운드 중이라도 즉시 멈춤
        if time.time() - power_round.t0 > power_round.cap: raise RuntimeError('round over cap %dmin' % (power_round.cap // 60))  # 코디 01:1x: 보통 15분, 일일 단계 날 30분(토템 포함) → main 이 BACK·관문 복귀, hw.busy 해제
        chat_fold(); gift_close()
        im = shot()
        if im is not None and re.search(r'서버', priceguard.price_near(1693, 1442, 120, 30, img=im, log=lambda *a: None, pat=re.compile(r'.+')) or ''): raise RuntimeError('title screen')
        if im is not None and re.search(r'연결|끊김|재 *로그인', priceguard.price_near(1471, 960, 260, 130, img=im, log=lambda *a: None, pat=re.compile(r'.+')) or ''): raise RuntimeError('disconnect')  # 12/13 17:48 '서버와 연결 끊김! 재로그인' 창 위에서 헛탭  # 12/13 16:5x: 로그인 만료로 타이틀에 튕긴 채 토템 루프가 20분 헛탭
        if im is not None and priceguard.price_near(x, y, 200, 80, img=im, log=log): return
        subprocess.run([ADB, 'shell', f'input tap {x} {y}'], timeout=30); time.sleep(w)
    power_round.t0 = time.time(); power_round.cap = 900; log('power round start')  # 코디 16:5x: 라운드가 5~6분 걸려 끝 줄만으론 멈춘 것처럼 보임
    try: done_day = open(T + 'hw_daily.txt').read().strip()  # 재시작해도 하루 한 번(15:50 재시작 뒤 다시 돌았음)
    except Exception: done_day = ''
    daily_now = done_day != time.strftime('%m%d') and time.strftime('%H%M') >= '0040'
    if daily_now: power_round.cap = 1800; open(T + 'hw.busy', 'w').write('%d 1800' % os.getpid())
    if daily_now:  # 코디 20:4x: 자정 연쇄(00:03 노아·00:20 던전) 뒤에만  # 코디 14:4x: 하루 한 번 빨간 점 무료 보상(이벤트 일일 무료 패키지·주말 접속 상자·대량보상 훈련 보상). 통행증은 '해제하기'(유료) 창이 떠서 제외
        has = lambda x, y, rx, ry, pat: re.search(pat, priceguard.price_near(x, y, rx, ry, img=shot(), log=lambda *a: None, pat=re.compile(r'.+')) or '')
        if has(897, 120, 170, 30, r'관문'): t(2135, 152, 4)  # 관문 방치 화면이면 나가기(필드 아이콘에서만 열림)
        t(1417, 145, 4)  # 이벤트 → 특혜 패키지
        if has(1247, 750, 90, 30, r'무료'): t(1247, 750, 3); has(1477, 1040, 120, 40, r'수령') and t(1477, 1040, 3); t(1471, 1780, 2)
        wd = time.strftime('%a')
        if wd in ('Sat', 'Sun', 'Mon'): t(1371, 1760, 3); t({'Sat': 1193, 'Sun': 1471, 'Mon': 1749}[wd], 1290, 3); t(1471, 1046, 2)  # 주말 축제 접속 상자(그날 것)
        t(1877, 40, 3); t(1515, 145, 4); t(1417, 1720, 3); t(1471, 520, 3)  # 혜택 → 대량보상 → 훈련 보상
        if has(1797, 698, 110, 30, r'수령'): t(1797, 698, 3); t(1471, 1780, 2)
        t(1877, 40, 3); log('daily rewards')
        t(1515, 240, 4)  # 소환 → 펫 10회 소환(확인창이 '소환권' 소모일 때만, 다이아 문구면 취소). 하루 소환권이 10장 이상 쌓이면 소진
        for _ in range(3):
            t(1681, 1520, 3)
            if not has(1471, 860, 330, 60, r'소환권') or has(1471, 860, 330, 60, r'다이아'): t(1249, 1066, 2); break
            t(1625, 1066, 10); t(1473, 920, 8)
            for _ in range(5): t(1473, 1700, 2)
            t(1249, 1022, 2)  # 결과창 '확인'
        t(1877, 40, 3)
        for _ in range(0):  # 코디 03:2x: 헌터W 육성 중단(19:3x 결정)이라 EXP 용 토템의 탑은 뺌 — 5×4분 대기가 우편·토이 전에 30분 상한을 다 씀  # 토템의 탑(Lv100 개방) 입장 횟수 소진: 콘텐츠 → 토템 탭 → 현재 층 → 4분 → 보상 수령 퇴장
            t(2151, 660, 4); t(1227, 600, 4); t(1727, 1644, 3)
            if has(1471, 1572, 160, 30, r'\(0\+0\)|횟수: ?0'): break
            t(1493, 1460, 8)
            if has(1471, 1236, 220, 30, r'추천'): break  # 입장이 안 됨(횟수 0 등) → 목록 그대로
            for _ in range(29):  # 232초를 나눠 기다리며 상한·채팅창 확인
                time.sleep(8)
                if time.time() - power_round.t0 > power_round.cap: raise RuntimeError('round over cap (totem wait)')
            if has(1657, 1336, 120, 30, r'보상'): t(1657, 1336, 8)
            else: time.sleep(20)
        t(1877, 40, 3); log('daily totem/summon')
        t(1247, 1740, 4)  # 코디 18:4x: 블루다이아 잔액(가방 위) — 자원 복구 뒤 200 밑으로 안 내림
        m_ = re.search(r'(\d{2,5})', priceguard.price_near(1400, 966, 80, 20, img=shot(), log=lambda *a: None, pat=re.compile(r'.+')) or '')
        bd = int(m_.group(1)) if m_ else 0
        t(1877, 40, 3)
        t(2151, 960, 4)  # 코디 18:2x 발견: 오른쪽 '야외' = 일일/주간 필수·업적·자원 복구 패널
        t(1387, 1750, 3)
        for _ in range(4): t(1787, 240, 2); t(1471, 120, 1)  # 주간 필수 수령 가능(로그인·노아 → EXP x1.5 물약 등)
        t(1851, 1750, 3)
        for sub in (1107, 1277, 1457, 1637, 1817):  # 업적: 아래 하위 탭마다 맨 위 '수령 가능'
            t(sub, 1636, 2)
            for _ in range(3): t(1787, 410, 2)
        t(1663, 1750, 3); t(1783, 1550, 3)  # 자원 복구 → 일괄 복구(어제 못 한 일일: 길드 모닥불 EXP 20만 등)
        m_ = re.search(r'(\d+)\s*블루다이아', priceguard.price_near(1471, 890, 330, 60, img=shot(), log=lambda *a: None, pat=re.compile(r'.+')) or '')
        if m_ and int(m_.group(1)) <= 100 and bd - int(m_.group(1)) >= 200: t(1625, 1066, 4); t(1675, 1358, 3); t(1471, 1780, 2)  # 블루다이아(무료 재화) 100 이하일 때만 확인
        else: t(1249, 1066, 2)
        t(1877, 40, 3); log('daily panel (weekly/achievements/recovery)')
        t(887, 1440, 4); t(1727, 1614, 4); t(1675, 1358, 2); t(1471, 1780, 2); t(1877, 40, 3)  # 코디 22:0x: 왼쪽 아래 친구 아이콘 → 우편 → 일괄 수령(가방 차면 일부 남음, 다음 날 다시)
        log('daily mail')
        subprocess.run([ADB, 'shell', 'am start -n com.jsjskr.google/com.cocos.game.AppActivity >/dev/null 2>&1'], timeout=30)  # 코디 16:1x: 토이 삼국 일일 플레이 적립(3·7·14·30일) — 3분 실행 후 헌터W 복귀
        for _ in range(18):
            if os.path.exists(T + 'hw.manual') or os.path.exists(T + 'hw.pause'): break
            time.sleep(10)
        subprocess.run([ADB, 'shell', f'am start -n {ACT} >/dev/null 2>&1'], timeout=30); time.sleep(8); subprocess.run([ADB, 'shell', 'am kill com.jsjskr.google'], timeout=30); log('daily toy 3min (then am kill toy)')  # 코디 22:4x 결정: 토이는 일일 플레이 뒤 백그라운드 회수(force-stop 아님)
        open(T + 'hw_daily.txt', 'w').write(time.strftime('%m%d'))  # 끝까지 돈 뒤에만 표시(중간에 노아가 hw.manual 걸면 다음 라운드에서 다시)
    t(2149, 850, 4); t(1471, 1140, 3); t(1623, 1196, 2); (t(1471, 1600, 2), gate_try()) if gate_due() else log('gate retry skip: no level-up since last fail (lv %s)' % cur_lv())  # 오른쪽 '훈련' → 관문 상자 → 수령 → 도전(22:3x 관문이 7에 멈춰 혼 과제 1-12 막힘: 지면 그냥 필드로 돌아옴)
    ro = os.path.exists(T + 'hw.roundonly')  # 코디 17:1x: 라운드 전용이면 상자·관문만(2~3분) — 탈것·펫·강화·도감은 일일 단계 날에만
    if not ro or daily_now:
        t(1097, 1720, 3); t(1371, 1760, 3); t(1471, 1636, 3); t(1537, 1760, 3); t(1471, 1634, 3); t(1877, 40, 2)  # 캐릭터 → 탈것 → 일괄 상승 → 날개 → 일괄 상승(날개 물약, 12/12 Lv100 보상)
        t(1397, 1720, 3); t(1693, 1372, 3)  # 펫 → 일괄주기
        t(1877, 40, 2); t(1707, 1730, 4)  # 코디 21:4x: 연기 → 강화(보유 강화석만큼, 은화 12,000/회, 강화석 없으면 버튼이 반응 없음)
        for _ in range(4): t(1697, 1440, 2)
        im = shot()
        if im is not None and (im[1435:1465, 1878:1908, 2] > 200).mean() > 0.3 and (im[1435:1465, 1878:1908, 1] < 90).mean() > 0.3:  # 도감 아이콘 빨간 점
            t(1847, 1480, 3)
            for _ in range(4):
                im = shot()
                if im is None: break
                hsv = cv2.cvtColor(im[150:1700, X0:X0 + W], cv2.COLOR_BGR2HSV)
                m = cv2.inRange(hsv, (40, 120, 150), (75, 255, 255)) | cv2.inRange(hsv, (8, 150, 200), (20, 255, 255))  # 초록 '활성화'·주황 'Lv업' 원
                cs = [c for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0] if 6000 < cv2.contourArea(c) < 40000]
                if not cs: break
                x, y, w, h = cv2.boundingRect(max(cs, key=cv2.contourArea)); t(X0 + x + w // 2, 150 + y + h // 2, 2); t(1471, 1780, 1.5)
            t(1877, 40, 2)
    t(1877, 40, 2); t(2149, 850, 4)  # 훈련(관문 화면)
    if not os.path.exists(T + 'hw.roundonly') and time.time() >= getattr(main, 'stall_until', 0):  # 코디 22:5x 기본 동작: 메인 퀘스트 진행 가능하면 퀘스트 — 관문 화면에서 '나가기'로 필드
        t(2135, 152, 4); log('power round -> quest mode')
    else: log('power round -> gate idle (quest stalled)')
    log('power round')
    im = shot()
    if im is not None: status(im); main.st_at = time.time()  # 라운드(강화·펫·날개) 뒤 전투력 재측정  # 끝나면 오른쪽 '훈련'으로 관문 방치 복귀

LVT = T + 'hw_lvtable.json'  # 레벨별 최대 EXP 실측표(max → lv). 처음 보는 값은 가까운 실측점과 최근 증가폭으로 추정하고 OCR 레벨과 ±1이면 OCR을 믿고 저장

def lv_of(mx, ocr_lv=''):
    import json
    try: tb = {int(k): v for k, v in json.load(open(LVT)).items()}
    except Exception: tb = {385821: 102, 390550: 103, 395431: 104, 428347: 110}
    if mx in tb: return tb[mx]
    pts = sorted(tb.items())
    lo = max([p for p in pts if p[0] < mx], default=pts[0]); hi = min([p for p in pts if p[0] > mx], default=None)
    seg = [(pts[i + 1][0] - pts[i][0]) / max(1, pts[i + 1][1] - pts[i][1]) for i in range(len(pts) - 1)]
    slope = seg[-1] * 1.03 if seg else 5500
    est = lo[1] + max(1, round((mx - lo[0]) / slope))
    if hi and est >= hi[1]: est = hi[1] - 1
    d = re.sub(r'\D', '', ocr_lv)
    if len(d) == 3 and abs(int(d) - est) <= 1: est = int(d)
    tb[mx] = est; json.dump({str(k): v for k, v in tb.items()}, open(LVT, 'w'))
    return est

def pace(lv, pct):  # 코디 19:1x: 1시간 EXP 증가 1%p 미만이면 라운드 간격 30→60분(화면을 머지 캠프에), 이상이면 30분
    h = getattr(pace, 'h', []); now = time.time(); h.append((now, str(lv), pct)); pace.h = [x for x in h if now - x[0] < 7200]
    old = [x for x in pace.h if now - x[0] >= 3000]
    if not old: return
    t0, lv0, p0 = old[-1]
    gain = 100.0 if lv0 != str(lv) else pct - p0
    main.rint = 3600  # 코디 19:3x 결정: 헌터W 육성 중단·최소 유지 — 라운드 60분 고정(상자만), 속도는 기록만
    log('exp pace %.2f%%p/h -> round every %dmin' % (gain * 3600 / (now - t0), main.rint // 60))

def status(img):  # t1/hw_status.txt 한 줄. 못 읽은 칸은 직전 값 유지, Lv 은 직전 값~+2 만 받음(관문 화면 'Lv 1' 오독)
    f = T + 'hw_status.txt'
    priceguard._cache.clear()  # 코디 19:1x: exp·power 가 00:39/23:58 값에 멈춤 — 캐시(축소 키) 때문에 '관문' 판독이 옛 결과로 → 매번 비움
    try: old = dict(kv.split('=', 1) for kv in open(f, encoding='utf-8').read().split()[1:])
    except Exception: old = {}
    ocr = lambda x, y, rx, ry: priceguard.price_near(x, y, rx, ry, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''
    def pw(im):  # 코디 17:4x: 필드 왼쪽 위 또는 관문 화면 아래 '내 전투력' 둘 다 읽음, 측정 시각 표기
        o = lambda x, y, rx, ry: priceguard.price_near(x, y, rx, ry, img=im, log=lambda *a: None, pat=re.compile(r'.+')) or ''
        m_ = re.search(r'(\d{6,7})', o(1000, 174, 100, 22).replace(',', '')) or re.search(r'(\d{6,7})', o(1497, 1795, 110, 22).replace(',', ''))
        if m_: old['power'] = m_.group(1) + '@' + time.strftime('%H:%M')
    pw(img)
    m = re.search(r'(\d+)\s*관문', ocr(897, 120, 170, 30))
    if m: old['gate'] = m.group(1)
    if (m or time.time() - getattr(status, 'exp_at', 0) > 3600) and time.time() - getattr(status, 'exp_at', 0) > 1500:  # 관문 글자를 못 읽어도 1시간 지나면 강제 재판독  # 코디 20:2x: 캐릭터 화면의 정확한 'NNNLv'·'현재 / 최대' 숫자로 Lv·EXP 측정(25분마다), 관문 복귀
        subprocess.run([ADB, 'shell', 'input tap 2135 152']); time.sleep(4)
        p_img = shot()  # 19:2x: 필드로 나가자마자 이벤트 이동 안내('즉시 이동하시겠습니까?')가 캐릭터 버튼을 가려 판독 실패 → '취소'
        if p_img is not None and re.search(r'취소', priceguard.price_near(1317, 1064, 90, 30, img=p_img, log=lambda *a: None, pat=re.compile(r'.+')) or ''): subprocess.run([ADB, 'shell', 'input tap 1317 1064']); time.sleep(2)
        subprocess.run([ADB, 'shell', 'input tap 1097 1720']); time.sleep(3); c_img = shot()
        subprocess.run([ADB, 'shell', 'input tap 1877 40']); time.sleep(2)
        subprocess.run([ADB, 'shell', 'input tap 2149 850']); time.sleep(4)
        if c_img is not None:
            priceguard._cache.clear()  # 캐시 키(12x7 축소)가 '103Lv'와 '104Lv'를 구분 못 해 옛 값이 나옴
            oc = lambda x, y, rx, ry: priceguard.price_near(x, y, rx, ry, img=c_img, log=lambda *a: None, pat=re.compile(r'.+')) or ''
            ml = re.search(r'(\d{2,3})\s*L', oc(1137, 1120, 60, 22))
            me = re.search(r'(\d+)\s*/\s*(\d+)', oc(1517, 1120, 200, 24).replace(',', ''))
            mp = re.search(r'(\d{6,7})', oc(1471, 222, 120, 22).replace(',', ''))
            if me: old['lv'] = str(lv_of(int(me.group(2)), ml.group(1) if ml else ''))  # 코디 00:1x: 최대 EXP → 레벨 표(실측 누적)로 직접 매핑
            if me and int(me.group(2)) > 0: pace(old.get('lv'), int(me.group(1)) * 100 / int(me.group(2)))
            if me and int(me.group(2)) > 0: old['exp'] = '%.1f%%(%s/%s)@%s' % (int(me.group(1)) * 100 / int(me.group(2)), me.group(1), me.group(2), time.strftime('%H:%M')); status.exp_at = time.time()
            if mp: old['power'] = mp.group(1) + '@' + time.strftime('%H:%M')
            if me:
                open(T + 'hw_status.txt', 'w', encoding='utf-8').write(time.strftime('%m/%d_%H:%M ') + ' '.join(f'{k}={old[k]}' for k in ('lv', 'gate', 'exp', 'power') if k in old) + '\n'); return
    lv, prev = level(img), int(old.get("lv", 98))
    lv = int(lv) if lv and str(lv).isdigit() else 0
    if lv and prev <= lv <= prev + 6: old["lv"] = str(lv)  # 상자 수령 한 번에 4레벨 오른 적 있음(98→102)
    g = np.where((img[1830, 1125:1931, 1] > 150) & (img[1830, 1125:1931, 0] < 130))[0]
    if len(g) > 20 and g.min() < 10 and len(g) > 0.9 * (g.max() + 1): old['exp'] = '%.1f%%@%s' % ((g.max() + 1) * 100 / 806, time.strftime('%H:%M')); status.exp_at = time.time()  # 필드 화면 아래 초록 EXP 막대(1125~1931)
    open(f, 'w', encoding='utf-8').write(time.strftime('%m/%d_%H:%M ') + ' '.join(f'{k}={old[k]}' for k in ('lv', 'gate', 'exp', 'power') if k in old) + '\n')

def hunter_kill():  # 코디 11:3x 결정: 헌터W 는 라운드·노아·던전 때만 올리고, 백그라운드면 am kill(force-stop 아님, 데이터 유지) → MC 에 메모리 양보
    top = subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep topResumedActivity'], capture_output=True, text=True, timeout=30).stdout
    if PKG in top or os.path.exists(T + 'hw.manual'): return
    subprocess.run([ADB, 'shell', f'am kill {PKG}'], timeout=30); log('hunterW am kill (background)')


def main(dur):
    end = time.time() + dur; snap = 0; lv_at = 0; q_at = 0
    main.pw_at = time.time() - 1500  # 코디 15:1x: getattr 기본값이 매번 '지금-1500'이라 조건이 영영 거짓 → power_round(관문 상자 수령)가 한 번도 안 돌아 상자가 14시간 상한에 멈춰 있었음. 시작 5분 뒤 첫 라운드
    while time.time() < end:
        if os.path.exists(T + 'hw.pause') or os.path.exists(T + 'hw.manual'): time.sleep(5); continue  # hw.manual: 손작업 중(tycollect 가 hw.pause 를 지워도 유지)
        hm = time.strftime('%H%M')
        for at in ('2358', '0001', '0015'):  # 코디 00:1x: 노아(00:03)·던전(00:20) 전 사전 점검 — 공지 X·연결 끊김 재로그인·주간 접속 선물
            if at <= hm < '%04d' % (int(at) + 4) and getattr(main, 'pre_' + at, '') != time.strftime('%m%d'):
                setattr(main, 'pre_' + at, time.strftime('%m%d')); open(T + 'hw.busy', 'w').write(str(os.getpid())); time.sleep(4)
                try:
                    r = hw_precheck.precheck(log=log)
                    open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M') + ' 헌터W 사전 점검(%s): %s\n' % (at, ' · '.join(r) or '이상 없음'))
                except Exception as e: log('precheck error', e)
                finally:
                    if os.path.exists(T + 'hw.roundonly') and not os.path.exists(T + 'mc.yield'): subprocess.run([ADB, 'shell', 'am start --windowingMode 1 -n puzzle.merge.camp.high/com.singular.unitybridge.SingularUnityActivity >/dev/null 2>&1'], timeout=30); time.sleep(3); hunter_kill()
                    os.path.exists(T + 'hw.busy') and os.remove(T + 'hw.busy')
        ro = os.path.exists(T + 'hw.roundonly')  # 코디 16:3x: 기본 화면은 머지 캠프(mcbot) — 30분 라운드 때만 hw.busy 잡고 헌터W 를 앞으로, 끝나면 머지 캠프 복귀
        now_req = ro and os.path.exists(T + 'hw.roundnow')  # 코디 19:2x: 머지 캠프 에너지 0·짝 없음이면 mcbot 이 라운드를 당겨 요청(간격 규칙 무시 1회)
        if now_req:
            os.remove(T + 'hw.roundnow'); main.pw_at = 0; log('round requested by mcbot (energy 0)')
        try: dd = open(T + 'hw_daily.txt').read().strip() == time.strftime('%m%d')
        except OSError: dd = False
        main.rint = 7200 if dd else 3600  # 코디 03:0x: 그날 일일 단계(우편·토이) 끝나면 라운드 120분(끊김·재로그인으로 MC 시간 소모, 얻는 건 상자뿐)
        if ro and time.time() - main.pw_at <= main.rint: time.sleep(20); continue
        if ro:
            open(T + 'hw.busy', 'w').write(str(os.getpid())); time.sleep(4)
            cold = not subprocess.run([ADB, 'shell', f'pidof {PKG}'], capture_output=True, text=True, timeout=30).stdout.strip()  # 코디 11:3x: 평소엔 am kill 로 내려 둠 → 새로 뜨면 로딩 40초
            subprocess.run([ADB, 'shell', f'am start -n {ACT} >/dev/null 2>&1'], timeout=30); time.sleep(40 if cold else 8); log('roundonly -> hunterW front', '(cold start)' if cold else '')
        if payguard.vending_guard('hwbot', log=log): continue
        if time.time() - getattr(main, 'bag_at', 0) > 60:  # 코디 21:44: 가방 '최대'면 드롭·퀘스트가 멈춤(21:3x 11분 정체) → 가방 → 흡수 → 흡수. 게임 기본 선택이 2★ 이상(전직·혼 과제용)은 빼고 고름(21:4x 확인)
            main.bag_at = time.time()
            if re.search(r'최대', priceguard.price_near(1247, 1700, 60, 30, img=shot(), log=lambda *a: None, pat=re.compile(r'.+')) or ''):
                for xy, w in (((1247, 1720), 3), ((1655, 1648), 3), ((1471, 1636), 3), ((1471, 1700), 2), ((1877, 148), 2), ((1877, 40), 2)):
                    subprocess.run([ADB, 'shell', f'input tap {xy[0]} {xy[1]}']); time.sleep(w)
                log('bag full -> absorb'); continue
        if time.time() - main.pw_at > main.rint:
            main.pw_at = time.time()
            open(T + 'hw.busy', 'w').write(str(os.getpid()))  # 코디 22:5x: 라운드 중 표시 — Freecash 확인이 끼어들어 관문 전투 중 Chrome 으로 넘어간 적 있음
            r0 = time.time()
            try: power_round(); log('power round took %ds' % (time.time() - r0)); open(T + 'hw_rounds.log', 'a').write(time.strftime('%m/%d %H:%M ') + '%ds\n' % (time.time() - r0))
            except Exception as e:
                log('power round error', e)
                if 'disconnect' in str(e):  # 재로그인 버튼 → 필드로 바로 복귀, 공지 X, 1분 뒤 라운드 다시
                    for xy, w in (((1470, 1065), 25), ((1864, 144), 3)): subprocess.run([ADB, 'shell', f'input tap {xy[0]} {xy[1]}'], timeout=30); time.sleep(w)
                    log('reconnect done'); main.pw_at = time.time() - getattr(main, 'rint', 3600) + 60; continue
                if 'title' in str(e):  # 재로그인: 만료 알림 확인 → 게임 입장 → 캐릭터 게임 입장 → 공지 X, 1분 뒤 라운드 다시
                    for xy, w in (((1472, 1064), 3), ((1473, 1556), 20), ((1472, 1748), 25), ((1864, 144), 3)): subprocess.run([ADB, 'shell', f'input tap {xy[0]} {xy[1]}'], timeout=30); time.sleep(w)
                    log('relogin done'); main.pw_at = time.time() - getattr(main, 'rint', 3600) + 60; continue
                if 'manual' not in str(e) and 'pause' not in str(e):
                    for k in ('input keyevent 4', 'input tap 1877 40', 'input tap 2149 850'): subprocess.run([ADB, 'shell', k], timeout=30); time.sleep(3)  # BACK·닫기·훈련(관문 방치 복귀)
            finally:
                if ro and not os.path.exists(T + 'mc.yield'):
                    alive = bool(subprocess.run([ADB, 'shell', 'pidof puzzle.merge.camp.high'], capture_output=True, text=True, timeout=30).stdout.strip())  # 코디 00:5x: 긴 헌터W 작업 뒤 MC 가 메모리에서 내려갔으면 am start 로 바로 올림(로딩 포함)
                    subprocess.run([ADB, 'shell', 'am start --windowingMode 1 -n puzzle.merge.camp.high/com.singular.unitybridge.SingularUnityActivity >/dev/null 2>&1'], timeout=30); time.sleep(3); hunter_kill(); log('roundonly -> merge camp front', '' if alive else '(MC 앱이 내려가 있어 새로 시작)')
                os.path.exists(T + 'hw.busy') and os.remove(T + 'hw.busy')
            continue
        if os.path.exists(T + 'hw.hunt'): main.q_hold = time.time() + 60  # 코디 19:41 사냥 모드: 퀘스트·손 안내 탭 멈추고 자동 사냥 유지(팝업 처리만)
        if PKG not in subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep topResumedActivity'], capture_output=True, text=True).stdout:
            subprocess.run([ADB, 'shell', f'am start -n {ACT} >/dev/null 2>&1']); time.sleep(4)
        img = shot()
        if img is None: time.sleep(5); continue
        if time.time() - snap > 300: snap = time.time(); cv2.imwrite(T + 'hw_now.jpg', cv2.resize(img[:, X0:X0 + W], (W // 2, 920))); log('snapshot')
        if time.time() - lv_at > 600:
            lv = level(img)
            if lv: lv_at = time.time(); open(T + 'hw_state.txt', 'w', encoding='utf-8').write(time.strftime('%H:%M ') + f'hw Lv {lv}'); log('hw Lv', lv)
        if time.time() - getattr(main, 'st_at', 0) > 600: main.st_at = time.time(); status(img)  # 코디 14:5x: progress.log 용 Lv·관문·EXP%·전투력
        if re.search(r'이벤트|업데이트|테마|신규', priceguard.price_near(1471, 1400, 330, 100, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or '') or re.search(r'테마|신규', priceguard.price_near(1471, 1400, 330, 100, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''):  # 입장 뒤 이벤트 배너 → 오른쪽 위 X
            main.bx = [t for t in getattr(main, 'bx', []) if time.time() - t < 120] + [time.time()]
            if len(main.bx) >= 3 and time.time() > getattr(main, 'noback', 0):  # 코디 02:57: X 가 안 먹는 배너 화면(53회) → 3회째부터 BACK + 스크린샷
                cv2.imwrite(T + 'hw_banner.jpg', cv2.resize(img[:, X0:X0 + W], (W // 2, 920))); main.bx = []
                subprocess.run([ADB, 'shell', 'input keyevent 4']); log('banner X 3x -> BACK (shot t1/hw_banner.jpg)'); time.sleep(3); continue
            subprocess.run([ADB, 'shell', 'input tap 1867 144']); log('banner -> X'); time.sleep(3); continue
        if re.search(r'던전 맵|나가시겠', priceguard.price_near(1471, 880, 400, 40, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''):  # 코디 21:55: 현상금 처치 던전에서 뒤로 → '던전 맵 안에 있습니다. 나가시겠습니까?' 를 노란 '확인'으로 눌러 매번 0/7 로 나옴 → 취소
            subprocess.run([ADB, 'shell', 'input tap 1317 1064']); log('dungeon exit dialog -> cancel'); main.nq = time.time(); time.sleep(2); continue
        if re.search(r'남은 시간', priceguard.price_near(1471, 520, 140, 25, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''): main.nq = time.time(); main.same_at = time.time()  # 던전 전투 중(퀘스트 목록 없음): 뒤로·같은 화면 규칙 멈춤
        if time.time() > getattr(main, 'noback', 0) and re.search(r'가방 ?용량|사부 ?찾기', priceguard.price_near(1300, 1650, 420, 30, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''):  # 01:4x 채팅 '아이템' 오탐 → 가방 용량·사부 찾기 만  # 코디 01:25: 가방·사제 등 전체 메뉴(제목 글씨는 장식체라 OCR 안 됨 → 아래 '가방 용량·흡수·정리'·'사부' 글자) → 왼쪽 아래 뒤로 화살표
            subprocess.run([ADB, 'shell', 'input keyevent 4']); log('menu window -> BACK'); time.sleep(2); continue
        if re.search(r'돌아가기|인기|최신', priceguard.price_near(1471, 284, 300, 28, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''):  # 04:5x 커뮤니티 화면(손 안내가 '글쓰기 +' 를 가리킴 — 게시는 공개 행동이라 금지) → BACK
            subprocess.run([ADB, 'shell', 'input keyevent 4']); log('community screen -> BACK (no posting)'); time.sleep(2); continue
        mp_ = priceguard.price_near(1471, 920, 420, 80, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''
        if re.search(r'종적|흔적|좌표로', mp_):  # 11:3x 광폭 마물 찾기: 관문 방치 화면에선 이동이 안 돼 '다음 좌표' 창만 반복 → 취소
            subprocess.run([ADB, 'shell', 'input tap 1317 1064']); log('wild monster search loop -> cancel'); time.sleep(2); continue
        if re.search(r'참가하시겠|쟁탈전', mp_):  # 12/12 15:3x '혈월쟁탈전 이벤트 참가?' — 확인이면 이벤트 지역으로 끌려가 방치·퀘스트가 끊김 → 취소
            subprocess.run([ADB, 'shell', 'input tap 1317 1064']); log('event join popup -> cancel'); time.sleep(2); continue
        if re.search(r'난폭|마물이 등장|제한 시간', mp_):  # 코디 11:31: 무료 보상 '난폭한 마물' — 관문 방치 중엔 이동이 안 되므로 취소, 필드면 확인
            on_gate = re.search(r'관문|훈련|분', priceguard.price_near(900, 120, 170, 60, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or '')
            subprocess.run([ADB, 'shell', f"input tap {1317 if on_gate else 1625} 1064"]); log('wild monster popup ->', 'cancel (gate idle)' if on_gate else 'go'); time.sleep(3); continue
        h = hand(img)
        if h:  # 코디 00:31: 손 안내 오탐 루프(같은 좌표만 계속) → 같은 칸 5회면 그 칸 10분 무시
            k_ = (h[0] // 40, h[1] // 40)
            main.hk = (k_, getattr(main, 'hk', (None, 0))[1] + 1) if getattr(main, 'hk', (None, 0))[0] == k_ else (k_, 1)
            if main.hk[1] >= 5: main.hign = getattr(main, 'hign', {}); main.hign[k_] = time.time() + 600; main.hk = (None, 0); log('hand same spot 5x -> ignore 10min', h)
            if time.time() < getattr(main, 'hign', {}).get(k_, 0): h = None
        if h and time.time() > getattr(main, 'q_hold', 0) and not priceguard.price_near(h[0], h[1], 160, 90, img=img, log=log):
            subprocess.run([ADB, 'shell', f'input tap {h[0]} {h[1]}']); log('hand', h); time.sleep(2.5); continue
        ent = None
        if re.search(r'서버', priceguard.price_near(1693, 1442, 120, 30, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''): ent = (1473, 1556)  # 타이틀(서버선택 옆 '게임 입장' 글씨는 장식체라 OCR 안 됨)
        elif re.search(r'미리보기|게임|입장', priceguard.price_near(1471, 1750, 220, 35, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or '') and re.search(r'아처|레벨|Lv', priceguard.price_near(1471, 210, 400, 60, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''): ent = (1471, 1750)  # 캐릭터 선택
        if ent: subprocess.run([ADB, 'shell', f'input tap {ent[0]} {ent[1]}']); log('enter game', ent); time.sleep(15); continue  # 15:1x 재로그인 뒤 타이틀·캐릭터 선택 화면
        yb = yellow_button(img)
        if yb and not priceguard.price_near(yb[0], yb[1], 300, 160, img=img, log=log):
            subprocess.run([ADB, 'shell', f'input tap {yb[0]} {yb[1]}']); log('button', yb[2]); time.sleep(2.5); continue
        if re.search(r'먼지', priceguard.price_near(1471, 1210, 400, 40, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''):  # 15:1x 먼지 닦기 미니게임
            for y in range(540, 1061, 80): subprocess.run([ADB, 'shell', f'input swipe 1260 {y} 1690 {y} 250; input swipe 1690 {y + 40} 1260 {y + 40} 250'])
            log('dust minigame -> wiped'); time.sleep(3); continue
        if re.search(r'상자를|조각을', priceguard.price_near(1471, 1004, 330, 30, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''):  # 15:4x '헌터의 혼' 메뉴(퀘스트 글자가 있어 퀘스트 화면으로 착각, 뒤로도 안 닫힘) → 위 두 상자 받고 오른쪽 위로 닫기
            for xy in ((1777, 1110), (1777, 1110), (1777, 1244), (1777, 1244)): subprocess.run([ADB, 'shell', f'input tap {xy[0]} {xy[1]}']); time.sleep(1.5)
            im2 = shot()
            if im2 is not None and re.search(r'이동', priceguard.price_near(1575, 1116, 90, 30, img=im2, log=lambda *a: None, pat=re.compile(r'.+')) or '') and time.time() - getattr(main, 'mv_at', 0) > 600:  # 18:2x 과제(펫 출전·강화·티어)가 남으면 '이동하기' → 그 화면의 허용 버튼(일괄주기·진급 등)은 아래 노란 버튼 규칙이
                main.mv_at = time.time(); subprocess.run([ADB, 'shell', 'input tap 1575 1116']); log('hunter soul menu -> go to task'); open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M') + ' ⚠ 헌터W 헌터의 혼 과제 남음 — 손작업 필요할 수 있음(t1/hw_stuck.jpg)' + chr(10)); cv2.imwrite(T + 'hw_stuck.jpg', cv2.resize(im2[:, X0:X0 + W], (W // 2, 920))); continue
            main.soul = [t for t in getattr(main, 'soul', []) if time.time() - t < 900] + [time.time()]
            if len(main.soul) >= 3:  # 코디 19:12: 퀘스트(혼의 각성)↔헌터의 혼 메뉴 왕복 루프 — 3회째부터 닫지 않고 경고, 15분 동안 퀘스트 탭 멈춤
                if len(main.soul) == 3: open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M') + ' ⚠ 헌터W 헌터의 혼 메뉴 3회 연속 — 과제(관문·상점·탈것·강화) 손작업 필요, t1/hw_stuck.jpg' + chr(10)); cv2.imwrite(T + 'hw_stuck.jpg', cv2.resize(img[:, X0:X0 + W], (W // 2, 920)))
                main.sub_until = time.time() + 900; subprocess.run([ADB, 'shell', 'input tap 1877 40']); log('hunter soul loop -> warn, sub/daily rows 15min'); main.nq = time.time(); continue
            subprocess.run([ADB, 'shell', 'input tap 1877 40']); log('hunter soul menu -> chests + close'); main.nq = time.time(); continue
        sm = cv2.resize(img, (48, 30)).astype(int)
        if getattr(main, 'last', None) is not None and np.abs(sm - main.last).mean() < 3: main.same = getattr(main, 'same', 0) + 1
        else: main.same = 0; main.same_at = time.time()
        main.last = sm
        if re.search(r'충전', priceguard.price_near(1471, 1560, 300, 60, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''):  # 17:2x '첫 충전 선물' 결제 팝업 — 충전하기는 절대 안 누르고 뒤로
            subprocess.run([ADB, 'shell', 'input keyevent 4']); log('top-up popup -> back'); time.sleep(2); continue
        if re.search(r'스토리|가속', priceguard.price_near(1757, 1016, 120, 25, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''):  # 스토리 대사 → 대사 상자 탭
            subprocess.run([ADB, 'shell', 'input tap 1471 1150']); log('story -> next'); time.sleep(2); continue
        idle_ok = re.search(r'관문|훈련|분', priceguard.price_near(900, 120, 170, 60, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or '') or getattr(main, 'quest_ui_seen', False)  # 코디 03:15: 관문 방치(왼쪽 위 'N관문·EXP/분')·필드는 같은 화면이 정상
        if time.time() - getattr(main, 'same_at', time.time()) > 120 and time.time() > getattr(main, 'noback', 0) and time.time() > getattr(main, 'nosame', 0) and not idle_ok:  # 화면이 2분 그대로면 뒤로(종료 확인 창은 아래에서 '돌아가기')
            main.same_at = time.time(); cv2.imwrite(T + 'hw_stuck.jpg', cv2.resize(img[:, X0:X0 + W], (W // 2, 920)))
            main.stk = getattr(main, 'stk', 0) + 1
            if main.stk % 3 == 0: open(T + 'decision.log', 'a', encoding='utf-8').write(time.strftime('%H:%M') + ' ⚠ 헌터W 같은 화면 6분 — 새 팝업/튜토리얼 의심, t1/hw_stuck.jpg 확인' + chr(10))  # 코디 18:3x: 막힘 빨리 잡기
            subprocess.run([ADB, 'shell', 'input keyevent 4']); log('same screen 2min -> back (shot t1/hw_stuck.jpg)'); time.sleep(2); continue
        if re.search(r'종료하시겠', priceguard.price_near(1471, 866, 500, 40, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''):  # 17:02 전장에서 뒤로 → '게임을 종료하시겠습니까?' → 돌아가기
            subprocess.run([ADB, 'shell', 'input tap 1757 972']); main.noback = time.time() + 180; main.nosame = time.time() + 1800; log('exit dialog -> stay'); main.nq = time.time(); time.sleep(2); continue
        if re.search(r'관문', priceguard.price_near(1157, 1284, 220, 25, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''):  # 16:4x 관문(방치 스테이지) 화면: 상자(방치 보상) → 오른쪽 아래 '도전'. 가격 글자 있으면 가드가 막음
            main.nq = time.time()
            if time.time() - getattr(main, 'gate_at', 0) > 60 and not os.path.exists(T + 'hw.hunt'):
                main.gate_at = time.time()
                for xy in ((1471, 1140), (1471, 1560), (1793, 1776)):
                    if not priceguard.price_near(xy[0], xy[1], 200, 80, img=img, log=log): subprocess.run([ADB, 'shell', f'input tap {xy[0]} {xy[1]}']); time.sleep(2)
                log('gate screen -> chest + challenge')
            time.sleep(3); continue
        quest_ui = re.search(r'퀘스트|메인|서브', priceguard.price_near(847, 1086, 120, 30, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or '')
        if not quest_ui and re.search(r'나가기', priceguard.price_near(2039, 420, 70, 35, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or '') and time.time() - getattr(main, 'room_at', 0) > 240:
            main.room_at = time.time(); subprocess.run([ADB, 'shell', 'input tap 2039 420']); time.sleep(3); subprocess.run([ADB, 'shell', 'input tap 1647 1066']); log('secret room -> exit'); time.sleep(8); continue  # 14:4x 숨은 방에선 퀘스트 목록이 없어 탭이 이동이 됨 → 4분 머문 뒤 나가기·확인
        main.quest_ui_seen = bool(quest_ui)
        if quest_ui: main.nq = time.time()
        elif time.time() - getattr(main, 'nq', time.time()) > 300 and time.time() > getattr(main, 'noback', 0) and time.time() > getattr(main, 'nosame', 0) and not idle_ok:  # 코디 05:56: 관문 방치·종료창 뒤 30분은 끔  # 15:4x '헌터의 혼' 같은 메뉴에 20분 갇힘 → 퀘스트 목록이 5분 안 보이면 뒤로(16:4x 관문 던전 안에선 목록이 없어 90초면 던전에서 나와 버림)
            main.nq = time.time(); subprocess.run([ADB, 'shell', 'input keyevent 4']); log('no quest ui 5min -> back'); time.sleep(3); continue
        if re.search(r'Lv업|방법', priceguard.price_near(1157, 1086, 130, 30, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''):  # 코디 21:05: 레벨 제한(메인 '62Lv 수락 가능') → 'Lv업 방법' 팝업: 현상금 퀘스트 → 일상 퀴즈 → 훈련 상자 순
            k = getattr(main, 'lvm', 0); main.lvm = k + 1; xy = ((1157, 1170), (1157, 1340), (1157, 1255))[k % 3]
            subprocess.run([ADB, 'shell', f'input tap {xy[0]} {xy[1]}']); log('lv-up route', ('bounty', 'quiz', 'training chest')[k % 3]); main.qn = 0; time.sleep(6); continue
        if quest_ui and time.time() > getattr(main, 'q_hold', 0) and time.time() - q_at > 20 and not priceguard.price_near(QUEST[0], QUEST[1], 200, 60, img=img, log=log):
            q_at = time.time(); main.qn = getattr(main, 'qn', 0) + 1
            lvgate = re.search(r'수락 가능|Lv업 확인', priceguard.price_near(877, 1190, 140, 22, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or '')
            qt = priceguard.price_near(877, 1140, 140, 22, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''
            if qt != getattr(main, 'qtxt', None): main.qtxt, main.qtxt_at = qt, time.time()
            if lvgate:  # 코디 23:3x: 메인 레벨 제한이면 서브 퀘스트(아래 줄)를 진행 — 서브 줄 글자가 바뀌면 진행 중으로 봄
                st = ''.join(priceguard.price_near(857, yy - 14, 130, 22, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or '' for yy in (1264, 1360))
                if st != getattr(main, 'stxt', None): main.stxt, main.qtxt_at = st, time.time()
            if time.time() - getattr(main, 'qtxt_at', time.time()) > 1200:  # 코디 22:5x: 메인(레벨 제한이면 서브까지) 20분 정체 → 다음 라운드까지 관문 방치
                main.stall_until = time.time() + 1800; main.qtxt_at = time.time()
                subprocess.run([ADB, 'shell', 'input tap 2149 850']); log('quest stalled ->', 'lv gate' if lvgate else '20min same', '-> gate idle'); time.sleep(5); continue
            if main.qn >= 10 or time.time() < getattr(main, 'sub_until', 0):  # 21:1x 혼 퍼즐 루프 중엔 멈추지 말고 현상금(순환)·전직 줄로  # 메인이 레벨 제한이거나 같은 퀘스트 탭 10번째 → 아래 서브·일일(현상금·퀴즈) 줄을 번갈아
                main.qr = getattr(main, 'qr', 0) + 1; y = (1264, 1360)[main.qr % 2]
                if re.search(r'시련|시현|임시|미니|계일|뮤니|류니|신입|발표', priceguard.price_near(857, y - 14, 130, 22, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''):  # 코디 02:05: '게임시련'(미니게임 달리기)은 봇이 못 깸 → 다른 줄
                    y = 1264 if y == 1360 else 1360
                    if re.search(r'시련|시현|임시|미니|계일|뮤니|류니|신입|발표', priceguard.price_near(857, y - 14, 130, 22, img=img, log=lambda *a: None, pat=re.compile(r'.+')) or ''): log('sub rows are minigame -> skip'); time.sleep(3); continue
                subprocess.run([ADB, 'shell', f'input tap 857 {y}']); log('quest (sub/daily row)', y, 'lv gate' if lvgate else 'qn>=10')
                if main.qn >= 10: main.qn = 0
            else: subprocess.run([ADB, 'shell', f'input tap {QUEST[0]} {QUEST[1]}']); log('quest')
        time.sleep(3)

if __name__ == '__main__':
    import botlock; botlock.take('hwbot'); main(int(sys.argv[1]))
