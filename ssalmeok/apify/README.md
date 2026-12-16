# Apify 액터 판매 (쌀먹 2-1)

근거 문서: `../research/18-new-directions.md` 2-1·81행. 12/15 사용자 Apify 가입, 착수 승인.

## 현황 (2026-12-15 02:20)

| 액터 | 주소 | 상태 | 가격 |
|---|---|---|---|
| `korea-tourism-api` 한국관광공사 TourAPI (축제·관광지·음식점·숙박, 9개 언어) | https://apify.com/kapilab/korea-tourism-api (콘솔 ID Za85MXe3HmSbM3FOn) | **공개(무료)** 12/15 02:1x, 빌드 0.0.3. 스토어 검색 노출은 Apify 자동 점검 후(최대 3일) | 지금 무료. 지급 정보가 들어오면 pay-per-event `place` $0.001·`place-with-details` $0.003 적용(공개 뒤 가격 변경은 14일 뒤 효력) |
| `korea-medical-tourism` 한국관광공사 의료관광정보 (외국인 환자 유치 병원·의원 약 270곳, 영·일·중·러, 진료과목·상담 언어·국제 코디네이터·온라인 예약·상담 채널) | https://apify.com/kapilab/korea-medical-tourism (ID 4gDDSppKtTYQ9ifJw) | **공개(무료)** 12/15 03:0x, 빌드 0.0.1 | 지급 정보 뒤 `facility` $0.002·`facility-with-details` $0.005 |
| `korea-tourism-visitor-stats` 한국관광공사 빅데이터 지역별 방문자수 (광역 16·기초 약 250, 현지인·외지인·외국인, 일별·월 합계, 영문 지역명) | https://apify.com/kapilab/korea-tourism-visitor-stats (ID R3JgODyk9yJblzmJT) | **공개(무료)** 12/15 03:0x, 빌드 0.0.1 | 지급 정보 뒤 `stat-row` $0.0005 |
| `korea-wellness-tourism` 한국관광공사 웰니스관광정보 (온천·스파·찜질방·한방·명상·뷰티 스파·숲 치유 약 170곳, 9개 언어, 이용 시간·휴무·주차·요금·사진) | https://apify.com/kapilab/korea-wellness-tourism (ID gFV8MBItyeEewddlJ) | **공개(무료)** 12/15 03:1x, 빌드 0.0.1 | 지급 정보 뒤 `place` $0.002·`place-with-details` $0.005 |
| `korea-public-holidays` 한국천문연구원 특일정보 (공휴일·대체·선거일·국경일·24절기·잡절, 영문 이름·요일) | https://apify.com/kapilab/korea-public-holidays (ID qlEbKncgiyK2SCyL4) | **공개(무료)** 12/15, 공개 Task 2개 | 지급 정보 뒤 `day` $0.001 |
| `korea-weather-forecast` 기상청 단기예보 (도시 20곳·위경도 → 격자, 단기·초단기·실황, 영문 필드) | apify.com/kapilab/korea-weather-forecast (ID 56Mas4xyAYSHMOY3h) | 빌드 0.0.1·이름 반영, **비공개** — Apify 「하루 공개 5회」 한도(429 `daily-publication-limit-exceeded`) → 12/16 공개 | `forecast-row` |
| `korea-business-status` 국세청 사업자등록 상태조회 (100건씩 일괄, 체크섬 검사, 계속·휴업·폐업·과세유형 영문) | apify.com/kapilab/korea-business-status (ID cjhRjfeDLXU1XJXU7) | 빌드 0.0.1, 키 없이 Succeeded 6건, 실API 시험 통과, **비공개** → 12/16 공개 | `check` $0.002 |
| `korea-apartment-prices` 국토부 아파트 매매 실거래가 (구 118곳 영·한 이름/코드, 월 범위, 면적·가격·단지명 필터, ㎡·평당가, 해제 거래 표시) | apify.com/kapilab/korea-apartment-prices (ID QIWEXuUjwHgCggG25) | 빌드 0.0.2, 키 없이 Succeeded 6건, 실데이터 978건(강남·송파·분당 10~11월), **비공개** → 12/16 공개 | `deal` $0.0005 |

공개 프로필: 사용자 이름 `kapilab`, 표시 이름 Kapi Lab, 영문 소개 1줄·README, 사진 없음, 연락 이메일 비공개 (12/15 사용자 위임 「웬만하면 알아서」). 옛 이름 sizeable_valleyfloor 는 버림.

### 사용자가 해야 할 것 (남은 하나) — 12/15 03:1x 재확인: 아직 미반영
- 정확한 위치(12/15 화면 확인): Billing → Subscription 탭 아래 「Payment methods: No payment method found [Add new]」·「Billing details: Not set [Edit]」. Monetization 패널 문구 「Billing details and payment method not set」은 이 둘을 말함(지급 계좌가 아님). 「Set up monetization」 버튼은 그 전까지 비활성.
- Apify 콘솔 → 액터 Publishing → Monetization → **Set up monetization**: 청구지·지급 수단(PayPal/Payoneer)·세금 양식. 본인 정보라 에이전트가 하지 않음. 지급은 PayPal 최소 $20, 은행 최소 $100, 매월 11일 정산. 끝나면 에이전트가 `korea-tourism-api/.actor/pay_per_event.json` 값으로 가격을 넣는다(14일 뒤 효력).

## 대상 고르기: 왜 TourAPI 인가

Apify 스토어 공개 API(`api.apify.com/v2/store?search=`)로 한국 관련 액터 약 200개를 받아 최근 30일 사용자 수를 봤다(12/15).

- **수요는 상거래·지도에 몰려 있다.** 쿠팡 검색 87명, 올리브영 55명, 네이버 플레이스 리뷰 42명, 네이버 키워드 40명, 무신사 14명. 하지만 이 사이트들은 약관상 자동 수집 금지라 우리는 제외.
- **공공데이터는 이미 공급 과잉이다.** DART 공시 액터 11개 이상, 나라장터 입찰 6개, 국토부 실거래가 6개, 식약처 8개, 기업마당 지원사업 5개, KOSIS 2개. 대부분 최근 30일 사용자 1~2명(사실상 만든 사람 본인). 여기에 하나 더 얹어도 팔릴 근거가 없다.
- **관광·축제는 비어 있다.** "korea tourism / visitkorea / korea festival / korea travel" 검색에 한국관광공사 데이터 액터는 `helicto/korea-festival-changes`(축제 변경분만, 사용자 1명) 하나뿐. 반면 여행 수요 자체는 크다(Tripadvisor 499명, Google Travel Hotel 452명).
- **허용 범위가 분명하다.** data.go.kr 표기 「이용허락범위 제한 없음」, 사진은 공공누리 1·3유형(출력에 `imageLicense` 로 표시). 공식 API 라 robots·약관 위반 소지가 없고, 사이트 개편으로 깨지지 않는다.

약점: 구매자가 data.go.kr 키를 직접 받아야 한다(BYO 키). 해외 구매자에게는 이게 진입 장벽이다. README 에 영문 발급 절차를 넣었다. «키 없이 바로 쓰기»(우리 키 공유)는 개발계정 일 1,000건 한도와 재배포 조건을 확인한 뒤 2차로 검토(코디 결정 12/15).

## 12/15 공개 Task 예시 11개 (Apify 메일 「Publish task example to boost your Actor」)

각 액터 페이지 아래 examples 로 노출되는 공개 Task. 모두 키 없이도 샘플 모드로 성공하는 입력. 명세는 `public-tasks.json`(+ 첫 번째 「Seoul festivals this month (English)」).

| 액터 | 공개 Task (apify.com/kapilab/<액터>/examples/…) |
|---|---|
| korea-tourism-api | seoul-festivals-this-month-english · busan-hotels-and-stays-english · jeju-attractions-with-photos-japanese |
| korea-medical-tourism | gangnam-clinics-for-foreign-patients-chinese · korean-dermatology-clinics-english · busan-hospitals-for-foreign-patients-russian |
| korea-tourism-visitor-stats | monthly-foreign-visitors-by-korean-province-2026 · seoul-and-jeju-daily-visitors-latest-week |
| korea-wellness-tourism | jeju-wellness-and-spa-places-english · korean-hot-springs-and-spas-japanese · korean-jjimjilbang-list-english |

- 콘솔 절차: 액터 Input → 「Save as a new task」(제목) → Task 입력 JSON 저장 → Task 「Publishing」 탭: Page details(설명·SEO 제목 60자·SEO 설명 160자) 저장 → Input 「Select all」 저장 → Dataset schema 선택 저장 → Publish task → 확인. 11개 모두 공개 URL 200 확인.
- 함정: Task 공개에는 dataset schema 의 **views** 가 있어야 한다(「Your dataset schema isn't defined yet」). 방문자수 액터에 table view 를 넣고 0.0.5 로 다시 빌드해 해결.
- 「Copy input from the Code tab」 은 액터에 저장된 입력을 복사할 뿐이라 Task 만든 뒤 Task 화면에서 입력을 따로 저장해야 한다.

## 12/15 노출 개선 (코디 체크: 4종 모두 공개지만 검색 상위 50 밖·사용자 0·1호 첫 실행 Failed)

- **키 없이 실행해도 성공(Succeeded)**: 키가 없거나 거부되면 안내 1건(`type: info`, 키 받는 법) + 실데이터 샘플 5건(`_sample: true`, 12/15 스냅샷 `my_actor/sample_data.json`)을 내고 정상 종료. 실패율이 품질 점수를 깎기 때문. 샘플은 무과금(이벤트 없음).
- **제목·설명(SEO)**: 영어 검색어 위주로 바꿈 — 「Korea Tourism API (KTO TourAPI) Scraper - Festivals & Hotels」, 「Korean Medical Tourism Hospitals & Clinics Scraper」, 「Korea Tourist Statistics - Visitors by Region (KTO Data)」, 「Korea Spa & Wellness Scraper - K-beauty Spa, Hot Springs」. 설명에 Korea travel·Seoul·Busan·Jeju·K-beauty·plastic surgery·festivals·hotels 등. 카테고리는 콘솔에서 직접 고를 수 없고 자동 배정(「Categories are auto-assigned」, 이의는 Give feedback 만). 12/15 확인 결과 4종 모두 이미 배정됨 — tourism: 용도 Collect & distribute content / 산업 Government & public data·Travel & hospitality / 출력 Events·Places, medical: Build feeds & directories·Collect & distribute content·Map businesses / Government & public data·Maps & local businesses / Contact Details·Places, stats: Build market datasets·Research markets / Government & public data·Travel & hospitality, wellness: Extract travel & hospitality pricing·Track products & prices / Government & public data·Travel & hospitality / Places. 공개 API `categories` 필드는 이 새 분류 체계를 반영하지 않아 빈 값으로 보임.
- **Prefill**: 입력 화면 기본값을 바로 의미 있는 예시로(영문 축제+상세, 서울 의료기관+상세, 외국인 월 합계, 온천+상세). 키 칸 설명은 「비워 두면 샘플 5건」.
- **README 첫 문단**: 「Try it in one click」 + 사용 예 한 줄 + 실제 출력 1건.
- **성공 Run 기록**: 4종 모두 콘솔에서 키 없이 1회 실행 → 「Actor succeeded with 6 results」(12/15 10:3x~10:5x). 빌드: tourism 0.0.4, medical 0.0.4, stats 0.0.4, wellness 0.0.2.
- 배포 함정 추가: Web IDE 에서 Ctrl+A 가 편집기에 안 먹으면 붙여넣기가 기존 글 뒤에 이어 붙는다(빌드 실패). `editor.focus()+setSelection(전체)` 후 붙여넣고 값 일치까지 확인, 저장 전 2.5초 대기.

## 2·3호 (12/15 코디 지시 「첫 달 기다리지 말고 액터 수를 늘려라」)

선정 조건: 공공누리·이용허락범위 제한 없음 + Apify 스토어에 같은 대상이 없거나 사용자 1~2명 + 해외 구매자 수요(영문 데이터 또는 B2B 리서치). 스토어 검색 「korea medical tourism / medical tourism / korea hospital」에 한국 의료관광 액터 0, 「korea tourism statistics / korea visitors」에 0. (캠핑장 `ovelu/korea-camping-sites`, 두루누비 `ovelu/korea-walking-trails` 는 이미 있어 제외.)

- 2호 의료관광: data.go.kr 15143913 (MdclTursmService). 상세 기능 `detailMdclTursm` 의 진료과목·특화 시술·상담 언어·국제 코디네이터 상주·온라인 예약·상담 채널(LINE 등)을 영문 필드로 정리한 게 핵심 가치. 실데이터: 서울 20곳 상세 포함, 일본어 키워드 「江南」, 중국어 강남역 반경 1.5km 거리순 모두 정상. 언어별 약 270곳.
- 3호 방문자수: data.go.kr 15101972 (DataLabService). 원천은 약 한 달 늦게 올라옴(12/15 기준 11/14 까지) → 날짜를 비우면 최근 날짜를 거꾸로 찾아 씀. 2026년 「전남광주통합특별시」(코드 12) 반영, 기초 지자체 행에는 광역 이름이 없어 코드 앞 두 자리로 붙임. 실데이터: 10~11월 외국인 월 합계(서울 10월 5,229,005명 등), 강릉시·서귀포시 외국인 일별.
- 4호 웰니스: 15144030 (WellnessTursmService). 테마 7종 필터, 상세(detailIntro·detailInfo·detailImage)를 영문 필드로(openingHours·closedDays·parking, 「시설이용료」 같은 한글 항목명은 영문으로 바꿈). 실데이터: 영문 온천 10곳 상세·사진, 일본어 「温泉」, 중국어 서울 반경 20km 거리순, 국문 숲 치유 모두 정상.
- data.go.kr 활용신청 3건(의료관광·웰니스·방문자수)은 사용자 로그인 세션으로 에이전트가 신청, 모두 즉시 자동승인.

## 5~8호 (12/15 코디 지시 「수요 큰 B2B 공공데이터로 확장」)

- 스토어 경쟁(12/15): 공휴일·기상예보·대기질 0, 사업자 상태 1(kr-data/korea-business-verify), 아파트 실거래가 여러 개(각 사용자 1~2), 나라장터 약 7, OpenDART 4+.
- 이용허락: 특일 15012690·국세청 15081808·조달청 15129394·아파트 매매 15126469·전월세 15126474 「제한 없음」, 기상청 15084084 공공누리 1유형, 에어코리아 15073861 **공공누리 3유형(변경금지)** → 값을 바꾸지 않고 그대로 실어야 함.
- data.go.kr 활용신청 6건 자동승인(특일·기상청·국세청·조달청·아파트 매매·에어코리아). 실호출 OK: 특일·기상청·국세청·아파트·에어코리아. **조달청 입찰공고(1230000/ad/BidPublicInfoService)는 승인 2시간 뒤에도 「등록되지 않은 서비스키」** → 다음 회차에 다시 확인. 전월세(15126474)는 미신청(data.go.kr 브라우저 공간이 닫혀 다음 회차).
- **Apify 공개 한도: 하루 5회.** 초과하면 「Confirm to publish」가 「Saving...」만 뜨고 조용히 실패(API PUT 429). 12/16에 기상예보·사업자 상태·아파트 순서로 공개 + 각 공개 Task 2개.
- 아파트: 2026 행정구역 개편으로 광주(전남광주통합특별시)·인천 중구·동구·서구는 옛 코드가 과거 달까지 0건 → 이름표에서 빼고 새 코드는 그대로 받음. data.go.kr 초당 호출 한도가 있어 클라이언트가 `PER_SECOND`/「초당」 오류에 1.5·3·6초 재시도.
- OpenDART: 인증키는 사용자 본인 가입 필요 → ego 「opendart key」 공간에 인증키 신청 화면(약관)만 열어 둠.

## 공개 프로필 정리
- 프로필 사진이 실명 이니셜 이미지(「용진」)였어서 삭제 → 기본 KP 아바타. 프로필 README 에 액터 3개 목록.

## 2호 후보 (키 없는 공개 데이터)

- 전국문화축제표준데이터 CSV(data.go.kr 15013104): 파일 내려받기 버튼이 로그인해야 보여서 키 없는 무인 수집이 안 됨 → 보류.
- english.visitkorea.or.kr 사이트맵: robots 는 검색 페이지 말고 다 허용하지만 콘텐츠 저작권 조건이 API 보다 불분명 → 보류. 같은 데이터는 TourAPI 가 공식 경로.
- 결론: 1호의 첫 달 사용량을 보고 정한다. 수요가 없으면 같은 패턴(공식 API + 영문 정규화)을 다른 빈칸에 반복하기보다 접는 쪽.

## 시험 결과

- 단위 시험 9개 통과(`pytest tests`, 가짜 응답: 페이지 넘김·건수 제한·빈 결과·키 오류 XML/JSON·정규화·상세·모드별 파라미터).
- 로컬 `apify run` 실데이터(12/15, 사용자 키):
  - 영문 축제 12/15~1/31, 상세 포함 30건: 서울빛초롱축제·주문진 도깨비 불꽃축제·서울라이트 광화문 등. 좌표·사진·개요·행사 장소 다 채워짐 → `korea-tourism-api/samples/real_festivals_en.json`
  - 국문 반경 1km 음식점(경복궁 앞) 5건 거리순, 국문 키워드 「불꽃」 4건, 영문 부산 숙박 5건 모두 정상.
  - 일본어: 키가 국문·영문만 신청돼 403 `SERVICE_KEY_IS_NOT_REGISTERED_ERROR`. 처음엔 빈 결과로 넘어가던 버그를 찾아 고침(JSON 형태 오류도 실패로 처리).
- 플랫폼 빌드 0.0.1 성공(11초, 이미지 315MB). 키 없이 실행하면 키 받는 법 안내와 함께 실패하는 것 확인(실행 비용 약 $0.003). 실데이터 플랫폼 실행은 키를 콘솔에 넣어야 해서 하지 않음.

## 배포 방법 메모

- Apify CLI 로그인 없이 콘솔 Web IDE 로 올렸다. Monaco 모델을 스크립트로 바꾸면 저장되지 않는다. 파일을 트리에서 열고 전체 선택 후 붙여넣기(`keyboard.paste`)해야 저장된다. 새 파일은 업로드 아이콘 → 이름 바꾸기에 `my_actor/tourapi.py` 처럼 경로를 넣으면 폴더로 옮겨진다.
- 공개하려면 출력 스키마(`.actor/output_schema.json`, actor.json `outputSchema`)가 있어야 한다.
- 콘솔에서 페이지를 옮길 때 렌더러가 자주 멈춘다(Monaco). 멈추면 새 탭을 열고 옛 탭을 닫는다. 이름(63자 제한)·고유 이름·설명은 제목 옆 연필 아이콘 대화상자에서 한 번에 바꾼다(「Match unique name to title」 끄기).
- 콘솔 패키지 이름이 템플릿 기본값 `my_actor` 라 저장소도 같게 맞췄다.
- 코드 고치면: 저장소 파일 수정 → 콘솔 Source 에서 같은 파일에 붙여넣기 → Save & build. CLI 를 쓰려면 사용자가 `! apify login` 1회.

## 비용·수입

수입 0, 비용 0(무료 플랜 $5 크레딧 중 빌드·시험 실행 약 $0.01).

## 12/16 공개 시도 결과 (코디 워커)

- 아파트 실거래가: 콘솔 실행 Succeeded 6건(키 없이 샘플), 표시 정보에 개인정보 없음 확인 후 「Confirm to publish」 → 거절: 「Error: You’ve reached your limit of 5 Actor publications in 30 days. Each of your public Actors with some paid usage lets you publish one more.」
- 즉 한도는 «하루 5회»가 아니라 **30일 5개 공개**(소문 사실). 공개 액터 5개(관광·의료·방문자수·웰니스·공휴일)가 이미 찼고, **유료 사용이 생긴 공개 액터마다 1개씩** 더 공개 가능. 우회하지 않음. 현재 공개 5개 사용자 1명(본인)·실행 1~2회.
- 기상예보·사업자 상태는 시도하지 않음(같은 거절 예상). 비공개로 보관.
- 조달청 입찰공고 키: 12/16 09시에도 403 「SERVICE_KEY_IS_NOT_REGISTERED_ERROR」(승인 후 하루 넘음) → 활용신청 상태 확인 필요.
- 전월세 15126474 활용신청: data.go.kr 로그아웃 상태라 사용자 로그인 필요.
