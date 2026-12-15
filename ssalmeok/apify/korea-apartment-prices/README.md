# Korea Apartment Prices API - Seoul Real Estate Transactions

**Try it in one click:** press **Start** with no key and you get 5 real sample deals (Gangnam, Songpa, Bundang, November 2026). Add your free data.go.kr key to get every reported apartment sale for any district and month since 2006.

Example: *every apartment sold in Seoul Gangnam-gu and Songpa-gu in October-November 2026, 59 m² and larger* — 581 deals with price, price per pyeong, floor and build year in one run.

Data comes straight from the **Ministry of Land, Infrastructure and Transport (MOLIT) real transaction price registry** (국토교통부 아파트 매매 실거래가), the official source behind every Korean real estate app. Every sale must be reported within 30 days by law, so the current month fills in over the following weeks.

## What you get

- **Every reported apartment sale**: deal date, district, neighborhood (dong), complex name, building number, lot number
- **Price in KRW** and in **man-won** (10,000 KRW, how Koreans quote prices), plus **price per m²** and **price per pyeong** (3.3 m²)
- **Exclusive-use area** in m² and pyeong, **floor**, **build year**
- Brokered vs direct deal, buyer and seller type (individual, company, public institution)
- **Cancelled deals** flagged with the cancellation date (excluded by default), registration date, land-lease apartments
- English district names (`Seoul Gangnam-gu`) next to the Korean originals

## Input

| Field | Example | Notes |
|---|---|---|
| `serviceKey` | — | Your free data.go.kr key. Empty = 5 sample rows. |
| `districts` | `["Seoul Gangnam-gu", "Songpa", "분당구", "11680"]` | Names (English or Korean) or 5-digit LAWD codes. |
| `startMonth` / `endMonth` | `2026-10` / `2026-11` | Deal months, up to 60 per run. Default: the last 3 months. |
| `apartmentNameContains` | `래미안` | Korean complex name filter. |
| `minAreaM2` / `maxAreaM2` | `59` / `85` | Exclusive-use area. |
| `minPriceManWon` / `maxPriceManWon` | `100000` | In 10,000 KRW. 100000 = 1 billion KRW. |
| `includeCancelled` | `false` | Include deals that were later cancelled. |
| `maxItems` | `10000` | Stop after N deals. |

## Output

```json
{
  "dealDate": "2026-11-02",
  "dealYearMonth": "2026-11",
  "districtCode": "11680",
  "districtName": "Seoul Gangnam-gu",
  "districtNameKo": "서울 강남구",
  "neighborhoodKo": "도곡동",
  "apartmentNameKo": "도곡렉슬",
  "buildingNo": null,
  "lotNumber": "527",
  "areaM2": 84.9231,
  "areaPyeong": 25.7,
  "floor": 15,
  "builtYear": 2006,
  "priceKrw": 3550000000,
  "priceManWon": 355000,
  "pricePerM2Krw": 41802525,
  "pricePerPyeongManWon": 13819,
  "dealMethod": "Brokered",
  "buyerType": "Individual",
  "sellerType": "Individual",
  "agentLocationKo": "서울 강남구",
  "registeredOn": null,
  "cancelled": false,
  "cancelledOn": null,
  "landLeasehold": false,
  "currency": "KRW"
}
```

Use the **Deals** table view for a quick look, or export JSON / CSV / Excel.

## Districts you can type by name

- **Seoul**: Jongno-gu `11110`, Jung-gu `11140`, Yongsan-gu `11170`, Seongdong-gu `11200`, Gwangjin-gu `11215`, Dongdaemun-gu `11230`, Jungnang-gu `11260`, Seongbuk-gu `11290`, Gangbuk-gu `11305`, Dobong-gu `11320`, Nowon-gu `11350`, Eunpyeong-gu `11380`, Seodaemun-gu `11410`, Mapo-gu `11440`, Yangcheon-gu `11470`, Gangseo-gu `11500`, Guro-gu `11530`, Geumcheon-gu `11545`, Yeongdeungpo-gu `11560`, Dongjak-gu `11590`, Gwanak-gu `11620`, Seocho-gu `11650`, Gangnam-gu `11680`, Songpa-gu `11710`, Gangdong-gu `11740`
- **Busan**: Jung-gu `26110`, Seo-gu `26140`, Dong-gu `26170`, Yeongdo-gu `26200`, Busanjin-gu `26230`, Dongnae-gu `26260`, Nam-gu `26290`, Buk-gu `26320`, Haeundae-gu `26350`, Saha-gu `26380`, Geumjeong-gu `26410`, Gangseo-gu `26440`, Yeonje-gu `26470`, Suyeong-gu `26500`, Sasang-gu `26530`, Gijang-gun `26710`
- **Daegu**: Jung-gu `27110`, Dong-gu `27140`, Seo-gu `27170`, Nam-gu `27200`, Buk-gu `27230`, Suseong-gu `27260`, Dalseo-gu `27290`, Dalseong-gun `27710`
- **Incheon**: Michuhol-gu `28177`, Yeonsu-gu `28185`, Namdong-gu `28200`, Bupyeong-gu `28237`, Gyeyang-gu `28245`
- **Daejeon**: Dong-gu `30110`, Jung-gu `30140`, Seo-gu `30170`, Yuseong-gu `30200`, Daedeok-gu `30230`
- **Ulsan**: Jung-gu `31110`, Nam-gu `31140`, Dong-gu `31170`, Buk-gu `31200`, Ulju-gun `31710`
- **Sejong-si**: Sejong-si `36110`
- **Suwon**: Jangan-gu `41111`, Gwonseon-gu `41113`, Paldal-gu `41115`, Yeongtong-gu `41117`
- **Seongnam**: Sujeong-gu `41131`, Jungwon-gu `41133`, Bundang-gu `41135`
- **Uijeongbu-si**: Uijeongbu-si `41150`
- **Anyang**: Manan-gu `41171`, Dongan-gu `41173`
- **Bucheon**: Wonmi-gu `41192`, Sosa-gu `41194`, Ojeong-gu `41196`
- **Gwangmyeong-si**: Gwangmyeong-si `41210`
- **Pyeongtaek-si**: Pyeongtaek-si `41220`
- **Ansan**: Sangnok-gu `41271`, Danwon-gu `41273`
- **Goyang**: Deogyang-gu `41281`, Ilsandong-gu `41285`, Ilsanseo-gu `41287`
- **Gwacheon-si**: Gwacheon-si `41290`
- **Guri-si**: Guri-si `41310`
- **Namyangju-si**: Namyangju-si `41360`
- **Siheung-si**: Siheung-si `41390`
- **Gunpo-si**: Gunpo-si `41410`
- **Uiwang-si**: Uiwang-si `41430`
- **Hanam-si**: Hanam-si `41450`
- **Yongin**: Cheoin-gu `41461`, Giheung-gu `41463`, Suji-gu `41465`
- **Paju-si**: Paju-si `41480`
- **Icheon-si**: Icheon-si `41500`
- **Gimpo-si**: Gimpo-si `41570`
- **Hwaseong**: Manse-gu `41591`, Hyohaeng-gu `41593`, Byeongjeom-gu `41595`, Dongtan-gu `41597`
- **Gwangju-Gyeonggi**: Gwangju-si `41610`
- **Cheongju**: Sangdang-gu `43111`, Seowon-gu `43112`, Heungdeok-gu `43113`, Cheongwon-gu `43114`
- **Cheonan**: Dongnam-gu `44131`, Seobuk-gu `44133`
- **Pohang**: Nam-gu `47111`, Buk-gu `47113`
- **Changwon**: Uichang-gu `48121`, Seongsan-gu `48123`, Masanhappo-gu `48125`, Masanhoewon-gu `48127`, Jinhae-gu `48129`
- **Jeju-si**: Jeju-si `50110`
- **Jeju**: Seogwipo-si `50130`

Any other district works with its 5-digit LAWD code (the first 5 digits of the legal-dong code, see <https://www.code.go.kr>). Areas reorganized in 2026 (Incheon Jung-gu, Dong-gu and Seo-gu, Gwangju) have new codes, so pass those as codes.

## Get a free data.go.kr key (about 5 minutes, one time)

1. Sign up at <https://www.data.go.kr>.
2. Open <https://www.data.go.kr/data/15126469/openapi.do> and click **활용신청 (Apply for use)**. Approval is automatic.
3. Go to **마이페이지 → 개발계정** and copy the **Decoding** key into `serviceKey`.

The free development key has a daily call quota (shown on your data.go.kr page). One call returns one district-month (up to 1,000 deals), so a full year of all 25 Seoul districts is about 300 calls.

## Pricing

**Free during launch.** You only pay Apify platform usage. Pay-per-result pricing may be introduced later with advance notice (planned: $0.50 per 1,000 deals).

## License of the data

Ministry of Land, Infrastructure and Transport via data.go.kr, with no restriction on the scope of use.

---

## 한국어 안내

**국토교통부 아파트 매매 실거래가(공식)**를 구·월 단위로 받습니다. 거래금액(원·만원), ㎡당·평당 가격, 전용면적(㎡·평), 층, 건축년도, 중개/직거래, 매수·매도자 구분, 해제 여부(기본 제외)를 정리해 줍니다. 구 이름(영문·한글)이나 법정동코드 앞 5자리로 지정하세요. 키를 비우면 샘플 5건이 나옵니다. 필요한 키: 「국토교통부_아파트 매매 실거래가 자료」(15126469) 활용신청 후 Decoding 키.

Keywords: Korea apartment prices, Seoul real estate data, Korean housing prices API, MOLIT real transaction price, Gangnam apartment price, Korea property data, price per pyeong, 아파트 실거래가 API, 국토교통부 실거래가, 부동산 데이터.
