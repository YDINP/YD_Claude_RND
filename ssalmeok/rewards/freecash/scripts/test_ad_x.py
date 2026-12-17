import os, cv2, numpy as np
import mcbot as m
rd = lambda n: cv2.imdecode(np.fromfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', f'test_adx_{n}.png'), np.uint8), 1)
for n in ('light', 'dark'): x = m.ad_x(rd(n)); assert x and abs(x[0] - 2826) < 6 and abs(x[1] - 153) < 6, (n, x)
assert m.ad_x(rd('none')) is None
b = rd('light'); cv2.rectangle(b, (2640, 200), (2900, 320), (230, 90, 30), -1); assert m.ad_x(b) is None  # 바로 옆에 색 단추(설치 등)
print('ok')
