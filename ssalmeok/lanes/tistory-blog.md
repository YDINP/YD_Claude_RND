# 티스토리 «PC 해결 노트» 자동 글쓰기 (2026-12-21 레인 t3)

- 블로그: https://creator26748.tistory.com (카카오 로그인은 사용자가 ego 에서 해 둠, 자동화는 그 세션을 씀)
- 장르·근거: `ssalmeok/research/48-tistory-genre.md`(PC·기기·오피스 문제 해결), 편집기·위험: `49-tistory-automation.md`
- 코드: `D:/Projects/Ben_Claude/automation/tistory/` (Ben_Claude 커밋 a8c004c8, 푸시 안 함)

## 상태 (12/21)
- 카테고리 3개 만들고 저장함: «윈도우·PC 오류», «스마트폰·기기», «엑셀·한글·AI 도구» (홈주제 연결은 안 함)
- **비공개 시험 1편 저장**: «윈도우 검은 화면, 윈도우11 부팅 후 안 나올 때 해결 순서» https://creator26748.tistory.com/1
  - 로그인 안 한 상태로 열면 403 = 비공개 맞음
  - 화면 확인: 표·번호 단계·공식 문서 링크·끝줄 정상, 깨짐 없음. 스크린샷 `D:/Temp/tistory-1221/t3/2026-12-21-t005-post.png`, 발행 창 `…-layer.png`, 예약 시험(취소) `reserve-dry/…-layer.png`
  - 본문 2,018자, 사실 확인 pass, AI 티 점수 100
- 12/21 13:06 코디 지시로 `/1` 을 **공개 전환**(발행 시각 «현재», 내용·태그 그대로). 익명 fetch 200 확인. 기록 파일도 public 으로 고침(오늘 공개 상한 1편 사용).
- 예약 작업은 코디가 등록.

## 흐름
1. 주제: `topics.json`(48번 제목 풀 중 공식 문서로 확인될 만한 70개). 이미 쓴 것(`.tistory-state.json`)·네이버가 쓴 키워드(`.naver-state.json` keyword)·건너뛴 것 제외, 글이 적은 카테고리부터.
2. 공식 문서: 주제별 허용 도메인(support.microsoft.com·learn.microsoft.com·support.google.com·support.apple.com·samsung.com·hancom.com·help.openai.com 등)에서 검색(web-search.mjs, 네이버 **검색 API**) → 실제로 열어 키워드가 문서에 있어야 채택. 없으면 그 주제는 `skipped` 에 기록하고 다음 주제.
   - 12/21 첫 실행에서 t001~t004(업데이트 오류 코드 3개·0% 멈춤)는 MS 문서에서 키워드를 못 찾아 건너뜀. 다시 쓰려면 `.tistory-state.json` 의 `skipped` 에서 지우거나 `--topic t001`.
3. 글 생성: 로컬 claude CLI(`llm-cli.mjs` — llm.mjs 와 같은 구독 로그인 경로, 프롬프트를 stdin 으로 넘기고 중립 폴더 `D:/Temp/tistory-llm` 에서 실행), 모델 sonnet(`TISTORY_MODEL` 로 변경).
   규칙: 첫 문단에 바로 답, 단계 번호 4~7개, 표 정확히 1개, 스크린샷 대신 메뉴 경로 글, 과장·광고·쿠팡·이미지 금지.
4. 점검(코드): 본문 1,500~2,500자, 표 1개, `<ol>` 단계 3개 이상, 공식 문서 링크, 금지어. 통과 못 하면 고쳐 쓰기(최대 3회).
5. 사실 확인(claude CLI): 문서 발췌와 초안 비교 → fail 이면 고쳐 쓰기. 3회 안에 못 넘으면 발행 안 함.
6. 끝에 «확인한 공식 문서: …(날짜 확인) / 이 글은 AI의 도움을 받아 작성했고 공식 문서로 확인함.» 자동으로 붙임. 표에는 테두리 인라인 스타일.
7. 발행(`tistory-publish.mjs`, ego space `tistory-bot`): 새 글 → 자동저장 이어쓰기 창은 «취소» → 카테고리 → 제목 타이핑 → «기본모드 > HTML» 전환(확인 창 수락) → CodeMirror 에 HTML 입력 후 그대로 들어갔는지 대조 → 태그 → «완료» → 공개 범위 → (공개면) 예약 달력·시·분 → 버튼 글자 확인(비공개면 «비공개 저장» 아니면 멈춤) → 저장 → 글 주소·전체 화면 스크린샷 → 기록.
   - 하루 상한: 공개 1편(발행 예정일 기준), 비공개 3편.
   - 로그인이 풀려 있으면 `handOff` 하고 exit 3(사용자 몫).

## 실행
```
cd /d D:\Projects\Ben_Claude
set CLAUDE_CONFIG_DIR=C:\Users\parkk\AppData\Roaming\orca\claude-profiles\3916818f-b4ad-431a-a42d-44ec239c4efa\home
node automation\tistory\tistory-run.mjs                         # 비공개 저장(기본)
node automation\tistory\tistory-run.mjs --no-publish            # 초안만 (drafts\날짜-id.json/.html)
node automation\tistory\tistory-run.mjs --visibility public --at next   # 공개, 다음 날 13:30~14:10 예약
node automation\tistory\tistory-publish.mjs <초안.json> --dry   # 발행 창까지 채우고 취소
```
- 로그: `D:/Projects/Ben_Claude/.logs/tistory-daily.log` (예약 작업 등록 뒤), 끝줄 «=== 완료: N편 ===»
- 기록: `automation/tistory/.tistory-state.json` (posted·history·skipped, git 제외), 초안 `automation/tistory/drafts/` (git 제외)

## 예약 작업 (초안, 미등록)
- 파일: `D:/park/YD_Claude_RND/tools/hidden-tasks/tistory-daily.cmd` — 실행 14:20, 글은 다음 날 13:30~14:10 공개 예약.
  기존 시각(네이버 실행 10:00·발행 08:00/19:00, 스레드 07:01/12:01/18:00/21:01, 답글 16:30)과 겹치지 않음.
- 코디가 공개 전환할 때 등록 명령(네이버와 같은 숨김 실행 방식):
```
schtasks /Create /TN "BenClaude-TistoryDaily" /SC DAILY /ST 14:20 /F /TR "wscript.exe //nologo \"D:\Projects\Ben_Claude\scripts\run-hidden.vbs\" cmd.exe /c D:\park\YD_Claude_RND\tools\hidden-tasks\tistory-daily.cmd"
```
  (BenClaude-NaverDaily 동작과 같은 형식: `wscript.exe //nologo "D:\Projects\Ben_Claude\scripts\run-hidden.vbs" cmd.exe /c …naver-daily.cmd`)
- 첫 2~4주는 하루 1편 유지(49번 권고). 공개 전환 전에 비공개 글 1번(`/1`)을 공개로 바꿀지 지울지 정해야 함.

## 블로그 설정 — 바꾸지 않았고, 바꿀 점만 (코디 결정)
1. **비공개 글의 태그가 공개 사이드바 «Tag» 구름에 보인다**(로그인 안 한 홈 HTML 에서 확인). 시험 글 태그 8개가 지금 노출 중. 비공개 시험을 더 하려면 태그 없이 저장하거나 시험 글 삭제.
2. 사이드바에 Facebook·Twitter 링크 자리(빈 링크), «공지사항» 빈 칸 — 스킨 사이드바에서 빼면 깔끔.
3. 서치콘솔·네이버 서치어드바이저 메타 태그 미등록(스킨 편집 head). 공개 전환과 함께.
4. 애드센스 미연결(정책: 수동 본문 광고, 자동광고면 앵커·사이드레일·전면 끄기 — 48번 문서). 광고·쿠팡은 승인 뒤 코디가 결정.
5. 대표 이미지 없음(글마다 없음). 공유 미리보기가 빈 이미지로 나옴 — 필요하면 글자 썸네일(thumb-text.mjs) 붙이기 검토.
6. 카테고리 «홈주제» 연결 안 함(IT 인터넷 등). 티스토리 홈 노출은 기대치 낮음.

## 사용자 몫
- 카카오 세션이 풀리면 ego 에서 다시 로그인.
- 애드센스·서치콘솔 로그인과 신청.

## 위험·주의
- 화면 선택자(2026-12-21 실측): `textarea.textarea_tit`, 카테고리 combobox, 메뉴 «HTML», `.cm-s-tistory-html`, `input[name=tagText]`, 발행 창 `.editor_layer`·`#open0/#open20`·`.btn_reserve`·`#dateHour/#dateMinute`. 편집기 개편 때 깨짐 → 실패 시 exit 1 과 로그로 알 수 있음.
- 예약 모드에서도 버튼 글자는 «공개 발행» 이다(예약 시각이 들어간 채로 누르면 예약 발행).
- 공식 문서 검색은 네이버 검색 **API**(키 있음, web-search.mjs) — 네이버 검색 페이지 수집 아님.

## 디자인(12/21) — 레인 t4
스킨은 그대로 **Odyssey**(가볍고 글 읽기 좋음), HTML 은 안 고치고 CSS 끝에 손질 블록만 붙임. 원본 백업·되돌리기: `D:/Backups/tistory-skin-1221/`(README.md).
- **글 머리**: 400px 회색 띠 → 본문 칸 위 제목(32px, 모바일 25px). 첫 화면에 제목+답 문단+단축키 그림이 바로 보임.
- **본문**: Pretendard 17px·줄 간격 1.8·단어 단위 줄바꿈(전엔 글자 중간에서 끊김), 소제목 위 가는 선, 첫 문단 «답» 상자, 해결 순서는 번호 원 단계, 단축키는 키 모양(`kbd`), 표는 테두리 상자 + 좁은 화면 가로 스크롤, 끝 «확인한 공식 문서» 상자, 링크 밑줄 간격. 밝은 화면 하나로 통일.
- **광고 자리**: 아직 없음. 본문 광고(`.revenue_unit_wrap`, `ins.adsbygoogle`)가 들어오면 위아래 36px·넘침 방지만 걸어 둠. 앵커·전면·사이드레일 없음.
- **사이드바**: 프로필·카테고리·최근글만 남김(태그 구름·최근댓글·공지·Facebook/Twitter·글 보관함·달력·방문자수 뺌) → 위 «바꿀 점» 1·2번 해결.
- **푸터**: 소개 `/pages/about` · 개인정보처리방침 `/pages/privacy` · 문의(방명록) `/guestbook`, 문구 «© 2026 PC 해결 노트», 빈 «관련사이트» 숨김.
- **페이지 2개 공개 발행**(t5 초안 고침): 문의는 메일 대신 방명록(비밀글), 개인정보처리방침의 광고 단락은 «게재 예정(12/21 현재 광고 없음)»으로. **애드센스 연결하는 날 그 문장을 «게재합니다»+날짜로 바꿀 것.** contact.html 은 방명록이 대신해 발행 안 함.
- **블로그 이미지·아이콘·파비콘**: 남색 바탕 흰 «PC»(코드로 그림, `automation/tistory/skin/brand/make-icons.mjs`).
- **글 그림**(사용자 추가 요청): `tistory-figs.mjs` — 썸네일 1200x630(카테고리 색·제목 가운데, 목록의 정사각 자르기에도 제목이 보이게) + 예시 그림 최대 2장(본문의 단축키 조합 키캡 / 메뉴 경로 단계 상자, 폭 800, «예시 그림» 표시, alt·캡션 필수). 윈도우 화면 흉내 없음, 비용 0.
- **글 /1**: 글자는 그대로, 표시 클래스·예시 그림 2장·대표 이미지 붙여 다시 저장(공개 유지). 사이에 1분쯤 그림이 덜 붙은 상태로 저장됐다가 바로 고침.
- 커밋(Ben_Claude): 33f78357(스킨·그림·발행기), 09022b5a(페이지 문구).
- 확인: 전후 스크린샷 `D:/Temp/tistory-1221/t4/before|after/`(post·home × 1280·390). impeccable detect 0건.

### 자동 발행기와 맞물림 (Ben_Claude)
- `tistory-markup.mjs` `skinMarkup()`: `pn-answer`·`pn-steps`·`pn-table`(가로 스크롤 감싸기)·`kbd`(+ `pn-plus`)·`pn-source`. 두 번 돌려도 같음.
- `tistory-run.mjs`(t5 커밋 937ca55b 에 함께 들어감): `skinMarkup(finalizeHtml(…))` 한 줄 + 초안 저장 전 `makeFigures()` → 초안 JSON 에 `thumb`·`figures`, 본문에 `<!--pn-fig:N-->` 자리.
- `tistory-publish.mjs`: 기본 모드에서 «첨부 > 사진»으로 예시 그림 업로드 → HTML 모드에서 `[##_Image|…_##]` 표시를 파일 이름으로 찾아 `"alt"`·`"caption"` 넣어 자리 바꿈 → 발행 창 `.box_thumb` 에 썸네일 업로드. HTML 입력은 CodeMirror 에 직접 포커스(마우스 클릭은 그림 줄에서 빗나감, `setValue` 는 저장본에 안 들어감 — 둘 다 12/21 실측).
- t5 의 광고 자리 주석(`<!-- ad-slot:mid-1/2 -->`)은 티스토리 저장 뒤에도 남음(글 /1 로 확인).
- 남은 시험: 새 글 1편을 `tistory-run.mjs`(비공개)로 끝까지 돌려 그림 업로드·대표 이미지 경로 확인 — 이번엔 글 /1 수정으로만 확인함.

### 12/21 오후 손질 (t4 2차)
- **발행기 버그 고침**: 기본 모드에서 그림을 올린 뒤 HTML 모드로 바꿔 본문을 넣으면, «완료» 때 본문이 **그림만 남고 덮어써졌다**(시험 발행 창에서 확인). → 그림은 HTML 모드 «첨부»(input#attach-image)로 한 장씩 올리고, 받은 kage 경로로 alt·caption 넣은 표시를 다시 만든다. 모드 전환 뒤 값이 멈출 때까지 기다리고, 입력 1.5초 뒤·«완료» 뒤 다시 대조. 대표 이미지 대기 조건도 실제 DOM(`.thumb_g`)으로.
- **Windows 로고 키**: 예시 그림 키캡과 본문 kbd 모두 네 칸 창문 단색 도형 + 작은 «Win», 읽기용 이름·alt 는 «Windows 로고 키». 생성 지시문에도 «Windows 로고 키»로 부르라고 추가.
- **단계 화면 그림(게임 튜토리얼식)** `tistory-stepfigs.mjs`: LLM 이 단계별 사양(JSON: 창 제목·거쳐 온 메뉴 path·같은 화면 항목 items·누를 곳 target·한 줄 설명) → **공식 문서 글에 글자 그대로 있는 이름만 남김**(없으면 그 단계 그림 생략) → 회색 선 창 틀 + 빵 부스러기 + 누를 곳 빨간 테두리·번호 원·화살표, «예시 그림», 아래 «단순하게 그린 그림 · 실제 화면과 다를 수 있음». 폭 640 WebP(장당 15~20KB), 티스토리가 지연 로딩을 붙인다. 휴대폰에선 단계 들여쓰기만큼 넓혀 보여 줌. 단계 화면 그림이 있으면 메뉴 경로 그림은 뺀다. 최대 6장.
- **글 /1**: 로고 키 그림 + 5·6·7단계 화면 그림, 본문 kbd 로고 키로 다시 저장(글자 그대로, 공개 유지, 광고 자리 주석 남음). 스크린샷 `D:/Temp/tistory-1221/t4/after2/`. 1~4단계는 화면이 없거나(케이블·전원) 문서에 메뉴 이름이 없어 그림 생략.
- 커밋(Ben_Claude): fcb399be, 4adf4c00.
- **끝까지 시험(14:20~14:32)**:
  - 14:20 예약 작업 → 글 /4 «SSD 상태 확인…» 12/22 13:42 공개 예약. 본문 2176자·단계 화면 그림 3장·대표 이미지·예약 시각 모두 정상(편집 창에서 확인만, 저장 안 함). 6단계 그림이 처음엔 카카오 «이미지 검토 중» 회색 자리로 보였다가 몇 분 뒤 정상 표시.
  - 비공개 시험 → 글 /5 «시작 프로그램 정리 방법…»(t009) 비공개 저장, 단계 화면 그림 4장·대표 이미지 정상. **지우지 않고 비공개로 둠.**
  - 첫 시도(t066 ChatGPT 요금제)는 사실 확인 3회 실패로 0편 — 3회차 판정문이 «문제 없음»만 적고도 fail 을 냈다(사실 확인 판정 쪽 손볼 거리, t5 영역).
  - 손볼 점: 단계 그림 누를 곳이 «토글»처럼 일반 낱말일 때 메뉴 이름처럼 그려진다(/5 2단계). 필요하면 target 에 일반 낱말(토글·확인·예) 걸러내기.

### 12/21 단계 그림 «화면 종류» (레인 t6)
- 사용자 지적: «검색 상자에 PC 상태 검사 입력» 단계가 메뉴 목록 두 줄로 그려져 뜻이 안 보임(`D:/Temp/tistory-1221/bad-fig-search.png`).
- `tistory-stepfigs.mjs`: 사양에 `kind` — `search`(작업 표시줄 검색 칸에 입력 글자+커서, 칸 강조, 결과 첫 줄 앱 이름) · `menu-path`(빵 부스러기+마지막 항목) · `button`(대화 상자 버튼, 내용은 회색 막대) · `toggle`(설정 줄+켬/끔 스위치, 설정 이름이 문서에 있을 때만) · `keys`(키캡) · `context-menu`(대상+오른쪽 단추 빨간 마우스+메뉴). 맞는 종류가 없으면 생략.
- 이중 확인: 모델이 고른 종류가 단계 문장 규칙(`stepKinds`)에 없으면 버림. «검색 상자/입력칸» 같은 말은 search 밖에서 이름으로 못 씀. search 입력 글자는 단계 문장·공식 문서 모두에 있어야.
- 글 /1(공개)·/4(12/22 13:42 예약 유지)·/5(비공개 유지) 단계 그림 교체. 전후 스크린샷 `D:/Temp/tistory-1221/t6/before|after/`, 그림 모음 `t6/sheet1|4|5.png`. 커밋(Ben_Claude) e3d55a7a, 푸시함.

## 2번 블로그 «기기 고르는 노트» (12/21 레인 t8)
- 블로그: https://gigi-pick-note.tistory.com (닉네임 기기고르미, 1번과 같은 카카오 계정·ego 로그인)
- 주제: 노트북·SSD·외장 저장장치·램·모니터·키보드·마우스·프린터 / 공유기·와이파이·보조배터리·충전기·케이블·KC·전파 인증 / 스마트폰·태블릿·워치·이어폰을 **사기 전/살 때** 고르는 기준·사양표에서 볼 항목·체크리스트. 1번은 «고장 났을 때». 특정 상품 순위·«베스트»·구매 링크는 생성 지시문과 점검 코드 둘 다에서 막고, 가격은 쓰면 바로 뒤에 «YYYY년 M월 기준, 바뀔 수 있음»을 붙여야 점검을 통과한다.
- 카테고리 3개: «노트북·PC 부품», «네트워크·충전», «스마트폰·태블릿».

### 코드 (Ben_Claude 4838b589, 푸시함)
- `automation/tistory/blogs.mjs`: 블로그별 설정(주소·이름·genre fix|pick·주제 파일·기록 파일·초안 폴더·ego 공간·예약 구간·카테고리 색). 모든 tistory-*.mjs 는 `--blog gigi`(또는 환경 변수 `TISTORY_BLOG`)로 2번, 없으면 1번(pc).
  - 2번: 주제 `topics-gigi.json`(68개, id g001~, `gen-topics-gigi.mjs` 로 만듦), 기록 `.tistory-state-gigi.json`, 초안 `drafts-gigi/`, ego 공간 `tistory-bot-gigi`, 예약 다음 날 16:30~17:10.
  - 발행기는 초안의 `blog` 와 `--blog` 가 다르면 멈춘다(엉뚱한 블로그에 올리는 사고 방지).
- 2번 글 구성: 첫 답 → 먼저 정할 것 → **고르는 순서**(ol, 각 단계 `<strong>단계 이름</strong>`) → **사양 비교** 표(항목·확인할 점·이렇게 쓰면) → 살 때 주의할 점 → 한 번에 확인(사기 직전 체크리스트) → 자주 묻는 질문.
- 그림: 썸네일(갈색 계열 카테고리 색, 아래 «기기 고르는 노트») + **«고르는 순서» 순서 요약 그림**(번호 원 세로 순서도, «순서 요약» 표시, alt 에 단계 전부) + 1번과 같은 단계 화면 그림(문서에 메뉴 이름이 있을 때만).
- 주제 68개 중 66개는 공식 문서에서 검색어 확인됨(조사 `D:/Temp/tistory-1221/t8/probe.log`). g023(Eye Saver)·g034(AX3000)는 못 찾아 실행 때 자동으로 건너뛴다. 여러 주제가 제품 목록·판매 페이지에 걸리므로, 그 주제는 글이 «필터·사양표 항목» 위주로 나온다(사실 확인은 통과).
- 회귀(1번): 썸네일이 고치기 전과 바이트 단위로 같음, 1번 발행기 `--dry`(t009 초안)로 그림 업로드·대표 이미지·«비공개 저장» 버튼까지 정상, 저장 안 함.

### 서로 잇기
- 2번 글 끝: `<p class="pn-cross">` «쓰던 기기가 고장 났을 때는 «PC 해결 노트»에서…» — 주제의 `fix`(1번 topics id, 35개 주제에 적음)가 1번에서 **공개된** 글이면 그 글, 아니면 1번 홈.
- 1번 글 끝: 카테고리 «스마트폰·기기» 글이면 «새로 살 때 비교는 «기기 고르는 노트»…» — 2번에서 `fix` 가 그 주제인 공개 글, 없으면 2번 홈. 다음 1번 실행부터 자동.
- 이미 있는 1번 공개 글 패치: **대상 없음**. 지금 공개 글은 /1(검은 화면, 기기 아님)뿐이고, 기기 글 /4(SSD)는 12/22 13:42 예약이라 손대지 않음.
- 2번 소개 페이지에도 «고장 났을 때는 PC 해결 노트» 링크.
- 두 스킨 CSS 에 `.pn-cross` 상자(강조색 왼쪽 줄+옅은 바탕) 추가.

### 디자인
- 스킨 Odyssey(1번과 같음). 손질 전 원본이 1번 원본과 HTML·CSS 모두 똑같았다. 백업 `D:/Backups/tistory-skin-1221-b2/`(skin.html·style.css·skin-options.txt).
- CSS: `skin/gigi-note.css` = 1번 `pc-note.css` 에서 강조색만 남색 #1d5bbf → **갈색 #b5400c**(흰 바탕 대비 약 5.7:1), 옅은 바탕·선택 색·코드 글자색만 따라 바꿈. 되돌리기: 스킨 편집 CSS 에서 `/* ===== 기기 고르는 노트 손질` 부터 끝까지 지우기.
- 블로그 이미지·아이콘·파비콘: 갈색 바탕 흰 «기기»(`node skin/brand/make-icons.mjs gigi` → `skin/brand/gigi/`). 블로그 설명 «노트북·SSD·모니터, 공유기·충전기·보조배터리, 스마트폰·태블릿을 살 때 무엇을 보고 고르면 되는지 공식 사양 기준으로 정리합니다.»
- 사이드바: 프로필·카테고리·최근글만. 푸터: 소개 /pages/about · 개인정보처리방침 /pages/privacy · 문의(방명록) /guestbook, «© 2026 기기 고르는 노트».
- 페이지 2개 공개 발행(`pages/gigi/`): 문의는 방명록, 광고는 «게재 예정», 제휴 링크는 «지금 없음». **애드센스 연결하는 날 두 문장 고칠 것.**
- 발견·수정: 공개 전환하려고 편집기로 글을 다시 열어 저장하면 티스토리가 번호 목록에 `style="list-style-type: decimal"` 을 붙여 «1.»과 번호 원이 겹쳤다(/3). 두 블로그 CSS 에 `list-style: none !important` 추가해 해결(1번도 나중에 글을 고칠 때 같은 일이 생길 수 있었음).

### 시험 글
- g001 «노트북 램 고르는 순서: CPU·램·저장 공간·무게 확인법» → https://gigi-pick-note.tistory.com/3 (/1·/2 는 페이지). 2,078자, 점검·사실 확인 pass, AI 티 100, 순서 요약 그림 1장·대표 이미지·다른 블로그 안내 정상.
  - 비공개 저장(익명 403 확인) → 화면 확인 → 20:1x **공개 전환**(발행 시각 «현재», 익명 200·그림 4개 확인). 기록 파일 public 으로 고침(오늘 공개 상한 1편 사용).
  - 스크린샷: `D:/Temp/tistory-1221/t8/pub/`(비공개 글 전체·발행 창), `post3-390-steps.png`(모바일 단계), `home-1280.png`.

### 검색 등록
- 소유 확인 태그는 1번처럼 관리 > 플러그인 > «메타 태그 등록»(스킨 안 건드림): `google-site-verification`, `naver-site-verification` 2줄. 홈 `<head>` 에 들어간 것 확인.
- 구글 서치콘솔(1번과 같은 계정, URL 접두어 `https://gigi-pick-note.tistory.com/`): **소유권 확인됨**, Sitemaps `/sitemap.xml` 성공·발견 15, `/rss` 성공·발견 4(처음 «가져올 수 없음» → 다시 제출해 성공), 글 /3 **색인 생성 요청됨**.
- 네이버 서치어드바이저: 사이트 추가(목록 6번째), «HTML 태그» 방식 선택 후 «소유확인» → **자동입력 방지 글자 창**에서 멈춤 → ego 공간 **«tistory-b2-t8»** 을 사용자에게 넘김(탭 p2). 글자 입력 뒤 요청 > 사이트맵 제출 `https://gigi-pick-note.tistory.com/sitemap.xml`, RSS 제출 `https://gigi-pick-note.tistory.com/rss`. 창이 오래돼 글자가 바뀌었으면 «소유확인»을 다시 누르면 된다.
- 빙은 하지 않음(1번도 확인 실패, 점유 낮음).

### 예약 작업 (초안, 미등록 — 코디가 등록)
- 파일: `D:/park/YD_Claude_RND/tools/hidden-tasks/tistory2-daily.cmd` — 실행 15:20, 글은 다음 날 16:30~17:10 공개 예약. 로그 `D:/Projects/Ben_Claude/.logs/tistory2-daily.log`.
  1번(실행 14:20·공개 13:30~14:10), 네이버(10:00 실행·08/19 발행), 스레드(07/12/18/21시) 와 겹치지 않음. 스레드 답글 16:30 은 로컬 작업, 2번 예약 공개는 티스토리 서버 쪽이라 부딪치지 않음.
```
schtasks /Create /TN "BenClaude-Tistory2Daily" /SC DAILY /ST 15:20 /F /TR "wscript.exe //nologo \"D:\Projects\Ben_Claude\scripts\run-hidden.vbs\" cmd.exe /c D:\park\YD_Claude_RND\tools\hidden-tasks\tistory2-daily.cmd"
```
- 수동 실행: `node automation\tistory\tistory-run.mjs --blog gigi [--no-publish | --visibility public --at next | --topic g010]`
- 첫 2~4주는 하루 1편(1번과 같은 기준).

### 남은 것·코디 결정
- 네이버 글자 입력(사용자), 그 뒤 사이트맵·RSS 제출.
- 스레드 소재 섞기(`threads-gen-run.mjs`)는 1번 기록만 읽는다. 2번 공개 글도 섞을지 결정 필요(지금은 안 섞음).
- 1번 기기 글 /4 가 12/22 공개되면 2번 링크를 넣을지(지금 코드로는 다음 1번 기기 글부터 자동).
- 애드센스: 2번도 승인 전 수익 수단 없음(51번 문서의 애드핏 종료 그대로).

## 3번 블로그 «집과 차 경고등 사전» (12/21 레인 t10)
- 블로그: https://warning-light-note.tistory.com (닉네임 경고등사전, 1·2번과 같은 카카오 계정·ego 로그인). 주제 근거 `ssalmeok/research/52-tistory-blog3-niche.md` 1안.
- 주제: 집 가전·보일러 에러코드와 깜빡이는 불, 자동차·전기차 경고등. **코드 하나 = 글 하나**, 브랜드·기기별 «찾아보기 표» 허브 글. 근거는 제조사 고객지원·사용설명서·차량 온라인 취급설명서만, 없으면 그 코드는 쓰지 않음.
- 카테고리 3개: «생활가전 에러코드», «보일러·도어락·설비», «자동차·전기차 경고등».

### 코드 (Ben_Claude 3e1973c6, 푸시함)
- `blogs.mjs` 에 `warn`(genre warn, 주제 `topics-warn.json`, 기록 `.tistory-state-warn.json`, 초안 `drafts-warn/`, ego 공간 `tistory-bot-warn`, 예약 다음 날 19:30~20:10, 안전 문구 5종 gas·power·lock·car·ev). 실행은 `--blog warn`.
- 주제: `gen-topics-warn.mjs`(후보 186개, 허브 20개 HUBS) → `probe-warn.mjs`(허용 도메인에서 검색·본문 확인) → **통과 115개만** `topics-warn.json`(가전 64·보일러 등 18·자동차 33). 원자료 `probe-warn.json`.
  - 영문·숫자 코드는 본문에 **낱말 그대로** 있어야 통과(처음엔 «tE»가 site·title 글자로 잡혀 139개가 붙었다 → 119개). 홈·카테고리·보도자료·상품 목록 페이지도 근거에서 뺌(→ 115). 같은 규칙을 실행(`findOfficialDoc`)에도 넣었다.
  - 잡히는 곳: 삼성전자서비스(samsungsvc.co.kr), LG전자 고객지원, 귀뚜라미(krb.co.kr) 13/13, 린나이 3, 대성 셀틱 2, 현대 ownersmanual 17, 기아 ownersmanual 9, 전기차 7. **경동나비엔(1)·도어락(1)·코웨이·SK매직·쿠쿠·테슬라·로보락은 공식 페이지를 못 읽어(자바스크립트 화면·검색 안 잡힘) 거의 뺌.**
- 글 구성(SYSTEM_WARN): 맨 처음 **코드 카드** `<ul>` 4줄(이 코드는 / 지금 해도 되는 것 / 하면 안 되는 것 / 서비스 부를 때) → **안전 상자**(시스템이 카테고리별로 붙임, 빠질 수 없음) → 뜨는 까닭 → 지금 해 볼 순서(ol) → 상황별 정리(표 1개) → 서비스를 불러야 할 때 → 한 번에 확인 → 자주 묻는 질문.
  - 점검 코드: 카드 4줄 이름·순서, «지금 해 볼 순서» ol, «서비스를 불러야 할 때», 다룰 코드가 제목·본문에 있는지, **분해·덮개 열기·나사 풀기·배선·부품 직접 교체 지시문 금지**(«…하지 마세요»는 통과).
  - 사실 확인: 카드 칸 이름을 `[이 코드는]` 처럼 넘겨 «문서에 없는 항목» 오판을 막고, «모델에 따라 다를 수 있으니 설명서 확인» 같은 확인 권고는 문제 삼지 않게 함(첫 실행 3회 실패 원인).
  - 기록에 `hub·code·summary`(카드 첫 줄)를 남겨 찾아보기 표의 «뜻» 칸에 쓴다.
- 그림(`tistory-figs.mjs`): 썸네일(카테고리별 검정·적갈색·남색 바탕, 노란 띠) + 가전·보일러는 **기기 표시창에 코드가 뜬 단순 그림**, 자동차는 **계기판 경고등 단순 기호**(엔진·타이어·느낌표 원·배터리·물방울·온도계·주유기·거북이·글자, 해당 없으면 경고 삼각형). 둘 다 «예시 그림·단순하게 그린 그림·실제와 다름» 표시, 제품 디자인·로고·제조사 아이콘 복제 없음. 1·2번용 단계 화면 그림(PC 화면)은 3번에서 끔. 견본 `D:/Temp/tistory-1221/t10/figtest/sheet.png`.
- 허브 글 `tistory-hub.mjs --blog warn`: 공개 코드 글이 3편 이상 모인 허브는 «삼성 세탁기 에러코드 찾아보기 표» 같은 공개 글을 새로 만들고(하루 1개까지), 이미 있으면 표에 들 글이 늘었을 때 **본문만 고쳐 저장**(`tistory-publish.mjs --edit <주소>`, 공개 글이 아니면 멈춤). 표 = 코드(검은 칸 노란 글자)·뜻 한 줄·«읽기» 링크, «준비 중» 코드 목록, 같은 분류의 다른 허브, 안전 상자. 허브 기록은 `.tistory-state-warn.json` 의 `hubs`(주제 글 목록·하루 상한과 따로). 3번 글 끝에는 그 허브가 공개돼 있으면 «다른 코드는 …찾아보기 표» 한 줄이 자동으로 붙는다.
- 회귀: 1·2번 썸네일이 바이트 단위로 같고, 1·2번 초안 본문에 `skinMarkup` 을 다시 돌려도 바뀌지 않음(코드 카드 표시는 «이 코드는»으로 시작하는 맨 앞 목록에만 붙음).

### 디자인
- 스킨 Odyssey(1·2번과 같음, 손질 전 원본 HTML 은 2번 원본과, CSS 는 1번 원본과 똑같았다). 백업 `D:/Backups/tistory-skin-1221-b3/`(skin.html·style.css·skin-options.txt).
- CSS `skin/warn-note.css` = 2번 손질 + 강조색 **짙은 호박색 #8a5300**(흰 바탕 대비 6.3:1) + 경고 노랑 #ffc21a(검정 글자와 10.4:1). 추가: 코드 카드(첫 줄 노란 바탕, «지금 해도 되는 것» 초록 바탕, «하면 안 되는 것» 빨강 바탕), 안전 상자(빨간 느낌표 원), 허브 표 코드 칸, 소제목 위 짧은 노란 띠. 되돌리기: 스킨 편집 CSS 에서 `/* ===== 집과 차 경고등 사전 손질` 부터 끝까지 지우기.
- 블로그 이미지·아이콘·파비콘: 검정 바탕 노란 경고 삼각형 «!»(일반 기호, `node skin/brand/make-icons.mjs warn` → `skin/brand/warn/`). 블로그 설명 «보일러·세탁기·건조기·식기세척기·에어컨·냉장고 에러코드와 자동차·전기차 경고등을 코드 하나씩, 제조사 공식 안내 기준으로 풀어 씁니다. 지금 해도 되는 것과 하면 안 되는 것부터 적습니다.»
- 사이드바: 프로필·카테고리·최근글만. 푸터: 소개 /pages/about · 개인정보처리방침 /pages/privacy · 문의(방명록) /guestbook, «© 2026 집과 차 경고등 사전».
- 페이지 2개 공개 발행(`pages/warn/`, 익명 200): 소개에 안전 원칙·«공식 안내 없는 코드는 안 씀»·«수리 접수는 받지 않음»·1·2번 링크. 광고 «게재 예정», 제휴 «지금 없음» — **애드센스 연결하는 날 두 문장 고칠 것.**

### 시험 글
- w001 «삼성 세탁기 4E 에러 뜻, 급수 확인 순서» → https://warning-light-note.tistory.com/3 (/1·/2 는 페이지). 2,102자, 점검·사실 확인 pass(첫 실행은 사실 확인 3회 실패 → 위 고침 뒤 2회차 통과), AI 티 100, 근거 samsungsvc.co.kr/solution/40229.
  - 비공개 저장(익명 403) → 화면 확인(PC·휴대폰) → 20:5x **공개 전환**(발행 시각 «현재», 익명 200, 표시창 그림·대표 이미지 정상). 기록 파일 public 으로 고침(오늘 공개 상한 1편 사용).
  - 스크린샷 `D:/Temp/tistory-1221/t10/pub/`(글 전체·발행 창·`post3-390.png` 휴대폰·`public-layer.png`).

### 검색 등록
- 관리 > 플러그인 > «메타 태그 등록»: `google-site-verification`(1·2번과 같은 계정 값), `naver-site-verification` 2줄, 홈 `<head>` 확인.
- 구글 서치콘솔(URL 접두어 `https://warning-light-note.tistory.com/`): **소유권 확인됨**, Sitemaps `/sitemap.xml` 성공·발견 13, `/rss` 성공·발견 3, 글 /3 **색인 생성 요청됨**.
- 네이버 서치어드바이저: 사이트 추가, «HTML 태그» 선택 후 «소유확인» → **자동입력 방지 글자 창** → ego 공간 **«tistory-b3-t10»**(탭 p2)을 사용자에게 넘김. 글자 입력 뒤 요청 > 사이트맵 `https://warning-light-note.tistory.com/sitemap.xml`, RSS `https://warning-light-note.tistory.com/rss` 제출. 창이 오래돼 글자가 바뀌었으면 «소유확인»을 다시 누르면 된다.

### 예약 작업 (초안, 미등록 — 코디가 등록)
- 파일: `D:/park/YD_Claude_RND/tools/hidden-tasks/tistory3-daily.cmd`(CRLF) — 실행 16:20, 글은 다음 날 19:30~20:10 공개 예약, 이어서 허브 갱신. 로그 `D:/Projects/Ben_Claude/.logs/tistory3-daily.log`.
  1번(14:20 실행·13:30~14:10 공개), 2번(15:20·16:30~17:10), 네이버(10:00 실행·08/19시 발행), 스레드(07/12/18/21시, 답글 16:30 — 로컬 작업이라 16:20 실행과 겹쳐도 ego 공간이 다름)와 시각이 겹치지 않음.
```
schtasks /Create /TN "BenClaude-Tistory3Daily" /SC DAILY /ST 16:20 /F /TR "wscript.exe //nologo \"D:\Projects\Ben_Claude\scripts\run-hidden.vbs\" cmd.exe /c D:\park\YD_Claude_RND\tools\hidden-tasks\tistory3-daily.cmd"
```
- 수동 실행: `node automation\tistory\tistory-run.mjs --blog warn [--no-publish | --visibility public --at next | --topic w017]`, 허브 `node automation\tistory\tistory-hub.mjs --blog warn [--no-publish | --dry | --hub ss-washer]`.
- 첫 2~4주는 하루 1편(1·2번과 같은 기준). 허브는 공개 코드 글 3편부터라 같은 허브 글이 3편 쌓여야 첫 허브가 생긴다(주제 고르기가 카테고리를 돌아가므로 2~3주 뒤 예상).

### 서로 잇기
- 장치: 2번 주제에 `warnHub`(3번 허브 키)를 적으면 2번 글 끝에 «에러코드는 경고등 사전의 …찾아보기 표», 3번 글·허브 끝에 «새로 살 때는 기기 고르는 노트의 …» 가 **공개된 글끼리만** 붙는다.
- **지금 이어진 곳 0**: 2번 주제 68개는 노트북·저장장치·공유기·충전기·휴대폰이라 3번 기기(가전·보일러·차)와 겹치는 것이 없다. 2번에 세탁기·건조기·에어컨 고르기 주제를 넣으면 그때부터 이어진다(코디 결정).
- 1번 ↔ 3번은 잇지 않음(PC와 집·차는 독자가 다름).

### 스레드 소재 섞기 — 제안만(코드 안 바꿈)
- `threads-gen-run.mjs` 가 1번 기록만 읽는다. 3번은 «겨울 보일러 에러 95», «타이어 공기압 경고등» 처럼 계절·생활 소재라 스레드와 잘 맞는다. 제안: 3번 공개 글을 주 1~2회만 섞고, 문구는 카드 첫 줄(summary)+«하면 안 되는 것» 한 줄, 링크는 글 주소. 계절 맞춤(12~2월 보일러, 6~8월 에어컨) 우선.

### 남은 것·코디 결정
- 네이버 글자 입력(사용자) → 사이트맵·RSS 제출.
- 예약 작업 등록(위 명령).
- 경동나비엔·도어락·정수기 브랜드는 공식 페이지를 자동으로 못 읽어 빠졌다. 늘리려면 PDF 사용설명서를 읽는 경로가 필요(지금은 없음).
- 2번에 가전 고르기 주제를 넣어 서로 잇기를 살릴지.
- 애드센스·쿠팡(소모품: 거름망·필터·세탁조 클리너 등)은 승인 뒤 결정. 지금 광고·제휴 없음.
