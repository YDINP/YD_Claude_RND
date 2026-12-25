# 블로그 5곳 GA4·SEO·광고 점검 (2026-12-25)

## 1. 블로그별 표

방문자는 `dashboard/blog-stats.json`(12-25 오후), 색인은 서치콘솔(12-21 갱신 화면), 광고는 각 콘솔 화면 기준.

| 블로그 | 방문자 | 공개 글 | 구글 색인(됨/안 됨) | 검색 등록 | 광고 상태 | 오늘 한 일 | 사용자 몫 |
|---|---|---|---|---|---|---|---|
| PC 해결 노트 (creator26748) | 오늘 2 · 누적 4 | 4 (글 관리에는 5건) | 2 / 7 | 서치콘솔 사이트맵·RSS 성공, 네이버 제출됨 | 광고 없음 | GA4 연결 `G-EBXWHB86V9` | 댓글 2건 확인 |
| 기기 고르는 노트 (gigi-pick-note) | 오늘 1 · 누적 2 | 3 + 예약 1 | 2 / 6 | 같음(등록 완료) | 광고 없음 | GA4 연결 `G-MSDZMGDMFG` | 댓글 1건 확인 |
| 집과 차 경고등 사전 (warning-light-note) | 오늘 1 · 누적 4 | 3 + 예약 1 | 9 / 13 | 같음(등록 완료) | 광고 없음 | GA4 연결 `G-D5DNG7M4TT` | - |
| 네이버 블로그 (ydin_) | 오늘 13(진행 중) · 직전 7일 394 | 168 | 해당 없음 | 해당 없음 | 애드포스트 **보류**(방문자·페이지뷰 부족), 수입 0원 | 사유 확인 | 1월에 «검수요청» |
| 뭉게 (mungge.com) | 오늘 59 · 직전 7일 1,046 | 글 222 · 페이지 58(사이트맵) | **168 / 890** | 서치콘솔 4개 사이트맵 성공(12-20), 네이버 sitemap.xml·feed 등록 | 애드센스 **주의 필요 «가치가 별로 없는 콘텐츠»**, ads.txt 승인. 애드핏 광고 단위 6개가 홈에 붙어 있음 | GA4 지연·수집 오류 고침 | 애드센스 재검토 요청(고친 뒤), 애드핏 수익 확인(로그인) |

- 네이버 서치어드바이저: 티스토리 3곳 모두 사이트맵·RSS 가 12-21 에 제출돼 있다. 메타 태그(구글·네이버)도 세 곳 다 붙어 있다. 노출·클릭은 아직 «정보 없음».
- 네이버 서치어드바이저의 뭉게 30일: 클릭 약 120(지난달 대비 -22%), 노출 2.3만(+18.8%), CTR 0.5%.

## 2. GA4

### 뭉게 «실시간이 없음»
- GA4 자체는 정상이다. 애널리틱스 화면에는 실시간 값이 나온다.
- 원인: 대시보드·쌀먹 현황판은 GA4 를 직접 읽지 않고 Supabase 복사본(`ga4_daily`)을 읽는데, 복사는 Vercel 크론(`0 23 * * *`, 한국 08시)이 하루 1회만 한다.
- 고친 것(`ssalmeok/dashboard/blog-stats.mjs`): 수집할 때마다 대시보드의 «지금 동기화»와 같은 호출을 먼저 한다(ego 에 저장된 대시보드 로그인 사용, 열쇠는 브라우저 밖으로 안 나옴). 그래서 현황판 값은 수집 시각 기준이 된다. 분 단위 실시간은 애널리틱스 «실시간» 화면에서 본다.
- 같이 고친 것: 수집기의 «GA4 집계 없음» 오류. Supabase 가 한 번에 1,000행까지만 주는데 14일치 조회가 넘어 합계 행이 빠졌다. 합계와 글별 조회를 나눴다.
- 남은 것: `ai-revenue-blog` 의 텔레그램 리포트·대시보드도 긴 기간을 한 번에 읽으면 같은 1,000행 한계에 걸릴 수 있다(확인 안 함, 그 저장소는 손대지 않음).

### 티스토리 3곳
- 연결이 없었다. 기존 «뭉게» 계정에 속성 «티스토리 블로그»(p571571949, 원화·한국 시간)를 만들고 블로그별 웹 스트림 3개를 두었다. 결제·약관 화면은 없었다.
- 스킨을 고치지 않고 티스토리 «구글 애널리틱스» 플러그인에 측정 ID 를 넣었다. PC·모바일 화면에 태그가 붙는 것과 실시간 화면에 3곳 방문이 잡히는 것을 확인했다(그 3건은 점검 방문).

## 3. SEO 점검

claude-seo 스크립트는 전용 환경이 준비돼 있지 않아(`runtime is not ready`) 못 돌렸다. PageSpeed 공개 API 는 429(한도). 대신 자체 스크립트와 ego 로 쟀다(점수가 아니라 실측 시간, 네트워크 속도 제한 없음).

| 항목 | 티스토리 3곳 | 뭉게 |
|---|---|---|
| 제목·설명 | 점검한 글 모두 설명 있음 | 60편 중 설명 누락 0, 제목 60자 초과 18편, 중복 제목 0 |
| 내부 링크 | 글당 평균 5~6개 | 글당 평균 5.8개, 0개인 글 없음 |
| 깨진 링크 | 99개 중 1개 502: `samsungsvc.co.kr/solution/40229` (warning-light-note /3, 일시 오류일 수 있음) | 280개 중 시간 초과 1개(flexjobs, `estyle-work-from-home-side-hustle-types-scam-red-flags-2026`) |
| 속도(390px, 캐시 끔) | 홈 LCP 0.6초 | 홈 LCP 0.6초, load 1.0초, 919KB |

### 뭉게 색인이 안 되는 이유 (서치콘솔 890건)
- «발견됨 - 색인 안 됨» 819건. 앞 500건을 보니 **태그 297 · 글 184** · 기타 19. 글도 상당수가 아직 색인 전이다.
- noindex 38 · 404 17 · 크롤링됨-미색인 14 · 리디렉션 1 · 대체 페이지 1.
- 404 목록에서 4건을 열어 보니 지금은 다른 글·카테고리로 넘어가 200 이다. 서치콘솔에서 «유효성 검사»만 누르면 된다.
- GA4 최근 7일: Direct 830 세션이 대부분이고 미국·독일·네덜란드 등 해외가 많다 → 상당수가 봇일 가능성(추정). 검색 유입(Organic Search)은 28.

## 4. 광고·승인

### 어디에 지금 신청할 수 있나
| 곳 | 지금 | 가능 시점(추정) |
|---|---|---|
| 티스토리 애드센스 | 아직. 공개 글 3~4편 | 하루 1편이면 공개 20편이 **1월 10일 전후**, 색인 10편 확인까지 보면 **1월 하순** |
| 뭉게 애드센스 | 거절 상태(재검토 버튼 있음) | 색인·글 정리 뒤 **1월 중순 이후** |
| 네이버 애드포스트 | 보류 | **1월**(전달 지표로 심사) |
| 카카오 애드핏 | 티스토리는 **신규 연동 종료**(2026-06-29부터, [공지](https://notice.tistory.com/2701)) | 티스토리는 불가. 뭉게는 기존 단위 유지 |

공개 20편·색인 10편은 `research/50` 의 내부 기준이고 구글이 정한 숫자가 아니다.

### 신청 준비 체크리스트 (신청·본인 확인·세금 정보는 사용자)
- [x] 티스토리 3곳: 소개·개인정보처리방침 페이지 (`/pages/about`, `/pages/privacy`, 3곳 모두 확인)
- [x] 티스토리 3곳: 서치콘솔·서치어드바이저 등록과 사이트맵·RSS 제출
- [x] 티스토리 3곳: GA4
- [ ] 공개 글 20편 이상, 색인 10편 이상
- [ ] 문의할 방법(연락 페이지·이메일 표시) 확인
- [ ] 댓글 스팸 정리
- [ ] 신청: 티스토리 관리 > 수익 > 애드센스 «연동하기» (뭉게와 같은 애드센스 계정을 쓸지 먼저 결정 — 49번 6장)
- 뭉게 재검토 전: [ ] 얇은 글·비슷한 글 정리 [ ] 태그 페이지 noindex [ ] 404 유효성 검사 → 애드센스 «문제를 수정했음을 확인» → «검토 요청»

## 5. 다음 2주 할 일 상위 5

1. **티스토리 3곳 하루 1편 유지**(지금 예약대로). 1/10 전후 20편이 되면 색인 수를 다시 센다. 새 글은 서치콘솔 «URL 검사 → 색인 생성 요청».
2. **뭉게 태그 페이지 noindex**(워드프레스 SEO 설정). 색인 대기 819건 중 큰 몫이 태그다. 설정 변경이라 사용자·코디 확인 뒤.
3. **뭉게 글 정리**: 색인 안 된 글 목록을 뽑아 비슷한 글은 합치고, 남길 글은 인기 글에서 내부 링크. 끝나면 애드센스 재검토 요청.
4. **1월 초 애드포스트 «검수요청»**. 그 전까지 네이버 블로그 발행 유지(직전 7일 방문 394).
5. **1월 8일쯤 재점검**: GA4 티스토리 유입 경로, 색인 수, 서치어드바이저 노출. 뭉게는 제목 60자 넘는 글 중 노출 많은 것부터 줄이기.

## 12/25 m25 — 애드센스 «가치가 별로 없는 콘텐츠» 1단계

- **태그 noindex: 이미 적용돼 있어 설정을 바꾸지 않았다.** 공개 태그 1,572개를 모두 열어 확인(1,572/1,572 noindex, follow). 태그 사이트맵은 410(2026-08-28 폐지)이고 sitemap.xml·서치콘솔 제출 목록에도 없다. 5절 2번은 끝난 일이다. 서치콘솔의 태그 «발견됨»은 구글이 다시 읽으면 빠진다(추정).
- **404 유효성 검사 시작**(12-25, 17건). 앞 10건은 200 으로 넘어가는 것을 다시 확인했다. 결과는 며칠~2주 뒤.
- **제목 5편 줄임**(글 3242·3883·4595·4639·5070, 글 제목과 Slim SEO 제목 둘 다, 주소·날짜 유지). 이전 값: `research/m25-backup/title-backup.json`. 60자 넘는 글 중 노출이 있는 것은 5070(2회) 하나뿐이라 나머지 4편은 길이가 긴 것으로 골랐다. 오늘 전체 글로 다시 세면 60자 초과(noindex 제외)는 23편, 지금 남은 것은 18편.
- **정리 후보 표**: 아래 부록 A. 삭제·비공개는 사용자 확인 뒤.
- 애드센스 «검토 요청»은 누르지 않았다(1월 중순).

## 부록 A. 색인 안 된 글 정리 후보 (2026-12-25, 목록만 — 삭제·비공개 안 함)

- 서치콘솔(12-21 갱신) «발견됨» 819건 중 태그 614건(이미 noindex), «크롤링됨-미색인» 14건. 태그가 아닌 주소 219건 중 지금 공개 글과 맞는 것이 83편이다(3절의 «글 184»는 앞 500건을 주소 모양으로만 나눈 값. 나머지는 카테고리·페이지·옛 주소 등).
- 기준: 글자 수는 공백 뺀 본문. 합칠 후보는 제목 글자쌍 유사도 0.2 이상인 쌍을 눈으로 골랐다(본문 대조 안 함). 보강 후보는 2,500자 미만(하위 약 25%).
- 합칠 후보 6 · 보강할 후보 10 · 그대로 67. 노출은 서치콘솔 16개월 값.

| 판정 | 상태 | 글자 | 노출 | 제목 | 이유·합칠 곳 |
|---|---|---|---|---|---|
| 합칠 후보 | 발견 | 2467 | 0 | [2026년 신한카드 추천 가이드: 혜택·연회비·발급조건 고르는 기준과 지금 점검할 종료 소식](https://mungge.com/2026-11-18-finance-shinhan-card-recommendation-benefits-annual-fee-2026/) | «신한카드 2026 혜택·연회비·발급조건 총정리 — …»(발견)에 합치기 — 신한카드 2026 총정리가 두 편 |
| 합칠 후보 | 발견 | 2670 | 0 | [2026년 블로그 수익 시작하는 법 총정리: 수익 구조 3가지와 애드센스 기준](https://mungge.com/2026-11-28-ai-how-to-start-blog-income-guide-2026/) | «2026년 애드센스 수익 시작하는 법 총정리: 승인…»(색인)에 합치기 — 수익 시작법(블로그/애드센스) 주제 겹침 |
| 합칠 후보 | 발견 | 2686 | 0 | [2026년 AI 부업 추천: 직장인이 퇴근 후 할 만한 것들 4가지와 현실 점검](https://mungge.com/2026-11-30-ai-ai-side-hustle-after-work-2026/) | «직장인 부업 추천 2026: 퇴근 후 할 만한 7가…»(색인)에 합치기 — 직장인 부업 추천 겹침 |
| 합칠 후보 | 발견 | 2960 | 0 | [2026년 11월 Claude Fable 5.2로 게임 한 번에 만들기: AI 게임개발 실전 가이드](https://mungge.com/2026-11-11-ai-claude-fable-5-2-one-shot-game-dev-guide-2026/) | «2026년 11월 Claude Fable 5.2·M…»(색인)에 합치기 — Claude Fable 5.2 같은 달 두 편 |
| 합칠 후보 | 발견 | 3271 | 0 | [2026년 12월 정기예금 금리 비교: 12개월 상품 저축은행 4.36%부터 신협까지 순위 정리](https://mungge.com/2026-12-02-finance-fixed-deposit-rate-comparison-12-month-ranking-december-2026/) | «2026년 12월 예금금리 높은 은행 순위: 저축은…»(색인)에 합치기 — 12월 예금 금리 비교 두 편 |
| 합칠 후보 | 발견 | 3335 | 0 | [Gemini 4 Carbon 총정리 2026년 11월: 코딩·연구 성능, 가격, 사용법](https://mungge.com/2026-11-12-ai-gemini-4-carbon-guide-november-2026/) | «Gemini 4 Carbon 총정리 2026년 10…»(색인)에 합치기 — Gemini 4 Carbon 10월·11월판 |
| 보강할 후보 | 발견 | 1889 | 0 | [제주 서귀포 해안 트레킹 3박 4일 슬로우 여행 코스](https://mungge.com/2026-07-05-travel-jeju-seogwipo-coastal-trekking-course/) | 본문 1889자 |
| 보강할 후보 | 발견 | 1987 | 0 | [젠슨 황 복귀 후 엔비디아 주가 영향 정리: 2026년 11월 23일 하루 흐름과 남은 변수](https://mungge.com/2026-11-24-ai-jensen-huang-return-nvidia-stock-impact-2026-11/) | 본문 1987자 |
| 보강할 후보 | 크롤 | 2161 | 0 | [무료 게임 에셋 총정리 2026: 0원으로 시작하는 그래픽·사운드·폰트](https://mungge.com/2026-07-15-game-free-game-assets-tools-2026/) | 본문 2161자 |
| 보강할 후보 | 발견 | 2198 | 0 | [부산 소상공인 에너지바우처 2026: 신청기간 12월 15일까지 연장, 사용처·지급액 총정리](https://mungge.com/2026-11-05-finance-busan-small-business-energy-voucher-2026-guide/) | 본문 2198자 |
| 보강할 후보 | 발견 | 2220 | 0 | [2026년 현대카드 추천 가이드: 혜택·연회비·발급조건 비교 전에 확인할 5가지](https://mungge.com/2026-11-12-finance-hyundai-card-recommendation-benefits-annual-fee-guide-2026/) | 본문 2220자 |
| 보강할 후보 | 발견 | 2264 | 0 | [주택연금 계산기 2026: 3월 개편 뒤 예상 수령액 바로 확인하는 5단계](https://mungge.com/2026-11-23-finance-housing-pension-calculator-2026-expected-monthly-amount-check/) | 본문 2264자 |
| 보강할 후보 | 발견 | 2342 | 0 | [2026년 레거시 코드 현대화 정리: AI는 40년 기술부채를 정말 청산할까](https://mungge.com/2026-11-05-ai-legacy-code-modernization-ai-tech-debt-2026/) | 본문 2342자 |
| 보강할 후보 | 발견 | 2356 | 0 | [Qwen4-Max 총정리 2026년 11월: 성능·벤치마크·가격·사용법 확인 가이드](https://mungge.com/2026-11-17-review-qwen4-max-benchmark-pricing-guide-2026/) | 본문 2356자 |
| 보강할 후보 | 발견 | 2388 | 0 | [2026년 K-패스(모두의카드) 환급 조건·신청방법·환급률 총정리: 월 15회 기준부터 어르신 통합카드까지](https://mungge.com/2026-11-11-finance-k-pass-modu-card-refund-guide-2026/) | 본문 2388자 |
| 보강할 후보 | 발견 | 2394 | 0 | [야간수당 2026 총정리: 밤 10시~새벽 6시 근무 지급 조건·시간 계산법·미지급 시 대처법](https://mungge.com/2026-10-20-finance-night-work-allowance-2026-conditions-calculation-unpaid-guide/) | 본문 2394자 |
| 그대로 | 발견 | 1131 | 0 | [독감 예방접종 2026 총정리: 무료 대상·시작일부터 유료 접종 타이밍까지](https://mungge.com/2026-09-01-health-flu-vaccination-2026-guide/) | 이미 noindex |
| 그대로 | 발견 | 1561 | 0 | [로컬 LLM 돌리는 GPU·미니PC 추천 (2026): VRAM이 전부다](https://mungge.com/2026-07-11-review-local-llm-gpu-mini-pc-2026/) | 이미 noindex |
| 그대로 | 발견 | 2505 | 0 | [2026년 파이썬 설치 방법: 윈도우·맥 환경변수 PATH 설정까지 한 번에](https://mungge.com/2026-11-25-dev-python-install-path-setup-guide-2026/) |  |
| 그대로 | 발견 | 2521 | 0 | [GTA 6 PC 출시 2026년 11월 현황: 콘솔 독점 기간 전망과 예상 사양 대비법](https://mungge.com/2026-11-23-game-gta-6-pc-release-console-exclusive-specs-2026/) |  |
| 그대로 | 발견 | 2522 | 0 | [2026년 건강보험료 인상 총정리: 피부양자·직장가입자 조건과 보험료·환급금 조회 방법](https://mungge.com/2026-11-19-finance-health-insurance-premium-2026-dependent-criteria-lookup-guide/) |  |
| 그대로 | 발견 | 2525 | 0 | [실업급여 수급기간 2026: 120~270일, 나이·가입기간별로 내 일수 확인하는 법](https://mungge.com/2026-11-24-finance-unemployment-benefit-duration-2026-age-insurance-period-days/) |  |
| 그대로 | 발견 | 2529 | 0 | [OpenCode 해킹 사고 총정리 2026년 — 유출 아닌 악용, 영향과 지금 할 조치](https://mungge.com/2026-10-19-game-opencode-kimsuky-abuse-incident-response-2026/) |  |
| 그대로 | 발견 | 2537 | 0 | [AI 저작권 소송 총정리 2026년 9월 — 작가·언론 vs 마이크로소프트·OpenAI 공개 서면 핵심](https://mungge.com/2026-09-28-ai-ai-copyright-lawsuit-openai-microsoft-briefs-2026/) |  |
| 그대로 | 발견 | 2550 | 0 | [앱테크 2026 방법·추천 총정리: 걷기·퀴즈·설문·포인트 앱, 어떤 조건에 무엇이 맞을까](https://mungge.com/2026-11-28-lifestyle-app-tech-methods-recommendations-2026/) |  |
| 그대로 | 발견 | 2573 | 0 | [삼성카드 발급조건 2026: 신용점수·가처분소득·평잔 기준 한 번에 정리](https://mungge.com/2026-11-27-finance-samsung-card-issuance-requirements-credit-score-income-2026/) |  |
| 그대로 | 발견 | 2574 | 0 | [GPT-6.1 솔 총정리 2026년 9월 — 성능·가격, GPT-6과 달라진 3가지](https://mungge.com/2026-09-30-ai-gpt-6-1-sol-performance-price-vs-gpt-6-2026/) |  |
| 그대로 | 발견 | 2581 | 0 | [AI 부업 시작하는 법 총정리 2026년 12월판: 조사 수치로 짚은 5단계 로드맵](https://mungge.com/2026-12-02-ai-how-to-start-ai-side-hustle-guide-2026/) |  |
| 그대로 | 발견 | 2601 | 0 | [Anthropic 나스닥 상장 총정리 2026: 공모가·시가총액·투자 포인트 3가지](https://mungge.com/2026-11-20-ai-anthropic-nasdaq-ipo-ant-2026/) |  |
| 그대로 | 발견 | 2628 | 0 | [파킹통장 추천 2026: 조건 없이 이자 주는 곳 고르는 기준 4가지와 금리표 보는 법](https://mungge.com/2026-11-29-finance-parking-account-recommendation-2026-no-condition-interest/) |  |
| 그대로 | 발견 | 2663 | 0 | [2026 주거급여 선정기준·지급액 총정리: 기준임대료 인상분부터 신청방법까지](https://mungge.com/2026-11-14-finance-housing-benefit-criteria-amount-application-guide-2026/) |  |
| 그대로 | 발견 | 2676 | 0 | [2026년 가계대출 규제 총정리: 총량 목표 3.0% 완화부터 DSR·고정금리 주담대 점검까지](https://mungge.com/2026-11-16-finance-household-loan-regulation-2026-dsr-limit-guide/) |  |
| 그대로 | 발견 | 2680 | 0 | [2026년 롯데카드 추천 3종: 혜택·연회비·발급 전 확인할 것 총정리](https://mungge.com/2026-11-17-finance-lotte-card-recommendation-benefits-annual-fee-2026/) |  |
| 그대로 | 발견 | 2687 | 0 | [Discord가 Electron을 버린 이유: 2026년 11월 Rust 전환과 메모리 290MB 총정리](https://mungge.com/2026-11-07-game-discord-ditching-electron-rust-memory-2026/) |  |
| 그대로 | 발견 | 2687 | 0 | [2026 국민연금 개편 총정리: 소득대체율 43%·감액기준 519만 원, 내 예상수령액 조회방법](https://mungge.com/2026-11-06-finance-national-pension-reform-2026-expected-amount-guide/) |  |
| 그대로 | 발견 | 2690 | 0 | [2026 중금리 생활안정대출 총정리: 신용점수 기준·1천만 원 한도·금리 5.9~15.27%·신청방법](https://mungge.com/2026-09-14-finance-mid-rate-living-stability-loan-2026-guide/) |  |
| 그대로 | 발견 | 2721 | 0 | [2026년 쿠팡파트너스 가입 방법과 최종 승인 조건: 15만 원 기준과 반려 체크포인트](https://mungge.com/2026-11-29-dev-coupang-partners-signup-final-approval-2026/) |  |
| 그대로 | 발견 | 2737 | 0 | [식사 사진만으로 영양 분석, 건강 앱 TOP 5 비교](https://mungge.com/2026-07-05-health-nutrition-tracking-apps-top5/) |  |
| 그대로 | 발견 | 2759 | 0 | [근로장려금 신청방법 2026: 홈택스·모바일·ARS 3가지 경로와 12월 1일 마감 정리](https://mungge.com/2026-11-25-finance-earned-income-tax-credit-application-hometax-ars-2026/) |  |
| 그대로 | 발견 | 2760 | 0 | [2026년 10월 아이폰 해킹 총정리 — 광고 감염 공격 방식과 iOS 대응 3단계](https://mungge.com/2026-10-24-ai-iphone-hacking-ad-spyware-ios-defense-2026-10/) |  |
| 그대로 | 발견 | 2776 | 0 | [공무원연금 계산기 사용법 2026: 지급률 1.736%로 내 예상 연금액 확인하는 법](https://mungge.com/2026-11-22-finance-civil-servant-pension-calculator-guide-2026/) |  |
| 그대로 | 발견 | 2786 | 0 | [2026년 앱·인디게임 수익화 가이드: 월 500달러에서 100만 달러까지 가는 전환율 공식](https://mungge.com/2026-11-27-game-app-indie-game-monetization-guide-2026/) |  |
| 그대로 | 발견 | 2795 | 0 | [2026년 11월 리만 가설 증명 주장 총정리: 클로드가 일반화 리만 가설까지 풀었나](https://mungge.com/2026-11-21-ai-riemann-hypothesis-claude-proof-claim-2026/) |  |
| 그대로 | 발견 | 2799 | 0 | [소액대출 2026 총정리 — 비상금대출 조건·한도·금리, 내 상황에 맞는 곳 고르는 법](https://mungge.com/2026-09-27-finance-small-loan-emergency-loan-2026-conditions-limit-rate-guide/) |  |
| 그대로 | 발견 | 2805 | 0 | [자전거 탄 펠리컨 벤치마크 완벽 정리 2026: LLM 실력을 재는 밈이 된 이유](https://mungge.com/2026-08-03-ai-pelican-riding-a-bicycle-benchmark-guide-2026/) |  |
| 그대로 | 발견 | 2819 | 0 | [2026년 저축성보험 만기 후 3년 연금전환 시행: 비과세 조건·해지환급금·가입 전 체크 총정리](https://mungge.com/2026-11-20-finance-savings-insurance-annuity-conversion-3years-2026/) |  |
| 그대로 | 발견 | 2847 | 0 | [AI 생성 코드는 오픈소스여야 할까? 2026년 저작권·라이선스 쟁점 총정리](https://mungge.com/2026-11-16-dev-ai-generated-code-open-source-copyright-license-2026/) |  |
| 그대로 | 발견 | 2898 | 0 | [2026년 건강검진 총정리 — 대상자 확인부터 연말 예약 대란 피하는 법](https://mungge.com/2026-09-07-health-health-checkup-2026-eligibility-year-end-booking-guide/) |  |
| 그대로 | 발견 | 2928 | 0 | [2026년 부업 방법·추천 총정리: 평균보다 중앙값, 사기 피하기, 2027년 5월 종합소득세까지](https://mungge.com/2026-11-30-lifestyle-side-hustle-methods-recommendations-2026-guide/) |  |
| 그대로 | 발견 | 2961 | 0 | [클로드 코드 사용량 제한 총정리 2026 — 한도 계산법과 토큰 아껴 쓰는 법](https://mungge.com/2026-08-20-ai-claude-code-usage-limits-2026/) |  |
| 그대로 | 발견 | 2974 | 0 | [Rust 1.100 출시 총정리(2026년 11월): never 타입 안정화와 업그레이드 방법](https://mungge.com/2026-11-14-dev-rust-1-100-release-never-type-upgrade-guide-2026/) |  |
| 그대로 | 발견 | 3059 | 0 | [국민취업지원제도 2026, 청년 지원이 내년 통째로 바뀝니다 — 개편 전 지금 확인할 3가지](https://mungge.com/2026-09-09-finance-national-employment-support-2026-reform-k-youth-guarantee/) |  |
| 그대로 | 발견 | 3094 | 0 | [전세보증보험 2026: 보증료 40만원 지원과 임대보증 요건 강화 총정리](https://mungge.com/2026-08-08-finance-jeonse-deposit-guarantee-insurance-2026-changes/) |  |
| 그대로 | 발견 | 3111 | 0 | [2026년 10월 금융권 AI 해킹 총정리 — 격리·모니터링이 뚫린 원인과 대응법](https://mungge.com/2026-10-15-ai-ai-agent-hacking-isolation-monitoring-failures-2026/) |  |
| 그대로 | 발견 | 3126 | 0 | [OpenCode 2.0 총정리 2026년 — 오픈소스 AI 코딩 에이전트, 무엇이 달라졌나](https://mungge.com/2026-10-16-ai-opencode-2-0-open-source-ai-coding-agent-2026/) |  |
| 그대로 | 발견 | 3130 | 0 | [2026년 9월 구글 AI 모드 쇼핑 총정리 — 검색과 뭐가 다르고 가격은 어떻게 보이나](https://mungge.com/2026-09-05-ai-google-ai-mode-shopping-2026/) |  |
| 그대로 | 발견 | 3148 | 0 | [김치냉장고 2026 고르는 법 — 용량·방식별 선택 기준과 김장철 교체 타이밍](https://mungge.com/2026-08-25-lifestyle-kimchi-refrigerator-2026-capacity-cooling-type-guide/) |  |
| 그대로 | 발견 | 3152 | 0 | [2026년 AI 에이전트 만들기, 초보도 따라 하는 5단계 순서와 도구 고르는 법](https://mungge.com/2026-11-26-ai-ai-agent-beginner-5-steps-2026/) |  |
| 그대로 | 발견 | 3193 | 0 | [벌초대행 2026 비용·시기·업체 선택 총정리 — 농협 8만원 vs 민간 20만원, 어디에 맡길까](https://mungge.com/2026-08-18-lifestyle-beolcho-agency-2026-cost-timing-guide/) |  |
| 그대로 | 발견 | 3253 | 0 | [제로 트러스트 보안 완벽 정리 2026: 개념·6대 원칙·도입 4단계](https://mungge.com/2026-08-02-dev-zero-trust-security-guide-2026/) |  |
| 그대로 | 발견 | 3286 | 0 | [2026년 C# 카드게임 개발 총정리 — 매직 더 개더링식 규칙 엔진 설계법 5단계](https://mungge.com/2026-10-23-dev-csharp-card-game-rules-engine-mtg-design-2026/) |  |
| 그대로 | 발견 | 3293 | 0 | [2026년 고용보험 총정리: 9월 개편안부터 자영업자 가입 조건·육아휴직급여 변경까지](https://mungge.com/2026-09-30-finance-employment-insurance-2026-self-employed-parental-leave-guide/) |  |
| 그대로 | 발견 | 3302 | 0 | [2026년 클로드 만 18세 이상 제한 총정리 — 7월 8일부터 무엇이 바뀌었나](https://mungge.com/2026-09-12-ai-claude-18-plus-age-verification-2026/) |  |
| 그대로 | 발견 | 3375 | 0 | [2026년 윈도우11 메모리 낭비, 기본 앱이 RAM 먹는 이유와 대응법](https://mungge.com/2026-08-10-review-windows11-default-apps-ram-usage-2026/) |  |
| 그대로 | 발견 | 3435 | 0 | [브라우저 핑거프린팅 총정리 2026년판 — 쿠키 없는 추적 원리와 차단 방법 5단계](https://mungge.com/2026-10-13-dev-browser-fingerprinting-tracking-blocking-guide-2026/) |  |
| 그대로 | 발견 | 3452 | 0 | [패스키 논란 총정리 2026 — 비밀번호 대체재의 진짜 문제점과 도입 판단 기준 5가지](https://mungge.com/2026-09-19-game-passkey-controversy-2026-adoption-criteria/) |  |
| 그대로 | 발견 | 3482 | 0 | [청년내일저축계좌 2026 가입 조건·신청방법·지원금 총정리 — 만기자 4명 중 1명이 지원금을 놓친 이유](https://mungge.com/2026-10-23-finance-youth-tomorrow-savings-account-2026-conditions-application-support/) |  |
| 그대로 | 발견 | 3648 | 0 | [국민내일배움카드 2026 총정리 — 5년 300만원 한도부터 고용24 신청·출석 관리까지](https://mungge.com/2026-09-19-finance-naeil-baeum-card-2026-limit-application-attendance-guide/) |  |
| 그대로 | 발견 | 3667 | 0 | [2026년 메모리 품귀 총정리 — D램 공급난, 2027년까지 갈까](https://mungge.com/2026-08-08-ai-memory-shortage-dram-2026-2027/) |  |
| 그대로 | 발견 | 3690 | 0 | [시민안전보험 2026 보장항목·청구방법 총정리 — 보험료 0원인데 안 찾아가면 그냥 사라집니다](https://mungge.com/2026-09-08-finance-citizen-safety-insurance-2026-coverage-claim-guide/) |  |
| 그대로 | 발견 | 3704 | 0 | [AI 데이터센터 전력·환경 규제 논란 총정리 (2026년 8월) — 128.9TWh 추정과 전기요금 쟁점](https://mungge.com/2026-08-30-ai-ai-datacenter-power-regulation-2026/) | 이미 noindex |
| 그대로 | 발견 | 3861 | 0 | [2026년 제미나이 4 아르곤 총정리 — 성능·가격, GPT-6 아스트라와 무엇이 다른가](https://mungge.com/2026-10-01-ai-gemini-4-argon-performance-price-vs-gpt-6-astra-2026/) |  |
| 그대로 | 발견 | 3965 | 0 | [대환대출 2026 총정리 — 연 7%를 4.5%로, 조건·한도·갈아타기 신청방법](https://mungge.com/2026-09-17-finance-refinance-loan-2026-conditions-rates-application-guide/) |  |
| 그대로 | 발견 | 3996 | 0 | [가업상속공제 2026 개편 총정리 — 한도는 1000억으로 오르는데 왜 ‘탈락’ 얘기가 나올까](https://mungge.com/2026-09-20-finance-family-business-inheritance-deduction-2026-reform-guide/) |  |
| 그대로 | 발견 | 4319 | 0 | [재난지원금 2026 총정리 — 고유가 피해지원금 사용기한 8월 31일, 8월 13일 발표 332억은 어가 복구비](https://mungge.com/2026-08-13-finance-disaster-relief-fund-2026-eligibility-application-payment/) |  |
| 그대로 | 발견 | 4414 | 0 | [실손보험 2026 총정리 — 5세대 전환 조건·보험료·갈아타기 판단 기준 (10월 7일부터 네이버·토스 청구)](https://mungge.com/2026-10-01-finance-silson-insurance-2026-5th-generation-switch-guide/) |  |
| 그대로 | 발견 | 4419 | 0 | [Qwen3.8 기준 2026년 로컬 LLM 양자화 총정리 — 4비트는 버티고 1비트는 무너진다](https://mungge.com/2026-09-09-ai-local-llm-quantization-guide-2026/) |  |
| 그대로 | 발견 | 4490 | 0 | [인천공항 주차 2026 총정리 — 추석 연휴 예약 시점·요금 비교·주차대행 기준](https://mungge.com/2026-08-20-lifestyle-incheon-airport-parking-2026-chuseok-guide/) |  |
| 그대로 | 발견 | 5038 | 0 | [신한카드 2026 혜택·연회비·발급조건 총정리 — 연회비 1만2천원부터 5만원까지, 내 소비 구간으로 고르는 법](https://mungge.com/2026-09-12-finance-shinhan-card-2026-benefits-annual-fee-issuance-guide/) |  |
| 그대로 | 발견 | 5056 | 0 | [일본 여행 숨은 비용 2026: 도시별 실제 지출](https://mungge.com/2026-05-04-travel-japan-travel-hidden-costs-analysis-2026-city-season-style/) |  |
| 그대로 | 크롤 | 5194 | 0 | [Claude Opus 5 완벽 가이드 2026: 성능·실전 활용·AI 도구 비교](https://mungge.com/2026-07-26-review-claude-opus-5-complete-guide-performance-usage-2026/) |  |
| 그대로 | 발견 | 5242 | 0 | [오픈웨이트 모델 완벽 가이드 2026: 개념·라이선스 함정·로컬 실행 VRAM까지](https://mungge.com/2026-07-29-dev-open-weight-models-license-vram-guide-2026/) |  |
| 그대로 | 발견 | 7230 | 0 | [스팀 상점 페이지 전환율 최적화 완전 가이드 2026](https://mungge.com/steam-store-page-conversion-optimization-2026/) |  |
