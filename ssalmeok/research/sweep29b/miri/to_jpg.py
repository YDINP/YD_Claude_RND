"""out/*.png → out/*.jpg(품질 92, 4000px, 미리캔버스 배경 규격 JPG 2500~9800px·50MB) + contact.jpg + meta.json"""
import glob, json, os
import cv2, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(H, "out")
K = {
 "asanoha": ("삼잎 무늬", "삼잎,마엽,기하학,전통문양,일본풍"), "bojagi": ("조각보 무늬", "조각보,보자기,한국전통,패치워크,색동"),
 "decofan": ("아르데코 부채 무늬", "아르데코,부채,부채꼴,레트로,빈티지"), "kikko": ("거북등 육각 무늬", "거북등,육각형,벌집,기하학,전통문양"),
 "midcentury": ("미드센추리 도형 무늬", "미드센추리,레트로,도형,모던,빈티지"), "seigaiha": ("청해파 물결 무늬", "청해파,물결,파도,바다,전통문양"),
 "shippo": ("칠보 원 무늬", "칠보,원,동그라미,겹원,전통문양"), "terrazzo": ("테라조 무늬", "테라조,돌조각,대리석,인테리어,모던"),
 "uroko": ("비늘 삼각 무늬", "비늘,삼각형,기하학,전통문양,패턴"), "yagasuri": ("화살깃 무늬", "화살깃,야가스리,줄무늬,전통문양,기모노"),
 "ajasal": ("아자살 창살 무늬", "창살,아자살,한옥,문살,한국전통"), "bargello": ("바르젤로 지그재그 무늬", "지그재그,바르젤로,뜨개,자수,레트로"),
 "hexflower": ("육각 꽃 무늬", "육각,꽃,기하학,전통문양,패턴"), "hishi": ("마름모 무늬", "마름모,다이아몬드,기하학,격자,패턴"),
 "ichimatsu": ("체크 바둑판 무늬", "체크,바둑판,격자,전통문양,심플"), "kagome": ("대바구니 별 무늬", "대바구니,별,육망성,격자,전통문양"),
 "kanoko": ("홀치기 점 무늬", "점무늬,홀치기,도트,전통문양,패턴"), "nanako": ("물고기알 원 무늬", "원,동그라미,도트,전통문양,패턴"),
 "samekomon": ("상어비늘 잔점 무늬", "잔점,도트,미세패턴,전통문양,심플"), "tatewaku": ("피어오르는 물결선 무늬", "물결선,세로줄,곡선,전통문양,패턴"),
 "korean_cloud": ("한국 구름 무늬", "구름,구름문,상서로운,한국전통,설날"), "sun_moon_peaks": ("해와 달 다섯 봉우리", "해와달,산,봉우리,한국전통,민화"),
 "dancheong_lotus": ("단청 연꽃 무늬", "단청,연꽃,사찰,한국전통,꽃"), "hanok_flower_window": ("한옥 꽃살 창 무늬", "꽃살,창살,한옥,문살,한국전통"),
 "plum_blossom_night": ("밤의 매화", "매화,밤,꽃,봄,동양화"), "plover_waves": ("물떼새와 물결", "물떼새,새,물결,파도,전통문양"),
 "folding_fans": ("흩어진 접부채", "부채,접부채,전통,여름,패턴"), "asian_patchwork": ("동양 패치워크", "패치워크,조각,퀼트,전통문양,색동"),
 "asanoha_fade": ("번지는 삼잎 무늬", "삼잎,그라데이션,기하학,전통문양,모던"), "wave_banner": ("물결 띠", "물결,띠,파도,배너,전통문양"),
}
meta = []; thumbs = []
for f in sorted(glob.glob(os.path.join(O, "*.png"))):
    b = os.path.basename(f)[:-4]; key = b.split("_", 1)[1].rsplit("_1", 1)[0] if b[0] in "bc" else b.split("_", 1)[1]
    im = cv2.imdecode(np.fromfile(f, np.uint8), cv2.IMREAD_COLOR); j = f[:-4] + ".jpg"; cv2.imencode(".jpg", im, [cv2.IMWRITE_JPEG_QUALITY, 92])[1].tofile(j)  # 한글 경로라 imread 대신
    t, tags = K[key]
    meta.append({"file": os.path.basename(j), "type": "배경", "title": t + " 배경", "tags": tags.split(",") + ["배경", "패턴", "심리스", "포장지", "벡터"],
                 "generative_ai": True, "px": im.shape[1], "kb": os.path.getsize(j) // 1024})
    thumbs.append(cv2.resize(im, (300, 300), interpolation=cv2.INTER_AREA)); os.remove(f)
rows = [np.hstack(thumbs[i:i + 6]) for i in range(0, len(thumbs), 6)]
cv2.imencode(".jpg", np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 80])[1].tofile(os.path.join(H, "contact.jpg"))
json.dump(meta, open(os.path.join(H, "meta.json"), "w", encoding="utf8", newline=""), ensure_ascii=False, indent=1)
print(len(meta), max(m["kb"] for m in meta), min(m["kb"] for m in meta))
