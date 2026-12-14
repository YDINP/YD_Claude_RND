# 쌀먹 11차: KDP처럼 «생산을 자동화해서» 버는 루트 (2026-12-15)

12/15 01:2x 사용자: "kdp처럼 생산자동화를 통한 수익을 올릴 수 있는 쌀먹도 한번 조사해줘"
정의: 에이전트가 디지털 상품을 반복해서 만들어 판매처에 올려 두고, 팔릴 때마다 로열티가 쌓이는 구조.
범위: 스톡·POD·디지털 상품·이북 다른 판매처·이모티콘·학습지·3D. 동시에 도는 9차(KDP 재조사)와 10차(새 방향)와 겹치지 않게, 스톡과 POD는 이 문서가 맡았다.
제약: 가입·결제·업로드·게시는 하지 않았다. 웹 검색만 썼고 ego lite는 열지 않았다(판매처 로그인 페이지를 볼 일이 없었다). 시제품은 로컬 파일로만 만들었다.
12/15 코디 전달: **Etsy는 사용자가 이미 해 봤다가 실패해서 후보에서 뺐다**(부록).

## 0. 먼저 읽은 교훈 (KDP 6권, 판매 0)
- `Ben_Claude/aris/ventures/kdp-puzzles/DIAGNOSIS-2026-07-28.md`: 라이브 6권이 출간 4.5개월 동안 판매 0이었고 크리스마스 대목에도 0이었다. 목표 키워드 15개 전부 검색 결과 5~7쪽 안에 없었다. 원인은 상품이 아니라 **발견성**이다(«노출 0»).
- 그래서 이 문서는 «만들기 쉬운가»보다 **«판매처가 자기 손님을 데려오는가»**와 **«AI 생성물이 기본 검색에서 숨겨지지 않는가»**를 먼저 따졌다.

## 1. 결론: 상위 5

| 순위 | 루트 | 판매처 자체 트래픽 | AI 허용·표기 | 사용자 개입 | 월 기대값(보수, 3~6개월 뒤) |
|---|---|---|---|---|---|
| **1** | **코드로 그린 벡터 패턴·배경**(비AI) → Adobe Stock + Freepik(+Shutterstock은 문의 후) | 큼(스톡 검색) | **AI를 안 쓰므로 표기 대상 아님** → Adobe 기본 검색의 «AI 제외» 필터에 안 걸리고, AI 금지 판매처에도 낼 수 있다 | 판매처마다 1회 가입·세금 양식(W-8BEN)·PayPal/Payoneer 연결. 그 뒤 업로드·메타데이터는 에이전트가 맡을 수 있다(FTP·CSV 업로드 지원 여부는 가입 뒤 확인) | **0~2만 원** |
| **2** | **글자 디자인 티셔츠**(비AI) → Amazon Merch on Demand (같은 파일을 Redbubble에도 재사용) | 아마존 검색(큼) | 비AI라 해당 없음. Merch 심사가 AI 저품질 계정을 걸러낸다는 2026 보도가 있다 | **신청서 심사**(승인률 30~40%, 2~12주라는 2차 출처). 처음엔 10개 칸(Tier 10). 기존 KDP 쪽 아마존 계정과 연결되는지는 미확인 | **0~1.5만 원** |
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
5. **이 워커는 판매처 화면을 한 번도 보지 않았다.** 검색 상위 실측(KDP 8차처럼 ego로 결과 수·상위작 다운로드 표시 읽기)은 하지 않았다. 가입 결정 전에 하는 것이 맞다.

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
- 남은 것: **EPS는 렌더 확인을 못 했다**(Ghostscript·Illustrator 없음). Adobe는 SVG도 받으므로 첫 제출은 SVG로 하는 게 안전하다. 물결 비늘은 무늬가 촘촘해 작게 보면 답답하다(크기 변형 판 필요). 상업 패턴 상위작과 비교는 아직 안 했다.
- 생산 자동화: 색 조합 × 모티프 × 밀도 파라미터로 하루 수십 점을 만들 수 있다. 다만 «비슷한 것 대량 제출 = 스팸» 규정 때문에 모티프 다양성을 확보하는 게 병목이다.

### 6-2. 글자 디자인 티셔츠 3장 (2위) — `build_tees.py` → `tees/`
- Merch 규격 4500×5400 투명 PNG(300dpi), 글꼴 Andika Bold(SIL OFL, 저장소엔 안 넣고 `D:/Temp/kdp8/fonts`에서 읽음).
- 「WORD SEARCH CHAMPION — FOUND MY TWO FAVORITE WORDS」(RETIRED·COFFEE에 동그라미) 밝은색·어두운색 셔츠용 2장, 「I READ LARGE PRINT and I'm proud of it」 1장. 기존 KDP 시니어 큰 글씨 퍼즐 라인과 같은 손님층이다.
- 1차 렌더에서 고친 것: «LARGE PRINT»가 좌우로 잘렸는데, 가장자리 검사가 «캔버스 안»만 봐서 통과했다 → 글자 폭이 인쇄 폭의 88%를 넘으면 줄이고, 그림이 가장자리에 닿으면 실패로 표시하게 바꿨다. 단어찾기 글자를 칸 중앙 기준으로 바꿔 동그라미와 맞췄다.
- 남은 것: RETIRED 동그라미 양 끝이 R·D에 살짝 붙는다. 문구가 이미 쓰이는 표현인지(상표·중복) 아마존 검색 확인을 안 했다. «COFFEE» 같은 일반어는 괜찮지만 문구 상표 검색(USPTO)은 Merch 업로드 전 필수다.

## 7. 다음 단계 (가입 결정 뒤, 또는 결정 전에 무료로 할 수 있는 것)
- (결정 전 가능) ego lite로 Adobe Stock·Freepik 검색 «seamless pattern» 상위 결과의 AI 표시 비율·다운로드 표시를 읽어 1위 경쟁을 실측한다. 로그인 없이 공개 페이지만.
- (결정 전 가능) 아마존 검색에서 «word search shirt», «large print shirt» 결과 수와 상위 BSR을 8차 방식으로 잰다.
- (가입 뒤) 하루 상한·다양성 검사를 넣은 업로드 루틴, 14일 단위로 다운로드 기록.

## 부록: 이번에 뺀 것
- **Etsy 프린터블:** 사용자가 이전에 해 봤다가 실패(12/15 코디 전달). 참고로 2026-10 규정 개정으로 AI 생성 도안·레시피·설명서는 금지, 나머지 AI 상품은 표기·미리보기 필수다([digitalcommerce360](https://digitalcommerce360.com/2026/10/26/etsy-ai-policy)).
- AI 금지 판매처(Shutterstock 생성물, Pond5, Canva, 카카오, Envato, TPT), 자체 트래픽이 약한 단독몰(Gumroad·Payhip·Notion), 회사 업무와 겹치는 게임 3D 에셋, piaino와 겹치는 BGM.
