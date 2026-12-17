# 실제 화면 두 장으로 이야기 장면 단추 찾기 시험 (태블릿 명령 없음)
import os, cv2, numpy as np
import mcbot as m
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', 'test_'); rd = lambda n: cv2.imdecode(np.fromfile(R + n + '.jpg', np.uint8), 1)
a = rd('story_gift_1217'); pick = rd('gift_pick_1217')
assert m.story_button(a) == ('skip', 2800, 180)
b = a.copy(); b[120:240, 2670:2930] = b[60, 2600]                          # 건너뛰기가 없을 때
r = m.story_button(b); assert r and '선물' in r[0] and abs(r[1] - 1472) < 30 and abs(r[2] - 1698) < 30, r
c = b.copy(); cv2.circle(c, (1330, 1698), 24, (200, 60, 190), -1); assert m.story_button(c) is None   # 보석 그림이 든 단추
d = b.copy(); cv2.rectangle(d, (1280, 1660), (1345, 1730), (255, 255, 255), -1); assert m.story_button(d) is None   # 영상(광고) 아이콘
e = b.copy(); e[1655:1740, 1350:1600] = e[1650, 1472]; cv2.putText(e, '1,200', (1370, 1725), 0, 2, (255, 255, 255), 6); assert m.story_button(e) is None   # 숫자 값
assert m.story_button(pick) is None                                          # 물건을 안 고른 회색 '선물하기'
fox = rd('story_fox_1218'); assert m.map_story(fox) == ('skip', 2800, 180) and m.map_story(None) is None
assert m.map_story(cv2.resize(rd('isle_pan'), (2944, 1840))) is None and m.map_story(cv2.resize(rd('board'), (2944, 1840))) is None
taps = []; m.sh = taps.append; m.red_x = lambda im: False; m.time.sleep = lambda s: None
for _ in range(3): m.story(a)
assert 'input tap 2800 180' not in taps[:2] and taps[-1] == 'input tap 2800 180', taps                  # 같은 대사 세 번째에만
print('ok', taps)
