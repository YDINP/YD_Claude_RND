import mcbot as m
C = m.canon; m.LVL.clear()
for a, b in (('주판 장난감', '주판 장난감'), ('랑 스택 퍼를', '링 스택 퍼즐'), ('스낵 바구니', '스낵 바구니'), ('장난감 로봇', '장난감 로봇'), ('를립', '튤립'), ('코스모스 꽃', '코스모스 꽃'), ('양지꽃', '양지꽃'), ('씨앗', '씨앗'), ('달기', '딸기'), ('와쫄', '와플'), ('오징어', '오징어'), ('게', '게'), ('연', '연'), ('Z', '연'), ('장난감 오래된 전무기 비행기', '오래된 전투기'), ('장난감 복엽기', '장난감 복엽기'), ('마리의 오래된 틴케이스', '마리의 오래된 틴케이스'), ('수 오래된 전투기 1', '오래된 전투기'), ('오래된 전투기', '오래된 전투기'), (',6+난감엘리콥E', '장난감 헬리콥터'), ('장난감 엘리콥E', '장난감 헬리콥터'), ('16+난감엘리름E', '장난감 헬리콥터'), ('마리의 오래된 사진', '마리의 오래된 사진'), ('초콜렛 불', '초콜릿 볼'), ('나무', '나무'), ('마리의 토끼 머리핀', '마리의 머리핀'), ('파', '대파'), ('연어 초밥', '연어 초밥'), ('새우 위김', '새우 튀김')): assert C(a) == b, (a, C(a))
G = m.gen_for; assert [G(x) for x in ('장난감 로봇', '튤립', '양지꽃', '레몬', '와플', '오징어', '새우 튀김', '마리의 놀이공원', '롤리팝 사탕', '오래된 전투기', '장난감 헬리콥터')] == ['장난감', None, None, '과일', '스낵', '산호초', '람스터', '추억', '스낵', '장난감', '장난감']
assert m.olv('오래된 전투기') == 3 and m.olv('장난감 헬리콥터') == 4
assert m.olv('장난감 로봇') == 6 and m.olv('튤립') == 5
R = m.remain_cost
assert R(['장난감 로봇'], {}) == 32 and R(['장난감 로봇'], {'주판 장난감': 1}) == 24
assert R(['튤립'], {'씨앗': 2, '새싹': 2, '민들레': 1, '코스모스 꽃': 1}) == 1 and R(['양지꽃'], {'민들레': 2}) == 256   # 판 꽃만으로 튤립은 됨, 양지꽃은 아직
assert not m.MATR.search('나무 열차') and m.MATR.search('나무판자') and m.MATR.search('큰 목재 더미')
assert m.CHAINS[-1][0].startswith('마리') and m.CHAINS[-2][0] == '물고기' and m.CHAINS[-3][0] == '랍스터 초밥'
assert [m.item_lv(x) for x in ('프레첼', '연', '초콜렛 푸팅', '모르는 물건')] == [6, 3, 5, 0]
m.LVL['연'] = 4; assert m.item_lv('연') == 4
m.GNAME.update({(3, 1): '장난감 상자', (4, 0): '장난감 상자', (2, 6): '스낵 바구니'}); m.GENOK.add((3, 1))
assert [m.excl_s(k) for k in ((3, 1), (4, 0), (2, 6))] == [300, 3600, 300]
assert not m.gem_latch('당근', '과일 채소 바구니(Lv.9)') and not m.gem_latch('당근', '마리의 수역상자(Lv.1)')
assert m.gem_latch('당근', '당근(Lv.2)') and m.gem_latch('당근', '') and m.gem_latch('당근', '당곤(Lv.2)')
assert all(m.DOLL.search(x) for x in ('랜색 드레스 인6(', '드레스 인6(', '흰색 드레스 인형')) and not any(m.DOLL.search(x) for ch in m.CHAINS for x in ch)
assert m.olv('바게트') == 12 and m.gen_for('바게트') == '스낵' and R(['바게트'], {'프레첼': 1}) > 400 and C('화이트 초콜릿') == '화이트 초콜릿'
T = m.tree_move; fr = [(0, 1), (1, 3), (5, 2), (4, 6), (1, 8)]; fl = [(5, 0), (5, 1), (6, 1), (4, 4)]
assert T((6, 0), fr, fl) == ((5, 0), (1, 8)) and T((6, 0), [(5, 0)] + fr, fl[1:]) == ((5, 1), (1, 8))
assert T((6, 0), [(5, 0), (5, 1)] + fr, fl[2:]) is None and T((6, 0), fr[:2], fl) is None and T((6, 0), fr, [(4, 4)]) is None
import cv2, numpy as np
im = np.zeros((1840, 2944, 3), np.uint8); im[10:120, 1100:1800] = cv2.imread('ref/test_coin_1490.png')
assert m.coin_ocr(im) == ['1490'], m.coin_ocr(im)
assert m.coin_cut(1, 1489) and m.coin_cut(45, 460) and not m.coin_cut(253, 1033)
print('ok')
