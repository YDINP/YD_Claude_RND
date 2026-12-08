# 딥리서치 04 — 컴퓨터 켜두기·자동화·소일거리 수익

조사일 2026-12-08 · 환산 1 USD ≈ 1,400원 · 읽기 전용 조사(가입·설치 없음)
표기: **홍보 수치** = 플랫폼 자체 주장, **추정** = 내가 계산한 값, **후기** = 사용자·제3자 리뷰.

## 1. 요약 5줄

1. **방치형 TOP 3**: ① Honeygain(PC·태블릿 방치, 월 4천~2만 원 후기, 출금 $20·PayPal 수수료 있음) ② Pawns.app(월 $4~18 후기, 출금 $5) ③ EarnApp(기기당 월 수천 원). 셋 다 **내 집 IP가 남의 트래픽 출구가 되는** 레지덴셜 프록시라 KT 약관상 "승인 없는 제3자 사업 제공"에 해당할 수 있음(아래 §3 원문). 방치형 중 리스크 없는 큰 수익원은 **없다**.
2. GPU 대여(Salad·Vast.ai·Clore)는 4070 Ti 1장 기준 대여율 30%면 월 총수입 약 2.7만~4만 원인데 **한국 누진 전기요금(2~3단계 214.6~307.3원/kWh)으로 추가 전기료가 월 약 4만~5.5만 원**(추정) → 대부분 **적자**. 채굴(Kryptex)은 하루 $0~0.36 수준으로 마찬가지.
3. **이 사용자 기술로 유리한 것 TOP 3**: ① **Outlier·DataAnnotation 한국어/코딩 AI 트레이너**(홍보 시급 $25~31, 한국 거주 가능 공고 있음, 수작업) ② **Prolific 학술 설문**(한국 공식 지원, PayPal) ③ **Adobe Stock에 로컬 이미지 AI 결과물 판매**(대형 스톡 중 AI 생성물 공식 허용은 사실상 Adobe·Fab뿐. 단 ⛔Qwen-Image 등 **비상업 라이선스 모델 결과물은 판매 불가**).
4. 돈은 더 되지만 자동화 불가: 증권사 계좌개설 이벤트(건당 현금 수만 원, 1회성), 체험단(현물, 세금 신고 대상), 국내 FGI(2시간 10만 원 사례). AI 생성물은 **카카오 이모티콘·Shutterstock·Getty·AudioJungle·Pond5에서 금지**.
5. 피해야 할 것: 에어드랍·테스트넷·"브라우저 확장 노드" 계열(지갑 드레이너 피해 2025년 $8,385만), 출처 불명 프록시 앱, Google Play "12명 테스터 대행" 판매(회색), 임금체불 이력 있는 라벨링 업체(에이모 보도).

## 2. 표 (38행)

적합도 1~5 = 한국 실수령 가능성 × 시간당 수익 × 자동화·병행 × 낮은 리스크.

| # | 이름 | 분류 | 한국 가능 | 월 현실 수익(원) | 자동화 | 설정 시간 | 리스크 | 적합도 | 출처 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Honeygain | 대역폭 공유 | 가능(PayPal·JumpTask 출금) | 4,000~21,000 (후기 $3~15, 지역 수요 따라) — 한국 실수치 미확인 | 완전 방치 | 10분 | 출금 최소 $20, 비미국 PayPal 수수료 $2+2%(최대 $22)+환전 2.5%. 프록시 출구 → ISP 약관·IP 블랙리스트 | 2 | [frugalforless 리뷰](https://www.frugalforless.com/honeygain-review/), [Trustpilot 공식 답변(수수료)](https://ca.trustpilot.com/review/honeygain.com?page=5), [JumpTask 모드](https://www.honeygain.com/blog/honeygain-payouts-update/) |
| 2 | Pawns.app (IPRoyal) | 대역폭 공유 | 가능(PayPal·BTC) | 5,600~25,000 (후기 $4~18) | 완전 방치 | 10분 | $0.20/GB, 출금 $5, PayPal 수수료 차감. Trend Micro가 프록시웨어로 분류 | 2 | [dollarsprout](https://dollarsprout.com/pawns-app-review/), [Trend Micro 연구](https://trendmicro.com/en_th/research/23/b/hijacking-your-bandwidth-how-proxyware-apps-open-you-up-to-risk.html) |
| 3 | PacketStream | 대역폭 공유 | 가능(PayPal) | 2,800~11,000 (후기 $2~8) | 완전 방치 | 10분 | $0.10/GB, 출금 $5·수수료 3%. Gen Digital이 프록시 앱으로 분류 | 1 | [Honeygain 비교글(경쟁사 작성)](https://www.honeygain.com/blog/bandwidth-sharing-apps/), [Gen Digital](https://www.gendigital.com/blog/insights/research/residential-proxies) |
| 4 | EarnApp (Bright Data) | 대역폭 공유 | 가능(PayPal·Wise) | 기기당 1,400~14,000 (후기 $1~10, 아시아는 낮은 편) | 완전 방치 | 10분 | 대형 프록시 업체 Bright Data 고객 트래픽이 내 IP로 나감. 출금 최소액 출처마다 $2.5~10 | 2 | [earnifyhub 리뷰](https://www.earnifyhub.com/surveys-tasks/earnapp-bright-data-review-2026), [Trustpilot](https://ca.trustpilot.com/review/earnapp.com) |
| 5 | Grass | 대역폭 공유(토큰) | 가능(솔라나 지갑, 토큰) | 불확실: 1년 돌려 63 GRASS 받은 후기. 2차 보상은 USDC | 완전 방치 | 20분+지갑 | 토큰 가격 변동, 다중계정 시 0으로 리셋, 국내 거래소 매도 시 과세 이슈. 클레임 마감 2027-01-22 | 2 | [체인캐처 후기 보도](https://www.chaincatcher.com/ko/article/2141753), [coingabbar 2026 가이드](https://www.coingabbar.com/en/crypto-blogs-details/grass-token-guide-2026-airdrop-tokenomics-price-roadmap), [beincrypto 수령 혼란](https://kr.beincrypto.com/grass-airdrop-live-phantom-users-cant-claim/) |
| 6 | Repocket | 대역폭 공유 | 가능 추정 | 미확인 (출금 $10까지 수 주 걸린다는 경쟁사 평) | 완전 방치 | 10분 | 독립 수익 자료 없음 | 1 | [Honeygain 비교글](https://www.honeygain.com/blog/bandwidth-sharing-apps/) |
| 7 | Traffmonetizer | 대역폭 공유 | 가능(크립토) | 미확인 | 완전 방치 | 10분 | 출금 $10, 크립토 출금 2주 넘게 승인 안 됐다는 후기. Trend Micro 프록시웨어 목록 | 1 | [Trustpilot](https://au.trustpilot.com/review/traffmonetizer.com), [Trend Micro](https://trendmicro.com/en_th/research/23/b/hijacking-your-bandwidth-how-proxyware-apps-open-you-up-to-risk.html) |
| 8 | Mysterium 노드 | 대역폭(VPN 출구 노드) | 가능(MYST 토큰) | 0~14,000 (추정 $0~10, 2026 실측 없음) | 완전 방치 | 30분~1시간 | **VPN 출구 = 남의 모든 트래픽이 내 IP로**. 정산 수수료 20%+체인 수수료 | 1 | [CashPilot 가이드](https://raw.githubusercontent.com/GeiserX/CashPilot/HEAD/docs/guides/mysterium.md), [공식 FAQ](https://docs.mysterium.network/faq) |
| 9 | Salad | GPU·CPU 대여 | 가능(기프트카드·PayPal 등) | 총수입 수천~수만 원, **전기료 빼면 0 근처**(후기 "하루 몇 센트") | 완전 방치 | 30분 | 24시간 GPU 부하 → 누진 전기료, 소음·수명 | 1 | [Medium 체험기](https://medium.com/@simon.swartout/can-salad-com-make-money-on-an-idle-gaming-pc-my-honest-setup-earnings-logic-and-tips-51d8a6d6993e), [computeprices 4070Ti](https://computeprices.com/providers/salad/gpus/rtx4070ti) |
| 10 | Vast.ai 호스팅 | GPU 대여 | 가능 | 대여율 30% 기준 총 약 27,000원($0.088/h), 추가 전기료 약 39,000~55,000원 → **적자(추정)** | 반자동(Linux·포트 개방) | 반나절 | 남이 내 PC에서 임의 컨테이너 실행, 포트 개방, KT 약관 "서버 설치" 조항 | 1 | [computeprices](https://computeprices.com/providers/vast/gpus/rtx4070ti), [qwe.edu.pl 순수익 계산](https://www.qwe.edu.pl/tutorial/gpu-rental-income-real-net/), [전기요금표](https://glasswallet.com/calculate/electricity-bill/progressive-rate/) |
| 11 | Clore.ai | GPU 대여(토큰·BTC) | 가능 | 홍보 수치 월 $130(4070 Ti) — 독립 검증 없음 | 반자동 | 반나절 | 위와 같음 + CLORE 토큰 가치 변동 | 1 | [Clore 4070 Ti 호스팅(홍보)](https://clore.ai/host-4070-ti.html) |
| 12 | io.net | GPU 대여(IO 토큰) | 가능 | 미확인(대시보드 수치는 "추정치, 실지급 아님") | 반자동 | 반나절 | 활성 GPU 1,702개 vs 홍보 30,000+ 괴리, 수수료 약 20% | 1 | [ownyourmind 분석](https://ownyourmind.pages.dev/projects/io-net/), [dextools 2026](https://www.dextools.io/news/what-is-io-net-decentralized-gpu-ai-depin-solana-guide-2026) |
| 13 | Nosana | GPU 대여(NOS 토큰) | 가능 | ROI 측정 불가 | 반자동 | 반나절 | **Windows(WSL2) 지원 단계적 종료** → 이 PC에 불리 | 1 | [solanacompass](https://solanacompass.com/projects/Nosana), [gamefi-roi](https://gamefi-roi-web.onrender.com/opportunities/nosana-gpu-host) |
| 14 | GPU 채굴 (Kryptex·NiceHash) | 채굴 | 가능 | 하루 $0~0.36(전기 $0.10/kWh 기준) → 한국 전기료면 **적자** | 완전 방치 | 30분 | 전기료, 과세, 백신 오탐 | 1 | [Kryptex 4070 Ti](https://www.kryptex.com/hardware/nvidia-rtx-4070-ti), [miningboard](https://miningboard.com/rigs/rtx-4070ti), [whattomine](https://whattomine.com/coins/411-iron-fishhash/gpus/83-nvidia-geforce-rtx-4070-ti) |
| 15 | 크라우드웍스 | 데이터 라벨링(국내) | 가능 | 편차 큼. 신뢰할 2026 후기 없음(유료 전자책 "시급 2~3만"은 근거 없음) | 수작업 | 1~2시간(교육·테스트) | 저단가 작업 많음, 검수 반려 | 3 | [바이라인 2020](https://byline.network/2020/08/31-67-2/), [앱 소개](https://apps.apple.com/us/app/%ED%81%AC%EB%9D%BC%EC%9A%B0%EB%93%9C%EC%9B%8D%EC%8A%A4/id1327183434) |
| 16 | 에이모(AIMMO) 어노테이터 | 데이터 라벨링(국내) | 가능 | 미확인 | 수작업 | 교육 수일 | **프리랜서 임금체불 피해 보도(2026-04)** | 1 | [헤럴드경제](https://www.heraldk.com/article/2026041522450049822) |
| 17 | 캐시미션 (셀렉트스타) | 데이터 수집 앱(사진·녹음·박스) | 가능(본인인증) | 미확인(후기 못 찾음) | 수작업(태블릿 가능) | 10분 | 내 사진·목소리가 학습 데이터로 넘어감 | 2 | [앱스토어 설명](https://apps.apple.com/us/app/kaesimisyeon/id1558627488?l=en) |
| 18 | DataAnnotation | AI 트레이너(영어·한국어·코딩) | 한국어 공고 있음 | 홍보 시급 $20~25+ → 주 5시간이면 월 56~70만 원(추정, 합격·작업량 조건부) | 수작업 | 평가 시험 1~2시간 | 합격률·일감 편차, 해외 소득 신고 | 4 | [DataAnnotation 한국어](https://dataannotation.tech/korean), [korean-bilingual](https://www.dataannotation.tech/korean-bilingual-en) |
| 19 | Outlier (Scale AI) | AI 트레이너 | 한국어 페이지·공고 있음 | 홍보 "최대 $31/h", 프로젝트별 $8~30 | 수작업 | 온보딩 수 시간 | 프로젝트 단절 잦음, 국가별 요율 차등 | 4 | [Outlier 한국어](https://outlier.ai/languages/ko-kr), [Greenhouse 공고($8~65, 지역별)](https://job-boards.greenhouse.io/outlier/jobs/4498023005) |
| 20 | Remotasks | 라벨링 | 불확실(2024 여러 국가 종료, 업무는 Outlier로 이동) | — | 수작업 | — | 계정 일괄 종료 전례 | 1 | [techmoran](https://techmoran.com/2024/03/15/remotasks-shuts-down-operations-in-kenya-leaving-gig-workers-jobless/), [nordot/Rest of World](https://nordot.app/1146574091809095977) |
| 21 | Appen (CrowdGen) | 라벨링·녹음·번역평가 | **한국 거주자 대상 공고 있음** | 프로젝트별(요율 미공개) | 수작업 | 지원·심사 수일 | 일감 불규칙 | 3 | [Appen 한국어 번역평가(한국 거주)](https://jobs.lever.co/appen/66ca751c-9e13-48bb-9526-3b1ea25d804c), [음성 녹음](https://jobs.lever.co/appen/b5a3495f-c569-4b54-a5b7-e18e67024e1a) |
| 22 | Toloka → Mindrift | 라벨링 | 한국어 공고 있음(C1 한국어+B2 영어) | 공고상 $23/h(불확실), 소액 태스크는 저단가 | 수작업 | 심사 | 서비스가 Mindrift로 이전 중 | 3 | [Toloka 한국어 공고](https://builtin.com/job/freelance-annotator-qa-korean/7465289), [seoulstart 가이드](https://seoulstart.com/guides/is-toloka-legit) |
| 23 | Prolific | 학술 설문·실험 | **한국 공식 지원**(OECD 기준) | 월 2~5만 원(추정, 설문 빈도 따라) | 수작업(알림 대기) | 30분 | 낮음. PayPal 출금 | 4 | [Prolific 연구자 도움말(국가 목록)](https://researcher-help.prolific.com/en/article/2bb2f4), [참여자 FAQ](https://www.prolific.com/participants-frequently-asked-questions) |
| 24 | UserTesting | 사용성 테스트 | 미확인(제외국 목록 확인 못 함, 페이지 봇 차단) | 건당 $4~120(후기 범위) | 수작업 | 30분+샘플 테스트 | 한국 초대 빈도 낮을 가능성(추정) | 2 | [국가 안내](https://help.usertesting.com/hc/en-us/articles/11880389286429), [finder](https://www.finder.com/make-money-online/how-to-earn-money-user-testing) |
| 25 | Userlytics | 사용성 테스트 | **PayPal 되는 나라면 가능**(한국 PayPal 수취 가능) | 건당 $5~90 | 수작업 | 30분 | 낮음 | 3 | [Userlytics 지원 국가](https://www.userlytics.com/helpcenter/testers/what-countries-are-supported-for-testers/) |
| 26 | dscout | 다이어리·인터뷰 | 미확인 | Express 건당 $5~25 | 수작업 | 30분 | 미국 위주(추정) | 2 | [earnifyhub 비교](https://www.earnifyhub.com/surveys-tasks/trymyui-vs-userlytics-test-availability) |
| 27 | 국내 패널·FGI (엠브레인 패널파워, 그로스패널 등) | 설문·FGI | 가능 | 설문 건당 500~2,000원, FGI 2시간 10만 원 사례 | 수작업 | 10분 | 낮음. FGI는 선정 운 | 3 | [그로스패널 FGI 공고](https://maily.so/growthpanel/posts/2nznkd3mzp5), [패널파워 앱](https://apps.apple.com/kr/app/%EC%97%A0%EB%B8%8C%EB%A0%88%EC%9D%B8-%ED%8C%A8%EB%84%90%ED%8C%8C%EC%9B%8C-%EA%B5%AD%EB%82%B41%EC%9C%84-%EC%84%A4%EB%AC%B8%EC%A1%B0%EC%82%AC/id1329447145) |
| 28 | Adobe Stock (AI 이미지·영상) | 스톡 판매 | 가능 | 0~수만 원(초기 수개월은 거의 0, 추정). 2026-09 Firefly 학습 보너스 별도 | 반자동(생성·키워딩은 자동화 가능, 업로드는 수동) | 계정+세금양식 1시간 | "생성형 AI" 체크 필수, 유사작 대량 업로드 = 스팸으로 계정 차단, 실존 인물·IP 금지. **비상업 라이선스 모델 사용 불가** | 3 | [Adobe AI 가이드라인](https://helpx.adobe.com/stock/contributor/submit-your-content/submit-generative-ai-content/generative-ai-content-guidelines.html), [Firefly 보너스 FAQ](https://helpx.adobe.com/stock/contributor/submit-your-content/submit-generative-ai-content/firefly-faq.html) |
| 29 | Shutterstock·Getty·iStock (직접 촬영물) | 스톡 판매 | 가능 | 소액(직접 찍은 사진만) | 수작업 | 1시간 | **AI 생성물 제출 금지** | 2 | [Shutterstock AI 정책](https://submit.shutterstock.com/help/en/articles/10594622-content-policy-updates-ai-generated-content), [Getty AI-free 정책](https://www.gettyimages.com/company/ai-free-imagery-policy) |
| 30 | AudioJungle·Pond5 (음원) | 스톡 음원 | 가능 | 직접 작곡만. AI 음원(Suno 등) **금지** | 수작업 | 1시간 | Pond5는 위반 시 계정 종료 보고 | 1 | [Envato AI 정책](https://help.author.envato.com/hc/en-us/articles/13313674070681-AI-generated-content-policy-for-Market-and-Elements), [Pond5 도움말](https://www.pond5.com/help/en/articles/10086182-does-pond5-allow-ai-generated-content-for-licensing) |
| 31 | Fab (Epic)·CGTrader (3D 에셋) | 3D 판매 | 가능 | AI 3D는 신규 업로드 1/6이지만 매출 약 1% → 거의 0. 직접 만든 게임 에셋은 소액 가능 | 반자동 | 2~3시간 | Fab은 "CreatedWithAI" 태그 필수, TurboSquid는 AI 금지, CGTrader는 학습 사용 옵트아웃 | 2 | [CG Channel 정책 정리](https://www.cgchannel.com/2025/05/cubebrush-bans-ai-generated-content-from-its-online-marketplace/), [AI 3D 안 팔림 보도](https://404media.co/ai-generated-3d-models-flood-market-but-almost-no-one-is-buying-them) |
| 32 | 카카오 이모티콘 | 이모티콘 | 가능 | 승인 시 수십만 원 이상 가능하나 승인률 낮음 | 수작업(직접 그려야) | 수 주 | **AI 생성 이모티콘 입점 제한 유지** | 1 | [SBS Biz](https://biz.sbs.co.kr/amp/article/20000135095), [뉴시스](https://www.newsis.com/view/NISX20230403_0002252248) |
| 33 | OGQ마켓 · LINE 스티커 | 이모티콘·스티커 | 가능 | 대부분 월 0~수천 원(추정) | 반자동 | 반나절 | LINE: AI 사용 표시 의무·프롬프트 요구 가능, 캐릭터 모방 금지. OGQ AI 정책은 공식 확인 못 함 | 2 | [LINE AI 콘텐츠 안내](https://help.line.me/line/smartphone/?contentId=200001248), [LINE 스티커 편집 규정](https://help2.line.me/creators/web/categoryId/20002312/3/pc?lang=en), [OGQ AI 출시 후기(브런치)](https://brunch.co.kr/@x2004/115) |
| 34 | 증권사 계좌개설·ISA 이벤트 | 금융 이벤트 | 가능 | 건당 현금·주식 수천~5만 원(1회성, "생애 최초" 조건) | 수작업 | 건당 20분 | 낮음. 단 생애 최초 조건이라 한 번 쓰면 끝 | 3 | [데일리안 "계좌만 만들어도 5만원"](https://www.dailian.co.kr/news/view/1697517), [키움 이벤트](https://www.kiwoom.com/e/m/home/event/VEvent20260084View) |
| 35 | 신용카드 신규 발급 캐시백 | 금융 이벤트 | 가능 | 연회비 100% 캐시백 등. 2026-11 규제로 **발급 혜택은 연회비 범위 이내** | 수작업 | 건당 20분 | 신용조회 기록, 실적 조건, 규제 강화 | 2 | [뉴스토마토 캐시백 규제](https://newstomato.com/ReadNews.aspx?no=1319203), [신한카드 예시](https://www.shinhancard.com/pconts/html/benefit/event/2013926_2239.html) |
| 36 | 체험단 (레뷰·강남맛집·리뷰노트) | 블로그 체험단 | 가능(블로그 필요) | 현금이 아니라 현물(식사·제품). 금액 근거 없음 | 수작업 | 블로그 육성 수개월 | 반복 시 사업소득·현물 시가 과세, 광고 표기 의무 | 2 | [다음카페 체험단 정리](https://m.cafe.daum.net/subdued20club/LxCT/337255), [체험단 과세 해설](https://ai.bznav.com/contents/3315001) |
| 37 | Google Play 비공개 테스트 "12명 테스터" 대행 판매 | 앱 테스트 | 가능(크몽 판매자 다수) | 건당 $19.99~(경쟁 업체 가격) | 반자동(태블릿) | 기기·계정 준비 | **회색**: 구글 요건은 실제 참여 전제, 형식적 참여 대행은 정책 위반 소지 | 1 | [Google 공식 요건](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en-GB), [primetestlab](https://primetestlab.com/ko/google-play-closed-testing) |
| 38 | 에어드랍·테스트넷·DePIN 확장 노드 | 크립토 | 가능 | 대부분 0, 일부 토큰. 사기 비율 높음 | 반자동 | 다양 | 지갑 드레이너, 악성 확장프로그램, 다중계정 금지 | 1 | [ScamSniffer 2025 피해 집계](https://cointelegraph.com/news/crypto-phishing-losses-fell-83-percent-2025-wallet-drainers), [Decrypt 2026-01 서명 피싱](https://decrypt.co/357450/signature-phishing-up-200-as-january-losses-pass-6m) |

### 4070 Ti 24시간 대여 손익(추정)
- 추가 소비전력 약 250W × 730h ≈ 180kWh/월. 이미 2단계(214.6원) 구간이면 약 38,600원, 3단계(307.3원, 기본요금 7,300원으로 상승)면 약 55,000원 이상 늘어남. [요금표](https://glasswallet.com/calculate/electricity-bill/progressive-rate/)
- Vast.ai 시세 $0.088/h × 730h × 대여율 30% ≈ $19 ≈ 27,000원. 100% 대여돼도 약 9만 원. → **대여율이 60%를 넘어야 본전 근처**(추정).

## 3. 피해야 할 것 (사기·보안·약관)

**① 레지덴셜 프록시(1~8행) — KT 약관 원문**
KT 초고속인터넷 이용약관 제15조(이용고객의 의무) ①항, 이용 제한 사유:
> "4. 이용고객이 케이티가 제공하는 서비스를 소비자의 지위에서 소매용으로 이용하지 않고, 케이티의 승인 없이 유상 또는 무상으로 제3자(콘텐츠 전송을 목적으로 네트워크 또는 소프트웨어를 제공하거나 콘텐츠 전송을 중개하는 서비스를 제공하는 사업자 등 포함)에게 제공하여 제3자의 사업에 이용하게 하거나 …"
> "5. 이용고객이 케이티의 승인없이 서비스에 서버 … 또는 임시저장장치(개인 PC 등을 이용한 경우도 포함) 등을 설치하여 … 제3자(개인, 법인)가 사업용, 상업용 등 소매용 이외의 목적으로 이용하거나 이용할 수 있도록 하는 경우"
> 제5조(서비스의 종류) ⑥ "고객은 제공받은 서비스 및 관련 설비를 수익을 목적으로 타인에게 다시 제공하고자 할 경우에는 회사에 별도로 신청하여 승낙을 얻어야 합니다."
출처: [KT 초고속인터넷 이용약관 PDF](https://m.corp.kt.com/attach/board/BS00000005/70/KT%EC%B4%88%EA%B3%A0%EC%86%8D%EC%9D%B8%ED%84%B0%EB%84%B7%EC%9D%B4%EC%9A%A9%EC%95%BD%EA%B4%80.pdf) (게시본 표지 2019.9 판, 최신판 PDF 링크는 오류 페이지라 못 읽음). 대역폭 공유 앱은 이 문구의 "콘텐츠 전송 중개 사업자에게 무상·유상 제공"에 가깝다 → **판정: 금지 쪽 회색**. 실제 제재 사례는 못 찾음. SK브로드밴드·LG U+ 원문은 확인 못 함.
- 보안: 남의 스크래핑·광고 사기·크리덴셜 스터핑 트래픽이 **내 IP 명의**로 나감 → 사이트 차단, IP 블랙리스트, 수사 협조 요청 대상이 될 수 있음 ([Gen Digital](https://www.gendigital.com/blog/insights/research/residential-proxies), [Kaspersky](https://www.kaspersky.com/blog/residential-proxies-risks-and-mitigation/50991/), [Spur](https://spur.us/blog/hidden-economy-residential-proxies)). 2026년 FBI의 IPIDEA 프록시망 조치 사례 ([CSA 2026-08 노트](https://labs.cloudsecurityalliance.org/wp-content/uploads/2026/08/CSA_research_note_residential_proxy_economy_systemic_risk_20260815-csa-styled.pdf)).
- 이 사용자는 같은 회선으로 네이버포인트·이벤트 응모·게임 계정을 쓰므로 **IP 평판이 나빠지면 기존 적립·응모가 막힐 위험**이 수익(월 1~2만 원)보다 크다.

**② GPU 대여(10~13행)**: 남의 컨테이너가 내 PC에서 돈다(포트 개방·드라이버 권한). 이 PC엔 개인 자료·로그인 세션·로컬 AI 모델이 있어 격리 비용이 큼. 전기료로 적자.

**③ 에어드랍·테스트넷·확장 노드**: "무료 코인 지급" 링크, 지갑 연결 요구, 크롬 확장 노드는 드레이너·악성 확장 위험. 2025년 EVM 드레이너 피해 $8,385만·피해자 10만 명, 2026-01 서명 피싱 +207% ([cointelegraph](https://cointelegraph.com/news/crypto-phishing-losses-fell-83-percent-2025-wallet-drainers), [Decrypt](https://decrypt.co/357450/signature-phishing-up-200-as-january-losses-pass-6m)). 정상 프로젝트(Grass)조차 1년 노드 → 63 GRASS 후기. 국내는 거래소 사칭 스미싱 소비자경보 ([금융위](https://www.fsc.go.kr/po010104/86271)).

**④ 라벨링 업체 체불**: 에이모 프리랜서 임금체불(피해자 88% 여성, 40대 47%) — 국내 소형 라벨링 업체는 지급 이력부터 확인 ([헤럴드경제](https://www.heraldk.com/article/2026041522450049822)).

**⑤ AI 생성물 판매 금지처**: Shutterstock·Getty·iStock(추정, Getty 계열)·AudioJungle·Pond5·TurboSquid·카카오 이모티콘. 숨기고 올리면 계정 종료 사유. 또 로컬 Qwen-Image 2.1은 비상업 라이선스라 **어디서도 판매 불가** — 판매용은 상업 허용 모델로만.

**⑥ 매크로·다중계정**: Grass·Honeygain 등은 한 기기·한 회선 다중계정이면 수익 0 리셋·정지(예: [Grass 가이드](https://www.coingabbar.com/en/crypto-blogs-details/grass-token-guide-2026-airdrop-tokenomics-price-roadmap)). 우회 방법은 조사하지 않음.

**⑦ 세금**: 해외 플랫폼(PayPal 수령)·체험단 현물·이벤트 경품도 소득. 반복 활동은 사업소득, 일시적이면 기타소득 ([체험단 과세 해설](https://ai.bznav.com/contents/3315001)). 직장 겸업 규정도 별도 확인.

## 4. 확인 못 한 점

- Honeygain·Pawns·EarnApp **한국 IP 기준 실수익 후기**: 국내 후기를 찾지 못함(해외 수치만). 네이버 블로그 검색 스킬은 이번에 돌리지 않음.
- SK브로드밴드·LG U+ 약관 원문, KT 최신판(2025-05) PDF(링크가 오류 페이지). 프록시 앱 이용자 제재 실사례 없음.
- UserTesting·dscout 한국 가능 여부(UserTesting 도움말은 봇 차단), 캐시미션·크라우드웍스 2026 실수익, OGQ마켓 AI 정책 공식 문구, 신용카드 발급 혜택 규제 조문·시행일.
- Outlier·DataAnnotation의 **한국 거주자 실제 요율**(공고상 국가별 차등만 확인).
