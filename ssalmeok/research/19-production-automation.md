# 쌀먹 11차: KDP처럼 «생산을 자동화해서» 버는 루트 (2026-12-15)

12/15 01:2x 사용자: "kdp처럼 생산자동화를 통한 수익을 올릴 수 있는 쌀먹도 한번 조사해줘"
정의: 에이전트가 디지털 상품을 반복해서 만들어 판매처에 올려 두고, 팔릴 때마다 로열티가 쌓이는 구조.
범위: 스톡·POD·디지털 상품·이북 다른 판매처·이모티콘·학습지·3D. 동시에 도는 9차(KDP 재조사)와 10차(새 방향)와 겹치지 않게, 스톡과 POD는 이 문서가 맡았다.
제약: 가입·결제·업로드·게시는 하지 않았다. 1차는 웹 검색만 썼다. 같은 날 2차 실측(8절)은 ego lite로 Adobe Stock·Freepik 공개 검색 페이지만 읽었고(로그인 안 함), 아마존은 쿠키 없는 Node 요청으로 공개 페이지만 읽었다(로그인된 아마존 탭은 쓰지 않음). 시제품은 로컬 파일로만 만들었다.
12/15 코디 전달: **Etsy는 사용자가 이미 해 봤다가 실패해서 후보에서 뺐다**(부록).

## 0. 먼저 읽은 교훈 (KDP 6권, 판매 0)
- `Ben_Claude/aris/ventures/kdp-puzzles/DIAGNOSIS-2026-07-28.md`: 라이브 6권이 출간 4.5개월 동안 판매 0이었고 크리스마스 대목에도 0이었다. 목표 키워드 15개 전부 검색 결과 5~7쪽 안에 없었다. 원인은 상품이 아니라 **발견성**이다(«노출 0»).
- 그래서 이 문서는 «만들기 쉬운가»보다 **«판매처가 자기 손님을 데려오는가»**와 **«AI 생성물이 기본 검색에서 숨겨지지 않는가»**를 먼저 따졌다.

## 1. 결론: 상위 5

| 순위 | 루트 | 판매처 자체 트래픽 | AI 허용·표기 | 사용자 개입 | 월 기대값(보수, 3~6개월 뒤) |
|---|---|---|---|---|---|
| **1** | **코드로 그린 벡터 패턴·배경**(비AI) → Adobe Stock + Freepik(+Shutterstock은 문의 후) | 큼(스톡 검색) | **AI를 안 쓰므로 표기 대상 아님** → Adobe 기본 검색의 «AI 제외» 필터에 안 걸리고, AI 금지 판매처에도 낼 수 있다 | 판매처마다 1회 가입·세금 양식(W-8BEN)·PayPal/Payoneer 연결. 그 뒤 업로드·메타데이터는 에이전트가 맡을 수 있다(FTP·CSV 업로드 지원 여부는 가입 뒤 확인) | **0~1.8만 원** (2차 실측: Adobe 0~1.5만 원 + Freepik 0~3천 원, 8절) |
| **2** | **글자 디자인 티셔츠**(비AI) → Amazon Merch on Demand (같은 파일을 Redbubble에도 재사용) | 아마존 검색(큼) | 비AI라 해당 없음. Merch 심사가 AI 저품질 계정을 걸러낸다는 2026 보도가 있다 | **신청서 심사**(승인률 30~40%, 2~12주라는 2차 출처). 처음엔 10개 칸(Tier 10). 기존 KDP 쪽 아마존 계정과 연결되는지는 미확인 | **0~5천 원** (2차 실측 후 하향, 8절) |
| 3 | LINE 크리에이터스 스티커(캐릭터, 생성 그림) | 큼(LINE 스티커 상점, 일본·대만·태국) | **허용, 표기 필수**(상점에 AI 표시가 붙고 프롬프트 제출을 요구할 수 있음). 저작권 캐릭터 흉내는 금지 | LINE 계정 가입·판매자 등록 1회. 세트마다 심사 | 0~5천 원 |
| 4 | 생성 일러스트(래스터) → Freepik·Adobe Stock (AI 태그) | 큼 | 허용, 표기 필수. **Adobe는 2025-01부터 일부 구매자에게 «생성형 AI 제외»를 기본 필터로 보여 준다**는 기여자 포럼 보고가 있고, DB의 절반 이상이 AI라는 말도 나온다 | 1과 같은 가입 | 0~5천 원 |
| 5 | 이북 다른 판매처: Google Play Books, Draft2Digital | 중간 | Google Play Books는 AI 전용 규정 없이 «스팸·반복 텍스트 금지», D2D는 «사람이 크게 편집하지 않은 전부 AI 생성물은 거절» | 1회 가입 | 0원 (퍼즐책은 이북으로 맞지 않고, 텍스트 책은 D2D 기준에 걸린다) |

- **기본값은 0원이다.** 위 상단값은 «포트폴리오가 300점쯤 쌓이고, 다운로드가 꾸준히 붙을 때»의 값이다. 스톡은 최소 지급액(Freepik $25/€50, Adobe도 최소 출금액이 있다)이 있어 **첫 입금까지 몇 달**이 걸린다.
- **모든 후보에 1회 가입이 필요하다.** KDP처럼 이미 있는 계정으로 바로 할 수 있는 루트는 없다(14번 자산표: 스톡·POD·LINE 계정 없음). 가입·세금 양식·지급 수단은 본인이 해야 하므로 사용자 결정 항목이다(5절).

### 월 기대값 계산 근거
- **1위 (Adobe 쪽):** 6,200점 포트폴리오가 주당 다운로드 10~60회라는 2025~26 포럼 보고가 있다 → 점당 주 0.002~0.01회. 300점이면 월 2.6~13회 × 로열티 $0.33~0.99(33%, 평생 라이선스 최소 $0.33) ≈ **$1~13**. Freepik은 다운로드당 약 €0.04(2026 상반기 한 기여자 실측: 6,365회에 €265.76). 300점에 월 20~100회면 €1~4.
- **2위:** 2026-06 등급제 기준 $19.99 티셔츠 한 장에 기본 로열티 $2.44라는 2차 출처가 있다. 칸 10개에서 월 0~4장.
- 3~5위: 공개 판매 수치가 없다. LINE은 «SNS 홍보로 월 수십만 엔 버는 작가도 있다»는 공식 문구뿐이고, 광고비 0·홍보 0 전제에서는 0에 가깝다고 본다.

## 2. 후보별 표 (판매처 규정·수수료·근거)

| 후보 | AI 생성물 | 수수료·로열티 | 실제 판매 근거 | 반복 생산 자동화 | 노출 위험과 대책 | 판정 |
|---|---|---|---|---|---|---|
| Adobe Stock | 허용. «Created using generative AI tools» 체크 필수, 도구 라이선스가 상업 스톡 제출을 허용해야 함, 비슷한 것 대량 제출은 스팸으로 계정 차단 ([Adobe GenAI 가이드](https://helpx.adobe.com/stock/contributor/help/generative-ai-content.html) · [FAQ](https://helpx.adobe.com/stock/contributor/submit-your-content/submit-generative-ai-content/adobe-stock-generative-ai-faq.html)) | 33%(사진·벡터), 평생 라이선스 최소 $0.33 ([로열티](https://helpx.adobe.com/stock/contributor/payments-earnings/royalties-pricing/royalty-rates-assets.html)) | 2026 포럼: 다운로드 반토막 보고 다수, AI 자산 매출만 줄고 사진·영상은 유지라는 글도 있음 ([포럼](https://community.adobe.com/questions-38/has-anyone-else-experienced-a-sudden-drop-in-adobe-stock-downloads-in-2026-1630684) · [6,200점 사례](https://community.adobe.com/questions-38/downloads-dropped-from-50-60-to-10-20-weekly-despite-6200-quality-assets-advice-needed-1547768)) | 벡터는 AI·EPS·SVG로, 대지 15MP 이상 ([벡터 요건](https://helpx.adobe.com/stock/contributor/submit-your-content/submit-vectors/technical-requirements-for-vector-submissions.html)). 코드 생성이 쉽다 | AI 기본 제외 필터 ([포럼 2025-01](https://community.adobe.com/questions-38/attention-starting-today-adobe-stock-hides-ai-images-for-customers-by-default-330987)) → **비AI 코드 생성물로 비켜 간다** | 1위 |
| Freepik 기여자 | 허용, AI 태그 필수라는 2차 출처. 공식 FAQ는 지급 조건만 확인 ([FAQ](https://www.freepik.com/ai/faq/faqs-for-contributors) · [AI 키워드 글](https://contributor.freepik.com/blog/ai-keyword)) | 다운로드당 변동(2차 출처 $0.04~0.07), 최소 $25/€50, 2개월 뒤 지급 | 한 기여자 2026 상반기 6,365회 €265.76 ([가이드](https://autokeyworder.com/blog/freepik-contributor-guide)) | SVG·EPS·사진 | 무료 이용자 다운로드도 센다는 구조라 다운로드 수는 붙기 쉽다 [추정] | 1위에 묶음 |
| Shutterstock | **AI 생성물 금지**(자사 생성기만 예외) ([공식](https://submit.shutterstock.com/help/en/articles/10594676-ai-generated-content-on-shutterstock-contributor-faq)) | — | — | 코드로 그린 그림은 «AI 생성물»이 아니지만, 이에 대한 명시 규정은 못 찾았다 | 가입 뒤 지원 문의로 확인 | 1위의 확장 후보(문의 전 보류) |
| Pond5 (음원·효과음) | **AI 금지**, 위반 계정 해지 ([공식](https://www.pond5.com/help/en/articles/10086182-does-pond5-allow-ai-generated-content-for-licensing)) | — | — | 코드 합성 효과음은 AI가 아니지만 품질 기준이 높고 BGM은 piaino와 겹친다 | — | 제외 |
| Dreamstime·123RF | 허용(전용 분류, 생성 인물 얼굴 금지라는 보도) ([123RF](https://www.blog.123rf.com/123rf-guidelines-for-ai-generated-content) · [Dreamstime](https://www.dreamstime.com/sell)) | — | 2026 수치 없음 | 1과 같은 파일 재사용 | 트래픽이 Adobe·Freepik보다 작다 [추정] | 1위 확장(나중에) |
| Amazon Merch on Demand | 공식 AI 규정 못 찾음. 2026 심사가 저품질 AI를 거른다는 2차 출처 ([amzprep](https://amzprep.com/amazon-merch-on-demand/)) | 2026-06부터 등급 로열티, $19.99 셔츠 기본 $2.44 [2차 출처] | 승인률 30~40%, 2~12주 ([merchtitans](https://merchtitans.com/blog/amazon-merch-on-demand-application-guide)) | 4500×5400 투명 PNG. 글자 디자인은 코드로 만든다 | 아마존 검색에 뜨지만 칸 10개에서 시작 → 판매가 나야 칸이 늘어남 | 2위 |
| Redbubble·TeePublic | 업로드 양식에 AI 체크가 있다는 2차 출처, 공식 문서는 못 찾음 | Standard 등급은 월 수익의 50%를 플랫폼 수수료로 뗌, 판매 0이면 0 ([공식](https://help.redbubble.com/hc/en-us/articles/50959494599060-How-does-the-platform-fee-get-calculated)). «반복·저노력 대량 업로드»는 Standard 등급 사유 | 모회사 Articore: 오가닉 트래픽 감소로 매출 감소 ([ragtrader](https://www.ragtrader.com.au/news/redbubble-parent-s-fy25-sales-down-amid-board-stoush)) | 2위 파일 재사용 | 트래픽이 줄고 있다 | 2위 덤으로만 |
| Zazzle | `generativecontent` 태그 규칙(커뮤니티 설명) | 기본 로열티 5% ([공식](https://www.zazzle.ca/hc/article/zazzle_royalty_and_referral_percentages-360037785973)) | — | — | 로열티가 낮다 | 제외 |
| Spoonflower | 명시 규정 없음, 작가당 주 25개 업로드 제한 ([craftindustryalliance](https://craftindustryalliance.org/?p=58551)) | — | — | 1위 패턴 재사용 가능 | — | 보류 |
| LINE 크리에이터스 | 허용·표기, 프롬프트 제출 요구 가능, 저작권 캐릭터 흉내 금지 ([LINE 도움말](https://help.line.me/line/smartphone/?contentId=200001248)) | 앱스토어 수수료 30%를 뺀 나머지의 50%. 가격 120~610엔 ([LINE](https://creator.line.me/ko/howto/)) | 2026 한국 작가 판매 수치 못 찾음 | 캐릭터 세트(8~40장) 생성. 상업 가능 모델만 써야 한다(3절) | 상점 검색 순위는 판매·리뷰 기반 [추정]. 홍보 0이면 묻힌다 | 3위 |
| 카카오 이모티콘 | **생성형 AI 입점 제한**(2023 유지 발표, 2025-11 스튜디오 개편 때 변경 보도 없음) ([SBS Biz](https://biz.sbs.co.kr/amp/article/20000135095) · [카카오 2025-11](https://www.kakaocorp.com/page/detail/11821)) | — | — | — | — | 제외 |
| OGQ 마켓 | AI 정책 확인 못 함 | 최대 70% | — | — | — | 보류 |
| Canva Creators | **AI 생성 콘텐츠 불허**(2026-01 기여자 약관), 요소 쪽 신규 접수 닫힘이라는 2차 출처 ([Canva](https://www.canva.com/help/updates-to-contributor-agreement-jan-2026/)) | — | — | — | — | 제외 |
| Creative Market | AI 라벨 표시(판매 가능 여부는 불명) ([공식](https://support.creativemarket.com/hc/en-us/articles/26926388691099-Navigating-Our-New-AI-Label)) | — | — | — | — | 보류 |
| Envato·Cubebrush | AI 단독 상품 금지 / 숨김 ([Envato](https://help.author.envato.com/hc/en-us/articles/13313674070681-AI-generated-content-policy-for-Market-and-Elements)) | — | — | — | — | 제외 |
| Creative Fabrica | 판매자 업로드 AI 정책 불명 | — | 로열티 분쟁으로 떠난 작가 보도 | — | — | 보류 |
| TPT(학습지) | **AI 생성 자료 금지 발표**(2026-10), 탐지 도구 개발 중 ([Chalkbeat](https://www.chalkbeat.org/2026/10/15/teachers-pay-teachers-to-ban-ai-generated-teaching-resources/)) | — | — | 코드로 만든 연습지는 이론상 AI가 아니지만, 미국 교사 시장이고 탐지 도구의 오판 위험이 있다 | — | 제외 |
| Notion 템플릿 마켓 | AI 명시 규정 없음, 유료 템플릿은 크리에이터 승인 필요 ([공식](https://www.notion.com/help/template-gallery-guidelines-and-terms)) | — | — | — | 마켓 안 노출이 약하다 [추정] | 제외 |
| Gumroad·Payhip·LUT·브러시·폰트 단독몰 | — | — | — | — | **자체 트래픽이 거의 없음**, KDP와 같은 노출 0 함정 | 제외 |
| Google Play Books / D2D | 위 1절 5위 ([Play 정책](https://support.google.com/books/partner/answer/1067634) · [D2D 정리](https://www.inkfluenceai.com/learn/can-you-sell-ai-generated-books)) | — | D2D CEO: 하루 수천 권의 AI 책이 들어오고 대부분 거절 ([IAM](https://indieauthormagazine.com/draft2digital-ceo-kris-austin-details-how-ai-is-actually-affecting-the-industry/)) | KDP 완성본 재사용 | — | 5위 |
| 국내 이북(리디·교보 퍼플·유페이퍼) | 확인 못 함 | — | — | — | 퍼즐·워크북 수요 근거 없음 | 제외 |
| 3D 에셋(CGTrader·Sketchfab) | — | — | — | — | **게임 에셋은 회사 업무(웹게임)와 겹친다** | 제외 |
| 로열티프리 BGM | Pond5 금지, 다른 스톡 음원도 AI 음원 대부분 불허라는 2차 출처 | — | — | — | piaino 채널과 겹침 | 제외 |

## 3. 이미지 생성 모델 라이선스 (상업 판매 가능 여부)
| 모델 (로컬 `D:/AI/models`) | 라이선스 | 판매용 |
|---|---|---|
| MOSS-Image | Apache-2.0 | 가능 (NSFW LoRA는 쓰지 않음) |
| Z-Image Turbo | Apache-2.0 [메모리 기준, 모델 카드 재확인 필요] | 가능 |
| Qwen-Image 2.1 (+Omni) | Qwen Research License, 비상업 | **불가** |
| SDXL Juggernaut XL v8 | SDXL 기반 OpenRAIL++ 계열 [미확인, 모델 카드 확인 필요] | 확인 후 |
| NoobAI-XL | fair-ai-public-license [미확인] | 확인 후 |

- Adobe는 «도구 라이선스가 상업 스톡 제출을 허용하는지 확인하라»고 명시한다. 그래서 1·2위 시제품은 **생성 모델을 아예 안 쓰고 코드로만 그렸다**. 라이선스·AI 표기·기본 필터 문제가 한꺼번에 사라진다.

## 4. 과정 편향 점검
1. **«생산은 쉽고 판매는 안 된다»는 KDP 함정은 스톡에도 그대로 있다.** 스톡은 판매처 트래픽이 크지만 AI 덕분에 공급이 폭증했고(DB의 절반 이상이 AI라는 포럼 발언), 기존 기여자 매출도 2025-11 이후 반토막 보고가 많다. 트래픽이 있는 곳으로 옮겨도 **내 상품이 검색 1쪽에 뜨느냐**는 별개다. 그래서 상위 1·2위도 기본값 0원으로 적었다.
2. **«코드로 만들 수 있다»가 순위를 끌어올리는 편향(8차와 같은 편향).** 1위를 코드 패턴으로 고른 이유는 AI 표기·기본 필터를 비켜 가기 때문이지만, 기하 패턴은 스톡에서 가장 흔한 범주라 경쟁이 크다. 상위 판매 패턴을 실측하지 않았다(다음 단계 7절).
3. **2차 출처 의존.** Merch 승인률·로열티, Freepik 단가, Redbubble AI 체크는 판매 도구 업체 블로그(일부는 AI 도구 업체)가 출처다. 공식 문서로 확인한 것은 Adobe·Shutterstock·Pond5·LINE·Canva·Redbubble 수수료·TPT(언론) 정도다.
4. **«가입만 하면 무인 자동」이라는 가정.** 스톡은 업로드 뒤 심사에서 거절이 많고(2026 포럼 «거절률 상승» 보고), 비슷한 것 대량 제출은 스팸으로 계정이 막힌다. 자동화 속도는 **하루 몇 점·다양성 검사**로 묶어야 한다.
5. **1차에선 판매처 화면을 한 번도 보지 않았다.** 2차(8절)에서 검색 상위를 실측했다. 다만 Adobe·Freepik 모두 공개 페이지에 다운로드 수를 보여 주지 않아 «팔리는지»는 여전히 간접 지표(정렬 순위·ID 나이·AI 비율)로만 봤다.

## 5. 사용자 결정 항목
1. **1위 가입 여부:** Adobe Stock 기여자 + Freepik 기여자 가입(무료), 세금 양식 W-8BEN, PayPal 또는 Payoneer 연결. 가입하면 업로드는 에이전트가 하루 상한(예: 10점)으로 돌린다.
2. **2위 신청 여부:** Merch on Demand 신청서(심사 2~12주, 거절 시 재신청 제한). 승인 전엔 아무것도 못 한다.
3. Shutterstock에 «코드로 그린 패턴이 AI 생성물에 해당하는지» 가입 뒤 문의할지.
4. LINE(3위)은 캐릭터 품질이 관건이라 1·2위 결과를 본 뒤로 미루기를 권한다.

## 6. 시제품 (업로드·가입 없음, 로컬 파일만) — `ssalmeok/research/prod11-proto/`

### 6-1. 코드로 그린 연속 무늬 벡터 3종 (1위) — `build_patterns.py` → `patterns/`
- 칠보문(남색·금색), 테라조(크림), 물결 비늘(청색). 대지 4000×4000(16MP, Adobe 벡터 최소 15MP 충족).
- 한 도형 목록에서 **SVG·EPS·PNG 미리보기·2×2 이어붙이기 확인 이미지**를 같이 뽑는다. 가장자리에 걸친 도형은 반대편에 복제해서 이음새가 없게 했다.
- 1차 렌더에서 고친 것: 물결 비늘은 줄 간격이 대지 크기로 나누어떨어지지 않아 위쪽에 이음새가 보였다 → 줄 간격을 4000/32로 고정하고 뒤 줄부터 그리게 바꿨다. 2×2 확인 이미지에서 이음새가 사라졌다.
- EPS 확인(2차): Ghostscript·Inkscape가 없어서, 우리 EPS가 쓰는 PostScript 명령 13개만 읽는 작은 해석기 `check_eps.py`로 렌더해 SVG 쪽 미리보기와 비교했다. 세 파일 모두 모르는 명령 0개, 스택 잔여 0, gsave/grestore 짝 맞음, 칠 안 된 픽셀 0이다. 픽셀 차이 평균은 테라조 0.00·물결 1.08·칠보 15.9(/255)였다. 칠보의 차이는 선 굵기를 그리는 방식 차이(원 둘레 vs 다각형 선)이고, 도형 배치는 같다(`patterns/*_eps_render.png`). **실제 Illustrator·Ghostscript 렌더는 여전히 안 해 봤다** → 첫 제출은 SVG로 하는 게 안전하다.
- 남은 것: 물결 비늘은 무늬가 촘촘해 작게 보면 답답하다(크기 변형 판 필요). 상업 패턴 상위작과 비교는 아직 안 했다.
- 생산 자동화: 색 조합 × 모티프 × 밀도 파라미터로 하루 수십 점을 만들 수 있다. 다만 «비슷한 것 대량 제출 = 스팸» 규정 때문에 모티프 다양성을 확보하는 게 병목이다.

### 6-2. 글자 디자인 티셔츠 3장 (2위) — `build_tees.py` → `tees/`
- Merch 규격 4500×5400 투명 PNG(300dpi), 글꼴 Andika Bold(SIL OFL, 저장소엔 안 넣고 `D:/Temp/kdp8/fonts`에서 읽음).
- 「WORD SEARCH CHAMPION — FOUND MY TWO FAVORITE WORDS」(RETIRED·COFFEE에 동그라미) 밝은색·어두운색 셔츠용 2장, 「I READ LARGE PRINT and I'm proud of it」 1장. 기존 KDP 시니어 큰 글씨 퍼즐 라인과 같은 손님층이다.
- 1차 렌더에서 고친 것: «LARGE PRINT»가 좌우로 잘렸는데, 가장자리 검사가 «캔버스 안»만 봐서 통과했다 → 글자 폭이 인쇄 폭의 88%를 넘으면 줄이고, 그림이 가장자리에 닿으면 실패로 표시하게 바꿨다. 단어찾기 글자를 칸 중앙 기준으로 바꿔 동그라미와 맞췄다.
- 남은 것: RETIRED 동그라미 양 끝이 R·D에 살짝 붙는다. 문구가 이미 쓰이는 표현인지(상표·중복) 아마존 검색 확인을 안 했다. «COFFEE» 같은 일반어는 괜찮지만 문구 상표 검색(USPTO)은 Merch 업로드 전 필수다.

## 7. 다음 단계
- ~~(결정 전) Adobe·Freepik·아마존 상위 실측~~ → 12/15 2차에서 함(8절).
- (가입 뒤) 하루 상한·다양성 검사를 넣은 업로드 루틴, 14일 단위로 다운로드 기록.

## 8. 2차 실측 (2026-12-15 오후, 가입 결정 전 무료 확인)

### 8-1. Adobe Stock (ego lite, 비로그인 공개 검색) — 원본 `prod11-proto/adobe-measure-20261215.json`
| 키워드 | 전체 결과 | 전체 중 AI 비율 | 벡터 결과 | **벡터 중 AI 비율** | 벡터 관련순 상위 30의 ID 중앙값 | 벡터 다운로드순 상위 30의 ID 중앙값 |
|---|---|---|---|---|---|---|
| seamless pattern | 19,928,870 | 32.9% | 9,596,836 | 6.3% | 4.7억 (15억 이상 10개) | 3.0억 (전부 10억 미만) |
| geometric seamless pattern | 6,229,084 | 23.9% | 3,490,081 | 3.9% | 5.2억 (15억 이상 8개) | 3.3억 (전부 10억 미만) |
| terrazzo seamless pattern (시제품 ②) | 70,314 | 29.7% | 33,210 | 4.4% | **22.6억 (30개 중 27개가 15억 이상)** | 3.4억 (15억 이상 3개) |
| seigaiha seamless pattern (시제품 ③) | 7,179 | 39.1% | 3,910 | 14.4% | **22.6억 (30개 전부 15억 이상)** | 4.2억 (15억 이상 6개) |
| shippo pattern (칠보, 시제품 ①) | 1,464 | 28.1% | 794 | 12.7% | **22.5억 (30개 전부 15억 이상)** | 5.3억 (15억 이상 9개) |

- 읽는 법: Adobe 파일 번호(ID)는 올라간 순서대로 커진다. 오늘 최신 업로드가 약 22.75억이다. 날짜로 바꾸는 표는 공개된 게 없어서 **ID 크기를 나이의 대리 지표로만 썼다**(15억 이상 = 최근 1~2년으로 추정).
- 발견 ① **벡터는 AI가 적다.** 전체 자산은 24~39%가 AI인데 벡터는 4~14%다. 비AI 코드 벡터로 가는 방향이 맞다.
- 발견 ② **작은 키워드에선 새 업로드가 기본 정렬 상위에 뜬다.** terrazzo·seigaiha·shippo의 «관련순»(구매자 기본값) 상위 30은 거의 전부 최근 업로드다. 큰 키워드(seamless pattern·geometric)는 옛 자산이 절반 이상이다. → **노출 0 함정은 작은 키워드에선 덜하다.** 단 «다운로드순» 상위는 어느 키워드든 옛 자산(ID 3~5억대)이 차지해서, 실제로 팔리는 건 오래 쌓인 자산이다.
- 한계: 다운로드 수는 공개되지 않는다. «상위에 뜬다 ≠ 팔린다».

### 8-2. Freepik (현재 magnific.com으로 이동됨, ego lite 비로그인) — 원본 `prod11-proto/freepik-measure-20261215.json`
| 키워드 | 벡터 결과 | AI 전용 결과 | 인기순 상위 50 중 무료 | 인기순 상위 50 중 최근(ID 3억 초과) |
|---|---|---|---|---|
| seamless pattern | (수백만, 표기 못 읽음) | 87.7k | 30 | 6 |
| geometric seamless pattern | 606.6k | 20.8k | 30 | 14 |
| terrazzo seamless pattern | 15.4k | 635 | 30 | 5 |
| seigaiha seamless pattern | 23.1k (넓게 매칭) | 554 | 30 | 18 |
| shippo pattern | 22.8k (넓게 매칭) | 441 | 30 | 15 |

- 기본 정렬이 «인기순»이고, 상위 50 중 30개가 무료 자산이며 ID 중앙값이 1,600만~8,000만(아주 오래된 것)이다. **새 기여자 자산이 기본 화면에 뜨기 어렵다.**
- 최신순을 보면 한 기여자가 테라조 변형을 연속 번호(436608061~436608181)로 대량 업로드하고 있다. 우리가 하려던 방식(파라미터 변형 대량 생산)을 이미 남들이 하고 있다.
- 상세 페이지에도 다운로드 수가 없다. → Freepik 쪽 기대값은 1차보다 낮춘다.

### 8-3. 아마존 글자 티셔츠 (쿠키 없는 공개 요청) — 원본 `prod11-proto/amazon-tees-20261215.json`, 스크립트 `amazon_tees.mjs`
검색 1쪽 유기 결과(광고 제외) 상위 8개: [리뷰 수, BSR(의류 전체), Merch 여부]. Merch 여부는 Merch 공통 문구 «Lightweight, Classic fit, Double-needle sleeve and bottom hem»로 판정했다.
| 키워드 | 결과 수 | 상위 8 중 Merch | Merch 셔츠의 BSR 범위 | 리뷰 0~12개 셔츠 수 |
|---|---|---|---|---|
| funny text t-shirt | 10,000+ | 3 | #58,447(113r)·#168만·#324만 | 2 |
| word search shirt | 330 | 6 | #116만~#1,387만 | 6 |
| crossword puzzle shirt | 8,000+ | 7 | #28만(50r)~#678만 | 7 |
| puzzle lover shirt | 30,000+ | 7 | #24만~#279만 | 8 |
| funny retirement shirt | 10,000+ | 2 | #21.7만(32r)·#29.6만(92r) | 0 |

- 의류 BSR #100만 밖은 «최근 몇 주에 한두 장», #20만~50만은 «며칠에 한 장» 수준으로 본다[추정, 의류 BSR 환산표는 공개 자료가 없어 커뮤니티 경험칙].
- 발견: **퍼즐 계열 틈새(word search·crossword·puzzle lover)는 상위가 거의 다 Merch 셔츠인데 리뷰 0~12개·BSR 24만~1,387만이다.** 틈새에 들어가면 1쪽엔 뜨지만 그 1쪽 자체가 잘 안 팔린다. 잘 팔리는 셔츠(BSR 10만 안)는 리뷰 수천 개의 일반 브랜드다.
- 출시일은 의류 상세 페이지에 «Date First Available»이 없어서 못 쟀다.

### 8-4. 월 기대값 다시 매기기
| 순위 | 루트 | 1차 | 2차 | 이유 |
|---|---|---|---|---|
| 1 | 코드 벡터 → Adobe Stock | 0~2만 원(Freepik 포함) | **Adobe만으로 0~1.5만 원** | 벡터 AI 비율 낮음, 작은 키워드 기본 정렬에 새 업로드가 뜸(노출 0 위험이 KDP보다 낮음). 다만 다운로드순은 옛 자산이 차지 |
| 1 | 코드 벡터 → Freepik | (위에 포함) | **0~3천 원** | 인기순 기본, 상위는 옛 무료 자산, 같은 방식 대량 업로더가 이미 있음 |
| 2 | 글자 티셔츠 → Merch | 0~1.5만 원 | **0~5천 원** | 퍼즐 틈새 Merch 셔츠 대부분이 리뷰 0~12·BSR 24만 밖. 신청 심사 통과도 불확실 |

- **결론 순위는 그대로(1위 코드 벡터, 2위 셔츠), 그러나 1위는 «Adobe 먼저, Freepik은 덤», 2위는 «신청은 해 두되 기대하지 않음»으로 바꾼다.**
- 1위를 한다면 큰 키워드 말고 **결과 1천~4만 개짜리 작은 문양 키워드**(shippo 794·seigaiha 3,910·terrazzo 33,210 벡터)를 노린다. 이번 실측에서 새 업로드가 기본 화면에 뜬 곳이 여기였다.

## 9. Adobe Stock 첫 배치 (2026-12-15 밤, 사용자 기여자 인증 뒤)

### 9-1. 문양별 수요·경쟁 추가 실측 (ego, Adobe 공개 검색, 벡터만) — `prod11-proto/adobe-motifs-20261215.json`
| 키워드 | 벡터 결과 | 관련순 상위 30 중 최근 업로드(ID 15억 이상) |
|---|---|---|
| bojagi pattern | 120 | 25 |
| kikko pattern | 396 | 30 |
| shippo pattern (8절) | 794 | 30 |
| uroko pattern | 1,160 | 26 |
| asanoha pattern | 1,385 | 30 |
| seigaiha seamless pattern (8절) | 3,910 | 30 |
| art deco fan seamless pattern | 9,595 | 28 |
| korean traditional seamless pattern | 9,658 | 11 |
| mid century modern seamless pattern | 29,808 | 15 |
| terrazzo seamless pattern (8절) | 33,210 | 27 |
| memphis seamless pattern | 77,043 | 11 |
→ 경쟁이 적고 새 업로드가 기본 화면에 뜨는 전통 문양(보자기·귀갑·칠보·비늘·삼잎·청해파)과 아르데코 부채를 고르고, 비교용으로 테라조·미드센추리·야가스리를 넣어 **10개 문양 × 3색 = 30개**를 만들었다. memphis 는 경쟁이 커서 뺐다.

### 9-2. 제작 — `prod11-proto/build_batch.py` → `prod11-proto/batch/`
- 생성 모델 없이 도형을 코드로 계산했다. 각 파일은 무늬 주기의 정수배 크기라 이음새가 없다(2×2 확인 이미지로 30개 전부 눈으로 확인, `contact_v1~3.png`).
- 규격: SVG, 4000×4000(16MP), 삼잎·귀갑은 삼각·육각 격자 주기에 맞춰 4000×4330·4000×4041(16.2~17.3MP). 파일당 6~393KB. Adobe 업로드 창이 SVG를 받는 것을 확인해서 EPS는 쓰지 않았다(EPS는 Ghostscript 미설치로 실제 렌더 검증을 못 했기 때문).
- 메타데이터: `make_metadata.py` → `batch/adobe_batch1.csv`·`adobe_batch2.csv`. 영문 제목(문양명 + 색 + «Japanese/Korean traditional … vector background»), 키워드 36~39개(문양 고유어 10개 → 색 → 공통어 순), 카테고리 8(Graphic Resources). «AI» 단어 없음.
- 1차 10개 = 문양마다 1색씩(10개가 서로 다른 문양 → «비슷한 것 대량 제출» 스팸 규정 회피), 2차 20개 = 나머지 2색.

### 9-3. 업로드 (ego 작업 공간 «adobe upload 1215»)
- 업로드 창 «Browse»로 SVG 10개 업로드 → 자동으로 파일 유형 Vectors·카테고리 Graphic Resources.
- «Upload CSV»로 제목·키워드 적용(화면에 «Data from your CSV was applied» 표시). 10개를 하나씩 눌러 확인: 제목 일치 10/10, 키워드 수 일치 10/10, **«Created using generative AI tools» 체크 안 됨 10/10**, «Recognizable people or property?» 아니오 10/10.
- 처음엔 «Submit» 버튼이 비활성이었다(도움말: «Please set up your payout information before submitting content.»). 사용자 지시로 W-8BEN 의 비식별 항목(영문 이름·주소·생년월일·조약국 한국·14조 1항 a목 저작권 사용료 10%)만 채우고 TIN·서명은 사용자가 했다. 지급 방법은 PayPal 을 골라 두고 연결은 사용자가 했다 → **W-8BEN Validated(만료 2029-12-31)·PayPal Connected.**
- 사용자 지시(«첫 심사 결과 기다리지 말고»)로 1·2차를 합쳐 **30개를 한 번에 제출**했다. 제출 전 30개 재검사 30/30 통과. 약관 확인창 두 칸(모델 릴리스·상표 없음·AI 아님 등 사실) 체크 → 고양이 그림 CAPTCHA 는 사용자 → **12/15 02:5x In review 30개.** 통과율은 심사 결과가 나오면 여기에 적는다.

### 9-4. Merch on Demand 신청 (12/15)
- 로그인 뒤 «Sign up Form»(초대 신청) 단계였다. Industry = Novelty T-shirt Business, Organization = Clear Print Puzzles(기존 KDP 시리즈명), 소개 476자(512자 제한: 오리지널 글자 티셔츠, 코드·OFL 글꼴 제작, AI·상표 없음, USPTO 검사, KDP 같은 독자층). 첫 Send Request 는 접수되지 않았다(대시보드가 빈 신청서로 돌아가고 접수 메일 없음). 같은 내용으로 다시 채운 뒤 사용자가 CAPTCHA 를 풀고 보냄 → **«Your request was successfully submitted … average review time is approximately 14 days.»**
- 승인 전엔 업로드할 수 없다. Tier 10 한도에 맞춘 10장을 `prod11-proto/tees/`에 준비해 두었다(4500×5400 투명 PNG, Andika OFL).

### 9-5. 티셔츠 10장 문구 상표 검사 (USPTO 공개 검색, `tees/uspto-check-20261215.json`)
- 검색 화면은 결과가 늦게 떠서 «결과 없음»으로 잘못 읽혔다(«JUST DO IT»도 0건으로 나옴). 같은 사이트가 쓰는 검색 요청을 페이지 안에서 직접 보내는 방식으로 바꿔 «JUST DO IT» 56건을 확인한 뒤 검사했다.
- **의류(025류) 살아 있는 상표에 걸린 문구 → 교체:** «QUIET PLEASE»(025류 등록) → «PUZZLING IN PROGRESS / please whisper», «DO NOT DISTURB»(025류 5건, 예: «PLEASE DO NOT DISTURB I'M WATCHING TENNIS») → 스도쿠 아랫줄을 «back in five minutes» 로.
- **다른 류에 살아 있는 문구 → 피함:** «PUZZLE CLUB»(016 퍼즐책·041 등 4건) → «MORNING PUZZLE CREW».
- 나머지 문구(WORD SEARCH CHAMPION·FOUND MY TWO FAVORITE WORDS·I READ LARGE PRINT·SUDOKU BREAK·I SOLVE IN PEN·JUST ONE MORE PUZZLE·LOOK CLOSER·MY ERASER AND I·THROUGH A LOT·PUZZLING IN PROGRESS·BACK IN FIVE MINUTES·PLEASE WHISPER·PUZZLE CREW)는 등록 0건. «LARGE PRINT»는 016류 달력 1건뿐(의류 아님). 일반어 WORD SEARCH·SUDOKU·CROSSWORD 는 다른 류에만 살아 있다(025류 0건).
- 최종 10장: word_search_champion(밝음·어두움), large_print_proud, sudoku_break, solve_in_pen, one_more_puzzle, look_closer, morning_puzzle_crew, eraser_through_a_lot, puzzling_in_progress.
- 작업 메모: CSV 업로드 버튼은 네이티브 파일 창을 띄워 ego가 잠시 멈췄지만 결과적으로 적용됐다. 업로드 타일 선택은 DOM click 이 아니라 마우스 클릭이어야 바뀐다.

### 9-6. 2차 30개 로컬 준비 (12/15, 업로드는 1차 통과율 확인 뒤)
- 추가 실측(`prod11-proto/adobe-motifs2-20261215.json`, Adobe 벡터 수): hishi 56 · bargello 61 · kanoko 90 · tatewaku 91 · ichimatsu 300 · dancheong 914 · kagome 1,174 · korean lattice 1,765 · zellige 1,707 · girih 3,055 · quatrefoil 5,347 · ogee 11,508 · trellis 47,602 (changsal 2 는 수요 근거 없음).
- 만든 것(`prod11-proto/build_batch2.py` → `batch2/`, SVG 30개 15.7~18.7MP, `adobe_batch_2nd.csv` 키워드 34~39개·카테고리 8): tatewaku·hishi·kanoko·ichimatsu·bargello·kagome·한옥 띠살 문살·same komon·귀갑 꽃(hanabishi)·nanako × 3색.
- 1차 렌더에서 고친 것: 썸네일에서 무늬가 잡음처럼 보여 반복 크기를 키움(kanoko 16→8칸, same komon 10→6, nanako 20→10 등) / kagome 사선 연장 끝이 모자라 이음새 → 연장 길이 수정 / 문살이 단순 격자로만 보여 띠살(촘촘한 세로살 + 가로 띠)로 다시 그리고 가장자리 띠 누락을 감싸기로 고침.

### 9-7. 1차 결과·2차 제출·Freepik 신청 (12/15)
- 1차 30개: **승인 15 · 심사 중 15 · 거절 0**(포트폴리오 All 15). 통과율 기준(≥50%) 충족 → 2차 30개(batch2) 업로드·CSV 적용·30/30 재검사·제출, 고양이 CAPTCHA 는 사용자 몫으로 넘김.
- 공개 포트폴리오: https://stock.adobe.com/contributor/213810704/yongjin
- Freepik 은 Magnific 으로 이름이 바뀌었고 기여자 신청은 contributor.magnific.com/access-request(이름·포트폴리오 URL·소개 500자·약관). 소개 448자 작성·입력, 약관 체크와 Send 는 사용자. 업로드는 이제 SFTP(uploads.magnific.com:60022) 단일 서버라는 공지가 떠 있음 → 승인 뒤 SFTP 로 batch·batch2 SVG 재사용.

### 9-8. 재확인·컬렉션 (12/15)
- 업로드 탭: New 0 · **In review 45**(1차 남은 15 + 2차 30) · Not accepted 0 · Upload issues 0 · 포트폴리오 15. 판매처 체크의 «모든 탭 0»은 목록이 늦게 떠서 로딩 전에 읽은 값이었다(탭마다 6초 더 기다리면 보임).
- 승인 15개 중 일본 문양 10개(yagasuri 3·seigaiha 3·uroko 2·kikko 2)로 컬렉션 «Japanese traditional patterns» 생성(포트폴리오에서 체크 → Add to a collection → Create). 한국 문양(보자기·띠살)은 아직 승인 0이라 «Korean traditional patterns» 는 승인 뒤 만든다.
- 공개 프로필(stock.adobe.com/contributor/213810704/…)에는 컬렉션이 아직 안 보인다(색인 지연인지 프로필이 컬렉션을 노출하지 않는 건지 미확인).

### 9-9. AI 표기 전환 (12/15 사용자 결정)
- 결정: 에이전트가 짠 코드로 만든 그림은 «Created using generative AI tools» 로 통일한다. 앞의 «비AI라서 AI 표기·기본 필터를 비켜 간다»는 1위 근거(1·8절)는 이 결정으로 사라졌다 → Adobe 기본 검색의 «AI 제외» 필터 영향을 받을 수 있다.
- 이미 올린 60개(승인 15·심사 중 45): 승인 파일 상세 패널은 «Delete file / Make profile cover image» 뿐이고 AI 표기 칸이 없다. 심사 중 파일은 읽기 전용(도움말: 심사 중엔 제목·카테고리·키워드도 못 고침). → 가장 덜 파괴적인 방법으로 **Contributor Support 에 60개 ID 전부를 적어 AI 표기 추가 요청**(Contact us → Content → Other, **케이스 ADB-48555928-C1G7**, 본문 `prod11-proto/adobe-support-ai-label-20261215.txt`). 심사 중 파일을 못 바꾼다고 답이 오면 그때 삭제 후 AI 체크로 재제출한다(지금 지우면 심사 대기 순서를 잃고, 승인된 15개는 공개 중이라 삭제가 더 파괴적).
- 앞으로의 업로드: CSV 에 AI 칸이 없으므로 업로드 화면에서 파일마다(또는 전체 선택 뒤) «Created using generative AI tools» 를 체크하고 제출 전 30/30 재검사 항목을 «AI 체크됨»으로 바꾼다. 생성형 AI 콘텐츠는 일러스트레이티브 에디토리얼로 낼 수 없고, 가상 인물·재산은 «People and Property are fictional» 체크(무늬라 해당 없음).
- 제목: Adobe 생성형 AI 가이드라인은 제목에 «generative AI» 같은 말이나 프롬프트 파라미터를 넣지 말라고 한다 → 제목은 고치지 않는다(«AI generated» 문구를 넣으면 오히려 규칙 위반).
- Freepik 신청서: 사용자 Send 전이었다(다시 열면 빈 칸) → 소개를 «Patterns are generated by code I write with an AI coding assistant … and I label them as AI-generated» 로 고쳐 다시 채움(482자), Send 는 사용자.

### 9-10. 심사 확인 (12/16 11:40)
- Adobe: 승인 **19**(+4) · 심사 중 41 · 거절 0, 다운로드·수익 0. 2차 30개는 12/15 에 이미 제출됨. AI 표기 추가 요청(ADB-48555928-C1G7)은 접수 확인 메일만 왔고 처리 답은 아직 → 답이 올 때까지 3차 업로드 보류.
- Magnific(구 Freepik): 12/15 11:36 «신청서 접수» 메일 확인, 심사 며칠.
- Merch on Demand: 승인·거절 메일 없음(12/14 주소·은행 정보 변경 확인 메일 1통). LINE Creators: 결과 메일 없음. Apify: 등록 안내·홍보 메일뿐.

### 9-11. 심사 확인 (12/18 11:50)
- Adobe: 승인 **23** · 거절 **27** · 심사 중 20(총 70), 다운로드·수익 0. 12/16 승인 4, 12/17 승인 4·거절 6 메일. 통과율 46%로 기준(≥50%) 미달 → 워커에 거절 사유 정리·다음 묶음 기준 제안 지시(업로드 보류). 확인한 사유: «SIMILAR CONTENT IN OUR COLLECTION»(예: d2_dancheong_lotus).
- **Amazon Merch on Demand: 가입 거절**(12/18 08:11 메일, 사유 안내 없음). 티셔츠 단계는 접음.
- LINE Creators·Magnific: 결과 메일 없음. Apify: 홍보 메일뿐.

### 9-12. 거절 사유 정리·다음 묶음 기준 (12/18 저녁) — `prod11-proto/adobe-review-20261218.json`
- Adobe(기여자 포털 탭 수): 승인 **23** · 거절 **30**(+3) · 심사 중 **17**(총 70), 다운로드·수익 0. 결정된 53개 중 통과율 **43%**(기준 50% 미달 → 업로드 보류 유지).
- **거절 30개 전부 사유가 같다: «SIMILAR CONTENT IN OUR COLLECTION»**(기술 품질·키워드·상표 사유는 0). 거절 30개를 하나씩 눌러 제목·사유·File ID 를 모았다.
- 묶음별(결정된 것만):

| 묶음 | 승인 | 거절 | 심사 중 | 내용 |
|---|---|---|---|---|
| 1차 b(10문양×3색) | 15 | 13 | 2(보자기) | 승인: 야가스리3·청해파3·미드센추리3·비늘2·귀갑2·테라조2. 거절: 삼잎 3/3·칠보 3/3·아르데코 부채 3/3, 비늘·귀갑·테라조·보자기 셋째 색 1개씩 |
| 2차 c(10문양×3색) | 4 | 16 | 10 | 승인: 가고메2·이치마쓰2. 거절: 다테와쿠 3/3·귀갑꽃 3/3·사메코몬2·히시2·가노코2·띠살2·가고메1·이치마쓰1 |
| 3차 d(단품 10장, 구도형) | 4 | 1(단청 연꽃) | 5 | 구름·매화 밤·삼잎 그라데이션·물결 띠 승인. 서로 다른 장면이라 결정된 5개 중 4개 통과(80%) |

- 읽은 것: ① 같은 무늬 3색은 «시리즈 반복»으로 셋째(때로 둘째) 색부터 잘린다. ② Adobe에 이미 많은 문양(삼잎 1,385·칠보 794·아르데코 부채 9,595·귀갑꽃)은 색과 상관없이 전부 거절. ③ 단순 기하 반복(다테와쿠·히시·가노코·사메코몬)은 기존 컬렉션과 구별이 안 된다. ④ 구도·장면이 있는 단품(d)이 가장 잘 붙는다.
- **다음 묶음 기준(제안, 업로드는 통과율 50% 넘을 때까지 보류):**
  1. 색 변형 금지: 문양 하나당 1장만 낸다(3색 묶음 폐지).
  2. 순수 기하 반복 무늬(격자·마름모·점·줄)는 빼고, d처럼 모티프+구도가 있는 장면형 패턴·단품을 늘린다.
  3. 내기 전 Adobe 벡터 검색 상위 30개와 나란히 놓고 «구별되는 점 한 가지»(모티프 조합·밀도·배치)를 못 대면 뺀다.
  4. 이미 거절된 문양(삼잎·칠보·부채·다테와쿠·귀갑꽃·히시·가노코·사메코몬·띠살·단청)은 다시 내지 않는다.
  5. 한 번에 10장 이하로 내고, 승인 문양(야가스리·청해파·미드센추리·가고메·이치마쓰)의 다른 구도 변형부터 시험한다.
- **OGQ**: 대시보드 심사 중 **12건**·판매 중 0·판매 0, 12/18 02:12 와 같음(변화 없음).
- **LINE Creators Market**: 로그인 창에 문자 확인(CAPTCHA)이 떠서 건너뜀. 메일함에도 결과 메일 없음.
- 작업 메모: 이날 ego 가 수 분마다 재시작돼 작업 공간이 자꾸 새 탭으로 돌아갔다. 한 라운드 안에서 이동·대기·추출을 끝내고 결과를 파일에 바로 쓰는 방식으로 우회했다. Adobe 심사 결과 메일에는 사유가 없어 사유는 포털에서만 볼 수 있다.

## 부록: 이번에 뺀 것
- **Etsy 프린터블:** 사용자가 이전에 해 봤다가 실패(12/15 코디 전달). 참고로 2026-10 규정 개정으로 AI 생성 도안·레시피·설명서는 금지, 나머지 AI 상품은 표기·미리보기 필수다([digitalcommerce360](https://digitalcommerce360.com/2026/10/26/etsy-ai-policy)).
- AI 금지 판매처(Shutterstock 생성물, Pond5, Canva, 카카오, Envato, TPT), 자체 트래픽이 약한 단독몰(Gumroad·Payhip·Notion), 회사 업무와 겹치는 게임 3D 에셋, piaino와 겹치는 BGM.

### 9-13. 심사 확인 (12/19 11:4x)

- **Adobe Stock**: 승인 23(그대로)·거절 30→**36**·심사 17→**11**. 새로 나온 6건 모두 거절, 최신 거절도 «SIMILAR CONTENT IN OUR COLLECTION»(한옥 꽃살 창). 통과율 23/59 = **39%**(12/18 43%에서 하락) → 50% 미만이라 2차 업로드 보류 유지, 9-12 기준(문양당 1장·장면형 위주·거절 문양 재제출 금지)으로만 다음 묶음.
- **Gmail**: Merch 는 12/18 거절 메일 뒤 새 메일 없음, LINE Creators·Apify 새 메일 없음.

### 9-14. 심사 확인 (12/20 11:5x)

- Adobe: 승인 23 그대로, 거절 36→39, 심사 중 11→8(총 70). 새 결과 3건 모두 거절, 사유는 이번에도 SIMILAR CONTENT IN OUR COLLECTION.
- 통과율 23/62 = 37% → 50% 미만이라 2차 업로드는 계속 보류(워커 지시는 어제와 같은 «거절 사유 반영»이라 새로 보내지 않음).
- Gmail(2일): Merch on Demand·LINE Creators·Apify 새 메일 없음.

### 9-15. 심사 확인 (12/23 12:0x)

- Adobe: 승인 23→**24**(첫 추가 승인 1), 거절 39→**45**, 심사 중 8→**1**(총 70). 새 결과 7건 중 승인 1·거절 6, 보이는 최신 거절 사유는 이번에도 SIMILAR CONTENT IN OUR COLLECTION.
- 통과율 24/69 = **35%** → 50% 미만이라 2차 업로드 보류, 워커(ctx_593af7156b64)에 «비슷한 소재 피하기» 거절 사유 반영 재지시.
- Gmail(2일): Merch on Demand·LINE Creators 새 메일 없음, Apify 는 Discord 초대뿐.

#### 다음 배치 후보 (12/23, 목록만 — 업로드·제출 안 함) — 원본 `prod11-proto/adobe-next-candidates-20261223.json`
기준: 9-12 다섯 가지(문양당 1장, 장면형 위주, 거절 문양 재제출 금지, 10장 이하, 상위 30개와 구별점) + 이번 지시(한옥 꽃살·단청 같은 흔한 소재 빼기, 승인 24장 — 야가스리·청해파·미드센추리·비늘·귀갑·테라조·가고메·이치마쓰·구름·매화 밤·삼잎 그라데이션·물결 띠 — 과 겹치지 않기). 숫자는 Adobe 벡터 검색 결과 수 / 기본 관련순 상위 30 중 최근 업로드(ID 15억 이상) 수.

| # | 주제(장면형 1장) | 검색어 | 벡터 수 | 상위30 최근 | 구별점·메모 |
|---|---|---|---|---|---|
| 1 | 장독대 옹기 줄(뚜껑·그림자, 겨울 마당) | onggi jar pattern | 15 | 23 | 거의 빈 주제. 수요도 작을 수 있어 «korean kimchi jar» 같은 넓은 키워드를 함께 |
| 2 | 처마에 걸린 곶감 줄(늦가을) | dried persimmon pattern | 37 | 9 | 색이 강해 썸네일이 잘 읽힘 |
| 3 | 하늘에 뜬 방패연·가오리연과 얼레 | korean kite pattern | 64 | 16 | 설·정월대보름 시즌 키워드 |
| 4 | 윷가락·윷판·말(설날 놀이) | yut nori pattern | 38 | 14 | 설날 시즌, 다른 소재와 안 겹침 |
| 5 | 노리개 술 장식 흩뿌림 | norigae pattern | 390 | 30 | 한복 장신구, 흔한 꽃살·단청과 다름 |
| 6 | 국제 신호기 깃발 줄(바다 축제) | nautical signal flags pattern | 588 | 30 | 비아시아 주제로 묶음 다양화, 깃발 규격은 공공 표준 |
| 7 | 제주 현무암 돌담과 동백 | jeju stone wall pattern | 측정 실패(시간 초과) | — | 다음 측정 때 다시 |
| 8 | 옛 천문도식 별자리 원판(별·별자리 선) | constellation star map pattern | 4,594 | 30 | 일반 별자리 지도는 많음 → «천상열차분야지도 풍 원형 성도»로 구별 |
| 9 | 밤하늘 연등 줄(연꽃 등) | lotus lantern pattern | 4,162 | 30 | 부처님오신날 시즌(5월), 일반 «lantern» 과 겹침 주의 |
| 10 | 종이학 무리(접힌 면 음영) | origami crane pattern | 3,047 | 30 | 일본 풍 기하로 보일 위험 → 후순위 |

- 뺀 것: 한글 자모 무늬(2,077, 뜻 없는 글자 조합이 «무의미 텍스트»로 거절될 위험), 바둑돌·주판·말미잘·그물 부표(검색이 넓게 걸려 1만 건대 → 비교 불가), 한옥 꽃살·단청·연꽃(이미 거절).
- 추천 첫 묶음(통과율 50% 넘으면): 1·2·3·4·5·6 여섯 장 + 7(측정 뒤). 계절성이 있어 3·4는 설(2027-02) 전에 내는 게 좋다.
- 주의: 결과 수가 아주 적은 주제(1·2·4)는 «경쟁 없음»이 아니라 «찾는 사람도 적음»일 수 있다(블루 판정은 직접 확인 원칙). 키워드에 넓은 말(korean traditional, new year, winter village)을 함께 넣는다.
