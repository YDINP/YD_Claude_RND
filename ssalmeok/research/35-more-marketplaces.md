# 35차 - 새 판매처·부업 후보 조사 (2026-12-18)

범위: 디지털 상품을 올려두면 팔리는 곳 중 31~34번 문서·기존 목록(Adobe Stock, LINE, OGQ, KDP, 포스타입, Apify, Merch, Etsy·Redbubble 등)과 겹치지 않는 곳. WebSearch/WebFetch만 사용, 가입·브라우저 없음. 점수 1~5는 (AI 허용 명확도 + 한국 정산 + 자동 업로드 + 수익 증거) 종합 판단.

## 0. 조사 한계 (정직하게)

- 공식 페이지가 403으로 막힌 곳: Freepik FAQ, Pond5 도움말, Creative Market. 검색 요약(2차)만 확인한 항목은 "2차"로 표기.
- **실제 수익 사례는 거의 못 찾음.** 나온 건 플랫폼 자사 합계(Wirestock "누적 $10M"), 광고성 블로그, 단건 일화뿐. 독립 검증 수치는 Adobe Stock 연 약 $1,012 수준(Brutally Honest 2025 결산)이 유일하며, 이 글은 Freepik·Wirestock·Vecteezy는 "수익이 적어 추적 안 함"이라고 적음. 즉 이 군은 **수익 기대치가 낮다**는 간접 증거.
- 한국 정산 가능 여부는 대부분 공식 확인 못 함. 가입 화면에서 확인해야 함.
- Reddit·X는 이번에 직접 읽지 않음(31~34번에서 차단·한계 확인됨).

## 1. 후보 표

| 곳 | 상품 | AI 허용 | 한국 정산 | 자동 업로드 | 수수료/정산율 | 수익 사례 근거 | 점수 | 시작에 필요한 사용자 일 |
|---|---|---|---|---|---|---|---|---|
| **Freepik (Magnific Contributor)** | 사진·벡터·PSD·일러스트 | 허용, 태그 필수(2차: 대시보드 체크 또는 CSV). 공식 [AI 가이드라인](https://www.freepik.com/ai/faq/ai-generation-guidelines) 존재(미열람). 단 2026 타이포 챌린지는 AI 금지 | PayPal·Payoneer, 최소 $25 또는 €50 ([FAQ 검색 요약](https://www.freepik.com/ai/faq/faqs-for-contributors), 2차) | CSV 일괄 메타데이터(2차 [가이드](https://autokeyworder.com/blog/freepik-contributor-guide)). API 미확인 | 프리미엄 다운로드 기준 배분. 다운로드당 단가는 미확인 | 독립 사례 없음. Adobe류 유사 콘텐츠 거절 위험 동일 | 3.5 | 계정 가입·세금정보·PayPal/Payoneer 연결 |
| **Vecteezy** | 벡터·사진·PSD | 허용, 업로드 시 AI 체크박스(2차 [검색](https://www.vecteezy.com/blog/contributor/join-us)). 편집(Editorial) 불가 | PayPal 여부 공식 미확인 | **FTP 일괄 업로더 + CSV 메타**(공식 [도움말](https://eezycontributors.zendesk.com/hc/en-us/articles/26668485078676-Upload-Settings)) | Pro 라이선스 50/50, Free(PPD)는 다운로드당 ([안내](https://eezycontributors.zendesk.com/hc/en-us/articles/360024753291-PPD-Free-vs-PPD-Pro)) | 없음 | 3.5 | 가입, 결제수단 확인 |
| **미리캔버스 디자인 허브** | 템플릿·일러스트·요소 | 크리에이터 등록 시 AI 체크 항목 있음(개인 후기, 공식 규정 미확인). 크몽에 AI 그림 판매 강의 다수 ([예](https://kmong.com/gig/524341)) | 정산 기준 "누적 미지급 USD 100 도달 시 다음 달 25일"(영문 [도움말](https://miricanvas-designhub.zendesk.com/hc/en-us/articles/21153665162393-How-to-receive-payment-for-my-earnings), 날짜 미표기, 한국 계좌 여부 미확인) | 자동화 어려움(편집기 안 제작 위주), 미확인 | 로열티 비율 미확인 | 강의 판매 글뿐, 검증 사례 없음 | 3 | 크리에이터 신청, 한국 정산 가능 여부 확인(국내 서비스라 가능성 높음) |
| **Wirestock** (여러 스톡에 한 번에 배포) | 사진·AI 이미지·영상 | 공식 확인 못 함(페이지에 언급 없음). 배포처마다 규칙 다름 | 미확인 | 일괄 업로드 후 배포 자동(취지상). 상세 미확인 | 미확인 | 자사 "누적 $10M, 한 달 $1.5M"([링크](https://wirestock.io/gen-ai-resources/ten-million-earned)), 1인당 평균 없음 | 2.5 | 정책·수수료·AI 수용 여부를 가입 전 문서로 확인 |
| **Polar.sh** (자기 가게, MoR) | 템플릿·PDF·프롬프트 팩·코드 | 상품은 본인 책임(플랫폼 AI 금지 규정 미확인) | **한국 지급 가능**(공식 [지원 국가](https://polar.sh/docs/documentation/polar-as-merchant-of-record/supported-countries), Stripe Connect Express) | API 있음(미확인 세부), 상품 등록은 짧음 | 2차 비교글: 5%+$0.50 수준(2026-05-27 이전 가입자 4%+$0.40), 카드·환율비 별도 | 일화 수준(Gumroad AI 상품 30일 $340 뉴스레터 인용), 검증 아님. **유입은 직접 만들어야 함** | 3 | Stripe Connect 신원 인증, 상품 판매 페이지 홍보 채널 |
| **Fab (Epic)** | 3D·텍스처·VFX·소리·코드 | 허용, "Created with AI" 설정 필수, 오분류 시 삭제 ([공식 공지 2025-05](https://forums.unrealengine.com/t/update-on-products-generated-with-ai/2523501.md)). 일부 구매자가 AI 숨김 필터 사용 | 미확인 | 일괄 업로드 도구 미확인. 41,000개 올린 사례가 제재됨 | 문서에는 지급 옵션 확장만 언급, 비율 미확인 | 근거 없음 | 2.5 | 에픽 계정, 게임 에셋 제작물 기획(에이전트가 만든 3D 품질 이슈) |
| **Dreamstime** | 사진·일러스트 | 허용 보도(날짜 없음, [기사](https://stockphotosecrets.com/news/dreamstime-accepts-ai-generated-images.html)) | 미확인 | 미확인 | 미확인 | 없음 | 2 | 공식 기여자 약관 확인 |
| **Creative Fabrica** | 폰트·그래픽·템플릿 | 판매자 AI 규정 확인 못 함(자체 AI 도구 Studio는 있음) | 미확인 | 미확인 | 미확인 | 없음 | 2 | 디자이너 신청 규정 확인 |
| **PromptBase** | 프롬프트 | 프롬프트 자체가 상품이라 AI 전제 | Stripe 또는 Zoneless(USDC), 최소 $30, 계정 30일 이상 ([공식](https://promptbase.com/knowledge-base/payouts)). 한국 Stripe 지급 지원은 미확인, USDC 경로는 가능성 | 미확인 | 플랫폼 20% | 34번 문서에서 다룬 범위. 이번엔 새 증거 없음 | 2 | USDC 지갑 또는 Stripe 지원 여부 |
| **Gumroad** | 모든 디지털 | 규정상 제한 없음(미확인) | 은행 입금 또는 PayPal. 한국 명시 없음([도움말](https://gumroad.com/help/article/13-getting-paid)). 2차: 미인증 계정 최소 $100 | 업로드 짧음 | 10%+결제비 | 일화 | 2.5 | PayPal 인증 계정 |
| **카카오 이모티콘** | 이모티콘 | **AI 생성물 입점 제한 유지**(2023-09 [SBS 비즈](https://biz.sbs.co.kr/amp/article/20000135095)), 2026 변경 공지 못 찾음. 사람 손 편집 필요 | 국내 | 수작업 | 세트당 작가 몫 약 35~40%(개인 블로그 추정) | 취미 작가 월 약 5만원(블로그 추정) | 1 | 수작업 필요라 자동화 목적과 안 맞음 |

## 2. 후보에서 뺀 곳 (AI 금지·제한 확인)

| 곳 | 근거 |
|---|---|
| Shutterstock | 기여자 AI 콘텐츠 제출 불가 ([공식](https://submit.shutterstock.com/help/en/articles/10594622-content-policy-updates-ai-generated-content) 검색 요약) |
| Depositphotos | AI 생성 파일 업로드 불가 ([공식](https://help.depositphotos.com/hc/en-us/articles/23198060694674-Can-I-upload-AI-generated-files-to-DepositPhotos)) |
| Envato(Elements·Market·AudioJungle) | AI는 미리보기에만 허용, 본 상품 금지 ([공식](https://help.author.envato.com/hc/en-us/articles/13313674070681-AI-generated-content-policy-for-Market-and-Elements)) |
| Pond5 | AI 제출 불가(공식 도움말 제목·2차 확인) |
| Epidemic Sound | 사람 제작 카탈로그(2차) |
| Alamy, PIXTA | 2026 AI 금지 또는 중단(추적 사이트 2차, 미검증) |
| Cubebrush, Flipped Normals, TurboSquid | AI 금지 또는 제한(CG Channel 등) |
| Lemon Squeezy | **신규 가입 중단, 2027-03-31 종료**(공식 지원국 페이지). 한국 은행 지급은 지원됐으나 쓸 수 없음 |
| 오디오(효과음·음악) 전반 | 외부 기여자 AI 오디오를 받는 대형 마켓을 못 찾음. Adobe Stock은 개인 오디오 불가 |

## 3. 영역별 확인 결과

- **노션/엑셀 템플릿(국내 포함)**: "월 100~500만원" 글은 wikidocs 블로그 반복 글이라 광고·자동 생성 의심. 판매 증거 없음. 크몽 노션 템플릿 상품 페이지는 있으나 수수료·판매량 확인 못 함.
- **국내 전자책(유페이퍼·부크크·교보 퍼플·크몽)**: AI 허용 정책·정산 공식 자료를 못 찾음. 교보에 "AI 활용 제작 도서" 표기가 붙은 판매 사례는 있음. 퍼플 정산율 "20%"는 출처 불명 표.
- **폰트·아이콘 마켓**: Creative Market·MyFonts 등은 경쟁이 심하고 AI 표시 라벨이 붙는다는 정도(Creative Market AI 라벨 도입, 본문 403). 수익은 무출처 범위값뿐.
- **밴드 스티커**: 공식 정책·정산 자료 못 찾음.
- **프롬프트 마켓**: 34번 문서 범위와 겹쳐 이번엔 PromptBase 지급 조건만 추가 확인.
- **앱·확장 마켓, 3D 에셋**: 크롬 웹스토어는 검색에 안 잡힘(미확인). 3D는 Fab만 AI 허용이 명확.

## 4. 결론

1. 스톡류는 AI 허용처가 Adobe 외에 **Freepik·Vecteezy 둘뿐**으로 좁고, Adobe에서 막힌 "유사 콘텐츠 대량" 문제가 거기서도 재현될 가능성이 큼. 독립 수익 통계가 없어 기대치를 낮게 잡아야 함. 업로드 자동화 수단(CSV/FTP)은 있어서 **비용은 거의 안 듦**.
2. 자기 가게(Polar)는 정산·세금 구조는 좋지만 **유입이 0에서 시작**함.
3. 이번 조사로 "에이전트가 올리고 방치해도 돈이 되는" 새 곳은 확정하지 못함. 상위 5개는 모두 가입 후 정책·정산 화면에서 사용자 확인이 필요한 조건부 후보.

### 상위 5개
1. Freepik (Magnific) - 3.5
2. Vecteezy - 3.5
3. 미리캔버스 디자인 허브 - 3
4. Polar.sh 자기 가게 - 3
5. Fab 또는 Wirestock - 2.5
