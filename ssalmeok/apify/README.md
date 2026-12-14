# Apify 액터 판매 (쌀먹 2-1)

근거 문서: `../research/18-new-directions.md` 2-1·81행. 12/15 사용자 Apify 가입, 착수 승인.

## 현황 (2026-12-15)

| 액터 | 콘솔 | 상태 | 가격 초안 |
|---|---|---|---|
| `korea-tourism-api` 한국관광공사 TourAPI (축제·관광지·음식점·숙박, 9개 언어) | `sizeable_valleyfloor/korea-tourism-api` (ID Za85MXe3HmSbM3FOn) | 빌드 성공(0.0.1), 비공개. **공개·유료화 대기: 사용자 행동 2가지** | 결과 1,000건당 $1, 상세 포함 1,000건당 $3 (pay-per-event `place` / `place-with-details`) |

공개 후 스토어 주소(예정): https://apify.com/sizeable_valleyfloor/korea-tourism-api (공개 프로필 이름을 바꾸면 앞부분이 바뀜)

### 사용자가 해야 할 것
1. Apify 콘솔 → Publishing → **Set up public profile** (스토어에 노출되는 공개 이름. 실명 대신 브랜드명 권장)
2. Apify 콘솔 → Publishing → Monetization → **Set up monetization** (청구지·지급 수단 입력. 본인 정보라 에이전트가 하지 않음. 지급은 PayPal 최소 $20, 은행 최소 $100, 매월 11일 정산)

둘이 끝나면 에이전트가 가격(`korea-tourism-api/.actor/pay_per_event.json` 값)을 넣고 Publish 한다.

## 대상 고르기: 왜 TourAPI 인가

Apify 스토어 공개 API(`api.apify.com/v2/store?search=`)로 한국 관련 액터 약 200개를 받아 최근 30일 사용자 수를 봤다(12/15).

- **수요는 상거래·지도에 몰려 있다.** 쿠팡 검색 87명, 올리브영 55명, 네이버 플레이스 리뷰 42명, 네이버 키워드 40명, 무신사 14명. 하지만 이 사이트들은 약관상 자동 수집 금지라 우리는 제외.
- **공공데이터는 이미 공급 과잉이다.** DART 공시 액터 11개 이상, 나라장터 입찰 6개, 국토부 실거래가 6개, 식약처 8개, 기업마당 지원사업 5개, KOSIS 2개. 대부분 최근 30일 사용자 1~2명(사실상 만든 사람 본인). 여기에 하나 더 얹어도 팔릴 근거가 없다.
- **관광·축제는 비어 있다.** "korea tourism / visitkorea / korea festival / korea travel" 검색에 한국관광공사 데이터 액터는 `helicto/korea-festival-changes`(축제 변경분만, 사용자 1명) 하나뿐. 반면 여행 수요 자체는 크다(Tripadvisor 499명, Google Travel Hotel 452명).
- **허용 범위가 분명하다.** data.go.kr 표기 「이용허락범위 제한 없음」, 사진은 공공누리 1·3유형(출력에 `imageLicense` 로 표시). 공식 API 라 robots·약관 위반 소지가 없고, 사이트 개편으로 깨지지 않는다.

약점: 구매자가 data.go.kr 키를 직접 받아야 한다(BYO 키). 해외 구매자에게는 이게 진입 장벽이다. README 에 영문 발급 절차를 넣었다. «키 없이 바로 쓰기»(우리 키 공유)는 개발계정 일 1,000건 한도와 재배포 조건을 확인한 뒤 2차로 검토(코디 결정 12/15).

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
- 콘솔 패키지 이름이 템플릿 기본값 `my_actor` 라 저장소도 같게 맞췄다.
- 코드 고치면: 저장소 파일 수정 → 콘솔 Source 에서 같은 파일에 붙여넣기 → Save & build. CLI 를 쓰려면 사용자가 `! apify login` 1회.

## 비용·수입

수입 0, 비용 0(무료 플랜 $5 크레딧 중 빌드·시험 실행 약 $0.01).
