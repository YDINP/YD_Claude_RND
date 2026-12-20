# 37차 - 뉴스·트렌드 수집 도구와 포스팅 자동화 수익 고도화 (2026-12-20)

요청: «포스팅 자동화는 모두 수익 쪽으로 고도화하고, 세계 뉴스를 모아 집계하는 오픈소스·라이브러리를 받아 포스팅에 반영.»
범위: 도구 조사(웹 검색 + GitHub API·엔드포인트 직접 호출), 키 없는 시제품 1개, 뭉게·네이버·Threads 수익 규칙과 생성기 패치 초안.
하지 않은 것: WP·네이버·Threads 발행·수정, 로그인, 유료 키 가입, git push, 생성기 실제 수정, `D:/Projects/Ben_Claude/automation` 수정(다른 작업자가 작업 중이라 읽기만 함).

전제: 뉴스는 **주제 발굴·사실 확인·출처 링크** 용도로만 쓴다. 기사 본문을 복제하거나 번역해서 올리지 않는다.

---

## 0. 이미 있는 것 (중복 개발 방지)

`D:/Projects/Ben_Claude/automation`에는 이미 뉴스 수집이 상당히 들어가 있다. 새로 만든 것과 겹치지 않게 먼저 적어 둔다.

| 파일 | 하는 일 | 소스 |
|---|---|---|
| `topic-radar.mjs` | daily-run이 그날 주제를 고름(네이버 검색광고 API로 월 검색량 집계, 롱테일 300~30,000) | Google Trends KR RSS, 연합뉴스 경제 RSS, GeekNews, 네이버 많이 본 뉴스, Reddit hot.rss |
| `weekly-radar.mjs`·`news-radar.mjs` | 게임 뉴스. 여러 매체가 다룬 사안일수록 큰 사안으로 봄 | Google News RSS(`when:7d`), 게임메카 RSS |
| `post-research.mjs`·`web-search.mjs` | 글 쓰기 직전 근거 수집 → `INPUT_EVIDENCE`/`INPUT_SOURCES`로 generate-post에 넘김 | Google News RSS, 네이버 웹검색 API, 위키백과 |
| `daily-run.mjs:137` | generate-post를 `INPUT_REVENUE='true'`로 항상 실행 | - |

**빠진 것:** ① 수집한 주제를 «어느 계산기·어느 쿠팡 카테고리로 돈이 되나»에 연결하는 단계, ② 정부 1차 자료(보도자료) 소스, ③ 해외 뉴스. 이번 시제품은 이 세 가지를 채운다.

---

## 1. 도구 조사

GitHub 수치는 2026-12-20에 GitHub API로 조회. 엔드포인트 상태는 같은 날 curl로 직접 호출한 결과.

### 1-1. 수집 소스

| 도구·소스 | 라이선스·약관 | 설치 | 키·비용 | 한국어 | 12/20 실측 | 쓸 수 있는 범위 |
|---|---|---|---|---|---|---|
| **Google Trends KR RSS** `trends.google.com/trending/rss?geo=KR` | Google 약관(비공식 피드) | 없음(fetch) | 없음 | O | 200, 급상승어 10개. 각 항목에 **원문 기사 URL**(`ht:news_item_url`)과 대략 검색량(`200+`) 포함 | 주제 신호와 근거 링크 둘 다. 링크는 원문이라 인용 가능 |
| **부처 보도자료 RSS** (기재부·복지부·고용부·문체부) | 공공누리 1유형(출처표시) 표기 부처 다수, 저작권법 24조의2 | 없음 | 없음 | O | 기재부 200, 복지부 200(30건), 고용부 notice 200. **정책브리핑(korea.kr) RSS는 2026-07-01 서비스 중단**(공지) → 404 | 1차 근거. 출처 표기하면 요약 인용 가능. 돈 되는 제도 글(지원금·세금)의 정본 |
| 연합뉴스 RSS (`/rss/economy.xml` 등) | 기사 저작권은 연합뉴스. RSS 전용 약관은 못 찾음. 업계 규칙(개정안)은 «개인 구독 범위, 재배포 금지» | 없음 | 없음 | O | 200, 120건 | **제목·링크만** 내부 판단에 씀. 글에는 사실 확인 뒤 링크만 |
| 한국경제 RSS `/feed/economy` | 저작권 표기 있음 | 없음 | 없음 | O | 200, 50건 | 같음 |
| 매일경제 RSS | - | - | - | O | **403**(Cloudflare 확인 화면) | 사용 불가 |
| **Google News RSS 검색** | Google 약관(비공식) | 없음 | 없음 | O | 200. 링크가 `news.google.com` 리다이렉트라 원문 URL이 안 나옴(기존 `post-research.mjs` 주석과 같음) | **매체 수 세기 전용**. 인용 안 함 |
| BBC Business RSS · CNBC RSS · 연합 국제 | 각 사 약관 | 없음 | 없음 | 영어(연합 국제는 한국어) | BBC 200(49), CNBC 200(30), Guardian **403** | 해외 사안의 국내 영향 주제(환율·유가·금값·관세) 발굴, 원문 링크 |
| **GDELT DOC 2.0 API** | «학술·상업·정부 용도 무제한·무료», 사용·재배포 시 GDELT 인용과 링크 필요 | 없음(fetch). Python 래퍼 `gdelt-doc-api` MIT ★234(2025-04 이후 갱신 없음) | 없음 | 번역 색인 있음 | 첫 호출 200, 이후 **15초 간격에도 429 연속**, 응답 13~18초 | 원문 URL을 주는 유일한 무료 세계 뉴스 검색이지만 지금은 불안정 → 시제품에선 `--gdelt`일 때만 |
| Hacker News Algolia API | 무료 공개 API | 없음 | 없음 | X | 200 | TF(개발) 주제용. topic-radar가 이미 GeekNews로 대신함 |
| Reddit `.rss`·`.json` | API 약관상 상업 이용은 OAuth·승인 필요 | - | 무료 OAuth | X | topic-radar 주석: hot.rss 200, 몇 번 만에 429 | 보조 신호만 |
| 네이버 데이터랩 검색어트렌드 API | 네이버 오픈API 약관 | fetch | **Client ID 필요(무료, 일 1,000회)** | O | 이번엔 안 씀(키 없는 소스만 조건) | 기존 검색광고 API(월 검색량)가 이미 있어 우선순위 낮음 |

### 1-2. 집계·본문 추출 오픈소스

| 이름 | 라이선스 | ★·최근 커밋 | 언어·설치 | 판단 |
|---|---|---|---|---|
| trafilatura | Apache-2.0 | 7,355 · 2026-12-15 | Python, `pip install trafilatura` (Windows 문제 없음) | 본문 추출 품질 최상. 우리 용도는 «사실 확인용으로 근거 기사 본문 읽기» — `post-research.mjs`가 이미 fetch로 본문을 읽으므로 **필요해지면** 붙임 |
| newspaper4k | MIT | 1,176 · 2026-11-01 | Python | trafilatura와 겹침. 한국어 분리는 trafilatura 쪽이 나음 |
| @mozilla/readability (+jsdom) | Apache-2.0 | 11,583 · 2026-08-04 | Node | Node만으로 본문 추출이 필요할 때의 선택지 |
| @extractus/article-extractor | MIT | 1,926 · 2026-08-20 | Node | 같음, 의존성 더 가벼움 |
| rss-parser | MIT | 1,532 · 2026-08-25 | Node | 시제품은 정규식 파서로 충분해서 안 씀(의존성 0 유지) |
| GNews (ranahaani) | MIT | 1,020 · 2026-12-07 | Python | Google News RSS 래퍼. 링크가 리다이렉트인 문제는 같음 |
| Miniflux | Apache-2.0 | 10,050 · 2026-12-19 | Go 단일 바이너리 + **PostgreSQL** | 사람이 읽는 RSS 리더. 서버·DB를 하나 더 돌려야 해서 자동화엔 과함 |
| FreshRSS | AGPL-3.0 | 16,818 · 2026-12-19 | PHP + 웹서버 | 같음. AGPL |
| worldmonitor (koala73) | **AGPL-3.0**(상용 라이선스 별도) | 95,766 · 2026-12-20 | Docker 또는 **Node 24**(Node 18 불가) | 지정학·시장·재난 실시간 대시보드 + REST/MCP. 키 없이도 돌지만 일부 소스는 키 필요. 한국어 UI·한국 피드 명시 없음. 우리 글감(생활 재테크)과 거리가 멀고 무겁다 → **도입 안 함**. 쓰려면 소스 목록만 참고 |

### 1-3. 추천

1. **Google Trends KR RSS + 부처 보도자료 RSS** (주력). 둘 다 키가 없고, 원문 URL을 준다. 트렌드는 «지금 사람들이 찾는 것», 보도자료는 «돈 되는 제도 글의 정본 출처». 뭉게 수익 글(세금·지원금·요금)과 정확히 맞는다.
2. **Google News RSS를 «매체 수 세기»로만** + 해외 경제 RSS(BBC·CNBC·연합 국제). 매체 수는 화제 크기 신호로 이미 news-radar에서 검증한 방식이다. 세계 뉴스는 «환율·유가·금값·관세 → 내 지갑» 각도로만 연결한다.

GDELT는 조건(무료·상업 허용·원문 URL)은 가장 좋지만 12/20에 429가 계속 나서 기본값에서 뺐다. 무거운 대시보드(worldmonitor·Miniflux·FreshRSS)는 서버를 하나 더 돌려야 하는데 얻는 게 RSS 몇 개라 맞지 않는다.

### 1-4. 저작권·약관상 쓰는 방식

- 글 본문에는 **우리가 정리한 사실 + 원문 링크**만. 기사 문장 복사나 번역 게시는 하지 않는다. 링크 자체는 복제가 아니다(대법원 2009다4343 취지).
- 부처 보도자료는 공공누리 1유형이면 출처 표기 후 요약 인용 가능. 사진·이미지는 별도 협의 대상이라 쓰지 않는다.
- GDELT 결과를 근거로 쓰면 «GDELT Project» 인용과 링크를 남긴다.
- Google News RSS 링크는 리다이렉트라 «참고 자료»에 넣지 않는다(기존 생성기 규칙과 같음).
- RSS 수집물은 내부 판단용이다. 헤드라인 목록을 그대로 공개 페이지로 재배포하는 «뉴스 모음 글»은 만들지 않는다.

---

## 2. 시제품 — 매일 «돈 되는 주제 후보»

위치: `D:/park/YD_Claude_RND/ai-revenue-blog/tools-news/` (커밋 `d7d42fa`, push 안 함)

| 파일 | 내용 |
|---|---|
| `money-topics.mjs` | 실행 진입점. 수집 → 규칙 매칭 → 클러스터 → 매체 수·뭉게 기존 글 조회 → 점수 → `out/YYYY-MM-DD.json`·`.md` |
| `sources.mjs` | 키 없는 소스 수집기(트렌드·부처 3곳·연합 경제/국제·한경·BBC·CNBC·Google News 매체 수·GDELT 선택·뭉게 공개 REST 검색) |
| `money-rules.mjs` | 주제 규칙 22개(정규식 → 계산기 slug·쿠팡 키워드·금융 여부·시즌 월·제목안), 월별 시즌 캘린더, 생성기용 `pickKit`·`appendMoneyBlock` |
| `sample/2026-12-20.{json,md}` | 실행 결과 예시 |
| `patches/*.diff` | 3절의 생성기 패치 초안(적용 안 함) |

실행: `cd D:/park/YD_Claude_RND/ai-revenue-blog && node tools-news/money-topics.mjs` (약 17초). 옵션은 `--top 8`, `--gdelt`(해외 API 추가, 429 잦음).
의존성 없음(Node 24 fetch). 브라우저 안 씀. 출력 `out/`은 gitignore.

점수(0~100대): 트렌드 검색량(log, 최대 30) + 최근 2일 국내 매체 수(log, 최대 25) + 수집 기사 수(최대 15) + 정부 1차 자료 10 + 시즌 15 + 계산기 연결 10 + 쿠팡 의도 5 + 해외 연결 3. 시즌 주력인데 오늘 기사가 없는 규칙도 «시즌 캘린더» 후보로 남긴다.

### 12/20 실행 결과 (상위 5, `sample/2026-12-20.md`)

수집: 트렌드 10 · 기재부 3 · 복지부 30 · 고용부 8 · 연합 경제 120 · 한경 50 · 연합 국제 120 · BBC 49 · CNBC 30

| 점수 | 제목안 | 근거 | 계산기 | 쿠팡 |
|---|---|---|---|---|
| 55 | 한파·독감 시즌 집에서 챙길 것 체크리스트 | 시즌 캘린더(오늘 기사 0) | 물 섭취량 | 가습기 · KF94 마스크 |
| 51 | 실업급여 2027년 수급 조건과 받는 금액 계산 | 연합 «수급자 3명 중 1명 60세 이상» · 한경 같은 사안, 매체 33곳 | 실업급여 · 퇴직금 | 넣지 않음(금융) |
| 51 | 난방비·전기요금 2027년 인상분, 우리 집은 얼마 더 내나 | 시즌, 매체 40곳 | 전기요금 | 대기전력 차단 멀티탭 · 문풍지 |
| 50 | 금리 변화, 내 예적금·대출 이자는 얼마나 바뀌나 | 국내·해외 6건 | 예적금 · 대출 · 복리 | 넣지 않음 |
| 49 | 2026년 귀속 연말정산 달라진 점과 환급액 미리 계산하는 법 | 한경 «연말정산의 고수», 매체 47곳 | 환급금 · 카드공제 · 의료비 | 넣지 않음 |

실업급여·연말정산은 «뭉게 기존 글»이 이미 있어서(11-24·11-26 실업급여 2편, 11-21 카드공제 등) 결과에 «기존 글 갱신 우선»으로 표시된다. 새 글보다 기존 글에 계산기 링크를 다는 36번 `fix-1220 links`가 먼저다.

### 한계 [실측]

- 규칙이 정규식이라 오탐이 있다. 첫 실행에서 «LNG 플랜트 수주»가 난방비로, «세탁건조기»가 한파로 잡혀서 규칙을 좁혔다(`국제유가`, `건조주의보`). 새 규칙을 추가할 땐 `sample`을 보고 다듬어야 한다.
- 근거 링크가 1~2개뿐인 후보가 많다. 3개를 채우려면 소스를 늘려야 한다(예: 국세청·금융위 RSS. 국세청 RSS 주소는 404, 금융위는 503이었다).
- Google News 매체 수는 OR 질의라 넓게 잡힌다. 그래서 log 점수로 눌렀다.
- 제목안은 규칙 틀에 넣는 방식이다. 실제 제목은 topic-radar의 롱테일화(`longtailize`)를 거치는 게 맞다.

### 기존 파이프라인 연결 지점 (automation 쪽이라 이번엔 제안만)

- `automation/topic-radar.mjs`의 LF 후보(`newsCands`·`naverNewsRanking` 결과)에 `money-topics` JSON의 `keyword`를 합치고, `calculators.length>0`인 후보에 가산점. 작업 중인 파일이라 손대지 않았다.
- `daily-run.mjs`가 generate-post를 부를 때 `INPUT_SOURCES`에 `evidence[].url`(원문 URL만)을 같이 넘기면, 생성기의 «참고 자료 = 확보한 URL만» 규칙(`generate-post.mjs:280`)이 그대로 산다.

---

## 3. 수익 고도화 설계

### 3-1. 공통 규칙 (세 채널 모두)

| # | 규칙 | 근거 |
|---|---|---|
| R1 | **주제 → 계산기 링크 자동 연결.** 규칙표(`money-rules.mjs` RULES)로 글 제목·키워드를 매칭해서 계산기 1~3개를 본문 끝 «이 글과 함께 쓰는 계산기»에 넣고, 본문 중에도 1번 자연스럽게 언급하게 함 | 36번: 글 220편 중 계산기 링크 1편, 계산기 31쪽은 나갈 곳이 없는 페이지 |
| R2 | **쿠팡은 의도가 맞는 생활 주제만**(에너지·다이어트·수면·한파·명절·신학기·여행 환율). `finance:true` 규칙(세금·대출·금리·연금·청약·증여·임금)에선 쿠팡 카드와 검색 링크, «수익 극대화» 프롬프트까지 **모두 끔**. lptag 검색 URL만 쓰고 딥링크 API는 쓰지 않음 | COUPANG-INTENT-AUDIT D등급, 금융상품 권유 금지, 로드맵 |
| R3 | **뉴스레터 CTA 한 줄**을 모든 글 끝(AI 고지 앞)에. 전송처는 `daily-report?action=subscribe&source=mg` | 33·36번: 병목은 구독자 유입(현재 3명) |
| R4 | **시즌 캘린더**(`SEASON`): 1월 연말정산 간소화(1/15)·자동차세 연납·부가세(1/25)·새해 다이어트·설, 2월 설·연말정산 마감·신학기·이사, 3월 신학기·이사·자동차세 연납 2차, 5월 종합소득세, 7월 전기요금·부가세·최저임금, 11월 연금 납입·블프·수능, 12월 연금 12/31 마감·난방비. 주제 점수에 +15, 생성 프롬프트에 «이번 달 관심사(참고만)» 한 줄 | 36번 계산기 시즌 |
| R5 | **Threads 훅 → 글 유입**: 숫자·목록형 제목의 글, 계산기 있는 글, 시즌 주제 글을 먼저 소개. 첫 댓글 링크는 글로(계산기는 글 안에서 연결) | 12/19 «회계·재무 자격증 TOP5» 한 편이 Threads 경유 122회 |

### 3-2. 채널별

**뭉게(WordPress, `scripts/generate-post.mjs`)**
- 생성 단계: R1 프롬프트(계산기 1회 언급), R2 금융 주제면 `revenueInstruction` 생략, R4 시즌 한 줄.
- 조립 단계: 본문 끝에 `appendMoneyBlock`(계산기 목록 → 생활 주제만 쿠팡 검색 링크 2개 + 파트너스 고지 → 뉴스레터 한 줄), 그다음 기존 AI 고지. 표시 클래스 `mg-money`로 멱등.
- `publish-wordpress.mjs`는 `<`로 시작하는 문단을 원시 HTML로 통과시키므로(`mdToHtml` 192행 근처) 수정할 필요가 없다.

**네이버 블로그 (`automation/naver-run.mjs` — 읽기만 함)**
- 지금 구조: 뭉게 글을 네이버용으로 재작성하고, 끝에 뭉게 원문 백링크 1개(`naver-run.mjs:367-373`, `naver-publish.mjs:459` 서식 툴바 방식).
- 제안 N1: 원문에 `pickKit` 결과가 있으면 백링크 앵커를 «내 숫자로 계산해 보기: ○○ 계산기(뭉게)»로 바꾸고 계산기 URL로 연결. 계산기 페이지엔 관련 글 링크가 들어갈 예정이라(36번 fix-1220 links) 거기서 다시 글로 돈다. 링크는 1개만 걸 수 있으니(붙여넣기로는 `<a>`가 다 지워짐) **글 vs 계산기 중 하나는 사용자 결정**.
- 제안 N2: 네이버엔 쿠팡 링크를 넣지 않는다(외부 제휴 링크 → 저품질 위험, 파트너스 고지 문구 필요). 수익은 «뭉게로 유입»으로만 잡는다.
- 제안 N3: `naver-run` 후보 순위(③ 네이버 검색량)에 «이번 달 SEASON focus 규칙이면 가산»을 추가. 붙여넣기 수정 작업이 끝난 뒤에.

**Threads (`scripts/generate-threads.mjs`)**
- 소개할 글을 «RSS 최신 count개» 대신 «최신 count×5개 중 수익순»으로 고름(계산기 +3, 시즌 +2, 목록·숫자형 +2).
- 프롬프트: 글마다 «(글 안에 ○○ 계산기 있음)» 힌트, 숫자·목록형 훅 우선, 계산기 티저 한 줄 허용(링크는 여전히 첫 댓글).
- 쿠팡 모드: LLM이 고른 키워드가 금융 규칙에 걸리면 초안에서 제외.
- 12/20 실측(생활·재테크 피드 10편): 최신순 1위는 «주부 재택부업…»이었고, 수익순으로 바꾸면 «연금저축펀드… 세액공제 최대 99만 원 계산»(pension, 12월 시즌, 계산기 2개)이 1위로 올라온다.

### 3-3. 패치 초안 (적용 안 함 — 검토 후 `git apply`)

파일: `tools-news/patches/generate-post-revenue.diff`, `tools-news/patches/generate-threads-revenue.diff`.
둘 다 `git apply --check` 통과, 패치를 적용한 사본은 `node --check` 통과(12/20). LLM 호출이 들어가는 실제 생성은 돌려 보지 않았다.

**generate-post.mjs 붙일 지점**

| 줄(현재) | 변경 |
|---|---|
| `scripts/generate-post.mjs:19` | `import { pickKit, appendMoneyBlock, SEASON } from "../tools-news/money-rules.mjs";` |
| `:419-423` (prompt 조립) | `kitHint = pickKit(keyword, searchTerm)` → `toolInstruction`(계산기 1회 언급, 금융이면 상품 권유 금지) + `seasonInstruction`. 금융 주제면 `revenueInstruction` 빼기 |
| `:716`, `:721` (selectCoupangLinks) | **기존 버그 수정**: `/s+/g`, `/d/`가 `\s`, `\d`로 쓰여야 할 자리. 지금은 글자 «s»를 공백으로 바꾸고 «d»가 들어간 단어를 빼는 식이라, 제목 쪼개기가 안 돼 사실상 «상품명 전체가 본문에 그대로 있을 때»만 매칭된다 |
| `:758`, `:797` (buildMarkdownFile) | `kit` 인자를 추가하고 `appendAiDisclosure(appendMoneyBlock(post.content, kit))` |
| `:956` (main) | `kit = pickKit(post.title, keyword, post.content)`, 금융이면 `coupangLinks=[]`, `[Money]` 로그, `buildMarkdownFile(..., kit)` |

핵심 부분:

```diff
-      const coupangLinks = revenue ? selectCoupangLinks(coupangData, categoryKey, post.content || post.body || '') : [];
+      const kit = pickKit(post.title, keyword, post.content || '');
+      const coupangLinks = revenue && !kit?.coupangBlocked ? selectCoupangLinks(coupangData, categoryKey, post.content || post.body || '') : [];
+      console.log(`[Money] rule=${kit?.rule || '-'} calcs=${kit?.calcs.length || 0} coupangSearch=${kit?.coupangBlocked ? 'blocked' : kit?.coupang.length || 0}`);
...
-${appendAiDisclosure(post.content)}
+${appendAiDisclosure(appendMoneyBlock(post.content, kit))}
```

**generate-threads.mjs 붙일 지점**: `:9` 근처에 import와 `rankForRevenue` 추가, `:141` `fetchRecentPosts(cfg.site, count * 5)` → `rankForRevenue(...).slice(0, count)`, `:158-161` 쿠팡 금융 키워드 제외, `:169` 글 목록에 계산기 힌트와 추가 규칙.

주의
- generate-threads는 GitHub Actions에서도 돈다. `tools-news/money-rules.mjs`가 커밋된 상태로 push돼야 import가 깨지지 않는다.
- LF 글은 `life-revenue-blog` 쪽 생성기를 쓰는 경로가 남아 있을 수 있다(`daily-run.mjs` REPO 맵). 같은 패치를 거기에도 적용할지는 확인이 필요하다.
- 저장소의 `core.autocrlf` 때문에 .diff가 CRLF로 체크아웃되면 `git apply`가 공백 오류를 낼 수 있다. 그때는 `git apply --ignore-whitespace`로 적용한다.

---

## 4. 사용자 결정이 필요한 것

1. **패치 적용 여부**: generate-post(수익 블록·금융 주제 쿠팡 차단·쿠팡 매칭 버그 수정), generate-threads(수익순 선택). 적용하면 다음 자동 발행 글부터 바뀐다.
2. **뉴스레터 CTA 링크 대상**: 글 안 CTA를 `#mg-newsletter`로 걸어 두었는데, 푸터 구독 섹션(`section.mg-cta`)에 id가 없어서 지금은 스크롤이 안 된다. 푸터 위젯에 `id="mg-newsletter"`를 추가하는 위젯 수정이 필요하다. 구독 처리 스크립트가 `.mg-sub--cta` 첫 번째 요소에만 붙기 때문에 본문에 폼을 하나 더 넣는 방식은 쓰면 안 된다. 광고성 정보 수신 동의 문구도 36번에서 [확인 필요]로 남아 있다.
3. **네이버 백링크 1개를 글로 둘지 계산기로 둘지** (N1).
4. 생활 주제 쿠팡 키워드 목록(가습기·마스크·문풍지·체중계 등) 승인 — 건강 관련 품목은 효능을 표현하지 않는 검색 링크로만 넣는다.
5. money-topics를 매일 돌릴지(작업 스케줄러 등록) / topic-radar에 합칠지 — automation 쪽 붙여넣기 수정이 끝난 뒤에 정하면 된다.

## 출처

- GDELT 이용 조건: https://www.gdeltproject.org/about.html
- worldmonitor: https://github.com/koala73/worldmonitor
- 정책브리핑 RSS 중단 공지(2026-07-01): https://m.korea.kr/etc/noticeList.do · 저작권 정책: https://www.korea.kr/guide/copyRight.do
- 문체부 RSS 공공누리 1유형: https://www.mcst.go.kr/kor/s_etc/rss/rssService.jsp
- 고용노동부 RSS: https://www.moel.go.kr/site/rss/rssList.do
- 디지털 뉴스콘텐츠 이용규칙(개정안, RSS 개인 이용 취지): https://www.dailian.co.kr/info/copyright
- 연합뉴스 저작권 정책(한민족센터): https://www.koreancenter.or.kr/com/copyright.html
