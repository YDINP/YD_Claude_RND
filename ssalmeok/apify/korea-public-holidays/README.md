# Korean Public Holidays API - South Korea Holiday Calendar

**Try it in one click:** press **Start** with no key and you get 5 real sample records (upcoming Korean public holidays). Add your free data.go.kr key to get every holiday for any year.

Example: *all days off in South Korea for 2026 and 2027, including substitute holidays and election days* — for HR and payroll systems, delivery and logistics planning, booking engines and calendar apps.

## What you get

The **official holiday calendar of South Korea**, published by the **Korea Astronomy and Space Science Institute (KASI)** — the agency that decides lunar-calendar dates such as Seollal and Chuseok.

- **Public holidays (days off)** including **substitute holidays (대체공휴일)**, **temporary holidays** and **election days** — the dates generic holiday libraries usually get wrong or add late.
- **National days, anniversaries, the 24 solar terms** and traditional seasonal days (Hansik, Dano, Boknal) when you need them.
- **English names**, ISO date, weekday, `isHoliday`, `isWeekend`, `isSubstitute`, `countryCode: "KR"`.
- **Any year** from 2000 to the latest year KASI has published.

## Input

| Field | Meaning |
|---|---|
| `serviceKey` | Optional. Your data.go.kr key. Empty = 5 sample records |
| `years` | e.g. `[2026, 2027]`. Default: this year and next |
| `kinds` | `public_holidays` (default), `national_days`, `anniversaries`, `solar_terms`, `sundry_days` |
| `onlyDaysOff` | Keep only dates that are days off |

## Output

```json
{
  "date": "2027-02-09",
  "year": 2027,
  "month": 2,
  "weekday": "Tuesday",
  "nameKo": "대체공휴일(설날)",
  "nameEn": "Substitute holiday",
  "kind": "public_holidays",
  "isHoliday": true,
  "isWeekend": false,
  "isSubstitute": true,
  "countryCode": "KR"
}
```

## Get a free data.go.kr key (about 5 minutes, one time)

1. Sign up at <https://www.data.go.kr>.
2. Open <https://www.data.go.kr/data/15012690/openapi.do> and click **활용신청 (Apply for use)**. Approval is automatic.
3. Go to **마이페이지 → 개발계정** and copy the **Decoding** key into `serviceKey`.

## Pricing

**Free during launch.** You only pay Apify platform usage. Pay-per-result pricing may be introduced later with advance notice (planned: $1 per 1,000 days).

## License of the data

Korea Astronomy and Space Science Institute via data.go.kr, with no restriction on the scope of use.

---

## 한국어 안내

**한국천문연구원 특일 정보(공식)**로 공휴일(대체·임시공휴일, 선거일 포함), 국경일, 기념일, 24절기, 잡절을 연도별로 받습니다. 영문 이름·요일·휴일 여부·대체공휴일 여부를 붙여 줍니다. 키를 비우면 샘플 5건이 나옵니다. 필요한 키: 「한국천문연구원_특일 정보」(15012690) 활용신청 후 Decoding 키.

Keywords: Korean public holidays, South Korea holidays 2026 2027, Korea holiday API, substitute holiday Korea, Seollal Chuseok dates, Korea business days, KR holidays calendar, 공휴일 API, 대체공휴일, 특일정보.
