# 레전드 오브 슬라임(방치형) 보조: 퀘스트 바 «받기» → 공격력 강화 ×2 → 체력 강화 ×1 을 사람 속도로 반복.
# 좌표는 전체 화면(세로 게임, 내용 x 738~2208) 기준. 2분마다 스테이지 글자를 OCR 로 읽어 기록(속도 측정용).
# 사용: python slbot.py <초>
import subprocess, time, sys, os
import cv2, numpy as np
ADB = 'adb'
QUEST = (1470, 906)     # 퀘스트 바(받기) — 튜토리얼 대사 넘기기도 겸함
ATK = (1816, 1208)      # 공격력 강화
HP = (1816, 1352)       # 체력 강화
CLOSE = (1472, 1480)    # «새로운 콘텐츠» 등 안내 팝업의 분홍 X (팝업 없을 땐 잠긴 체력 회복 줄 글자 = 무해)

def focused():
    p = subprocess.run([ADB, 'shell', 'dumpsys window | grep mCurrentFocus'], capture_output=True, text=True)
    return 'slimeidle' in p.stdout

def tap(x, y):
    pre = '' if focused() else 'input tap 1470 300; sleep 0.3; '  # 하늘(빈 곳)로 포커스 회수
    subprocess.run([ADB, 'shell', pre + f'input tap {int(x)} {int(y)}'])

def shot():
    b = subprocess.run([ADB, 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    return cv2.imdecode(np.frombuffer(b, np.uint8), 1) if b else None

def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)

def hand(img):
    # 튜토리얼 파란 손가락(HSV 색상 95~108, 채도>90, B>240) → 손가락 끝 좌표. 위로 가리키면 맨 위, 아래로면 맨 아래
    h = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    m = ((h[..., 0] >= 95) & (h[..., 0] <= 108) & (h[..., 1] > 90) & (img[..., 0] > 240)).astype(np.uint8) * 255
    m[:, :738] = 0; m[:, 2208:] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    for i in range(1, n):
        x, y, w, hh, area = st[i]
        if 2500 < area < 9000 and 70 < w < 160 and 80 < hh < 180:
            blob = lab[y:y + hh, x:x + w] == i
            top_w = blob[:hh // 3].sum(); bot_w = blob[-hh // 3:].sum()
            if top_w < bot_w:  # 위로 가리킴
                xs = np.where(blob[0])[0]; return int(x + xs.mean()), int(y - 25)
            xs = np.where(blob[-1])[0]; return int(x + xs.mean()), int(y + hh + 25)
    return None

def main(dur):
    import easyocr, re
    ocr = easyocr.Reader(['en'], gpu=True, verbose=False)
    end = time.time() + dur; last_ocr = 0; prev = None
    while time.time() < end:
        img = shot()
        hp = hand(img) if img is not None else None
        if hp:
            log('tutorial hand', hp); tap(*hp); time.sleep(2.0); continue
        tap(*QUEST); time.sleep(1.5)
        tap(*ATK); time.sleep(1.2)
        tap(*ATK); time.sleep(1.2)
        tap(*HP); time.sleep(1.5)
        tap(*CLOSE); time.sleep(1.0)
        if time.time() - last_ocr > 120:
            last_ocr = time.time()
            img = shot()
            if img is None: continue
            # «몬스터 숲 1-5» 글꼴은 한글 OCR 이 못 읽음 → 숫자만 읽고 마지막 «N-M» (한글 끝 획이 숫자로 붙으면 앞 숫자 한 자리 잘림 주의)
            raw = ' '.join(ocr.readtext(img[100:180, 1180:1760], allowlist='0123456789-', detail=0))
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
