# 코디 00:1x: 헌터W 자정 사전 점검 — 공지 창 X, '서버와 연결 끊김'이면 재로그인, 주간 접속 선물(무료) 수령.
# hwbot 이 23:58·00:01·00:15 에 부르고, noah_reset.sh 가 회차마다 부름. 단독 실행: python hw_precheck.py
import subprocess, time, re, sys
import cv2, numpy as np
import priceguard

ADB = 'adb'
ACT = 'com.lmdl4399kr.google/com.sy4399.yf5lib.MainActivity'
ANY = re.compile(r'.+')
TILES = [(1200, 673), (1473, 673), (1753, 673), (1200, 989), (1473, 989), (1753, 989)]  # 주간 접속 1~6일차 칸


def shot():
    try: b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True, timeout=30).stdout
    except subprocess.TimeoutExpired: return None
    return cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None


def ocr(im, x, y, w, h):
    priceguard._cache.clear()
    return priceguard.price_near(x, y, w, h, img=im, log=lambda *a: None, pat=ANY) or ''


def tap(x, y, w=2.0):
    subprocess.run([ADB, 'shell', f'input tap {x} {y}'], timeout=30); time.sleep(w)


def precheck(log=print, front=True):
    done = []
    if front:
        cold = not subprocess.run([ADB, 'shell', 'pidof com.lmdl4399kr.google'], capture_output=True, text=True, timeout=30).stdout.strip()  # 코디 11:3x: 평소 am kill 로 내려 둠 → 새로 뜨면 로딩 40초
        subprocess.run([ADB, 'shell', f'am start -n {ACT} >/dev/null 2>&1'], timeout=30); time.sleep(40 if cold else 6)
    for _ in range(8):
        im = shot()
        if im is None: time.sleep(3); continue
        if re.search(r'연결|끊김|재 *로그인', ocr(im, 1471, 960, 260, 130)):
            tap(1470, 1065, 25); done.append('재로그인'); continue
        if re.search(r'공지|이벤트 소개', ocr(im, 1300, 400, 500, 100)):
            tap(1866, 145, 3); done.append('공지 X'); continue
        if re.search(r'시련|궁극기|활성화', ocr(im, 1500, 110, 500, 160)):  # 코디 00:3x: '신병 시련 궁극기 활성화' 이벤트 창(세로) — 오른쪽 위 X 로 닫기(수령·구매 칸 안 누름)
            tap(1862, 87, 3); done.append('이벤트 창 X'); continue
        if re.search(r'발언|시스템|채널|시스.{0,30}수 [없업]', ocr(im, 1520, 1760, 300, 40)):  # 코디 01:1x: 필드 채팅창 크게 열림 → 접기
            tap(1808, 1048, 2); done.append('채팅창 접기'); continue
        if re.search(r'주간|접속|선물', ocr(im, 1473, 300, 400, 120)):
            got = False
            for x, y in TILES:
                tap(x, y, 1.5)
                b = ocr(shot(), 1474, 1716, 260, 60)
                if re.search(r'보상 *수령', b) and not re.search(r'완료|미오픈', b):
                    tap(1474, 1716, 3); tap(1473, 1047, 2); done.append('주간 선물 %d일차' % (TILES.index((x, y)) + 1)); got = True; break
            subprocess.run([ADB, 'shell', 'input keyevent 4'], timeout=30); time.sleep(2)
            if not got: done.append('주간 선물 창 닫음')
            continue
        break
    log('precheck', done or ['이상 없음'])
    return done


if __name__ == '__main__':
    r = precheck()
    print(' · '.join(r) if r else '이상 없음')
