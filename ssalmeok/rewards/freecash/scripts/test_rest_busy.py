# 광고가 떠 있으면 휴식을 미루고, 사라지면 쉬는지 (실제로 자지 않음)
import botlock as b
NAP = []; b._sleep0 = NAP.append; st = b._state; AD = [True]
def busy(): b._sleep(0.1); return AD[0]
st.update(name='t', next_rest=0, busy=busy)
b._sleep(1); assert max(NAP) < 60 and st['next_rest'] == 0 and st['busy'] is busy, '광고 중엔 안 쉼'
AD[0] = False; b._sleep(1); assert 300 <= max(NAP) <= 900 and st['next_rest'] > 0, '광고가 없으면 쉼'
st.update(next_rest=0, busy=None); NAP.clear(); b._sleep(1); assert max(NAP) >= 300, '안 넘긴 봇은 전과 같음'
print('rest_busy ok')
