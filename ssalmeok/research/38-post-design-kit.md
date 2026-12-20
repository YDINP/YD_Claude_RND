# 38 - 글 디자인 키트 (2026-12-20, 레인 g1)

범위: 뭉게 글·계산기 4쪽을 ego lite(로그인 상태라 관리자 줄이 보임)로 390px·1280px 확인, 키트 시제품 제작.
사이트·네이버 코드는 바꾸지 않았다. «적용 후» 화면은 실제 글에 CSS·JS 를 **브라우저 화면에만** 얹어 찍은 것이다.
산출물: `D:/park/YD_Claude_RND/ai-revenue-blog/design-kit/` (적용법 README.md)

## 결론
- 가장 큰 문제는 꾸밈이 아니라 **깨진 마크업**이다. 발행 스크립트 `mdToHtml` 이 목록과 `#` 제목을 바꾸지 않아, 공개 글 233편 중 228편에서 목록이 «- » 문단으로, 23편에서 «# 제목»이 글자 그대로 보인다. 급증한 자격증 글은 본문 첫 줄이 그렇다.
- 다음은 데스크톱 첫 화면(표지와 제목만 보임), 모바일 표 잘림, FAQ 붙어 보임. 모두 CSS·작은 JS 로 고쳐진다.
- 차트 라이브러리는 지금 넣을 필요가 없다. 글 차트는 이미 서버에서 만든 HTML·CSS 막대다.

## 1. 현재 상태
- 테마 Kadence. 본문 `.entry-content`(데스크톱 968px, 글자 16~17px, Pretendard), 모바일 본문 폭 338px.
- CSS 는 푸터 위젯 `custom_html-2` 안 `<style id="mg-chart-css">`(`scripts/wp-chart-css.css`, `reinject-css.mjs` 로 교체).
- 다크모드는 `html.dark` 토글(`scripts/wp-darkmode.js`, 처음 값은 기기 설정).
- 쓰는 클래스: `mg-tldr`, `mg-toc`(JS 생성, 모바일 접힘), `mg-faq`, `mg-calc-links`, `mg-progress`(읽기 막대 이미 있음), `callout-*`, `chart-*`, `cpc-*`/`coupang-inline`, `mg-like`. 계산기는 `.dpc`, 허브는 `.mgt-card`.
- 글 233편 중 표 229, FAQ 187, 차트 189, 쿠팡 61, 계산기 링크 29 (공개 REST, https://mungge.com/wp-json/wp/v2/posts , 단순 문자열 검사라 근삿값).

## 2. 진단 (impeccable critique)
⚠️ DEGRADED: single-context (작업 지침상 하위 에이전트 금지). PRODUCT.md 없음, 코드와 화면 기준.

| 항목(닐슨) | 점수/4 | 이유 |
|---|---|---|
| 상태 보임 | 3 | 읽기 막대·목차 있음 |
| 현실과 일치 | 2 | 마크다운 기호 노출, 영어 «Similar Posts» |
| 사용자 통제 | 3 | 목차·테마 전환 |
| 일관성 | 2 | 글·계산기 모양이 따로, 고지 중복 |
| 알아보기 | 3 | 콜아웃·요약 구분 좋음 |
| 군더더기 없음 | 2 | 첫 화면 낭비, 긴 문단 덩어리 |
| 나머지 4개 | n/a | 읽기 화면이라 해당 없음 |
| 합계 | 15/24 | |

잘 된 것: 핵심 요약이 위에 있음, 본문 줄 간격 넉넉(모바일), 차트가 JS 없이도 읽힘.

### 문제 상위 10 (심한 순)
| # | 문제 | 근거(shots/) | 고치는 곳 |
|---|---|---|---|
| 1 | 목록이 «- », «1.» 문단으로 나감 (228편, 번호형 흔적 103편) | before-fin-table.jpg | patches/ + 기존 글 |
| 2 | «# 제목»이 그대로 보임 (23편: 7월 15·2월 7·4월 1) | before-edu-m-1.jpg | patches/ + 기존 글 |
| 3 | 데스크톱 첫 화면에 본문 없음(첫 문단 위치 670~1374px) | before-fin-light-d.jpg | kit.css [B] |
| 4 | 모바일 표 3열부터 잘리고 안내 없음 | before-fin-table.jpg, before-edu-table.jpg | kit.css + kit.js |
| 5 | FAQ 답이 다음 질문에 붙음 | before-fin-faq.jpg | kit.css [B] |
| 6 | 데스크톱 한 줄이 너무 김(968px) | before-fin-d-2.jpg | kit.css [B] |
| 7 | 급증 글에 계산기·다음 행동 링크 없음, «함께 보면 좋은 글» 3개 중 1개만 링크 | before-edu-m-2.jpg | 발행 규칙(37번) |
| 8 | 쿠팡 고지가 요약보다 위 + 카드에 다시 반복 | before-edu-coupang.jpg | 발행 규칙(37번) |
| 9 | 계산기: 입력 칸이 길어 결과가 여러 화면 아래, 테마 전환 버튼이 입력 칸을 가림 | before-calc-m-1.jpg | 다음 작업 |
| 10 | 글 끝 영어 «PREVIOUS/NEXT/Similar Posts» 큰 제목 | before-edu-m-end.jpg | 테마 번역 설정(확인 필요) |

그 밖: 차트 금액에 쉼표 없음(«744480원», `chart-static.mjs`). 제목 «1·2급»이 «1·2 / 급»으로 끊김.

## 3. 전후 화면
경로 앞부분: `D:/park/YD_Claude_RND/ai-revenue-blog/design-kit/shots/`

| 화면 | 전 | 후(밝게) | 후(어둡게) |
|---|---|---|---|
| 데스크톱 첫 화면 | before-fin-light-d.jpg | after-fin-d.jpg | - |
| 모바일 표 | before-fin-table.jpg | after-fin-table.jpg | after-fin-table-dark.jpg, after-edu-table-scrolled-dark.jpg |
| FAQ | before-fin-faq.jpg | after-fin-faq.jpg | after-fin-faq-dark.jpg |
| 목록 | before-fin-table.jpg | after-fin-list.jpg | - |
| 자격증 글 첫 화면 | before-edu-m-1.jpg | after-edu-m-1.jpg | after-edu-m-1-dark.jpg |
| 컴포넌트 전체 | - | sample-m.jpg | sample-m-dark.jpg |

`impeccable detect`: 2건, 둘 다 의도한 것(표 상자는 칸에 여백 있음, 크림색 배경은 지금 사이트 색을 흉내).
샘플에서 체크 저장(새로고침 뒤 유지)과 FAQ 펼치기를 눌러 확인했다. `snippet.php` 는 이 PC 에 PHP 가 없어 문법 검사를 못 했다.

## 4. 차트 라이브러리 비교
2026-12-20 jsDelivr 압축판을 받아 gzip -9 로 잰 값. 라이선스·버전은 npm.

| 라이브러리 | 최소화 | gzip | 라이선스 | 메모 |
|---|---|---|---|---|
| Chartist 2.4 (1.x 파일) | 38KB | 12KB | MIT 또는 WTFPL | SVG, 막대·선·원 |
| Frappe Charts (1.x 파일) | 69KB | 18KB | MIT | SVG, 설정 간단 |
| uPlot 1.6 | 51KB+CSS 2KB | 23KB | MIT | 시계열 선이 많을 때 |
| Chart.js 4 | 222KB | 75KB | MIT | 종류가 가장 많음 |
| ECharts (5.x 파일) | 1,034KB | 334KB | Apache-2.0 | 본문용으로 과함 |

추천: 지금 방식(HTML·CSS) 유지. 금리 추이 같은 선 그래프가 꼭 필요한 글에만 uPlot.

## 5. 이미지
`out/og-finance.png`, `out/og-education.png`, `out/naver-infographic.png`. 네이버에는 이미 카드 생성기(`automation/naver-visuals.mjs`)가 있어 교체하지 않는다(`patches/naver-note.md`).

## 6. 바로 붙일 것 (효과는 추정)
| 순위 | 할 일 | 효과 | 작업량 | 위험 |
|---|---|---|---|---|
| 1 | 발행 스크립트 패치(`patches/publish-wordpress.md-blocks.patch`) | 앞으로 나가는 글의 목록·제목 정상 | 10분 | 낮음. 시험 통과, 실제 발행은 안 해 봄 |
| 2 | 기존 글 마크업 고치기 | 230편 가독성 | 1~2시간 | 중간. 되돌릴 백업 필수, 수정일 바뀜 |
| 3 | `snippet.php` 적용 | 데스크톱 첫 화면·표·FAQ | 10분 | 낮음. 끄면 원복 |
| 4 | 새 글 템플릿에 계산기 CTA·다음 글 카드 | 한 사람이 보는 쪽 수 증가 | 30분(37번 규칙과 합침) | 낮음 |
| 5 | 대표 이미지 자동 생성 연결 | Threads·검색 공유 클릭 | 1시간 | 낮음. 기존 사진 표지와 섞임 |

2번 미리보기: `node fix-existing.mjs` → 230편 변경 대상. 낱말 대조에서 빠진 것은 버리기로 한 `#` 제목과 목록 번호뿐이었다.
실제 적용은 공개 화면 HTML 이 아니라 `context=edit` 원문에 `fixHtml` 을 걸고, 글마다 원문을 파일로 저장한 뒤 5편부터 눈으로 확인할 것(쓰기 코드는 만들지 않았다).

## 7. 팀장이 결정할 것
1. 기존 230편을 고칠지(수정일이 바뀌는 것 포함).
2. CSS 를 새 스니펫으로 넣을지, 기존 `wp-chart-css.css` 에 합칠지(추천: 먼저 스니펫, 문제없으면 합침).
3. 대표 이미지를 사진에서 글자 카드로 바꿀지(추천: 새 글 중 숫자 비교 글부터).

참고: FAQPage 구조화 데이터는 지금 발행 스크립트가 이미 넣는다. Google 은 2023년에 FAQ 검색 꾸밈 노출을 크게 줄였으므로 클릭 증가를 기대하지는 말 것(최신 정책은 이번에 확인하지 않음).
