# Large Print Dot-to-Dot for Seniors — 출간 메타데이터 초안 (2026-12-15)

> **로컬 초안. KDP 에 아무것도 만들지 않았다.** 출간은 12/28 평가(코디 결정 ①) 뒤에, 주 2권 한도는 P1vP2 이후(⑤).

## 파일
- 내지: `out/interior.pdf` — 8.5×11in, 흑백, 무여백 재단(no bleed), 162쪽, 글꼴 전부 내장(Andika OFL)
- 표지: `out/cover.pdf` — 17.6148×11.25in(재단 8.5×11 ×2 + 책등 0.3648in + 사방 0.125in 블리드), 흰 종이 162쪽 기준 책등. 뒤표지 오른쪽 아래 2×1.2in 바코드 자리 비움. 글꼴 전부 내장(Alfa Slab One·Lobster·Oswald·Andika, 모두 OFL)
- 그림 출처 목록: `out/credits.json`(77건, 전부 PhyloPic CC0 1.0 또는 Public Domain Mark), 책 뒤 「Picture Credits」 쪽에도 인쇄
- 다시 만들기: `python book.py data/traced.json out` (글꼴 경로는 book.py 상단, 기본 `D:/Temp/kdp8/fonts` + Ben_Claude `engine/fonts_ofl`). 실루엣 수집·추적은 `data/fetch.py` → `trace.py`.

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
| AI-generated content | **텍스트: 예** (안내·설명문을 Claude 가 씀) · **이미지: 예** (그림 외곽선은 사람이 그린 CC0 실루엣이지만 점 배치·표지 구성을 AI 도구가 만든 코드로 생성 — 코디 결정 ④ 「둘 다 예」) · 번역: 아니오 |
| Paper / Ink | White, Black & white interior, Matte cover |
| Trim | 8.5 × 11 in, No bleed |
| Price | $10.99 → 인쇄비 $1.00 + 162×$0.012 = $2.94, 인세 60% = $6.59 − $2.94 = **$3.65/권** |

### Description (초안)
Watch 77 real animals appear, one dot at a time.

This large print dot-to-dot book is made for seniors and adults who want a calm, screen-free activity that is easy on the eyes:

- **Big 16-point numbers** that never sit on top of a dot or on the line you draw
- **One puzzle per page, printed on one side only**, so pens never bleed through onto the next picture
- **The finished picture and the animal's name on the back of every puzzle**, so you can check your work right away
- **Three gentle levels**: Easy (44 to 59 dots), Medium (59 to 71) and Challenging (71 to 100)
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
| 반복 불만 | 77종 모두 다른 동물, 같은 실루엣 중복 제거(Duck·Mallard 중 하나 뺌) |
| 물성 불만(글자 잘림) | 안쪽 여백 0.625in(151~300쪽 최소 0.5in), 바깥 0.5in, 번호는 쪽 안 영역 검사 |

## 품질 검사 결과
- 점 간격: 이웃 점 ≥ 20pt, 이웃 아닌 점끼리 ≥ 17pt 미달 실루엣은 자동 제외(trace.py).
- 번호 배치: 점·다른 번호·그어질 선분과 겹치면 다른 자리(거리 5단계 × 각도 18방향)를 찾고, 그래도 못 놓는 번호가 있으면 퍼즐째 뺌 → Wild Donkey·Bighorn Sheep 2종 제외.
- 사람 눈 검수(일람표): 이름과 모양이 안 맞거나 덩어리로 보이는 34종 제외(자동 통과 113종 중 79종만 남김)(악어·문어·게·해파리·코알라·판다·하이에나·코뿔소·쥐·무당벌레 등). 원본 종명과 대조해 이름 7개 수정(Wolf→Coyote, Dog→Dingo, Donkey→Wild Donkey, Cow→Zebu Cow, Owl→Barn Owl, Heron→Great Egret, Ram→Bighorn Sheep).
- 남은 약점: ① 외곽선만 잇는 방식이라 눈·무늬 같은 안쪽 선이 없다(경쟁작 일부는 장면·꽃 그림). ② 가장 어려운 퍼즐도 100점 — 경쟁작 B0G24LB9YG 는 80~150점. ③ 몇몇 측면·위에서 본 실루엣(오리너구리·만타가오리)은 이름을 보기 전엔 알아보기 어렵다. ④ 가장 촘촘한 곳(다리 사이)은 번호가 21~33pt 떨어져 붙는 경우가 있다 — 사람이 직접 풀어 보는 시험 1회 권장.
