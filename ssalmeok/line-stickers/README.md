# LINE 스티커 1호 — ウミウシのヌディ (Nudi the Sea Slug)

- LINE Creators Market 스티커 ID **50135797**, 24장 + main + tab, 2026-12-15 02:3x **심사 요청 완료 (Waiting for Review)**
- 가격 최저(1,900원+ / 태국 1,200원+), 판매 지역 전체, 심사 통과 시 자동 판매, Premium·Arranging·체험 기능 참여
- 제작자명 `Nudi Studio`, 저작권 표기 `Nudi Studio`, 스타일 Cute / 캐릭터 Other
- 제목·설명: 영어·일본어·번체·태국어·한국어 5개 언어
- **AI 사용: 「AI was used」로 표기**. 그림은 이미지 생성 모델 없이 SVG 코드로 그렸지만 코드와 디자인을 AI(Claude)가 만들었으므로 정직하게 '예'. 보충 메모(Supplementary Notes)에 제작 방식·폰트 라이선스 적음

## 기획 근거 (12/15 LINE STORE 공개 페이지 실측, ego lite)

- 크리에이터 인기 순위(일·대만·태국 동일 목록): 햄스터·강아지 커플·고양이·토끼·곰, 대부분 한국 작가·애니메이션. 동물 포유류 + 커플물이 포화
- 스티커 검색 결과 수(영어 검색): cat 5000+, rabbit 2834, hamster 1169, otter 660, penguin 577, frog 519, seal 495, capybara 298 → 포화
- 빈 틈 후보: **sea slug 14, ウミウシ 9**, pufferfish 31(단 일본어 フグ 16개가 «화나면 부푸는» 같은 콘셉트로 이미 최근 몰림), yeti 5, bean sprout 14
- 갯민숭달팽이(ウミウシ)를 고른 이유: 일본에서 «바다의 보석»으로 인지도 있음, 경쟁 9~14세트, 팔다리가 없어 손가락·손 그림 오류 위험이 아예 없고 몸 모양(눌림·늘어남)·더듬이·아가미로 감정을 표현하기 좋음
- 이름 «ヌディ»: «ぷる…» 계열은 이미 많아(ぷるりん·ぷるお 등) nudibranch에서 따온 이름으로 회피
- 문구: 일본어 짧은 일상 대화 24개(おはよう·ありがとう·りょうかい·おつかれさま·ごめんね·まって 등). JP가 최대 시장, 대만·태국은 글자 없이도 뜻이 통하는 표정 위주로 설계

## 파일

| 파일 | 내용 |
|---|---|
| `stickers.mjs` | 24장 정의(문구·표정·자세·효과) + 표지 `COVER` |
| `build.mjs` | SVG 캐릭터 생성기 → `raw/*.svg`, `raw/*.png`(2배) — `@resvg/resvg-js` |
| `post.py` | 흰 테두리, 규격 맞춤(≤370×320·짝수·여백 10px·투명), main 240×240, tab 96×74, 자동 검사 → `out/`, `check.json`, `contact.png` |
| `upload.zip` | 업로드한 묶음(main·tab·01~24) |
| `fonts/MPLUSRounded1c-ExtraBold.ttf` | M PLUS Rounded 1c, SIL Open Font License 1.1 (google/fonts `ofl/mplusrounded1c`) |

다시 만들기: `npm i && node build.mjs && python post.py` (검사 실패 시 exit 1)

## 검수

- 자동: 24장 + main + tab 모두 크기·짝수·투명·여백·1MB 통과 (`check.json`)
- 눈 검수: `contact.png`(밝은/어두운 배경 번갈아)로 확인. 1차에서 «しょぼん»·«ぷんぷん» 눈썹 방향이 반대로 나와(슬픔이 화남처럼) 고침, «ぷんぷん»은 몸을 부풀림
- 팔·손가락 없는 캐릭터라 손 검수 항목 해당 없음, 더듬이·아가미 잘림 없음

## 사용자 남은 일

1. **정산(Transfer Information) 등록** — Account Settings > Transfer Information. 미등록 경고가 떴지만 심사 요청은 막히지 않았음. 판매 수익 받으려면 필요
2. 심사 결과는 메일·Message Center로 옴(공지상 심사 지연 중). 반려 사유 오면 이 폴더에서 고쳐 재제출
3. (선택) Tag Settings 미설정 — 자동 추천 태그는 심사 후에도 설정 가능
