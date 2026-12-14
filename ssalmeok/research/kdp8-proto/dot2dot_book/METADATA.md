# Large Print Dot-to-Dot for Seniors — 출간 메타데이터 초안 (2026-12-15)

> **로컬 초안. KDP 에 아무것도 만들지 않았다.** 출간은 12/28 평가(코디 결정 ①) 뒤에, 주 2권 한도는 P1vP2 이후(⑤).

## 파일
- 내지: `out/interior.pdf` — 8.5×11in, 흑백, 무여백 재단(no bleed), 162쪽, 글꼴 전부 내장(Andika OFL)
- 표지: `out/cover.pdf` — 17.6148×11.25in(재단 8.5×11 ×2 + 책등 0.3648in + 사방 0.125in 블리드), 흰 종이 162쪽 기준 책등. 뒤표지 오른쪽 아래 2×1.2in 바코드 자리 비움. 글꼴 전부 내장(Alfa Slab One·Lobster·Oswald·Andika, 모두 OFL)
- 그림 출처 목록: `out/credits.json`(77건: PhyloPic CC0 1.0·Public Domain Mark 실루엣 71 + Openclipart 퍼블릭도메인 선화 6), 책 뒤 「Picture Credits」 쪽에도 인쇄
- 다시 만들기: `python book.py data/traced.json out` (글꼴 경로는 book.py 상단, 기본 `D:/Temp/kdp8/fonts` + Ben_Claude `engine/fonts_ofl`). 실루엣 수집·추적은 `data/fetch.py` → `trace.py`, 선화는 `lineart.py`(Openclipart SVG → 바깥 점 + 회색 안쪽 선), 자동 검증은 `verify.py` → `analyze.py`.

## KDP 입력값 (제안)
| 칸 | 값 |
|---|---|
| Language | English |
| Title | Large Print Dot-to-Dot for Seniors |
| Subtitle | 77 Animal Pictures to Connect, from Easy to Challenging, with Big 16-Point Numbers and the Finished Picture on Every Back Page |
| Series | Clear Print Puzzles |
| Author | Ben Whitaker |
| Description | 아래 |
| Publishing rights | I own the copyright (그림은 CC0·퍼블릭도메인 실루엣을 변형, 크레딧 수록) |
| Primary audience | 성인, 노골적 내용 없음 |
| Categories (3) | Games & Activities › Puzzles · Self-Help › Aging(시니어 활동) · Crafts, Hobbies & Home (코디 확정 필요) |
| Keywords (7) | dot to dot for seniors large print · connect the dots for adults · dot to dot animals · large print activity book for seniors · easy dot to dot puzzles · dot to dot book for adults · gifts for grandparents activity |
| Low-content | 아니오 (퍼즐 77개 + 완성 그림 — 기존 퍼즐북과 같은 취급, 무료 ISBN 사용) |
| AI-generated content | **텍스트: 예** (안내·설명문을 Claude 가 씀) · **이미지: 예** (그림 외곽선·안쪽 선은 사람이 그린 CC0·퍼블릭도메인 실루엣·선화이지만 점 배치·표지 구성을 AI 도구가 만든 코드로 생성 — 코디 결정 ④ 「둘 다 예」) · 번역: 아니오 |
| Paper / Ink | White, Black & white interior, Matte cover |
| Trim | 8.5 × 11 in, No bleed |
| Price | $10.99 → 인쇄비 $1.00 + 162×$0.012 = $2.94, 인세 60% = $6.59 − $2.94 = **$3.65/권** |

### Description (초안)
Watch 77 real animals appear, one dot at a time.

This large print dot-to-dot book is made for seniors and adults who want a calm, screen-free activity that is easy on the eyes:

- **Big 16-point numbers** that never sit on top of a dot or on the line you draw
- **One puzzle per page, printed on one side only**, so pens never bleed through onto the next picture
- **The finished picture and the animal's name on the back of every puzzle**, so you can check your work right away
- **Three gentle levels**: Easy (29 to 50 dots), Medium (51 to 63) and Challenging (64 to 94)
- **Six pictures with printed detail lines** (eyes, legs, wool) so the finished animal has a face, not just an outline
- Farm favorites, backyard birds, ocean life, African wildlife and even a few dinosaurs

All you need is a pen. A thoughtful gift for parents, grandparents and anyone who enjoys a relaxing puzzle.

## BESTSELLER-ANATOMY(12/14) 반영 점검
| 패턴 | 반영 |
|---|---|
| 썸네일: 큰 제목 2~4 덩어리, 색 2~3개 | LARGE PRINT / DOT-TO-DOT / for Seniors + 청록 그림 띠 + 남색 하단 띠 (기존 시리즈 표지와 같은 짜임) |
| 제목·부제·표지·내지 숫자 일치 | 77 이 표지 배지·하단 띠·뒤표지·내지 제목쪽·설명문에 모두 같음 |
| «펜만 있으면 됨» 명시 | 설명문 마지막 문단 |
| 차별 한 줄 | «번호가 점·선과 절대 안 겹침» + «뒷면에 완성 그림과 이름» (경쟁작 B0G24LB9YG 의 «16 PT numbers that don't overlap» 과 같은 축에서 «뒷면 확인»을 더함) |
| Look Inside 앞부분 5쪽 안에 본문 | 제목·저작권·소유자·방법 4쪽 → 5쪽이 퍼즐 1 |
| 선물 요소 | 「This Book Belongs To」 쪽(A gift from / Occasion / Date), 설명문 선물 문구 |
| 반복 불만 | 77종 모두 다른 동물, 같은 실루엣 중복 제거(Duck·Mallard 중 하나, Dingo·Dog 중 하나 뺌) |
| 물성 불만(글자 잘림) | 안쪽 여백 0.625in(151~300쪽 최소 0.5in), 바깥 0.5in, 번호는 쪽 안 영역 검사 |

## 품질 검사 결과 (12/15 2차 — 사람 풀이를 자동 검증으로 대체)

### 만드는 단계의 기준
- 점 간격: 이웃 점 ≥ 20pt, 이웃 아닌 점끼리 ≥ 17pt 미달 실루엣은 자동 제외(trace.py).
- 번호 배치(book.py): 번호가 점·다른 번호(간격 3pt 이상)·그어질 선분·회색 안쪽 선과 겹치지 않고, **번호 상자 가장자리에서 가장 가까운 점이 자기 점이며 다른 점은 그보다 1.35배 이상 멀 것**. 거리 5단계 × 각도 18방향을 찾는다.
- 점 수 선택: 원래 점 / 솎은 점 / 외곽선을 따라 다시 나눈 점 후보 중에서 번호를 다 놓을 수 있고 **원본 외곽과 IoU ≥ 0.85·Chamfer ≤ 1.5%** 인 것 중 가장 닮은 것. 못 찾으면 퍼즐째 뺀다.
- 사람 눈 검수(일람표): 자동 통과 113종 중 이름과 모양이 안 맞거나 덩어리로 보이는 34종 제외. 원본 종명과 대조해 이름 정정(Wolf→Coyote, Donkey→Wild Donkey, Cow→Zebu Cow, Heron→Great Egret, Ram→Bighorn Sheep).

### 자동 검증 (verify.py → analyze.py, 77종 전부)
1. 내지 PDF 퍼즐 쪽을 **300dpi 로 래스터화**하고, 점은 래스터에서 꽉 찬 원 덩어리로 검출(PDF 좌표를 쓰지 않음).
2. 번호는 **easyocr(숫자만)** 로 쪽 전체를 읽고, 신뢰도 < 0.5·글자 높이 8~20pt 밖은 버린다. 사람처럼 «바로 앞 점 근처»에서 다음 번호를 찾도록, 앞 점에서 90pt 넘게 떨어진 판독은 무시하고 앞 점 ±70pt 를 2배로 키워 다시 읽는다.
3. 사람 모델: 읽은 번호 상자 **가장자리에서 가장 가까운 점**을 그 번호의 점으로 본다. 틀린 점이면 «오대응», 두 번째 점과의 거리 비가 1.25 미만이면 «모호».
4. 같은 판정을 **인쇄된 번호 상자 위치**로도 한 번 더 한다(OCR 이 못 읽은 번호도 포함한 교차 확인).
5. 읽은 순서대로 이은 다각형을 원본 실루엣·선화 외곽과 **IoU·Chamfer**(대각선 대비 %)로 비교.

| 항목 | 결과 |
|---|---|
| 점 검출 | 100.0% (헛 덩어리 0) |
| OCR 판독률 | 97.1% (못 읽은 번호는 주로 선화의 회색 선 옆·1번 굵은 글자) |
| OCR 기준 오대응 / 모호 | 1 / 0 — 남은 1건(타조 7)은 OCR 이 «17» 류의 일부를 7로 읽은 오독이고, 인쇄 위치 기준으론 정상 |
| **인쇄 위치 기준 오대응 / 모호** | **0 / 0** (77종 전부) |
| 의도한 점 다각형 vs 원본 외곽 | IoU 최소 0.8829 · 중앙 0.9688 / Chamfer 최대 1.162% · 중앙 0.287% |
| OCR 순서대로 이은 그림 vs 원본 | IoU 최소 0.8185 · 중앙 0.9647 (최소값은 코끼리: OCR 이 번호 10개를 못 읽어 건너뛴 탓) |
| 번호 상자끼리 최소 간격 | 3.01pt (겹침 0) |
| 번호-자기 점 거리(상자 중심) | 중앙 17.4pt · 최대 35.0pt |

- 비교 그림: `out/verify/verify_compare.png`(회색 = 원본 그림, 빨강 = OCR 순서대로 이은 선, 8종). 수치 원본: `out/verify/verify.json`·`verify_summary.json`.
- **검증이 잡은 실제 결함과 고친 것**: 1차 빌드(번호 상자 중심 기준 배치)에서는 여우 100점짜리가 번호 11개의 가장 가까운 점이 옆 점이었고, 번호 상자끼리 0pt 로 붙은 곳이 있었다 → 배치 규칙에 «자기 점이 1.35배 이상 가까울 것·간격 3pt» 를 넣고 점 수를 다시 골랐다. 그 결과 점 수가 줄어 범위가 44~100점 → 29~94점이 됐다.
- **검증기 자체의 오류도 있었다**: OCR 이 회색 안쪽 선을 «7»로(신뢰도 0.13), 다른 번호의 일부를 «7»로 읽은 3건, PDF 단어 상자(줄 높이 26pt)를 글자 상자로 쓴 교차 확인 87건 — 모두 검증기 쪽을 고쳤고 책은 바꾸지 않았다.

### 안쪽 선(선화) 보완
- Openclipart(전부 퍼블릭도메인) 동물 선화 128개를 받아 일람표로 12개를 골랐다. 바깥 외곽은 점으로, 안쪽 선(눈·다리 구분·털)은 **회색(150/255) 선으로 미리 인쇄**했다. 회색은 점 검출 문턱(128)보다 밝아 점과 헷갈리지 않는다.
- 결과: 12개 중 **6종 채택(부엉이·코끼리·양·토끼·청둥오리·개)**. 돼지·기린은 번호를 놓을 자리가 없어 실루엣으로 되돌렸고, 낙타·사슴은 기준을 못 넘어 뺐다. 사자·말은 수치(IoU 0.90·0.87)는 통과했지만 **점 다각형이 그림 선에서 떨어져 보여 눈 검수로 되돌렸다** — IoU·Chamfer 만으로는 이 차이가 갈리지 않았다.
- 목표 «10종 정도»에는 6종으로 못 미쳤다.

### 남은 약점
- 선화 6종 외 71종은 여전히 외곽선만 잇는다(안쪽 선 없음).
- 최대 94점 — 경쟁작 B0G24LB9YG 는 80~150점. 더 어렵게 하려면 번호 글자를 줄이거나 쪽을 넓게 써야 한다.
- 오리너구리·만타가오리처럼 위에서 본 실루엣은 이름을 보기 전엔 알아보기 어렵다.
- 자동 검증은 «번호→가장 가까운 점»이라는 단순한 사람 모델이다. 실제 사람은 순서 맥락으로 더 잘 푼다(검증이 더 엄격한 쪽).
