# 가짜 시계·가짜 adb 로 stuck_step 시험 (태블릿에 아무 명령도 안 보냄)
import json, os, tempfile, time
import hold_watch as h
T = h.T = tempfile.mkdtemp().replace('\\', '/') + '/'
NOW = [time.mktime((2026, 12, 17, 6, 0, 0, 0, 0, -1))]; _sf, _lt = time.strftime, time.localtime
class Clk:
    time = staticmethod(lambda: NOW[0]); sleep = staticmethod(lambda s: NOW.__setitem__(0, NOW[0] + s)); strftime = staticmethod(lambda f: _sf(f, _lt(NOW[0])))
h.time = Clk; CMD = []
AD = 'puzzle.merge.camp.high/com.applovin.adview.AppLovinFullscreenActivity'; OK = h.MCACT
st = {}
def adb(*a, t=0):
    c = a[-1]; CMD.append(c)
    if c == 'am stack list':
        extra = '\n  taskId=9: com.android.vending/.X bounds=[] visible=true topActivity=ComponentInfo{com.android.vending/.X}' if st.get('store') else ''
        return f'  taskId=4: {h.MCACT} bounds=[0,0] userId=0 visible=true topActivity=ComponentInfo{{{st["act"]}}}' + extra
    if c.startswith('pidof'): return st['pid']
    if c.startswith('am kill') and st.get('dies', True): st.update(pid='222', act=st.get('after', OK))
    return ''
h.adb = adb; SENT = []; h.tell = lambda k, m: SENT.append(k)
def begin(act=AD, **k):
    st.clear(); st.update(act=act, pid='111', **k); CMD.clear(); open(T + 'mc_stuck.on', 'w').write(f'{NOW[0]:.0f} 0 0'); open(T + 'mc.manual', 'w').write('hold stuck')
def run(m):  # m 분 동안 1분마다
    for _ in range(m): NOW[0] += 60; h.ex('mc_stuck.on') and h.stuck_step()
K = lambda: sum(c.startswith('am kill') for c in CMD)
begin(); run(14); assert K() == 0 and not CMD, '14분엔 아무것도 안 함'
run(2); assert K() == 1 and not h.ex('mc_stuck.on') and not h.ex('mc.manual'), '16분엔 1번, 풀리면 표시 지움'
for kw in ({'act': 'com.android.vending/com.google.android.finsky.Billing'}, {'act': 'puzzle.merge.camp.high/com.android.billingclient.api.ProxyBillingActivity'}, {'store': True}): begin(**kw); run(95); assert K() == 0 and h.ex('mc_stuck.on'), kw
begin(); open(T + 'mc.manual', 'w').write('human'); run(95); assert K() == 0, '사람이 잡고 있으면 안 함'
begin(dies=False); run(200); assert K() == 1, '안 죽으면 같은 광고에 다시 안 함'
begin(after=AD); run(16); assert K() == 1; run(13); assert K() == 1 and h.ex('mc_stuck.on'), '새 광고면 15분 다시 기다림'
for _ in range(7): begin(); run(16)
assert len(h.kills()) == 10; begin(); run(95); assert K() == 0, '하루 10번까지'
NOW[0] += 86400; assert h.kills() == []; begin(); run(16); assert K() == 1, '다음 날은 다시 가능'
begin(act=OK); run(16); assert K() == 0 and not h.ex('mc_stuck.on'), '광고가 스스로 사라졌으면 죽이지 않음'
assert all('force-stop' not in c and 'input tap' not in c for c in CMD) and all(c == f'am kill {h.MC}' for c in CMD if 'am kill' in c)
assert SENT and set(SENT) == {'kill3'}
# «휴식 시간» 창
NOW[0] += 86400; CMD.clear(); h.rest_step.r0 = 0; lg = T + 'mc_rest.log'
open(lg, 'w', encoding='utf-8').write('x merge a ok\n' + '10:00 dim window: price/gem text -> no tap 휴식 시간 10 50\n' * 3)
st.clear(); st.update(act=OK, pid='111')
for _ in range(14): NOW[0] += 60; h.rest_step(lg)
assert K() == 0, '14분엔 안 함'
for _ in range(3): NOW[0] += 60; h.rest_step(lg)
assert K() == 1 and all('input tap' not in c for c in CMD), '17분엔 MC 만 1번, 탭 없음'
CMD.clear(); st.update(act='com.android.vending/.X')
for _ in range(20): NOW[0] += 60; h.rest_step(lg)
assert K() == 0, '스토어면 안 함'
CMD.clear(); st.update(act=OK); h.rest_step.r0 = 0
for _ in range(5): NOW[0] += 60; h.rest_step(lg)
open(lg, 'a', encoding='utf-8').write('y merge b ok\n10:00 휴식 시간\n')
for _ in range(15): NOW[0] += 60; h.rest_step(lg)
assert K() == 0, '합치기가 진행됐으면 안 함'
lg = T + 'mc_r1.log'; W = lambda t: open(lg, 'w').write(t)
W('a\n merge x ok\n'); h.progress(lg); NOW[0] += 3500; assert not h.progress(lg); NOW[0] += 200; assert h.progress(lg), '60분 진행 0'
W('a\n merge x ok\n produce y ok\n'); assert not h.progress(lg)
print('ok'); print(open(T + 'hold_alert.log', encoding='utf-8').read())
