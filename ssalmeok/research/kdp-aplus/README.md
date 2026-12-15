# KDP A+ Content — 라이브 6권 공통 시리즈 비교표 (2026-12-15)

12차 조사 지시: 라이브 6권에 시리즈 비교표 A+ 1개를 공통으로 붙인다. 비교 모듈과 브랜드 소개 1개로 구성한다. 이미지는 기존 표지에서 로컬로 만들고, AI 생성 이미지는 새로 만들지 않는다. A+ Content Manager 는 무료다.

## 결과
- **A+ 콘텐츠 "Clear Print Puzzles - series comparison v2"**: 12-15 11:4x KST 제출. 상태 **Approved**. 6개 ASIN 모두 **Published**(적용일 2026-12-15). 제출 직후 바로 승인됐다.
  - KDP 안내는 «검토 최대 7영업일, 승인 후 상세 페이지 반영 최대 24시간»이다.
  - 적용 ASIN: B0HBW8YFGS(스도쿠 시니어) · B0HBWD17BX(스도쿠 성인) · B0HBYR6C3V(향수 워드서치) · B0HBY697PK(성경 워드서치) · B0HBXWW4ZV(크리스마스 워드서치) · B0HW3213G7(Player 1 vs Player 2).
- **상품 페이지 반영 확인**(12-15 11:5x, ego lite 비로그인 fetch):
  - B0HBW8YFGS·B0HBY697PK 두 쪽에 A+ 영역과 헤더 문구("easy on the eyes")가 이미 보인다.
  - 비교표 지표 글자("Puzzles or games in the book")는 아직 HTML 에 없다. 지연 로드이거나 반영 중일 수 있다 → **12/16 재확인**.
- **첫 초안 삭제 완료**(12-15 12시대): "Clear Print Puzzles - series comparison"(Draft, ASIN 0)을 지웠다. 편집기는 열지 않았다. 목록에서 이름을 눌러 읽기 전용 상세 화면으로 들어간 뒤 Actions → Delete → 확인했다. 목록에는 v2(Approved, ASIN 6)만 남았고 v2 는 건드리지 않았다.

## 구성
1. **Standard Image Header With Text**(브랜드 소개)
   - 이미지 `img/aplus-header-1940x1200.png`(970:600의 2배): 시리즈명, 저자, 특징 3줄, 시리즈 5권 표지.
   - 제목: "Clear Print Puzzles: large print puzzle books that are easy on the eyes"
   - 부제목: "Big print, one puzzle per page, answers in the back"
   - 본문 515자: 큰 글씨, 한 쪽 한 퍼즐, 해답, 테마 소개, 선물 대상. 가격·순위·리뷰·기한 표현은 쓰지 않았다(A+ 지침).
2. **Standard Comparison Chart**(6열 × 지표 8줄, `comparison_metrics.json`)
   - 각 열의 표지 이미지는 ASIN 을 넣으면 카탈로그 표지가 자동으로 채워져서 그대로 썼다. 로컬에서 만든 `img/aplus-col-*.png` 는 대체용으로만 보관한다.
   - 열 제목은 짧은 이름으로 바꿨다. Price 줄은 Amazon 이 자동으로 붙인다(현재 판매가 연동).
   - 지표: Puzzle type · Puzzles or games in the book · Level or theme · Large print(✔) · One puzzle per page(✔) · Solutions in the back · Made for · Pages.
   - Player 1 vs Player 2 열은 사실대로 적었다: 큰 글씨·한 쪽 한 퍼즐 칸은 비우고, 해답은 «Answer key for 2 game types»로 표기했다.
- 미리보기: `preview_desktop_1.png`·`preview_desktop_2.png`.

## 이미지 출처와 AI 표기
- 표지 이미지는 Amazon 상품 페이지에 걸린 우리 책 표지 원본이다(`cover_sources.json`, 12-15 비로그인 수집). 헤더는 `make_images.py` 가 PIL 로 표지들을 배치하고 글자를 넣어 만들었다. 새로 생성한 AI 이미지는 없다.
- 다만 성경·향수 워드서치 표지 그림 자체는 12/14 Codex 로 만든 AI 일러스트다(기존 KDP AI 표기와 같음). A+ 업로드 창의 «AI-generated people» 체크는 해당이 없어 하지 않았다.
- 향수 워드서치는 12/14 개정(새 표지·내지 v2)이 심사 중이다. 그래서 헤더와 비교표에는 지금 상품 페이지의 **구표지**가 들어갔다. 개정이 승인되면 헤더 이미지를 새 표지로 다시 만들어 A+ 를 고쳐야 한다(비교표 열 이미지는 카탈로그 연동이라 자동으로 바뀔 수 있음).

## 작업 메모 (다음에 A+ 만들 때)
- KDP Marketing → A+ Content → Amazon.com → Manage → «Start creating A+ content» → «Create Basic A+»(모듈 최대 5개).
- 이미지 업로드 순서: 이미지 칸 클릭 → 드롭존 클릭(이때 `input[type=file]` 이 생김) → 파일 지정 → Creative Assets 창에서 대체 텍스트(섀도 DOM 입력이라 값 설정 + input 이벤트) → Add → 바깥 창 대체 텍스트 → Add.
- 비교표 값 칸은 «(none)/✔/Text» 드롭다운이다. **스크립트로 옵션을 바꾸면 저장된 초안이 망가졌다.** 실제 마우스 클릭과 키 입력으로 넣으면 정상이다(`ego` mouse.click + keyboard.type).
- ASIN 적용: 검색칸에 ASIN 입력 → ↓·Enter → 결과 표에서 행 체크 → Apply content. 마지막 «Submit for approval» 확인 창 버튼도 실제 마우스 클릭이어야 제출된다(JS click 은 무시됨).
