# Korea Tourist Statistics - Visitors by Region (KTO Data)

**Try it in one click:** press **Start** with no key and you get 5 real sample rows (foreign visitors by province). Add your free data.go.kr key for every day, region and visitor type.

Example: *monthly foreign visitors to Seoul, Busan and Jeju for 2026* — for tourism market research, hotel site selection and destination dashboards.

Output (one real record, shortened):

```json
{
  "date": "2026-11-14",
  "level": "province",
  "regionCode": "11",
  "regionName": "서울특별시",
  "regionNameEn": "Seoul",
  "visitorTypeCode": "3",
  "visitorType": "foreign_visitor",
  "visitorTypeName": "외국인(c)",
  "dayOfWeekCode": "6",
  "dayOfWeekName": "토요일"
}
```

**How many people visited each Korean province and city on each day, and how many were foreigners?** This Actor pulls the **Korea Tourism Organization's big-data visitor counts** (built from mobile-carrier data) and returns clean rows with **English region names**, ready for spreadsheets, BI tools and models.

- **Official source**: KTO Tourism Data Lab via data.go.kr. No scraping.
- **Two levels**: 16 provinces / metropolitan cities (2026 map), or ~250 cities, counties and districts.
- **Three visitor types per day**: local residents, domestic visitors from other regions, and **foreign visitors**.
- **Monthly totals** with one switch: sum per month, region and visitor type, with daily average.
- **Filters**: only the regions you care about (Korean or English names), only certain visitor types.

Use cases: tourism and hospitality market research, destination marketing, hotel and retail site selection, inbound-travel demand tracking, academic research, dashboards for regional governments and investors.

## You need a free data.go.kr key (about 5 minutes, one time)

1. Sign up at <https://www.data.go.kr>.
2. Open <https://www.data.go.kr/data/15101972/openapi.do> and click **활용신청 (Apply for use)**. Approval is automatic.
3. Go to **마이페이지 → 개발계정** and copy the **Decoding** key.
4. Paste it into the **serviceKey** input (stored as a secret).

## Input

| Field | Meaning |
|---|---|
| `serviceKey` | Your data.go.kr key (secret) |
| `level` | `province` or `district` |
| `startDate`, `endDate` | `YYYY-MM-DD`. Default: the most recent available week (data is published with a delay) |
| `regions` | Optional list, e.g. `["Jeju", "Seoul", "강릉시"]` |
| `visitorTypes` | Optional: `local_resident`, `domestic_visitor`, `foreign_visitor` |
| `monthlySummary` | Monthly totals instead of daily rows |
| `maxItems` | Stop after N rows |

Example: monthly foreign visitors to Jeju and Busan for 2026 (province names follow the 2026 map, e.g. the merged `Jeonnam-Gwangju`):

```json
{
  "serviceKey": "YOUR_DECODING_KEY",
  "level": "province",
  "startDate": "2026-01-01",
  "endDate": "2026-11-30",
  "regions": ["Jeju", "Busan"],
  "visitorTypes": ["foreign_visitor"],
  "monthlySummary": true
}
```

## Output

Daily row:

```json
{
  "date": "2026-12-01",
  "level": "province",
  "regionCode": "50",
  "regionName": "제주특별자치도",
  "regionNameEn": "Jeju",
  "visitorType": "foreign_visitor",
  "visitorTypeName": "외국인(c)",
  "dayOfWeekName": "월요일",
  "visitors": 12345.0
}
```

Monthly row: `month, level, regionCode, regionName, regionNameEn, districtCode, districtName, visitorType, visitors, days, dailyAverage`.

Visitor counts are statistical estimates from mobile-carrier data published by KTO, so they can be fractional. KTO publishes them with a delay of about one month; when you leave the dates empty, the Actor finds the latest available day for you.

## Pricing

**Free during launch.** You only pay Apify platform usage. Pay-per-row pricing may be introduced later with advance notice (planned: $0.50 per 1,000 rows).

## License of the data

Korea Tourism Organization via data.go.kr, with no restriction on the scope of use. Credit "Korea Tourism Organization, Tourism Data Lab".

---

## 한국어 안내

**한국관광공사 빅데이터 지역별 방문자수(공식)**를 광역(16개, 2026년 전남광주 통합 반영) 또는 기초 지자체(약 250개) 단위로, 날짜별·방문자 유형별(현지인·외지인·외국인)로 받습니다. 지역 이름 영문 표기, 지역·유형 필터, 월별 합계·일평균 옵션을 지원합니다.

**필요한 것:** 공공데이터포털 인증키 — 「한국관광공사_빅데이터_지역별 방문자수」(15101972) 활용신청 후 Decoding 키. 원천 데이터는 약 한 달 늦게 올라오며, 날짜를 비우면 가장 최근 날짜를 찾아 씁니다.

**요금:** 출시 기간 무료. 나중에 사전 공지 후 1,000행당 $0.5 예정.

Keywords: Korea tourism statistics, South Korea visitor data, foreign visitors by region Korea, Jeju tourist numbers, Seoul visitors daily, tourism big data Korea, KTO data lab, 관광 빅데이터, 지역별 방문자수, 외국인 관광객 통계.
