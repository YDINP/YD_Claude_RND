# 전면 광고가 뜨면 10초 간격으로 화면을 저장하고 모서리 공식 닫기(×)가 몇 초에 처음 나타나는지만 기록(아무것도 안 누름). 코디 12/16 19:0x
import os, time, cv2, botlock, adcheck, mcbot as m
D = 'D:/Temp/freecash-work/t1/adrec/'; botlock.only('adrec'); t0 = first = None
def note(s): print(time.strftime('%m/%d %H:%M:%S'), s, flush=True); open(D + 'adrec.log', 'a', encoding='utf-8').write(time.strftime('%m/%d %H:%M:%S ') + s + '\n')
while not os.path.exists(D + 'stop'):
    if not adcheck.front():
        if t0 and time.time() - seen > 6: note(f'광고 끝 {seen - t0:.0f}초, × 처음 {first if first is not None else "못 봄"}초'); t0 = first = None
        time.sleep(4); continue
    if not t0: t0 = time.time(); first = None; note('광고 시작')
    seen = time.time(); im = m.shot(None); age = round(seen - t0)
    if im is None: continue
    x = m.ad_x(im); cv2.imwrite(D + time.strftime('%m%d_%H%M%S_') + f'{age}s.jpg', cv2.resize(im, (1472, 920)), [1, 80])
    if x and first is None: first = age
    note(f'{age}초 × {x}'); time.sleep(max(0, 10 - (time.time() - seen)))
