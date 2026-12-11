# 결제 시트 공통 가드 (12/9 결제 시트 4회 — Pixel Flow 상점 KRW 탭 등). 모든 봇이 탭 전에 부름.
# (1) 맨 위가 Play 스토어(결제 시트 포함)면 즉시 뒤로 + decision.log 경보 + 5분 정지
# (2) 탭 자리 주변 글자에 KRW·₩·원·1,000 이상 가격이 보이면 탭 금지
import re, subprocess, time

DECISION = 'D:/Temp/freecash-work/t1/decision.log'
FLAG = 'D:/Temp/freecash-work/t1/applovin.flag'
PRICE = re.compile(r'KRW|[₩]|\d\s*원|\d{1,3},\d{3}')  # 점(8.484)은 능력치(8.48A)라 제외, 쉼표 천 단위만


def _alarm(bot, msg):
    with open(DECISION, 'a', encoding='utf-8') as f:
        f.write(time.strftime('%H:%M') + f' ⚠ 결제 가드({bot}): {msg}\n')


def vending_guard(bot, log=print, adb='adb'):
    """Play 스토어/결제 시트가 위에 있으면 뒤로 → 경보 → 5분 정지. 처리했으면 True."""
    out = subprocess.run([adb, 'shell', 'dumpsys activity activities | grep topResumedActivity'],
                         capture_output=True, text=True).stdout
    if 'com.android.vending' not in out:
        return False
    billing = 'billing' in out.lower()
    try:  # arbot 이 AppLovin 광고를 닫으려고 일부러 스토어로 보낸 60초 동안은 arbot 이 직접 뒤로 처리 → 정지·경보 없음(코디 12/10 00:03, 결제 시트는 예외)
        if not billing and time.time() - float(open(FLAG).read().strip()) < 60: return False
    except (OSError, ValueError):
        pass
    if not billing:  # 광고(AdActivity·AppLovin)가 스스로 넘긴 스토어 → 스토어 작업만 빼고 정지·경보 없이 계속(코디 12:15, 결제 시트는 예외)
        acts = subprocess.run([adb, 'shell', 'dumpsys activity activities | grep -E "AdActivity|AppLovinFullscreenActivity"'], capture_output=True, text=True).stdout
        if acts.strip():
            vt = [l.split('taskId=')[1].split(':')[0] for l in subprocess.run([adb, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines() if 'com.android.vending' in l and 'taskId=' in l]
            for t in vt: subprocess.run([adb, 'shell', f'am stack remove {t}'])
            if vt: log(f'PAYGUARD store from ad -> store task removed {vt}, no pause'); return True
    subprocess.run([adb, 'shell', 'input keyevent 4'])
    time.sleep(1)
    subprocess.run([adb, 'shell', 'input keyevent 4'])
    what = '결제 시트' if billing else 'Play 스토어'
    time.sleep(1)  # 12/11 10:3x 설치 때 남은 스토어 상세 화면이 뒤로 2번에도 안 닫혀 tybot 이 5분 정지만 반복 → 결제 시트가 아니고 아직 위면 스토어 작업 제거
    if not billing and 'com.android.vending' in subprocess.run([adb, 'shell', 'dumpsys activity activities | grep topResumedActivity'], capture_output=True, text=True).stdout:
        vt = [l.split('taskId=')[1].split(':')[0] for l in subprocess.run([adb, 'shell', 'am stack list'], capture_output=True, text=True).stdout.splitlines() if 'com.android.vending' in l and 'taskId=' in l]
        for t in vt: subprocess.run([adb, 'shell', f'am stack remove {t}'])
        log(f'PAYGUARD store stayed after back -> store task removed {vt}'); _alarm(bot, f'Play 스토어가 뒤로 2번에도 남아 작업 제거 {vt}'); return True
    log(f'PAYGUARD {what} on top -> back, pause 5min')
    _alarm(bot, f'{what} 가 위에 떠서 뒤로 2번, 봇 5분 정지')
    time.sleep(300)
    return True


def price_near(img, x, y, ocr, rx=260, ry=120):
    """탭 자리 주변(가로 ±rx, 세로 ±ry)에 가격 글자가 있으면 그 글자를, 없으면 None."""
    if img is None or ocr is None:
        return None
    h, w = img.shape[:2]
    crop = img[max(0, y - ry):min(h, y + ry), max(0, x - rx):min(w, x + rx)]
    if crop.size == 0:
        return None
    t = ' '.join(ocr.readtext(crop, detail=0))
    return t if PRICE.search(t) else None
