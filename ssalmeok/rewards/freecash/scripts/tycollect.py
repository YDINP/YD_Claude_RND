# 토이 삼국 오토수익만 30분마다 수령(코디 14:0x): 우와 모험단이 포커스 잃으면 멈춰서 우와 전체 화면 메인, 토이는 수령 5분만.
# ww.pause 를 만들어 wwbot 을 쉬게 하고 → 토이 앞으로 → tybot.collect() 최대 3회 → 우와 전체 화면 복귀 → ww.pause 삭제.
import os, sys, time, subprocess
import tybot

T = tybot.T
WW = os.environ.get('TC_MAIN', 'com.lmdl4399kr.google/com.sy4399.yf5lib.MainActivity')  # 15:1x 헌터W 메인
PAUSE = os.environ.get('TC_PAUSE', 'hw.pause')

def once():
    open(T + PAUSE, 'w').write('toy collect')
    try:
        for k in range(3):
            if tybot.collect(): break
            time.sleep(40)
        tybot.log('toy collect round done')
    finally:
        subprocess.run([tybot.ADB, 'shell', f'am start --windowingMode 1 -n {WW} >/dev/null 2>&1'])
        try: os.remove(T + PAUSE)
        except OSError: pass

def main(dur):
    end = time.time() + dur
    while time.time() < end:
        once(); time.sleep(1800)

if __name__ == '__main__':
    import botlock; botlock.take('tycollect'); main(int(sys.argv[1]))
