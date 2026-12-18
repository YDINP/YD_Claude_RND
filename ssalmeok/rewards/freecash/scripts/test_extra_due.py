from extra_daily import due
D = lambda j, hm, sa=False, e=50, stk=False, ago=None: due(j, hm, '09:10', sa, e, stk, 1e6 - ago if ago is not None else 0, 1e6)
assert D('sa', '09:05', e=0) is None and D('sa', '09:10', e=5) == 'ok' and D('sa', '12:00') is None and D('sa', '12:00', e=None) is None
assert D('sa', '19:59') is None and D('sa', '20:00') == 'late' and D('sa', '03:00') == 'late'
assert D('disney', '20:00') is None and D('disney', '20:00', sa=True) == 'late' and D('disney', '21:00') == 'late' and D('disney', '12:00', e=3) == 'ok'
assert D('sa', '12:00', stk=True) == 'ok'                                  # MC 가 광고에 막힘 → 에너지와 상관없이
assert D('sa', '20:30', ago=1800) is None and D('sa', '21:00', ago=3601) == 'late' and D('sa', '22:00', ago=3601) is None and D('sa', '02:00', ago=9999) is None  # 메모리 부족: 1시간 간격, 22시까지
print('ok')
import os, tempfile, extra_daily as x
x.T = tempfile.mkdtemp().replace('\\', '/') + '/'
open(x.T + 'mc.manual', 'w').write('hold stuck'); x.hold_mc(); assert open(x.T + 'mc.manual').read() == 'hold stuck', '감시 표시를 덮지 않음'
os.remove(x.T + 'mc.manual'); x.hold_mc(); assert os.path.exists(x.T + 'mc.manual'), '없으면 만듦'
print('hold_mc ok')
