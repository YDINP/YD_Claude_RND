# 저장된 실제 화면으로 섬·종료 창 판정 시험 (태블릿 명령 없음)
import os, cv2, numpy as np
import mcbot as m
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', 'test_')
rd = lambda n: cv2.resize(cv2.imdecode(np.fromfile(D + n + '.jpg', np.uint8), 1), (2944, 1840))
taps = []; m.sh = taps.append; m.time.sleep = lambda s: None; m.ad_front = lambda *a: False
for n in ('exit_1124', 'exit_1131', 'exit_1142'):
    im = rd(n); assert m.exit_dialog(im) == (1270, 1180), n
    taps.clear(); assert m.story(im) and taps == ['input tap 1270 1180'], (n, taps)      # 종료(1672,1180)·BACK 없음
isle, board = rd('isle_pan'), rd('board')
assert m.on_map(isle) and not m.on_board(isle) and m.exit_dialog(isle) is None
assert not m.on_map(board) and m.on_board(board) and m.exit_dialog(board) is None
for n in ('story_gift_1217', 'gift_pick_1217'): im = rd(n); assert not m.on_map(im) and m.exit_dialog(im) is None, n
seq = [isle, isle, board]; m.shot = lambda *a, **k: seq.pop(0); taps.clear(); m.to_board()
assert taps == ['input tap 2840 1724'] * 2 and not seq, taps                              # 첫 탭이 안 먹으면 다시, 판이면 그만
pop = rd('start_popup'); r = m.start_popup(pop); assert r and abs(r[0] - 1472) < 20 and abs(r[1] - 1258) < 30, r
assert not m.on_map(pop) and not any(m.on_map(rd(n)) for n in ('exit_1124', 'exit_1131', 'exit_1142'))   # 창에 덮여 어두우면 섬으로 안 봄
assert all(m.start_popup(rd(n)) is None for n in ('isle_pan', 'board', 'exit_1124', 'story_gift_1217', 'gift_pick_1217'))
print('ok')
