# 토이 삼국(com.jsjskr.google) — SH 키트 대기(sh_yield 20초 안 갱신) 동안만 전체 화면으로 진행.
# 대화는 빈 자리 탭으로 넘기고 '도전'을 누름. 가격·구매 글자가 근처면 탭하지 않고 BACK.
import subprocess, time, sys, os, re
import cv2, numpy as np
import payguard, priceguard

ADB = 'adb'
PKG = 'com.jsjskr.google'
ACT = PKG + '/com.cocos.game.AppActivity'
T = 'D:/Temp/freecash-work/t1/'
CHALLENGE = (1797, 1530)
NEUTRAL = (1472, 1160)
CYCLE = [(1472, 330, 'empty'), (1937, 1760, 'march'), (1797, 1525, 'challenge'), (1271, 1560, 'auto formation'), (1667, 1560, 'sortie'), (1701, 1640, 'next stage'), (1471, 1640, 'confirm1'), (1241, 1640, 'confirm'), (1472, 330, 'empty'), (1217, 1530, 'quest'), (1890, 180, 'skip'), (1897, 500, 'chapter reward'), (1472, 330, 'empty'), (1472, 330, 'empty')]  # 02:00 왼쪽 위 아이콘·뒤로 탭 제거: 주성 화면에선 그 자리가 '충전'(1047,320)·'특가첫충전'(1047,560) → 원보 충전 상점이 열렸음(결제 없음)  # 01:39 결과 화면: 확인(왼쪽)·다음 스테이지(오른쪽), 왼쪽 아래 퀘스트 바  # 01:2x 주성 화면에서 '출정'(오른쪽 아래)으로 전장 복귀  # 대화 넘기기·도전·출전·확인·SKIP (01:2x 튜토리얼 실측)

def shot():
    b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    priceguard.LAST = cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None
    return priceguard.LAST

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def top_act():
    p = subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep topResumedActivity'], capture_output=True, text=True)
    acts = [l.split()[2] for l in p.stdout.splitlines() if 'slimeidle' not in l and 'yzlmkr' not in l and len(l.split()) > 2]  # 12/11 우와 모험단 작은 창도 제외
    return acts[0] if acts else ''

def tap(x, y, img):
    if priceguard.price_near(x, y, img=img, log=log): return False
    subprocess.run([ADB, 'shell', f'am start -n {ACT} >/dev/null 2>&1; input tap {x} {y}']); return True

def heroes():  # 코디 06:1x: burst 마다 무장 4명 레벨업·진급(동전·보라 재료만, 가격 글자 있으면 tap 가드가 막음)
    seq = [(1237, 1760), (1341, 1528), (1101, 520)]
    for x, y in seq: subprocess.run([ADB, 'shell', f'am start -n {ACT} >/dev/null 2>&1; input tap {x} {y}']); time.sleep(2.5)
    for h in range(5):
        for _ in range(4): subprocess.run([ADB, 'shell', 'input tap 1467 1546']); time.sleep(1.6)
        im = shot()
        if im is not None and priceguard.price_near(1471, 414, 150, 40, img=im, log=lambda *a: None, pat=re.compile(r'진급')):
            if tap(1471, 1136, im): log('hero advance'); time.sleep(2.5); subprocess.run([ADB, 'shell', 'input tap 1472 330']); time.sleep(1.5)
        subprocess.run([ADB, 'shell', 'input tap 1931 1030']); time.sleep(2)
    for _ in range(2): subprocess.run([ADB, 'shell', 'input tap 1047 1740']); time.sleep(2)
    subprocess.run([ADB, 'shell', 'input tap 1937 1760']); time.sleep(2); log('heroes: level up round')

def avatar_lv(img):  # 14:2x 결과 화면 경험은 안 읽혀 왼쪽 위 아바타 레벨 숫자(모든 화면에 보임)를 흰 글자만 뽑아 3번 이어 붙여 OCR
    d = img[37:61, 995:1030]; got = []
    for t in (200, 215):
        th = np.where(d.min(axis=2) > t, 0, 255).astype(np.uint8); th = cv2.resize(th, None, fx=6, fy=6, interpolation=cv2.INTER_CUBIC)
        h, w = th.shape; can = np.full((h + 200, w * 3 + 320), 255, np.uint8)
        for k in range(3): can[100:100 + h, 100 + k * (w + 60):100 + k * (w + 60) + w] = th
        c = cv2.cvtColor(can, cv2.COLOR_GRAY2BGR); H2, W2 = c.shape[:2]; priceguard._cache.clear()
        got += re.findall(r'\d+', priceguard.price_near(W2 // 2, H2 // 2, W2 // 2, H2 // 2, img=c, log=lambda *a: None, pat=re.compile(r'.+')) or '')
    got = [x for x in got if 10 < int(x) < 200]
    return max(set(got), key=got.count) if got else None

def collect():  # 코디 07:4x: 오토수익은 '수익 수령' 해야 경험이 들어감 — 07:38 1시간 9분 미수령 발견. 전장 복귀 → 상자 → 창 제목 확인 → 수령
    for att in range(3):  # 08:1x 결과 화면(확인/다음 스테이지)이 덮고 있으면 상자가 안 보임 → 확인 → 주성 → 출정 순으로 전장 복귀 후 재시도
        pre = 'input tap 1241 1640; sleep 2; input tap 1067 1760; sleep 2.5; ' if att else ''
        subprocess.run([ADB, 'shell', f'am start -n {ACT} >/dev/null 2>&1; {pre}input tap 1937 1760']); time.sleep(3)
        subprocess.run([ADB, 'shell', 'input tap 1067 1420']); time.sleep(2.5); im = shot()
        if im is not None and priceguard.price_near(1471, 256, 200, 50, img=im, log=lambda *a: None, pat=re.compile(r'오토|수익')): break
    if im is not None and priceguard.price_near(1471, 256, 200, 50, img=im, log=lambda *a: None, pat=re.compile(r'오토|수익')):
        subprocess.run([ADB, 'shell', 'input tap 1671 1420']); time.sleep(3); im = shot()
        if im is not None and priceguard.price_near(1471, 650, 330, 60, img=im, log=lambda *a: None, pat=re.compile(r'초과|탐방|수령하')):  # 12/11 20:1x '탐방 초과' 확인 창 — 안 누르면 수령 안 됨(오후 내내 미수령), 이번 접속 숨김 체크 후 확인
            subprocess.run([ADB, 'shell', 'input tap 1299 848']); time.sleep(1); subprocess.run([ADB, 'shell', 'input tap 1663 994']); log('overflow confirm -> ok'); time.sleep(3)
        subprocess.run([ADB, 'shell', 'input tap 1472 330']); time.sleep(1.5)
        subprocess.run([ADB, 'shell', 'input tap 1471 1580']); log('auto income collected'); time.sleep(1.5); return True
    log('auto income window not found'); return False

def yield_fresh():
    try: return time.time() - os.path.getmtime(T + 'sh_yield') < 20
    except OSError: return False

def main(dur):
    end = time.time() + dur; n = 0; snap = 0
    try: main.lvexp = re.search(r'Lv \d+ 경험 \d+/\d+', open(T + 'toy_state.txt', encoding='utf-8').read()).group(0)  # 재시작해도 마지막 레벨·경험 유지
    except Exception: pass
    while time.time() < end:
        if payguard.vending_guard('tybot', log): continue
        now = time.time(); bs = getattr(main, 'bs', 0)  # 코디 02:2x: 15분마다 3분만 토이 삼국(방치 수령·도전), 나머지는 SH
        bl_ = getattr(main, 'blen', 1800)
        if os.path.exists(T + 'shbot.hold') and bs: main.blen = bl_ = now - bs + 3600  # 코디 20:01: SH 정지 중엔 토이 메인 계속(burst 끝내고 SH 로 넘기지 않음)
        if now - bs >= bl_ + 900 or (now - bs > bl_ + 20 and yield_fresh()):  # 코디 06:4x: 토이 메인 30분, SH 는 키트 확인·전투 최대 15분(키트 부족이면 바로 토이로)
            main.blen = 1800; main.bs = bs = now; open(T + 'sh.pause', 'w').write('toy'); log('toy burst start', main.blen, 's')
            for l in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines():  # SH 를 최근앱에서 내려 메모리 확보(force-stop 아님)
                if 'games.midnite.sid' in l and 'taskId=' in l: subprocess.run([ADB, 'shell', 'am stack remove ' + l.split('taskId=')[1].split(':')[0]]); log('SH task removed (memory)')
            try: main.col = time.time() if collect() else time.time() - 840
            except Exception as e: log('collect error', e)
            try: heroes()
            except Exception as e: log('heroes error', e)
        if now - bs > getattr(main, 'blen', 1800):
            if os.path.exists(T + 'sh.pause') and open(T + 'sh.pause').read().strip() == 'toy':
                li = shot()  # 코디 06:0x: burst 끝마다 레벨 칸 저장(작은 숫자라 OCR 불가 → 보고 때 눈으로)
                if li is not None: cv2.imwrite(T + 'ty_lv.png', cv2.resize(li[20:110, 840:1100], None, fx=2, fy=2)); log('toy Lv snapshot t1/ty_lv.png')
                os.remove(T + 'sh.pause'); subprocess.run([ADB, 'shell', 'am start -n games.midnite.sid/com.singular.unitybridge.SingularUnityActivity >/dev/null 2>&1']); log('toy burst end -> SH')
            time.sleep(10); continue
        ta = top_act()
        if PKG not in ta:
            if 'midnite' in ta and 'AdActivity' not in ta and 'applovin' not in ta.lower() or 'launcher' in ta:
                subprocess.run([ADB, 'shell', f'am start -n {ACT} >/dev/null 2>&1']); log('toy front'); time.sleep(4)
            else: time.sleep(5)
            continue
        img = shot()
        if img is None: time.sleep(3); continue
        sm_ = cv2.resize(img[:, 737:2207], (49, 61)).astype(int)  # 코디 07:4x: 같은 화면 90초면 멈춤(연결 끊김, 오늘 3회) → 최근앱 제거·재실행
        if getattr(main, 'fz', None) is not None and abs(sm_ - main.fz).mean() < 1.5:
            if time.time() - main.fz_at > 90:
                for l in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines():
                    if PKG in l and 'taskId=' in l: subprocess.run([ADB, 'shell', 'am stack remove ' + l.split('taskId=')[1].split(':')[0]])
                time.sleep(3); subprocess.run([ADB, 'shell', f'monkey -p {PKG} -c android.intent.category.LAUNCHER 1'], capture_output=True); log('frozen 90s -> relaunch'); main.fz = None; time.sleep(45); continue
        else: main.fz = sm_; main.fz_at = time.time()
        if time.time() - getattr(main, 'col', time.time()) > 900:
            main.col = time.time()
            if not collect(): main.col = time.time() - 840  # 12:1x 6-7 보스전(15턴) 중엔 상자가 안 열려 10:08 뒤 2시간 미수령 → 실패하면 1분 뒤 재시도
            continue  # burst 중 15분마다 수령
        main.col = getattr(main, 'col', time.time())
        if time.time() - getattr(main, 'hr_at', time.time()) > 1800:  # 코디 20:01: 메인 중 30분마다 무장 레벨업·진급
            main.hr_at = time.time()
            try: heroes()
            except Exception as e: log('heroes error', e)
            continue
        main.hr_at = getattr(main, 'hr_at', time.time())
        if time.time() - snap > 300:
            snap = time.time(); cv2.imwrite(T + 'ty_now.jpg', cv2.resize(img[:, 737:2207], (735, 920))); log('snapshot')
        if time.time() - getattr(main, 'st_at', 0) > 60:  # 코디 07:1x: 결과 화면 '레벨: N / 경험치: a/b' 를 읽어 progress 용 파일로
            t_ = priceguard.price_near(1560, 1042, 260, 50, img=img, log=lambda *a: None, pat=re.compile(r'\d+\s*/\s*\d+'))
            if t_:
                main.st_at = time.time(); m1 = re.search(r'(\d+)\s*/\s*(\d+)', t_); lv_ = re.search(r'레벨\D{0,3}(\d+)', t_)
                main.lvexp = f"Lv {lv_.group(1) if lv_ else getattr(main, 'lv', '?')} 경험 {m1.group(1)}/{m1.group(2)}"; main.lv = lv_.group(1) if lv_ else getattr(main, 'lv', '?')  # 결과 화면은 순식간에 지나가 가끔만 읽힘 → 레벨·경험만, 스테이지·연패는 전장 미니맵에서
        if priceguard.price_near(1472, 920, 700, 900, img=img, log=lambda *a: None):
            main.pc = getattr(main, 'pc', 0) + 1; k = main.pc % 3
            auto_ = priceguard.price_near(1471, 256, 200, 50, img=img, log=lambda *a: None, pat=re.compile(r'오토|수익'))
            if not auto_: k = 0 if main.pc % 3 else 3  # 상점 등 다른 가격 화면: BACK, 3번째마다 왼쪽 아래 뒤로 화살표(가드)
            if k == 3 and tap(1047, 1696, img): log('price screen -> back arrow (guarded)'); time.sleep(3); continue  # 01:54 오토수익 창(위 배너 16000KRW)은 BACK 으로 안 닫힘 → 가격에서 먼 '수익 수령'·아래 X 를 가드 거쳐 탭
            if k == 1 and tap(1671, 1420, img): log('price screen -> collect income (guarded)')
            elif k == 2 and tap(1471, 1580, img): log('price screen -> close X (guarded)')
            else: subprocess.run([ADB, 'shell', 'input keyevent 4']); log('price on screen -> BACK')
            time.sleep(3); continue
        r_ = img[1480:1570, 1750:1850].reshape(-1, 3).astype(int)  # 전장 '도전' 노란 원 — 없으면 메뉴 화면
        field = ((r_[:, 2] > 200) & (r_[:, 1] > 150) & (r_[:, 0] < 120)).mean() > 0.3
        main.off = 0 if field else getattr(main, 'off', 0) + 1
        if field and time.time() - getattr(main, 'ms_at', 0) > 60:  # 코디 09:0x: 결과 화면이 안 읽혀 toy_state 가 멈춤 → 전장 오른쪽 위 미니맵 '…6-5' 로 스테이지, 같은 스테이지 출전 횟수로 연패 추정
            main.ms_at = time.time(); sg_ = re.search(r'(\d+)\s*-\s*(\d+)', priceguard.price_near(1847, 216, 240, 30, img=img, log=lambda *a: None, pat=re.compile(r'\d+\s*-\s*\d+')) or '')
            if sg_:
                stg = f'{sg_.group(1)}-{sg_.group(2)}'
                if stg != getattr(main, 'lstg', None): main.lstg = stg; main.tries = 0; main.ls = 0; main.wall = False
                ls = max(0, getattr(main, 'tries', 0) - 1)
                if ls >= 3 and getattr(main, 'ls', 0) < 3:
                    log('toy 3 losses at', stg, '-> power-up round'); open(T + 'decision.log', 'a').write(time.strftime('%H:%M') + f' toy 3연패 {stg} → 편성·무장 레벨업·진급 한 바퀴' + chr(10))
                    try: heroes()
                    except Exception as e: log('heroes error', e)
                if ls >= 6 and not getattr(main, 'wall', False):
                    main.wall = True; open(T + 'decision.log', 'a').write(time.strftime('%H:%M') + f' toy wall {stg} (6연패) → 방치만(오토수익 수령), 30분마다 1회 재도전' + chr(10)); log('toy wall', stg)
                main.ls = ls
                al = avatar_lv(img)
                if al and al != getattr(main, 'alv', None):
                    if getattr(main, 'alv', None): open(T + 'decision.log', 'a').write(time.strftime('%H:%M') + f' 토이 레벨업 Lv{al}' + chr(10))
                    main.alv = al
                line = f"toy Lv {getattr(main, 'alv', '?')} ({getattr(main, 'lvexp', '?')}) 스테이지 {stg}{' 연패' + str(ls) if ls else ' 진행'}{' 벽' if getattr(main, 'wall', False) else ''}"
                open(T + 'toy_state.txt', 'w', encoding='utf-8').write(time.strftime('%H:%M ') + line); log(line)
        if main.off and main.off % 12 == 0 and not priceguard.price_near(1471, 206, 120, 30, img=img, log=lambda *a: None, pat=re.compile(r"번째s*턴")) and tap(1047, 1740, img): log('menu screen -> back arrow'); time.sleep(3); continue  # 02:1x 홍길동 화면에 갇힘
        n += 1; x, y, nm = CYCLE[n % len(CYCLE)]
        if getattr(main, 'wall', False) and nm in ('challenge', 'sortie', 'next stage', 'auto formation') and time.time() - getattr(main, 'wall_try', 0) < 1800: time.sleep(2); continue  # 벽: 도전 안 함(30분마다 1회만)
        if getattr(main, 'wall', False) and nm == 'sortie': main.wall_try = time.time()
        if tap(x, y, img) and nm != 'empty':
            log(nm)
            if nm == 'sortie' and not field: main.tries = getattr(main, 'tries', 0) + 1  # 편성 화면(전장 아님)에서 출전 = 한 번 도전
        time.sleep(2.5)

if __name__ == '__main__':
    import botlock; botlock.take('tybot'); main(int(sys.argv[1]))
