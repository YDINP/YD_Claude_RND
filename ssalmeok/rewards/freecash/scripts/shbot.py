# Superheroes Idle RPG(games.midnite.sid) 방치 보조: 초록이 된 강화 버튼(체력·공격·특수 공격·수입)만 누름.
# 아래 배너(y>1650)·광고 화면 가운데는 안 누름. 게임 화면 = SingularUnityActivity 만, 그 밖은 1분 뒤 재시작.
import subprocess, time, sys, re
import cv2, numpy as np
import priceguard

ADB = 'adb'
PKG = 'games.midnite.sid'
import os
# 이동식 창(420,30,2940,1835) 기준 기본값(12/10 03:10 실측), 전체 화면이면 SH_UPG="1181,1379,1576,1773" SH_Y=1515 SH_CARD=1472,1200
UPG = [int(v) for v in os.environ.get('SH_UPG', '1352,1545,1735,1927').split(',')]
UPG_Y = int(os.environ.get('SH_Y', '1550'))
CARDS = [tuple(int(v) for v in c.split(',')) for c in os.environ.get('SH_CARD', '1670,1262').split(';')]
FOCUS = 'D:/Temp/freecash-work/t1/pf.focus'
SHTURN = int(os.environ.get('SH_TURN', '120'))
FS = os.environ.get('SH_FS') == '1'  # 진짜 전체 화면(windowingMode 1): 세로 배치(12/10 04:51 실측)
HQ_REG = (1585, 1630, 1240, 1410) if FS else (1630, 1690, 1450, 1620)
S_BTN = (1470, 1607) if FS else (1680, 1652)
MIS_REG = (160, 330, 2000, 2160) if FS else (245, 395, 2730, 2895)
MIS_TAP = (2075, 238) if FS else (2812, 320)
COMBO = (1470, 1050) if FS else (1670, 1107)  # 180초 중 이 게임 몫, 나머지는 슬라임
PAUSE = 'D:/Temp/freecash-work/t1/sh.pause'

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def shot():
    b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    priceguard.LAST = cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None
    return priceguard.LAST

def top_act():
    p = subprocess.run([ADB, 'shell', 'dumpsys activity activities | grep topResumedActivity'], capture_output=True, text=True)
    acts = [l.split()[2] for l in p.stdout.splitlines() if 'slimeidle' not in l and 'yzlmkr' not in l and len(l.split()) > 2]  # 12/11 우와 모험단 작은 창도 제외
    return acts[0] if acts else ''

def kits(img):  # 위 막대 의료 키트 «N/16» 의 N — kitocr.py 를 따로 띄워 읽음(봇 메모리 2GB→수백 MB). 못 읽으면 None
    try:
        f = 'D:/Temp/freecash-work/t1/kit_now.png'; cv2.imencode('.png', img)[1].tofile(f)
        t = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kitocr.py'), f], capture_output=True, text=True, timeout=60).stdout.strip().splitlines()
        return int(t[-1]) if t and t[-1].isdigit() else None
    except Exception: return None

def ventures_claim():  # 키트 대기 중(코디 14:25): 벤처스 매일·주간 탭의 초록 «청구하기» 만 한 줄씩(청구 뒤 같은 자리가 노란 «VIP로 업그레이드» 로 바뀜 → 매번 다시 확인, 14:28 VIP 창 뜬 원인)
    open(FOCUS, 'w').write(str(time.time()))
    A = f'am start -n {PKG}/com.singular.unitybridge.SingularUnityActivity >/dev/null 2>&1; sleep 1; '
    subprocess.run([ADB, 'shell', A + 'input tap 1640 1605']); time.sleep(3); n = 0
    if 'SingularUnityActivity' not in top_act(): return
    for tab in (1366, 1574):  # 매일 · 주간
        subprocess.run([ADB, 'shell', A + f'input tap {tab} 226']); time.sleep(2)
        for _ in range(6):
            m = shot(); hit = None
            for y in (408, 574, 740, 906, 1074, 1240, 1406):
                if m is not None and green(m[y, 1660]) and green(m[y, 1790]) and not priceguard.price_near(1724, y, 120, 40, img=m, log=log): hit = y; break
            if not hit: break
            subprocess.run([ADB, 'shell', A + f'input tap 1724 {hit}']); time.sleep(3); subprocess.run([ADB, 'shell', A + 'input tap 1474 1246']); time.sleep(2); n += 1
            open(FOCUS, 'w').write(str(time.time()))
    subprocess.run([ADB, 'shell', A + f'input tap {S_BTN[0]} {S_BTN[1]}']); time.sleep(2)  # 벤처스 화면에 남으면 파란 판을 티켓 팝업으로 오인(16:51)
    log('ventures daily/weekly: claimed', n)

def kit_gate(img, need):  # 코디 11:08: 키트 3개(쓰러진 수만큼) 모일 때까지 SH 차례를 슬라임에. 키트 0 + 광고 가능이면 통과(팝업→광고)
    k = kits(img)
    if k is None: time.sleep(1.5); k = kits(shot())  # 창이 막 닫혀 어두운 화면이면 못 읽음(12:58 본사 화면에서 키트 0 인데 회복 탭) → 한 번 더
    if k is None: return True
    if k == 0 and time.time() - getattr(main, 'mk_ad', 0) > 1800 and getattr(main, 'ad_day', '') != time.strftime('%m%d'): return True  # 오늘 광고 기회 다 쓰면(파란 티켓 팝업 '아니오') 키트 0 에서 팝업 반복 안 함(16:16~21)
    if k >= min(3, need): return True
    if time.time() > getattr(main, 'vd_next', 0): main.vd_next = time.time() + 1800; ventures_claim()
    main.nb = 0; main.mk_wait = time.time() + 120; log('kits', k, '< need', min(3, need), '-> wait (slime turn)'); return False

def al_fail():  # 키트 보상형 AppLovin 이 X 없이 끝나 보상 못 받음 → 2회 연속이면 그날 키트 광고 중단, 무료 키트원만(코디 16:4x)
    if time.time() - getattr(main, 'mk_ad', 0) > 600: return
    main.al_fails = getattr(main, 'al_fails', 0) + 1; log('medkit applovin fail', main.al_fails)
    if main.al_fails >= 1:  # 코디 20:3x: AppLovin X 미출현 1회면 그날 키트 광고 중단
        main.ad_day = time.strftime('%m%d'); open('D:/Temp/freecash-work/t1/sh_adstop.txt', 'w').write(main.ad_day); log('medkit ads stopped for today')

def storyline_claim():  # 벤처스 스토리라인 미션 초록 청구 + 상자(30분마다)
    subprocess.run([ADB, 'shell', 'input tap 1640 1605']); time.sleep(3)
    if 'SingularUnityActivity' in top_act():
        subprocess.run([ADB, 'shell', 'input tap 1780 226']); time.sleep(2)
        subprocess.run([ADB, 'shell', 'input tap 1474 1380']); time.sleep(2); m = shot(); n = 0
        for y in (580, 744, 910, 1076):  # 미션 줄마다 오른쪽 버튼: 초록 «청구하기» 만(노란 «VIP로 업그레이드» 는 유료라 안 누름)
            if m is not None and green(m[y, 1660]) and green(m[y, 1790]):
                tap(1724, y); time.sleep(4); tap(1474, 1246); time.sleep(2); n += 1; m = shot()
        subprocess.run([ADB, 'shell', 'input tap 1474 150']); time.sleep(2); b = shot()
        for bx in (1316, 1476, 1630, 1790):  # 상자 위 빨간 점 = 열 수 있음
            if b is not None and ((b[1440:1475, bx + 10:bx + 50, 2] > 200) & (b[1440:1475, bx + 10:bx + 50, 1] < 60)).sum() > 20:
                tap(bx, 1490); time.sleep(2); tap(1474, 700); time.sleep(4); tap(1474, 1246); time.sleep(3); n += 1; b = shot()
        log('storyline: claimed', n)

def safe_continue():  # 21:46 여정 보상 뒤 맹목 '계속하기' 탭 직후 Play 스토어 열림 → 그 자리에 가격·광고 글자가 있으면 안 누름
    m = shot()
    if m is None or 'SingularUnityActivity' not in top_act(): log('safe_continue: not game screen -> skip'); return
    if priceguard.price_near(1474, 1246, img=m, log=log) or priceguard.ad_near(1474, 1246, img=m, log=log): log('safe_continue: price/ad text -> skip'); return
    subprocess.run([ADB, 'shell', 'input tap 1474 1246'])

def sh_back():  # 뒤로는 포커스가 SH 일 때만(슬라임에 가면 종료 대화상자, 08:34·07:3x)
    if 'midnite' in (subprocess.run([ADB, 'shell', 'dumpsys window | grep mCurrentFocus'], capture_output=True, text=True).stdout.splitlines() or [''])[-1]:
        subprocess.run([ADB, 'shell', 'input keyevent 4'])

def tap(x, y):
    if FS and y > 1650: log('SKIP tap in bottom banner', x, y); return  # 하단 광고 배너(설치하기) 절대 금지(코디 13:25)
    if priceguard.price_near(int(x), int(y), log=log): return  # 가격 글자 근처는 안 누름(06:06 결제 시트)
    subprocess.run([ADB, 'shell', (f'input tap {int(x)} {int(y)}' if FS else f'input tap 2650 900; sleep 0.3; input tap {int(x)} {int(y)}')])  # 전체 화면에선 2650,900 이 커진 슬라임 창일 수 있어 안 누름

AUTO_REF = cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', 'sh_auto.png'), np.uint8), 1)
def in_battle(img):  # 전체 화면 전투(본편·도전): 카드 왼쪽 위 «AUTO» 글자가 밝게 보임. 팝업이 덮으면 어두워져 점수 0.5 이상
    return cv2.matchTemplate(img[985:1047, 1120:1245], AUTO_REF, cv2.TM_SQDIFF_NORMED).min() < 0.15

def green(px):
    b, g, r = (int(v) for v in px)
    return g > 170 and g - r > 80 and g - b > 80

def mc_first():  # MC 에너지 10 이상이고 막힘·손 표시 없고 상태가 10분 안이면 SH 는 쉼
    t1 = 'D:/Temp/freecash-work/t1/'
    if any(os.path.exists(t1 + f) for f in ('mc_stuck.on', 'mc.manual')): return False
    try:
        if time.time() - os.path.getmtime(t1 + 'mc_state.txt') > 600: return False
        m = re.search(r' energy (\d+)', open(t1 + 'mc_state.txt', encoding='utf-8').read())
    except OSError: return False
    return bool(m) and int(m.group(1)) >= 10


def main(dur):
    end = time.time() + dur; since = None; n = 0; idle = 0
    try:  # 재시작해도 최근 실패 기억(sh_fail.log 의 오늘 시각)
        import datetime; today = datetime.date.today()
        main.fails = [datetime.datetime.combine(today, datetime.time.fromisoformat(l.split()[0])).timestamp() for l in open('D:/Temp/freecash-work/t1/sh_fail.log') if l[:2].isdigit()]
    except (OSError, ValueError): pass
    try:  # 마지막 의료 키트 광고 시각(30분 규칙)
        ts = [l.split()[0] for l in open('D:/Temp/freecash-work/t1/sh_ads.log') if 'medkit ad start' in l]
        if ts: main.mk_ad = datetime.datetime.combine(datetime.date.today(), datetime.time.fromisoformat(ts[-1])).timestamp()
    except (OSError, ValueError, NameError): pass
    try: main.ad_day = open('D:/Temp/freecash-work/t1/sh_adstop.txt').read().strip()  # 재시작해도 '오늘 키트 광고 중단' 유지
    except OSError: pass
    while time.time() < end:
        if os.path.exists(PAUSE): since = None; time.sleep(10); continue
        if mc_first(): since = None; time.sleep(30); continue  # 12/20 18:5x 사용자: MC L21 최우선 — MC 에너지 대기 중에만 SH
        if os.path.exists('D:/Temp/freecash-work/t1/sh_slime_first'):  # 코디 18:1x: 슬라임 공격 해제(체력 1500)까지 SH 회복·전투 중지, 30분마다 무료 보상만, 포커스는 전부 슬라임
            if time.time() > getattr(main, 'sf_next', 0):
                main.sf_next = time.time() + 1800; open(FOCUS, 'w').write(str(time.time()))
                subprocess.run([ADB, 'shell', f'am start -n {PKG}/com.singular.unitybridge.SingularUnityActivity'], capture_output=True); time.sleep(2)
                if 'SingularUnityActivity' in top_act(): ventures_claim(); storyline_claim(); subprocess.run([ADB, 'shell', f'input tap {S_BTN[0]} {S_BTN[1]}']); log('slime-first: free claims done')
            open('D:/Temp/freecash-work/t1/sh_yield', 'w').write(str(time.time())); time.sleep(5); continue
        if os.path.exists('D:/Temp/freecash-work/t1/sl_busy') and time.time() - os.path.getmtime('D:/Temp/freecash-work/t1/sl_busy') < 20: time.sleep(3); continue  # slbot 잡일(장비·광산·패스) 중
        if time.time() < getattr(main, 'mk_wait', 0):  # 전멸+키트 0+광고 불가 → 키트 찰 때까지 SH 차례를 슬라임에 넘김(코디 09:50)
            open('D:/Temp/freecash-work/t1/sh_yield', 'w').write(str(time.time())); time.sleep(5); continue
        ph = time.time() % 180
        if ph >= SHTURN: time.sleep(min(10, 180 - ph)); continue
        open(FOCUS, 'w').write(str(time.time()))
        if time.time() > getattr(main, 'sw_next', 0):  # 슬라임 작은 창이 SH 재실행·스토어 뒤 커지면 원래 자리로(1분마다 확인)
            main.sw_next = time.time() + 60
            for l in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines():
                if 'slimeidle' in l and 'taskId=' in l and 'bounds=[5,1180][406,1830]' not in l:
                    subprocess.run([ADB, 'shell', 'am task resize ' + l.split('taskId=')[1].split(':')[0] + ' 5 1180 406 1830']); log('slime window restored')
        if 'slimeidle' in (subprocess.run([ADB, 'shell', 'dumpsys window | grep mCurrentFocus'], capture_output=True, text=True).stdout.splitlines() or [''])[-1] and not any(k in top_act() for k in ('applovin', 'AdActivity')):  # 광고 중 am start 는 SH 를 광고 위로 올려 키트 팝업 '아니오'를 누르게 함(10:17:47)  # 포커스가 슬라임이면 SH 가 탭을 안 받음(#011 튜토리얼 멈춤의 원인)
            subprocess.run([ADB, 'shell', f'am start -n {PKG}/com.singular.unitybridge.SingularUnityActivity'], capture_output=True); time.sleep(2); log('focus -> SH')
        ta = top_act()
        if ('AdActivity' in ta or 'applovin' in ta.lower()) and time.time() - getattr(main, 'mk_pending', 0) < 60:  # 키트 광고가 실제로 뜸 → 30분 규칙 시각 기록
            main.mk_pending = 0; main.mk_ad = time.time(); main.rw_until = time.time() + 45; open('D:/Temp/freecash-work/t1/sh_ads.log', 'a').write(time.strftime('%H:%M:%S') + ' medkit ad start' + chr(10)); log('medkit ad started')
        if PKG not in ta or 'SingularUnityActivity' not in ta:
            if 'com.combo.knockout' in ta and os.path.exists('D:/Temp/freecash-work/t1/kn_busy') and time.time() - os.path.getmtime('D:/Temp/freecash-work/t1/kn_busy') < 30:  # Knock Out 판 진행 중(최대 4분) → 끝날 때까지 SH 복귀 미룸(코디 23:3x)
                if time.time() - getattr(main, 'knb_log', 0) > 120: main.knb_log = time.time(); log('knockout mid-level -> SH front deferred')
                time.sleep(10); since = None; continue
            if 'com.combo.knockout' in ta and 'AdActivity' not in ta and 'applovin' not in ta.lower():  # 키트 대기 중 Knock Out 이 앞에 있음 → 키트 차면 SH 를 바로 앞으로(코디 23:1x)
                subprocess.run([ADB, 'shell', f'am start -n {PKG}/com.singular.unitybridge.SingularUnityActivity'], capture_output=True); log('knockout on top -> SH front'); time.sleep(3); since = None; continue
            since = since or time.time(); main.last_ta = ta; log('not game screen', ta, int(time.time() - since))
            if 'GrantPermissionsActivity' in ta and time.time() > getattr(main, 'perm_next', 0):  # SH 재실행마다 권한 팝업(16:14·16:43·17:09) → '허용 안함' 글자를 확인한 버튼만 탭(허용은 절대 금지, 코디 17:1x)
                main.perm_next = time.time() + 20
                x = subprocess.run([ADB, 'shell', 'uiautomator dump /sdcard/sh_perm.xml >/dev/null 2>&1; cat /sdcard/sh_perm.xml'], capture_output=True, text=True, encoding='utf-8', errors='ignore').stdout
                for nd in re.findall(r'<node [^>]*>', x):
                    tx = re.search(r' text="([^"]*)"', nd); rid = re.search(r'resource-id="([^"]*)"', nd); bd = re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', nd)
                    t_ = tx.group(1) if tx else ''
                    if bd and re.fullmatch(r"\s*(허용 안함|허용 안 함|거부|Don.t allow|Deny)\s*", t_) and not re.search(r'allow_button|allow_foreground|allow_always|allow_one_time', rid.group(1) if rid else ''):
                        a, b, c, d = map(int, bd.groups()); subprocess.run([ADB, 'shell', f'input tap {(a + c) // 2} {(b + d) // 2}']); log('permission popup: deny', repr(t_)); time.sleep(2); break
                else: log('permission popup: deny button not found')
                continue
            if 'com.android.vending' in ta and not os.path.exists('D:/Temp/freecash-work/t1/applovin.flag') or 'com.android.vending' in ta and time.time() - os.path.getmtime('D:/Temp/freecash-work/t1/applovin.flag') > 60:
                # Play 스토어가 최상위(광고 클릭 등): 어떤 탭도 금지. 뒤로 1회 → 남으면 스토어 작업 제거 → SH 앞으로 (코디 06:43)
                sh_back(); time.sleep(3)
                if 'com.android.vending' in top_act():
                    for l in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines():
                        if 'com.android.vending' in l and 'taskId=' in l: subprocess.run([ADB, 'shell', 'am stack remove ' + l.split('taskId=')[1].split(':')[0]])
                    subprocess.run([ADB, 'shell', f'am start -n {PKG}/com.singular.unitybridge.SingularUnityActivity'], capture_output=True)
                    log('store: removed task, SH to front')
                else: log('store: back')
                time.sleep(3); continue
            if time.time() - since > 300 and 'applovin' not in ta.lower():  # 5분 넘게 게임 화면 아님 → 앞으로 가져오기
                # 강제 종료 금지: 저장 전 진행이 되돌아감(12/10 03:57 미션 #011→#005). 앞으로 가져오기만
                subprocess.run([ADB, 'shell', f'am start --windowingMode {1 if FS else 5} -n {PKG}/com.singular.unitybridge.SingularUnityActivity'], capture_output=True); time.sleep(8)
                t = [l.split('taskId=')[1].split(':')[0] for l in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines() if PKG in l and 'taskId=' in l]
                if t and not FS: subprocess.run([ADB, 'shell', f'am task resize {t[0]} 420 30 2940 1835'])
                log('restart app'); since = None; time.sleep(25)
            else:
                el = int(time.time() - since)
                if 'applovin' in ta.lower() and FS and el >= 30 and time.time() - getattr(main, 'mk_ad', 0) < 300:  # 보상형 키트 광고(AppLovin): 끝나면 X 가 뜸 → 스토어 넘기기 전에 X 만 확인(10:17·10:50 3분 재실행으로 보상 놓침)
                    xi = shot()
                    if xi is not None and xi[140, 2876].min() > 170 and xi[140, 2850].max() < 120:
                        subprocess.run([ADB, 'shell', 'input tap 2876 140']); main.al_fails = 0; log('applovin rewarded: X'); time.sleep(3); continue
                    if xi is not None and el // 30 != getattr(main, 'al_shot', -1): main.al_shot = el // 30; cv2.imencode('.jpg', cv2.resize(xi, (1472, 920)))[1].tofile(f'D:/Temp/freecash-work/t1/sh_al_{el // 30 * 30}.jpg')  # X 자리 학습용
                    if el < 170: time.sleep(4); continue
                if 'applovin' in ta.lower() and el >= 120 and time.time() > getattr(main, 'al_next', 0):
                    # AppLovin: 뒤로 무시·X 없음 → 왼쪽 위 «▶| Google Play»(스토어) → 뒤로 1 → 끝 화면 오른쪽 위 X (arbot 검증 순서, 설치·광고 가운데 금지)
                    main.al_next = time.time() + 60
                    open('D:/Temp/freecash-work/t1/applovin.flag', 'w').write(str(time.time()))  # payguard 정지 생략
                    subprocess.run([ADB, 'shell', 'input tap 60 128' if FS else 'input tap 550 212']); log('applovin: skip to store')
                    for _ in range(10):
                        time.sleep(1)
                        if 'vending' in top_act(): break
                    # 스토어가 이동식 창 작업으로 따로 뜸 → 뒤로 대신 그 작업을 최근 앱에서 뺌. 끝 화면 X 자리 탭은 광고를 눌러 스토어를 또 엶(04:08) → 안 누름
                    vt = [l.split('taskId=')[1].split(':')[0] for l in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines() if 'com.android.vending' in l and 'taskId=' in l]
                    for t in vt: subprocess.run([ADB, 'shell', f'am stack remove {t}'])
                    if vt: log('applovin: store task removed', vt)
                    if vt and FS:  # 전체 화면: 스토어 다녀오면 오른쪽 위 X 가 생김(05:24 확인) → X, 커진 슬라임 창은 원래 자리로
                        time.sleep(3); xi = shot()
                        if xi is not None and xi[140, 2876].min() > 170 and xi[140, 2850].max() < 120:  # 흰 × + 어두운 원이 보일 때만(없는데 누르면 광고 눌려 스토어 다시 열림, 08:24)
                            subprocess.run([ADB, 'shell', 'input tap 2876 140']); log('applovin: X'); time.sleep(3)
                            if 'applovin' not in top_act().lower(): since = None; continue  # X 로 닫혔는데 바로 아래 3분 규칙이 최근 앱 제거·재실행까지 함(17:19:11→16)
                        else:
                            log('applovin: no X yet')
                            ni = priceguard.price_near(1650, 1530, 300, 80, img=xi, log=lambda *a: None, pat=re.compile(r'Not interested|관심 없음')) if xi is not None else None
                            if ni: subprocess.run([ADB, 'shell', 'input tap 1650 1530']); log('applovin: end card not interested'); time.sleep(3)  # 끝 카드 «Not interested»(설치 아님) 뒤에 X 가 뜸(11:35 수동 확인)
                        st = [l.split('taskId=')[1].split(':')[0] for l in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines() if 'slimeidle' in l and 'taskId=' in l]
                        if st: subprocess.run([ADB, 'shell', f'am task resize {st[0]} 5 1180 406 1830'])
                        time.sleep(3)
                        if el <= (300 if time.time() - getattr(main, 'mk_ad', 0) < 600 else 180): continue  # 보상형 키트 광고는 5분까지 X 기다림(12:54 3분 재실행으로 보상 놓침) / 3분 넘으면 아래 재실행으로(08:29 X 없이 계속 돌던 것)
                    if el > (300 if time.time() - getattr(main, 'mk_ad', 0) < 600 else 180):  # 이 광고는 X 가 안 나옴 → 3분이면 최근 앱 제거·재실행(코디 04:45, 저장 유도가 있어 손실 작음)
                        t = [l.split('taskId=')[1].split(':')[0] for l in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines() if PKG in l and 'taskId=' in l]
                        if t:
                            subprocess.run([ADB, 'shell', f'am stack remove {t[0]}']); log('applovin 3min: removed from recents'); al_fail()  ; open('D:/Temp/freecash-work/t1/sh_ads.log', 'a').write(time.strftime('%H:%M:%S') + ' applovin ' + str(el) + chr(10)); time.sleep(3)
                            subprocess.run([ADB, 'shell', f'am start --windowingMode {1 if FS else 5} -n {PKG}/com.singular.unitybridge.SingularUnityActivity'], capture_output=True); time.sleep(8)
                            t2 = [l.split('taskId=')[1].split(':')[0] for l in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines() if PKG in l and 'taskId=' in l]
                            if t2 and not FS: subprocess.run([ADB, 'shell', f'am task resize {t2[0]} 420 30 2940 1835'])
                            since = None
                    continue
                if 'AdActivity' in ta and FS and el >= 30 and time.time() > getattr(main, 'ga_next', 0) and time.time() > getattr(main, 'rw_until', 0):  # 구글 광고 왼쪽 위 흰 원 «▶|»(건너뛰기/닫기) — 뒤로에 안 닫혀 5분 재시작(12:00·12:18·12:30)
                    gi = shot(); main.ga_next = time.time() + 15
                    if gi is not None and ((gi[160, 812].min() > 235 and gi[184, 790].min() > 235 and gi[184, 812].max() < 90 and 220 < gi[184, 2000].mean() < 245) or (gi[184, 812].min() > 170 and gi[160, 812].max() < 70 and gi[184, 790].max() < 70 and gi[184, 770].max() < 70)):  # 흰 원+검은 아이콘(12:30) 또는 어두운 원+흰 아이콘(14:42 Lords Mobile)
                        subprocess.run([ADB, 'shell', 'input tap 812 184']); log('google ad: skip/close'); time.sleep(3); continue
                    if gi is not None:  # 오른쪽 위 어두운 원 «▶|»(17:06 트릭컬 광고, 3분 갇힘) — 흰 글리프 조금 + 원 대부분 어두움
                        b = gi[164:204, 2110:2150].astype(int); wh = (b.min(axis=2) > 200).sum(); dk = (b.max(axis=2) < 80).sum()
                        if 40 < wh < 300 and dk > 900: subprocess.run([ADB, 'shell', 'input tap 2130 184']); log('google ad: right skip', wh, dk); time.sleep(3); continue
                if 'AdActivity' in ta and FS and el >= 30 and time.time() > getattr(main, 'gc_next', 0) and time.time() > getattr(main, 'rw_until', 0):  # 구글 광고 위 띠 «Close | 설치하기»(16:27 한게임포커, 5분 갇힘): Close 글자만 확인 후 탭, 설치하기(x≥1850)는 안 닿게 좁게 읽음
                    gi = shot(); main.gc_next = time.time() + 20
                    if gi is not None and priceguard.price_near(1674, 150, 90, 30, img=gi, log=lambda *a: None, pat=re.compile(r'^\s*(Close|닫기)\s*$')) and not priceguard.price_near(1674, 150, 90, 30, img=gi, log=lambda *a: None, pat=priceguard.AD):
                        subprocess.run([ADB, 'shell', 'input tap 1674 150']); log('google ad: top Close'); time.sleep(3); continue
                    if gi is not None and priceguard.price_near(1472, 1634, 120, 30, img=gi, log=lambda *a: None, pat=re.compile(r'^\s*(Close|닫기)\s*$')) and not priceguard.price_near(1472, 1634, 120, 30, img=gi, log=lambda *a: None, pat=priceguard.AD):
                        subprocess.run([ADB, 'shell', 'input tap 1472 1634']); log('google ad: end card Close'); time.sleep(3); continue  # 22:37 섯다 끝 카드: 설치하기 아래 'Close' 글자(3분 갇힘)
                if 'AdActivity' in ta and el > (300 if time.time() - getattr(main, 'mk_ad', 0) < 600 else 180):  # 구글 광고 3분 넘게 안 닫힘 → 최근 앱 제거·재실행(force-stop 아님, 코디 16:34)
                    t = [l.split('taskId=')[1].split(':')[0] for l in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines() if PKG in l and 'taskId=' in l]
                    if t:
                        cv2.imencode('.jpg', cv2.resize(shot(), (1472, 920)))[1].tofile('D:/Temp/freecash-work/t1/sh_ga_stuck.jpg')
                        subprocess.run([ADB, 'shell', f'am stack remove {t[0]}']); log('google ad 3min: removed from recents'); open('D:/Temp/freecash-work/t1/sh_ads.log', 'a').write(time.strftime('%H:%M:%S') + ' google stuck ' + str(el) + chr(10)); time.sleep(3)
                        subprocess.run([ADB, 'shell', f'am start --windowingMode {1 if FS else 5} -n {PKG}/com.singular.unitybridge.SingularUnityActivity'], capture_output=True); time.sleep(8)
                        st = [l.split('taskId=')[1].split(':')[0] for l in subprocess.run([ADB, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines() if 'slimeidle' in l and 'taskId=' in l]
                        if st: subprocess.run([ADB, 'shell', f'am task resize {st[0]} 5 1180 406 1830'])
                        since = None; continue
                if 'AdActivity' in ta and el // 60 != getattr(main, 'ga_shot', -1) and el >= 40:  # 구글 광고가 뒤로에 안 닫혀 5분 재시작(12:00·12:18) → 닫기 자리 학습용 화면
                    main.ga_shot = el // 60; gi = shot()
                    if gi is not None: cv2.imencode('.jpg', cv2.resize(gi, (1472, 920)))[1].tofile(f'D:/Temp/freecash-work/t1/sh_ga_{el // 60}.jpg')
                if 'AdActivity' in ta and el >= 5 and time.time() > getattr(main, 'rw_until', 0) and (el // 30) != getattr(main, 'lastb', -1):  # 보상형(스킬) 광고는 끝까지(45초) 뒤로 금지 — 07:20 뒤로 눌러 보상 놓침
                    main.lastb = el // 30
                    p2 = subprocess.run([ADB, 'shell', 'dumpsys window | grep mFocusedWindow'], capture_output=True, text=True).stdout
                    if PKG in p2: sh_back(); log('ad back')
                    else: log('ad back skipped: focus', p2.strip()[-60:])  # 16:27 광고 5분 동안 뒤로 0회 — 원인 기록용  # 광고: 30초마다 뒤로(포커스가 이 게임일 때만), 설치 버튼·광고 가운데는 안 누름
                time.sleep(5)
            continue
        if since and getattr(main, 'last_ta', ''): open('D:/Temp/freecash-work/t1/sh_ads.log', 'a').write(time.strftime('%H:%M:%S') + ' ad ' + main.last_ta.split('/')[-1] + ' ' + str(int(time.time() - since)) + chr(10))
        since = None
        img = shot()
        if img is None: time.sleep(3); continue
        w = img[HQ_REG[0]:HQ_REG[1], HQ_REG[2]:HQ_REG[3]].astype(int)
        if w is not None and ((w[..., 1] > 170) & (w[..., 1] - w[..., 2] > 60)).mean() > 0.5:  # «본사» 탭이 켜짐 = 본사 화면 → S(전투)로
            subprocess.run([ADB, 'shell', f'input tap {S_BTN[0]} {S_BTN[1]}']); log('back to battle'); time.sleep(3); continue
        if FS: w = None
        else: w = img[920:1080, 1520:2040].astype(int)
        if w is not None and ((w[..., 0] > 180) & (w[..., 1] < 60) & (w[..., 2] > 60) & (w[..., 2] < 160)).mean() > 0.4 and img[255:320, 460:560].mean() > 110 and img[400:800, 700:1300].mean() < 90:
            # 튜토리얼 «패시브 부스트»(되돌아갈 때마다 다시 나옴): DNA → 파란 «사용하기»면 누름(보라 ▶는 광고라 안 누름) → 확인 → 닫기
            subprocess.run([ADB, 'shell', 'input tap 507 285']); time.sleep(3); im2 = shot()
            if im2 is not None:
                b = im2[745:770, 1420:1500].astype(int)
                if ((b[..., 0] > 180) & (b[..., 2] < 120)).mean() > 0.4: subprocess.run([ADB, 'shell', 'input tap 1462 757']); time.sleep(3)
            subprocess.run([ADB, 'shell', 'input tap 1930 1157; sleep 2; input tap 2650 900']); log('tutorial passive boost'); time.sleep(2); continue
        if FS: w = None
        else: w = img[1075:1110, 1430:1555].astype(int)
        if w is not None and ((w[..., 1] > 170) & (w[..., 1] - w[..., 2] > 60)).mean() > 0.4:  # «다시 오신 것을 환영» 방치 수익 «청구하기»(광고 2배·젬은 안 누름) → 계속하기
            subprocess.run([ADB, 'shell', 'input tap 1492 1092; sleep 3; input tap 1680 1307']); log('welcome claim'); time.sleep(3); continue
        if FS: w = None
        else: w = img[1235:1275, 980:1120].astype(int)
        if w is not None and ((w[..., 2] > 200) & (w[..., 1] < 90) & (w[..., 0] > 100)).mean() > 0.3:  # 쓰러진 영웅 «HP 회복»(의료 키트, 시간 충전·무료)
            subprocess.run([ADB, 'shell', 'input tap 1050 1255']); log('medkit'); time.sleep(2); continue
        if FS: w = None
        else: w = img[1515:1555, 1600:1760].astype(int)
        if w is not None and ((w[..., 1] > 150) & (w[..., 1] - w[..., 2] > 50)).mean() > 0.3:  # 레벨 완료 «계속하다»(«보상 X2»는 광고라 안 누름)
            # 시험(코디 04:12): '계속하다' 뒤 전면 광고가 뜸 → 25초 기다려 스스로 넘어가는지 먼저 봄
            t0 = time.time(); gone = False
            while time.time() - t0 < 25:
                time.sleep(5); im2 = shot()
                if im2 is None: continue
                w2 = im2[1515:1555, 1600:1760].astype(int)
                if ((w2[..., 1] > 150) & (w2[..., 1] - w2[..., 2] > 50)).mean() <= 0.3: gone = True; break
            if gone: log('level done: auto advanced', int(time.time() - t0)); continue
            subprocess.run([ADB, 'shell', 'input tap 1680 1535']); log('level done continue (no auto)'); time.sleep(3); continue
        if FS: w = None
        else: w = img[1095:1140, 1420:1630].astype(int)
        if w is not None and ((w[..., 2] > 200) & (w[..., 1] > 170) & (w[..., 0] < 80)).mean() > 0.5:  # 리뷰 요청 창 노란 «나중에»(리뷰는 게시라 안 씀)
            subprocess.run([ADB, 'shell', 'input tap 1520 1117']); log('review later'); time.sleep(2); continue
        w = img[MIS_REG[0]:MIS_REG[1], MIS_REG[2]:MIS_REG[3]].astype(int)
        if w is not None and ((w[..., 1] > 170) & (w[..., 1] - w[..., 2] > 60)).mean() > 0.35:  # 오른쪽 위 미션 카드가 초록 = 완료 → 보상 받기
            subprocess.run([ADB, 'shell', f'input tap {MIS_TAP[0]} {MIS_TAP[1]}']); MF = 'D:/Temp/freecash-work/t1/sh_mission.txt'; mn = int(open(MF).read() or 0) + 1 if os.path.exists(MF) else 0; open(MF, 'w').write(str(mn)); log('mission reward ->', mn); time.sleep(4)
            # 저장 유도(코디 04:24): 홈 → 복귀 1회. 이 게임은 저장 주기가 길어 재시작 때 진행이 되돌아감
            # 홈 키는 슬라임 이동식 작업을 없애고 전체 화면으로 새로 띄움(04:33) → 홈 대신 슬라임을 앞으로 가져와 SH 를 일시정지(onPause 저장)
            subprocess.run([ADB, 'shell', 'am start -n com.loadcomplete.slimeidle/com.loadcomplete.UnityPlayerActivityExtension'], capture_output=True); time.sleep(2)  # 홈이 슬라임 이동식 창도 숨김(04:31) → 슬라임 먼저 되살리고 SH 를 맨 앞으로
            subprocess.run([ADB, 'shell', f'am start -n {PKG}/com.singular.unitybridge.SingularUnityActivity'], capture_output=True); time.sleep(4); log('pause->back (save)'); continue
        hit = [x for x in UPG if green(img[UPG_Y, x])] if (not FS or in_battle(img)) else []  # 강화는 전투 화면에서만(08:12 상점 '뒤로' 초록을 강화로 읽고 계속 눌러 상점에 갇힘)
        fails = [t for t in getattr(main, 'fails', []) if time.time() - t < 1800]; main.fails = fails
        power = len([t for t in fails if time.time() - t < 600]) >= 2 or (fails and getattr(main, 'power', False))  # 10분에 실패 2회 → 체력·공격 우선, 30분 무실패면 수입 우선으로 복귀(코디 09:08)
        if power != getattr(main, 'power', False): main.power = power; log('upgrade mode', 'power' if power else 'income')
        if not power and hit and UPG[3] not in hit:  # 수입 강화를 살 돈을 모으려고 다른 강화는 4번 중 1번만
            main.sv = getattr(main, 'sv', 0) + 1
            if main.sv % 4: hit = []
        if hit:
            pref = [UPG[0], UPG[1]] if getattr(main, 'power', False) else [UPG[3]]
            x = next((u for u in pref if u in hit), hit[n % len(hit)]); tap(x, UPG_Y - 40); n += 1; idle = 0  # 수입 우선(07:56) / 실패 잦으면 체력·공격 우선
            log('upgrade', UPG.index(x), 'green', len(hit))
            time.sleep(1.5)
        if FS and not in_battle(img):  # 전투 표지(카드 옆 «AUTO» 글자 템플릿) 없음: 팝업·상점 제안·레벨 완료·로딩 → 카드·합동 자리 막 탭 금지(06:06 결제 시트)
            if img[1140, 1612][2] > 200 and img[1140, 1612][1] > 180 and img[1140, 1612][0] < 60 and img[1140, 1250][2] > 180 and img[1140, 1250][1] < 80:  # «무료 보석» 오퍼월 팝업 → 빨간 «괜찮아요»(노란 «제안 보기» 금지)
                subprocess.run([ADB, 'shell', 'input tap 1250 1140']); log('offerwall: no thanks'); time.sleep(2); continue
            if img[150, 1810][2] > 180 and img[150, 1810][1] < 110 and img[188, 1300][0] > 120 and img[188, 1300][2] < 120:  # 여정 보상 창(위 띠가 파랑)이 남아 있음 → 분홍 X (뒤로는 안 닫힘). 레벨 실패 화면은 띠가 분홍
                subprocess.run([ADB, 'shell', 'input tap 1832 174']); log('journey X'); time.sleep(2); continue
            if green(img[1600, 1120]) and green(img[1595, 1100]):  # 상점 탭이 켜져 있음(가격 팝업 위험) → 뒤로로 팝업 닫고 전투 탭(S)
                sh_back(); time.sleep(2); subprocess.run([ADB, 'shell', f'input tap {S_BTN[0]} {S_BTN[1]}']); log('shop -> S'); time.sleep(3); continue
            tx = next((x for x in (1198, 1336) if img[1480, x][2] > 200 and img[1480, x][1] > 140 and img[1480, x][0] < 80), None)  # 팀 편집: 레벨 완료 1198 · 레벨 실패 1336
            if os.path.exists('D:/Temp/freecash-work/t1/sh_team.todo') and tx:  # 레벨 끝 화면 노란 «팀 편집» → 손작업용 멈춤(3번째 영웅 배치)
                tap(tx, 1480); open(PAUSE, 'w').write('team'); os.remove('D:/Temp/freecash-work/t1/sh_team.todo'); log('team edit ready -> tapped, paused'); continue  # 레벨 끝 화면은 15~30초면 넘어가서 봇이 바로 눌러 둠
            if green(img[1605, 1580]) and green(img[1620, 1700]):  # 벤처스 탭이 켜져 있음 → 전투(S)로(16:51 벤처스 주간 화면을 키트 티켓 팝업으로 오인)
                subprocess.run([ADB, 'shell', f'input tap {S_BTN[0]} {S_BTN[1]}']); log('ventures -> S'); time.sleep(3); continue
            ven_ = any(img[226, x][2] > 200 and img[226, x][1] > 150 and img[226, x][0] < 90 for x in (1157, 1366, 1574, 1782))  # 03:57 벤처스 주간 보상 팝업(파란 판)을 키트 티켓 팝업으로 오인 → 티켓 실패로 굳어 'no' 반복
            if ven_ and (img[700, 1300][0] > 180 and img[700, 1300][2] < 80):
                subprocess.run([ADB, 'shell', 'input tap 1471 1250']); time.sleep(2); subprocess.run([ADB, 'shell', f'input tap {S_BTN[0]} {S_BTN[1]}']); log('ventures reward popup -> continue + S'); time.sleep(3); continue
            if img[700, 1300][0] > 180 and img[700, 1300][2] < 80 and img[1026, 1430][0] > 150 and img[1026, 1430][2] < 60:  # 키트 팝업의 파란 티켓 «x4» 변형(광고 횟수 소진 무렵, 14:57) — 티켓 쓰지 않고 «아니오»
                if (not getattr(main, 'tk_tried', False) or time.time() - getattr(main, 'tk_ok', 0) < 7200) and time.time() > getattr(main, 'tk_next', 0):  # 코디 15:1x: 파란 티켓(무료 재화)이면 티켓으로 키트 — 가격 글자 없을 때만, 실패하면 그 뒤론 '아니오'
                    if not priceguard.price_near(1472, 1026, 300, 120, img=img, log=log):
                        main.tk_tried = True; main.tk_next = time.time() + 300; cv2.imencode('.jpg', cv2.resize(img, (1472, 920)))[1].tofile('D:/Temp/freecash-work/t1/sh_ticket_before.jpg')
                        subprocess.run([ADB, 'shell', 'input tap 1472 1026']); time.sleep(4); a_ = shot()
                        if a_ is not None: cv2.imencode('.jpg', cv2.resize(a_, (1472, 920)))[1].tofile('D:/Temp/freecash-work/t1/sh_ticket_after.jpg')
                        still = a_ is not None and a_[700, 1300][0] > 180 and a_[700, 1300][2] < 80  # 팝업 그대로면 실패(오늘 남은 기회 0 — 15:54 '4' 를 x4 글자에서 읽어 연속 성공으로 착각)
                        k_ = None if still else (kits(a_) if a_ is not None else None); log('medkit ticket used -> kits', k_, 'popup still' if still else '')
                        if still: main.tk_ok = 0; main.tk_tried = True; main.ad_day = time.strftime('%m%d'); subprocess.run([ADB, 'shell', 'input tap 1470 1384']); main.mk_wait = time.time() + 100
                        elif k_ or (a_ is not None and green(a_[1246, 1420])): main.tk_ok = time.time()  # 15:23 확인: 티켓 1개 → 키트 4개 + 초록 '계속하기'
                        open('D:/Temp/freecash-work/t1/decision.log', 'a').write(time.strftime('%H:%M') + f' SH 키트 팝업 파란 티켓 사용 → 키트 {k_} (전후 화면 t1/sh_ticket_*.jpg)' + chr(10)); continue
                subprocess.run([ADB, 'shell', 'input tap 1470 1384']); main.mk_wait = time.time() + 100; main.ad_day = time.strftime('%m%d'); log('medkit ticket popup -> no'); time.sleep(2); continue
            if img[1026, 1430][2] > 200 and img[1026, 1430][1] < 80 and img[1026, 1430][0] > 150 and img[700, 1300][0] > 180 and img[700, 1300][2] < 80:  # 의료 키트 0 → «의료 킷 ▶x4» 팝업(파란 판). 보상형 광고는 30분에 1회(코디 09:08), 아니면 «아니오»
                if time.time() - getattr(main, 'mk_ad', 0) > 1800 and getattr(main, 'ad_day', '') != time.strftime('%m%d'):
                    tr = [t for t in getattr(main, 'mk_tries', []) if time.time() - t < 600]
                    if len(tr) < 3:  # 광고가 안 열리면(10:13 탭 후 팝업 그대로) 10분에 3번까지 다시 — 30분 규칙 시각은 광고가 실제로 뜰 때만 기록
                        main.mk_tries = tr + [time.time()]; main.mk_pending = time.time(); main.rw_until = time.time() + 45
                        subprocess.run([ADB, 'shell', 'input tap 1472 1026']); log('medkit ad x4 try', len(tr) + 1); time.sleep(8); continue
                subprocess.run([ADB, 'shell', 'input tap 1470 1384']); main.mk_wait = time.time() + 100; log('medkit ad: no (30min rule)'); time.sleep(2); continue
            row = img[1180].astype(int); mk = (row[:, 2] > 240) & (row[:, 1] < 70) & (row[:, 0] > 130); med = []; st = None  # «HP 회복» 진분홍 버튼 덩어리(배경 분홍보다 진함, 영웅 2·3명 배치 모두)
            for xx in range(740, 2210):
                if mk[xx] and st is None: st = xx
                if not mk[xx] and st is not None:
                    if xx - st > 100: med.append((st + xx) // 2)
                    st = None
            if med and time.time() < getattr(main, 'mk_wait', 0): med = []
            if med and not kit_gate(img, len(med)): time.sleep(2); continue  # 키트 0 이면 충전(약 1분 40초)까지 HP 회복 누르지 않음
            if med:  # 레벨 실패/완료: 쓰러진 영웅 «HP 회복»(무료 의료 키트, 시간 지나면 충전) → 계속하다
                for x in med: tap(x, 1190); time.sleep(2)
                main.fails = getattr(main, 'fails', []) + [time.time()]; open('D:/Temp/freecash-work/t1/sh_fail.log', 'a').write(time.strftime('%H:%M:%S') + ' fail heal ' + str(len(med)) + chr(10)); main.last_heal = time.time(); log('medkit', len(med)); time.sleep(1); tap(1614, 1480); time.sleep(3); continue
            if green(img[1028, 1230]) and img[1028, 1660][0] > 150:  # «다시 오신 것을 환영» 수익 청구하기(옆 파란 젬 버튼·분홍 광고 버튼은 안 누름)
                tap(1280, 1028); time.sleep(4); tap(1474, 1246); log('welcome claim'); time.sleep(2); continue
            if green(img[932, 1730]) and green(img[932, 1650]):  # 본사 팀 화면 «전투를 시작하려면 살아있는 영웅 1명 필요»(10:54, 3분 재실행 뒤) → 확인 → 다음 영웅 HP 회복(키트 0 이면 키트 팝업 처리로)
                tap(1730, 932); time.sleep(2); subprocess.run([ADB, 'shell', 'input tap 1324 1604']); time.sleep(2)  # 벤처스 화면에서도 뜸(13:25) → 영웅 카드가 있는 본사 탭으로
                if not kit_gate(shot(), 3): continue
                time.sleep(1.5); kq = kits(shot())
                if kq is None:  # 본사 화면엔 키트 칸이 없음(17:20 확인) → 벤처스 탭(위에 N/16 표시)에서 읽고 본사로 복귀
                    A = f'am start -n {PKG}/com.singular.unitybridge.SingularUnityActivity >/dev/null 2>&1; sleep 1; '  # 포커스가 슬라임이면 탭 전환이 안 먹음(17:32 벤처스 탭 후에도 본사 화면)
                    for _ in range(2):
                        subprocess.run([ADB, 'shell', A + 'input tap 1640 1605']); time.sleep(3); kq = kits(shot())
                        if kq is not None: break
                    subprocess.run([ADB, 'shell', A + 'input tap 1324 1604']); time.sleep(2.5)
                if kq is None and time.time() - getattr(main, 'last_heal', time.time()) > 2160:  # 코디 17:3x: 그래도 못 읽으면 마지막 회복 뒤 36분(키트 약 12분/개 × 3) 지났을 때만 회복 탭
                    kq = 3; log('kits est 3 (no read, last heal', int((time.time() - getattr(main, 'last_heal', 0)) / 60), 'min ago)')
                if not kq: main.mk_wait = time.time() + 120; log('hq: kits', kq, '-> no heal tap (0 kits = ad heal, 16:43·17:06·17:15)'); continue  # 키트 0/못 읽음에서 회복 버튼 = 광고 회복(AppLovin·구글 전면, 3분 갇힘)
                hx = [(1480, 406), (1200, 580), (1760, 580)][getattr(main, 'hq_i', 0) % 3]; main.hq_i = getattr(main, 'hq_i', 0) + 1
                tap(*hx); main.last_heal = time.time(); log('hq: no living hero -> heal', hx, 'kits', kq); time.sleep(3)
                if any(k in top_act() for k in ('AdActivity', 'applovin', 'AppLovin')): sh_back(); main.last_heal = time.time(); log('hq heal opened an ad -> back, estimate reset')  # 회복 탭이 광고 회복이면 바로 끊음
                continue
            if green(img[1460, 1540]) and green(img[1460, 1690]) and not os.path.exists('D:/Temp/freecash-work/t1/sh_team.todo'):  # 레벨 끝 화면 초록 «계속하다»(영웅이 살아 있음) — 회복 뒤가 아닌 경우엔 누를 길이 없었음(12:36)
                tap(1614, 1480); log('level end -> continue'); time.sleep(3); continue
            hp_ = img[480, 1472]
            if FS and hp_[2] > 190 and hp_[1] < 110 and hp_[0] > 140 and green(img[1054, 1624]):  # 전체 화면 리뷰 창 «이 게임을 좋아하시나요?» → 나중에(12:04)
                tap(1314, 1054); log('review later (fs)'); time.sleep(2); continue
            px = img[1246, 1474]
            if px[1] > 200 and px[2] < 160 and px[0] < 100 and img[1246, 1420][1] > 200:  # 보상(키트 등) 받은 뒤 초록 '계속하기'
                tap(1474, 1246); log('reward continue'); time.sleep(2); continue
            main.nb = 0 if hit else getattr(main, 'nb', 0) + 1; log('not battle (no AUTO) -> no blind taps', main.nb)
            if main.nb and main.nb % 20 == 0:  # 오래 전투 아님 → 화면 저장 + decision.log 경보(코디 09:35)
                ok, buf = cv2.imencode('.jpg', cv2.resize(img, (img.shape[1] // 2, img.shape[0] // 2))); buf.tofile('D:/Temp/freecash-work/t1/sh_nb20.tmp'); os.replace('D:/Temp/freecash-work/t1/sh_nb20.tmp', 'D:/Temp/freecash-work/t1/sh_nb20.jpg')
                open('D:/Temp/freecash-work/t1/decision.log', 'a').write(time.strftime('%H:%M') + f' ⚠ SH 전투 아님 {main.nb}회 연속 — t1/sh_nb20.jpg' + chr(10)); log('ALERT not battle', main.nb)
            if main.nb and main.nb % 8 == 0:  # 30초 넘게 전투 아님 → 화면 저장 후 뒤로 한 번(팝업 닫기)
                subprocess.run([ADB, 'shell', 'screencap -p /sdcard/sh_nb.png']); subprocess.run([ADB, 'pull', '/sdcard/sh_nb.png', 'D:/Temp/freecash-work/t1/sh_nb.png'], capture_output=True)
                sh_back(); time.sleep(2); subprocess.run([ADB, 'shell', f'input tap {S_BTN[0]} {S_BTN[1]}']); log('not battle 8x -> back + S'); time.sleep(1); d_ = shot()
                if d_ is not None and green(d_[932, 1730]) and green(d_[932, 1650]):  # S 탭 직후 «살아있는 영웅 필요» 창(몇 초 뒤 사라져 놓침, 13:36) → 확인 → 본사 → 키트 모였으면 3명 회복 → S
                    tap(1730, 932); time.sleep(2); subprocess.run([ADB, 'shell', 'input tap 1324 1604']); time.sleep(3)
                    if kit_gate(shot(), 3):
                        for hx in ((1480, 406), (1200, 580), (1760, 580)): tap(*hx); time.sleep(2)
                        subprocess.run([ADB, 'shell', f'input tap {S_BTN[0]} {S_BTN[1]}']); log('hq: healed 3 -> S')  # 벤처스·본사 화면에선 뒤로가 안 먹음(13:22 스토리라인 화면 20회) → 하단 S 탭으로 전투 복귀
            time.sleep(4); continue
        main.nb = 0
        if 'SingularUnityActivity' not in top_act(): continue  # 화면 찍은 뒤 광고가 막 떴으면 막 탭 안 함(06:40 스토어 열림)
        if FS and os.environ.get('SH_SKILLAD') == '1' and time.time() > getattr(main, 'sk_next', 0):  # 미션 #017: «파워 서지 X» 보상형 광고 30분마다 1회(코디 07:15 승인)
            main.sk_next = time.time() + 1800
            subprocess.run([ADB, 'shell', 'input tap 820 200']); time.sleep(5); k = shot()  # 창 펼침 애니메이션(3초로는 색이 덜 나옴)
            sx = int(os.environ.get('SH_SKILLX', '1256'))  # 스킬 칸 x: 파워 서지 1256 · 격노 폭발 1458 · 웰스앨릭스 1660
            if k is not None and (k[690, sx][0] > 150 and k[690, sx][2] > 150 or k[690, sx][0] > 200 and k[690, sx][2] < 60):  # 보라 ▶광고 또는 파랑 티켓(광고 없음)  # 첫 스킬 «▶ 사용하기»(보라) 가 보일 때만
                open('D:/Temp/freecash-work/t1/sh_ads.log', 'a').write(time.strftime('%H:%M:%S') + ' skill ad start' + chr(10))
                subprocess.run([ADB, 'shell', f'input tap {sx} 690']); main.rw_until = time.time() + 45; log('skill ad', sx); time.sleep(5); continue
            main.sk_next = time.time() + 240; subprocess.run([ADB, 'shell', 'input tap 1100 860']); log('skill ad: button not found'); time.sleep(2)  # 쿨다운(3분) 중이면 4분 뒤 다시, 창 밖 전장 탭으로 닫음(뒤로는 안 닫힘)
        if not priceguard.price_near(*COMBO, log=log): subprocess.run([ADB, 'shell', f'input tap {COMBO[0]} {COMBO[1]}'])  # «합동공격» 막대(찼을 때만 발동, 튜토리얼도 이걸 가리킴)
        for c in CARDS: tap(*c)  # 영웅 카드(카드마다, 카드 사이 틈 말고 가운데) = 특수 공격(차 있을 때만 발동, 아니면 무해)
        if FS and time.time() > getattr(main, 'jr_next', 0):  # 여정 보상(무료 시간 보상): 아이콘 → 청구하기(초록일 때만) → 계속하기 → 분홍 X
            main.jr_next = time.time() + 1800  # 다음 보상 타이머가 길어서 30분마다(창은 아래에서 X 로 닫음)
            subprocess.run([ADB, 'shell', 'input tap 2140 594']); time.sleep(3); j = shot()
            for _ in range(3):  # 밀린 보상이 여러 개면 연달아
                if j is None or not green(j[1444, 1466]): break
                subprocess.run([ADB, 'shell', 'input tap 1466 1444']); time.sleep(5); safe_continue(); time.sleep(3); safe_continue(); time.sleep(2); log('journey reward'); j = shot()  # 영웅 토큰 연출은 길어서 계속하기 두 번
            if j is not None and j[150, 1810][2] > 180 and j[150, 1810][1] < 110:  # X 가운데는 흰 글자 → 분홍 바탕 쪽을 봄
                subprocess.run([ADB, 'shell', 'input tap 1832 174']); time.sleep(2)
            continue
        if FS and time.time() > getattr(main, 'st_next', 0):  # 벤처스 스토리라인(코디 13:1x — #026 은 100킬 완료인데 '청구하기' 안 눌러 3시간 정체): 미션 초록 청구 → 빨간 점 상자 열기
            main.st_next = time.time() + 1800
            storyline_claim()
            subprocess.run([ADB, 'shell', f'input tap {S_BTN[0]} {S_BTN[1]}']); time.sleep(2); continue
        if not hit:
            idle += 1
            if idle % 5 == 0: log('idle', idle)
            if idle % 5 == 0 and not FS: subprocess.run([ADB, 'shell', 'input tap 2650 900'])
            if idle % 20 == 0:  # 오래 강화 없음 → 화면 저장, 뒤로 한 번, 전투 탭(S)
                subprocess.run([ADB, 'shell', 'screencap -p /sdcard/sh_idle.png']); subprocess.run([ADB, 'pull', '/sdcard/sh_idle.png', 'D:/Temp/freecash-work/t1/sh_idle.png'], capture_output=True)
                sh_back(); time.sleep(2)
                subprocess.run([ADB, 'shell', f'input tap {S_BTN[0]} {S_BTN[1]}']); log('idle recover: back + S')
            time.sleep(4)

if __name__ == '__main__':
    import botlock; botlock.take('shbot'); main(int(sys.argv[1]))
