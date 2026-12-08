# 레전드 오브 슬라임(방치형) 보조: 퀘스트 바 «받기» → 공격력 강화 ×2 → 체력 강화 ×1 을 사람 속도로 반복.
# 좌표는 전체 화면(세로 게임, 내용 x 738~2208) 기준. 2분마다 스테이지 글자를 OCR 로 읽어 기록(속도 측정용).
# 사용: python slbot.py <초>
import subprocess, time, sys, os
import cv2, numpy as np
ADB = 'adb'
QUEST = (1470, 906)     # 퀘스트 바(받기) — 튜토리얼 대사 넘기기도 겸함
ATK = (1816, 1208)      # 공격력 강화
HP = (1816, 1352)       # 체력 강화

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

def main(dur):
    import easyocr
    kocr = easyocr.Reader(['ko', 'en'], gpu=True, verbose=False)
    end = time.time() + dur; last_ocr = 0; prev = None
    while time.time() < end:
        tap(*QUEST); time.sleep(1.5)
        tap(*ATK); time.sleep(1.2)
        tap(*ATK); time.sleep(1.2)
        tap(*HP); time.sleep(1.5)
        if time.time() - last_ocr > 120:
            last_ocr = time.time()
            img = shot()
            if img is None: continue
            txt = ' '.join(t for _, t, c in kocr.readtext(img[90:180, 1180:1760]) if c > 0.3)
            log('stage', txt)
            if txt == prev: log('same stage 2min')
            prev = txt

if __name__ == '__main__':
    import botlock; botlock.take('slbot'); main(int(sys.argv[1]))
