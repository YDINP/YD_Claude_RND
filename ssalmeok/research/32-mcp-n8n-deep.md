# 32차 - MCP 서버 유료 판매 · n8n 템플릿 판매 심층 조사 (2026-12-18)

31번 문서 3번(MCP 서버)·4번(n8n 템플릿)을 파고든 결과. 수익 증거 표기: [공식] 플랫폼 문서, [자기보고] 본인 글, [홍보] 판매·강의·플랫폼 자사 글, [실패담], [없음].

## 0. 조사 한계

| 채널 | 한 것 | 못 한 것 |
|---|---|---|
| WebSearch·WebFetch | 약 25회 (Apify·MCPize·n8n 문서, dev.to, GitHub, 크몽 개별 상품 3개, 글라마 검색, Apify 스토어 API) | 크몽 검색 목록은 렌더링이 안 돼 n8n 상품 총수를 못 셈 |
| agent-reach·Reddit·X·YouTube·인스타 | 이번에는 쓰지 않음 | 전부 미확인. 31번 때와 같은 이유(수익 인증이 홍보 글뿐)로 우선순위를 낮춤 |
| 가입·로그인 | 안 함 | MCPize·MCP Marketplace·n8n Creator Portal의 실제 한국 가입 가능 여부는 직접 시도해야 확인됨 |
| 확인 못 한 항목 | Smithery 공식 과금 문서, Composio, Glama·mcp.so 유료 기능, MCP Hive, Make·Zapier 공식 판매 프로그램, n8n 유료 템플릿 수수료율 | 아래 표에 "미확인" 표기 |

핵심: **MCP·n8n 둘 다 "실제로 돈을 번 개인"의 검증된 수치가 이번에도 한 건도 나오지 않았다.** 확인된 건 (a) 플랫폼 자사 글의 합계, (b) 0원·0건 실패담, (c) 아주 작은 자기보고 수치뿐이다.

---

## 조사 A. MCP 서버로 돈 받는 경로

### A-1. 경로별 표

| 경로 | 개발자 몫 | 결제·정산 (한국 거주자) | 등록 절차 | 근거·증거 수준 |
|---|---|---|---|---|
| **Apify (MCP 서버를 액터로 호스팅, Standby)** | 80% (플랫폼 사용비 차감 후). 같은 액터가 일반 스토어 판매와 같은 구조 | PayPal·Wise 최소 20달러, 기타 100달러. 매월 11일 인보이스 자동 발행, KYC 필수. **우리가 이미 PayPal 경로 확인(31번)** | `apify create -t ts-mcp-proxy`(또는 ts-mcp-server 템플릿) -> `Actor.charge()` 이벤트 -> Standby 켜기 | [공식] docs.apify.com 월 지급 문서, apify.com/mcp/developers. 수치 "한 달 190만 달러 지급·3천 달러 넘게 버는 개발자 다수"는 [홍보], MCP만의 수치 아님 |
| **Apify 스토어 액터가 그대로 MCP 도구로 노출됨** (mcp.apify.com `search-actors`·`call-actor`) | PPE 액터면 일반 실행과 같은 과금 | 위와 동일 | **추가 작업 없음.** 단 에이전트 검색에는 무료·PPE 액터 중 안전 필터를 통과한 것만 나옴 | [공식] github.com/apify/apify-mcp-server README. "개발자에게 돈이 간다"는 문장은 README에 없음 -> 아래 해석 참조 |
| **MCPize** | 85% (MCPize 15%) | Stripe Connect. **한국 가능 여부 불확실**: 한국 개발자가 2026-04-16에 GitHub 이슈로 "한국 은행 계좌 지급 가능?"을 물었으나 **8개월간 답 없음**, 문의 메일은 반송됨 | 서버 등록 후 요금제(무료 100회, 9달러 1천회, 29달러 5천회, 99달러 2.5만회) | [자기보고] dev.to 2026-04-18 글은 "구독자 0명" 시점의 설계 글. 인용된 "82명 구독으로 월 8,500달러"는 출처 불명 [홍보], 계산도 안 맞음 |
| **MCP Marketplace (mcp-marketplace.io)** | 85% | Stripe Connect 자동 지급 | 라이선스 키 SDK(Python·TS) | [홍보] 2026-03-03 플랫폼 자사 글. 수익 수치 없음. 한국 가입 미확인 |
| **x402 (직접 서버, Cloudflare Workers 등)** | 100% (플랫폼 수수료 없음) | **USDC(Base) 지갑으로만 받음.** 법정화폐 경로는 Cloudflare 문서에 없음 | Cloudflare Agents SDK `paidTool`·`withX402`로 도구별 가격 | [공식] Cloudflare 문서. 31번에서 암호화폐라 제외 기준에 걸림 -> **우리 규칙상 제외** |
| **Smithery** | - | - | 등록은 무료 | 3자 글들이 "자체 과금 없음, 외부 Stripe 링크로 우회"라고 서술. 공식 문서 미확인 |
| **mcp.so·Glama·PulseMCP** | 0 (노출용 디렉터리) | - | 등록 무료 | 3자 글 "수익 없음 디렉터리". Glama 검색에서 `korea` 60개 이상이 목록에 있음(아래 A-3) |
| **RapidAPI** (MCP 아님, 같은 목적의 API 판매) | 75~80% (출처 간 25% vs 20% 상이) | **PayPal 전용.** 한국 PayPal은 국제 수취 수수료 4.40%+고정비, 한국 계정끼리 송수신 불가 | 허브 등록 | 3자 글. 공식 현재 수수료 미확인 |
| **ChatGPT Apps SDK** | 미공개 | 공식 문서: 결제는 **외부 결제(자기 사이트에서)** 가 권장 방식이고 승인 범위는 "실물 상품 구매 플러그인"에 한정. ChatGPT 결제창은 일부 마켓 대상 비공개 베타 | 앱 제출 | [공식] developers.openai.com/apps-sdk/build/monetization. 2026-01 포럼 글은 "구독·사용량 과금은 현재 불가". **데이터 조회 MCP를 유료로 파는 용도는 사실상 막혀 있음** |
| **Claude 커넥터 디렉터리** | 없음 | 문서에 유료 판매·정산 구조 없음, "스폰서·유료 노출·광고 없음" 원칙 | claude.ai/directory/manage에서 제출(유료 플랜) | [공식] claude.com/docs/connectors. **돈 받는 경로가 아니라 노출 경로** |
| **Composio** | 미확인 | - | - | 조사하지 못함 |

### A-2. 결정적인 사실 (수익 증거)

1. **"수익 나는 MCP 서버 5% 미만"** - 여러 3자 글(전부 결제 인프라 판매사). 31번과 동일 출처 계열이라 독립 검증은 아님.
2. **MCP 전용 수익 사례는 실패 쪽만 있다.** Godberry Studios: 2026-04-12 Apify에 MCP 액터 출시(변환당 0.07달러), **2주 뒤 유료 사용자 0명** [실패담]. unbearablelabs(2026-06-02): 7개 MCP 액터를 2주에 만들었으나 매출·사용자 수 공개 없음, "개인·취미 사용자는 무료 크레딧(월 5달러) 안에서 끝나 결제 안 할 수 있다"고 스스로 서술.
3. **Apify에서 돈이 나온 건 MCP가 아니라 일반 스크래퍼 액터다.**
   - 한국 스크래퍼 13개(네이버·당근·번개장터 등) 개발자(sessionzero_ai): 2026-03-16 기준 **누적 매출 20.11달러, 플랫폼 비용 5.99달러, 이익 14.12달러**, PPE 첫날 약 10달러 후 하루 1~2달러. 총 실행 2,186회, 최대 액터 사용자 12명 [자기보고, 구체적이라 신뢰도는 중간]. 이 개발자의 4월 글에서는 **약 47달러/월(실행 1.4만 회·사용자 100명 이상)** [자기보고].
   - Vinted 스크래퍼: 출시 2026-02, 3개월 뒤(2026-05-21 글) 평생 사용자 64명, 월 활성 13명, **월 순수익 약 200달러**(Apify 20% 차감 후) [자기보고, 구체적]. 단 월 활성이 30 -> 13으로 줄었다.
   - Apify 상세 수치 "한 달 190만 달러 지급"은 [홍보]. 이를 사용자 수로 나눈 값이 평균이고 중앙값은 훨씬 낮다는 점은 31번과 같다.
4. **Apify 액터를 MCP로 노출하는 것의 추가 수익 해석(추정):** README는 "액터 실행은 호출 사용자의 Apify 계정에 액터 가격대로 과금된다"고 한다. PPE 액터라면 개발자 몫(80%)이 생기는 것으로 읽히지만 **문서에 "개발자에게 지급된다"는 문장이 없으므로 추정**이다. 확실히 하려면 우리 액터 하나를 공개해 두고 Apify 쪽 "MCP 경유 실행" 통계가 따로 나오는지 보면 된다. 따라서 "추가 수익"이라기보다 **같은 액터가 AI 에이전트 검색에도 같이 노출될 가능성(새 판매 채널)** 정도로 보는 게 안전하다. 이를 위한 별도 개발은 필요 없다.

### A-3. 한국 데이터 MCP 경쟁 현황 (2026-12-18 직접 확인)

- **Glama `korea` 검색: 한 페이지에 60개 이상** (더 보기 있음). 공공데이터(korea-opendata-mcp·korea-public-data-mcp·korea-data-mcp 등 동명 다수), 부동산(korea-realestate-mcp 3종), 주식, 날씨, 사업자 확인(korea-business-verify, **우리 `korea-business-status`와 같은 대상**), 휴일(korea-holiday-mcp, **우리 `korea-public-holidays`와 같은 대상**), 관광(Korea Trip Concierge), 교통, 공시, 장학금, 복지 등. npm 주간 다운로드 최대치는 korea-stock-mcp 624, korea-data-x402-mcp 381.
- **법령**: `chrisryugj/korean-law-mcp` **별 약 3,000개·포크 613개, MIT, 무료 공개 서버(mcp.gomdori.app/law) 운영**. 수익화 흔적 없음(후원 링크도 없음). 이 정도 인기 서버가 무료이므로 한국 MCP는 **무료가 기본값**인 시장이다.
- **DART·공공데이터**: chrisryugj/korean-dart-mcp, SongHyojun0228/opendart-mcp-server, snaiws/DART-mcp-server, koomook/data-go-mcp-servers(Apache-2.0, API별 서버), FieldCure 공공데이터 서버(8만 개 API 탐색), vivory-mcp-korea(영문 JSON 51도구·14개 정부 API; **우리 차별점인 «영문 정규화»와 겹침**).
- **유료 시도**: `duriancpy/korea-data-x402-mcp` 46개 도구, 호출당 0.001~0.01달러 USDC. 별 1개, 매출 주장 없음.
- **Apify 안**: `magenta_courser/korea-local-data-mcp`(사용자 2명), `korea-commerce-mcp`. 즉 Apify에서 한국 MCP 액터는 사용자가 거의 없다. 반면 한국 쇼핑·플레이스 스크래퍼(zen-studio naver-shopping 누적 2,469명·30일 148명, 쿠팡 87명 등)가 수요를 먹고 있고 이들은 **약관상 우리가 못 만드는 영역**이다(31번·apify README).

판정: 한국 공공데이터 MCP는 **무료 오픈소스가 이미 과잉**이고, 유료로 팔 수 있는 가격 결정권이 없다. 우리 8개 액터의 대상(관광·의료관광·방문자수·웰니스·공휴일·기상·사업자·아파트)은 영문 정규화 + Apify 호스팅이라는 점에서만 차별되며, 그 대상 중 "사업자 상태"와 "공휴일"은 이미 무료 MCP가 있다.

### A-4. 한국 거주자 정산 요약

| 수단 | 상황 |
|---|---|
| Apify -> PayPal·Wise (최소 20달러) | 가능성 높음. 단 Apify는 아직 사용자 Billing details 미입력 상태(apify README "남은 하나") |
| MCPize·MCP Marketplace -> Stripe Connect | **Stripe는 한국 사업자 가입이 안 된다는 보고가 다수**(2026-09 Indie Hackers 한국 개발자 글, 브런치 글). 한국이 "45+ 국가" 목록에 명시되지 않음. Polar.sh는 한국 Stripe Express 지원을 확인했다는 한국 개발자 증언. **현재 가입 불가로 가정** |
| x402 -> USDC | 암호화폐라 제외 |
| RapidAPI -> PayPal | 가능하나 수수료 4.4% 이상, 불확실 |

---

## 조사 B. n8n 템플릿 판매

### B-1. 마켓별 표

| 마켓 | 유료 판매 | 수익 배분 | 확인한 사실 |
|---|---|---|---|
| **n8n 공식 Creator Hub** | 가능. **검증 크리에이터(승인된 템플릿 3개 후)만** 유료 가능 | **문서에 수수료율·정산 조건 없음.** 결제 추적·템플릿 전달은 **판매자 책임**(전달 실패 시 계정 정지·밴). n8n이 대금을 대신 받아 주는 구조가 아님 | [공식] docs.n8n.io/contribute/create-templates. 커뮤니티 포럼에서 심사 지연 글 다수(2025-11 "한 달째 심사 중", 2026-06 "AI Review에서 멈춤", 2026-11-02 "새 템플릿 공유 버튼 비활성"). 2024-08 「유료 템플릿 가격 변경」 글이 있어 유료 판매 자체는 오래 존재 |
| **n8n 제휴 프로그램** | - | **n8n Cloud Starter·Pro 구독 소개 시 12개월간 30%** | [공식] n8n.io/partners (유료 템플릿 판매 수익과는 별개) |
| **Gumroad·Payhip** | 가능 | Gumroad 10%+0.5달러, Payhip 무료 플랜 5% (31번) | 한국 정산 확인 필요(31번 미해결) |
| **Etsy** | 제외(규칙) | - | - |
| **Make·Zapier** | **공식 판매 마켓 없음**(검색에서 확인되지 않음). 3자 마켓 Neura Market·The No-Code Marketplace(2025-12-10 출시, Stripe Connect) 존재 | 미확인 | Make 커뮤니티에 "블루프린트를 사고파는 중앙 마켓이 없다"는 글. Stripe 경로라 한국 가입 이슈 동일 |
| **크몽** | 가능(상품 형태로) | 구매 시 4.5% 수수료가 구매자에게 별도 표시, 판매자 수수료율은 미확인 | 아래 B-3 |
| **인프런 등 강의** | 별도 사업 | - | 아래 B-3 |

### B-2. 잘 팔리는가 (증거)

- **가장 직접적인 증거는 n8n 공식 커뮤니티의 「유료 템플릿에 돈을 내는가, 설치 대행에만 내는가?」(2026-11-04~07, 조회 286·답글 4)**: 글 쓴 사람이 Gumroad에 올린 유료 키트는 **판매 0건**, 구매 희망자는 "어디서 사나요"가 아니라 "설치해 줄 수 있나요"라고 DM을 보낸다. 답글 4건 전원이 "수요는 템플릿이 아니라 설정·자격증명·예외 처리 대행"이라는 취지, 가격·판매 수치 없음 [실패담/자기보고].
- 관련 글 「9유로 키트가 7주 동안 0건」(2026-12-09, 조회 89·답글 4) 제목만 확인 [실패담].
- n8n 공식 템플릿 갤러리에 무료 템플릿이 대량 존재하고, 무료 템플릿은 라이선스 문의 글(2024-04, 답글 15)이 있을 만큼 널리 쓰인다. 구매자는 무료와 비교한다.
- 수익이 난다는 쪽 근거: "5개로 월 1~3천 달러" 등은 전부 [홍보]. Gumroad n8n 번들 판매 개발자(Randy Corbett) 글은 47달러 번들을 소개하나 판매량 수치가 없다. "n8n 템플릿 19~79달러"라는 가격대 글은 해설글이지 판매 통계가 아니다.
- **결론: 템플릿 파일 단독 판매는 검증된 수익이 없다.** 팔리는 것으로 보이는 형태는 (1) 무료 템플릿을 유입 장치로 쓰고 설치·맞춤을 파는 것, (2) 특정 산업·특정 연동의 영상 설명+테스트 데이터 번들.

### B-3. 한국어 수요

| 항목 | 확인 |
|---|---|
| **크몽 n8n 상품** | 검색 목록은 렌더링이 안 돼 총수는 못 셈. 개별 상품 3개만 확인: <br>① 「n8n 무인 자동화 마스터키트」(gig/855017): **JSON 4종+가이드 3종, 총 거래 2건, 리뷰 0** — 템플릿 파일 판매형. 가격 표시 없음(페이지에서 못 읽음) <br>② 「1인 셀러 n8n AI 노션 업무 자동화 구축」(gig/877040): 9만 / 59만 / 119만 원, 리뷰 0 <br>③ 「노코드/로우코드 기반 n8n 활용 업무 자동화」(gig/767669): 15만 / 50만 / 99만 원, 이 상품 리뷰 0이나 판매자 전체 **총 거래 65건·만족도 98%** |
| **인프런 n8n 강의** | 「코딩 없이 AI 자동화 n8n 완벽 가이드」 평점 4.8·수강평 280개·수강생 3,297명(인프런 어워드 베스트셀러 표기), 「n8n 완전정복」 4.8·90명 평가. 강의 수요는 실존 |
| **클래스101·탈잉** | 검색에서 n8n 상품을 찾지 못함 [없음] |
| **한국 약관 포인트** | 크몽 판매자들이 상품에 **n8n Sustainable Use License**를 명시 — 고객의 고객에게 n8n 서비스를 제공하는 구성은 안 만든다는 식. n8n은 fair-code라 **호스팅 서비스로 재판매하거나 내부 업무용 범위를 넘어서면 라이선스 문제가 생길 수 있음**(상업 이용 조건은 n8n 라이선스 원문으로 재확인 필요) |

해석: 한국에서는 **템플릿 파일(2건 거래)보다 구축 대행(판매자 합산 65건)** 쪽 거래 신호가 강하고, 강의가 가장 큰 증거(수강생 3천 명 이상)다. 31번의 "단건 구축 대행이 증거가 더 단단하나 사람 손이 많이 든다"와 일치한다.

### B-4. AI 자동 생성 템플릿 규정

- n8n 공식 문서: **AI로 워크플로와 설명을 만드는 것은 환영**, 단 모든 부분을 직접 검토하고 내보낸 워크플로를 실제로 테스트하고 설명을 고쳐서 제출해야 하며 "결과는 본인 책임". 유료 템플릿도 무료와 동일한 품질·테스트·문서 요건. 시크릿·개인정보 제거, 새 워크플로에 import해 설정 설명이 맞는지 확인 필수.
- 포럼에서 「"too basic"으로 거절된 템플릿」(2026-12-10) 글이 있어 **얕은 AI 생성물은 심사에서 걸린다**. 신규 크리에이터는 한 번에 1개만 제출 가능(3개 승인 후 한 번에 4개). 심사에 "up to 7 days"라고 안내하지만 실제로 한 달 지연 사례가 있다.

---

## 종합 채점 (31번 기준 동일 5점)

| 소재 | 수요 지속성 | 손익 | 자동화도 | 약관·정산 안전 | 합계 |
|---|---|---|---|---|---|
| Apify 액터 계속 (현재 8개) | 3 | 2 | 4 | 4 | 13 |
| MCP를 Apify에서 호스팅(Standby) | 2 | 1 | 3 | 4 | 10 |
| MCP를 MCPize·MCP Marketplace에서 판매 | 2 | 1 | 3 | 1(한국 Stripe) | 7 |
| x402 | - | - | - | 제외(암호화폐) | - |
| n8n 템플릿 단독 판매 (Payhip/Gumroad) | 2 | 1 | 3 | 2(한국 정산 미확인) | 8 |
| n8n 무료 템플릿+유료 설치 대행(크몽) | 3 | 3 | 1 | 5 | 12 |

31번에서 둘 다 13점이었으나, 이번 심층 조사로 **MCP 유료 판매는 10점 이하로 하향, n8n 단독 템플릿도 8점으로 하향**한다. 근거: 한국 데이터 MCP는 무료 과잉, 정산 경로(Stripe)가 한국에서 막혀 있음, n8n 템플릿은 판매 0건 사례만 확인됨.

---

## 우리가 할 첫 3단계

1. **새 MCP 서버를 만들지 말고, 기존 Apify 액터가 MCP 도구로 노출되는지만 확인한다.** 공개 액터 5개(관광·의료·방문자수·웰니스·공휴일) 중 하나를 mcp.apify.com `search-actors`·`fetch-actor-details`에서 에이전트가 찾을 수 있는지 검증(읽기 전용 호출). 가능하면 액터 README 첫 줄에 "usable from Claude/Cursor via Apify MCP" 한 줄과 MCP 연결 예시를 추가. 추가 개발비 0.
2. **Apify 공개 한도(30일 5개)를 풀 방법을 우선한다.** 공개 5개 사용자가 본인뿐이라 유료 사용이 생겨야 6번째를 공개할 수 있다(apify README 12/16). 영문 README의 첫 화면·공개 Task 예시를 다듬어 첫 외부 사용자를 확보하는 것이 MCP보다 순서가 앞선다. 영문 정규화 차별점(vivory-mcp-korea 같은 무료 경쟁이 있으므로 "가격·호스팅·상시 가동" 쪽을 강조).
3. **n8n은 템플릿 판매 대신 «무료 템플릿 1~2개 + 크몽 단건 설치 상품»으로 시험 설계만 한다(제작·게시는 사용자 확인 후).** 이미 우리가 돌리는 워크플로 중 민감정보 없는 것 1개를 n8n 공식 템플릿(무료)으로 정리해 신뢰와 유입을 만들고, 크몽 단건(9만 원대) 상품 초안을 작성해 둔다. n8n 라이선스(Sustainable Use) 범위와 크몽 판매자 수수료율을 먼저 확인.

## 사용자가 할 일 (가입·정산)

1. **Apify 청구지·지급수단(PayPal 또는 Wise) 입력 + KYC**: 이것이 모든 수익의 전제이며 아직 미완(apify README). 이게 되어야 가격이 붙고 수익이 시작된다.
2. MCPize를 쓰려면 **한국 은행 계좌·Stripe 가입 가능 여부를 먼저 공식 문의**(GitHub 이슈는 8개월째 답 없음). 답이 없으면 포기가 맞다.
3. n8n 공식 Creator 포털 가입과 유료 템플릿 정산 방식(수수료·정산)은 **가입 후 본인 화면에서만 확인 가능**. 문서에는 없음.
4. 크몽 판매자 등록·n8n 상품 게시·가격 결정(본인 인증과 사업자 형태 관련).
5. 해외 소득 신고(PayPal 수취) 방법은 세무 확인 필요(이 문서에서 확인하지 못함).

## 출처 (주요)

- https://apify.com/mcp/developers , https://docs.apify.com/platform/actors/publishing/monetize/monthly-payouts , https://github.com/apify/apify-mcp-server
- https://dev.to/sessionzero_ai/2000-runs-in-3-days-real-revenue-data-from-launching-13-korean-scrapers-on-apify-211h (2026-03-16) , https://dev.to/sessionzero_ai/my-apify-scraper-is-already-an-mcp-server-i-just-didnt-know-it-1c , https://dev.to/boo_n/3-months-shipping-my-first-apify-actor-64-users-200mo-and-everything-i-got-wrong-52i7 (2026-05-21) , https://dev.to/unbearablelabs/i-shipped-7-production-mcp-server-actors-in-two-weeks-heres-what-the-docs-dont-tell-you-3kgg (2026-06-02)
- https://dev.to/sai_93caeceb4f6a4d9969910/i-monetized-my-mcp-server-on-mcpize-tier-structure-stripe-connect-real-numbers-4jhf (2026-04-18) , https://github.com/mcpize/cli/issues/2 (2026-04-16, 무응답) , https://mcp-marketplace.io/blog/state-of-mcp-monetization-2026 (2026-03-03, 자사 글) , https://dev.to/kirothebot/the-state-of-mcp-monetization-in-2026-where-builders-actually-get-paid-34k9
- https://developers.cloudflare.com/agents/tools/payments/x402/charge-for-mcp-tools/ , https://developers.openai.com/apps-sdk/build/monetization , https://claude.com/docs/connectors/building/submission
- https://glama.ai/mcp/servers?query=korea , https://github.com/chrisryugj/korean-law-mcp , https://github.com/duriancpy/korea-data-x402-mcp , https://api.apify.com/v2/store?search=korea%20mcp
- https://docs.n8n.io/contribute/create-templates , https://community.n8n.io/t/do-people-actually-pay-for-n8n-templates-or-only-for-someone-to-set-them-up/326627 , https://community.n8n.io/tag/creator-hub/321 , https://n8n.io/partners
- https://kmong.com/gig/855017 , https://kmong.com/gig/877040 , https://kmong.com/gig/767669 , https://www.inflearn.com/course/ai-자동화-n8n?cid=337053
- https://docs.rapidapi.com/docs/payouts-and-finance , https://docs.stripe.com/payments/countries/korea
