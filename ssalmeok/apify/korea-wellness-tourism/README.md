# Korea Spa & Wellness Scraper - K-beauty Spa, Hot Springs

**Try it in one click:** press **Start** with no key and you get 5 real sample records (spas and hot springs with hours and fees). Add your free data.go.kr key for all ~170 places.

Example: *hot springs and jjimjilbang near Seoul with opening hours and fees, in Japanese* — for travel apps, spa tour agencies and K-wellness research.

Output (one real record, shortened):

```json
{
  "contentId": "4219370",
  "language": "en",
  "name": "Changwon Cypress Healing Forest (창원 편백 치유의 숲)",
  "themeCode": "EX050600",
  "theme": "other_wellness",
  "themeName": "Other wellness",
  "address": "47 Jangboksan-gil, Jinhae-gu, Changwon-si, Gyeongsangnam-do",
  "zipcode": "51578",
  "latitude": 35.172148163,
  "longitude": 128.6587194642
}
```

Get South Korea's **official list of wellness-tourism places**: hot springs, spas, **jjimjilbang** bathhouses, **Korean traditional medicine** experiences, temple-style healing and meditation, beauty spas and **forest-therapy** spots. The data comes straight from the **Korea Tourism Organization (KTO) Wellness Tourism API**, in **9 languages**.

- **Official source, not scraping.** No proxies or captchas, and nothing breaks when a website redesigns.
- **7 themes** you can filter on: hot spring / sauna / spa, jjimjilbang, Korean medicine, healing / meditation, beauty spa, nature healing, other.
- **Search three ways:** by region and theme, keyword (e.g. "hot spring", "temple"), or everything within 20 km of a hotel.
- **Practical details** with `includeDetails`: overview, homepage, **opening hours, closed days, parking, admission and facility fees, restrooms, reservation info**, plus every photo with its license (`includeImages`).
- **9 languages:** English, Korean, Japanese, Chinese (Simplified and Traditional), German, French, Spanish, Russian. About 170 places in English and Korean.

Use cases: travel apps and AI trip planners, wellness and spa travel agencies, hotel concierge content, K-wellness market research, maps and POI datasets.

## You need a free data.go.kr key (about 5 minutes, one time)

1. Sign up at <https://www.data.go.kr>.
2. Open <https://www.data.go.kr/data/15144030/openapi.do> and click **활용신청 (Apply for use)**. Approval is automatic.
3. Go to **마이페이지 → 개발계정** and copy the **Decoding** key.
4. Paste it into the **serviceKey** input (stored as a secret).

## Input

| Field | Meaning |
|---|---|
| `serviceKey` | Your data.go.kr key (secret) |
| `mode` | `area` (region / theme list), `keyword`, `nearby` |
| `language` | `en`, `ko`, `ja`, `zh-CN`, `zh-TW`, `de`, `fr`, `es`, `ru` |
| `theme` | `hot_spring_spa`, `jjimjilbang`, `korean_medicine`, `healing_meditation`, `beauty_spa`, `nature_healing`, `other_wellness` |
| `keyword` | Search text for `keyword` mode |
| `regionCode` / `districtCode` | e.g. 11 Seoul, 26 Busan, 50 Jeju, 51 Gangwon |
| `latitude`, `longitude`, `radiusMeters` | For `nearby` mode (max 20 km) |
| `includeDetails` / `includeImages` | Hours, fees and facts / all photos |
| `maxItems` | Stop after N results |

Example: hot springs and spas in English with hours and fees:

```json
{
  "serviceKey": "YOUR_DECODING_KEY",
  "mode": "area",
  "language": "en",
  "theme": "hot_spring_spa",
  "includeDetails": true
}
```

## Output

```json
{
  "contentId": "4243747",
  "language": "en",
  "name": "Andong Hakgasan Hot Spring (안동학가산온천)",
  "theme": "hot_spring_spa",
  "themeName": "Hot spring / sauna / spa",
  "address": "14 Hakgasanoncheon-gil, Seohu-myeon, Andong-si, Gyeongsangbuk-do",
  "latitude": 36.589,
  "longitude": 128.648,
  "imageUrl": "https://tong.visitkorea.or.kr/...",
  "imageLicense": "Type1",
  "overview": "...",
  "homepage": "http://...",
  "visitInfo": { "openingHours": "06:00-20:00", "closedDays": "1st and 3rd Monday ...", "parking": "Available", "infoPhone": "+82-54-850-4690" },
  "facts": [ { "name": "Facility fees", "text": "[Adults] General 6,500 won ..." } ],
  "images": [ { "url": "https://...", "license": "Type1" } ]
}
```

## Pricing

**Free during launch.** You only pay Apify platform usage, which is tiny because the Actor makes plain API calls. Pay-per-result pricing may be introduced later with advance notice (planned: $2 per 1,000 places, $5 per 1,000 with details).

## License of the data

Korea Tourism Organization via data.go.kr, with no restriction on the scope of use. Photos are marked with `imageLicense` (Type1 = KOGL type 1, commercial use with attribution; Type3 = no modification). Credit "Korea Tourism Organization".

---

## 한국어 안내

**한국관광공사 웰니스관광정보 API(공식)**에서 온천·스파, 찜질방, 한방 체험, 힐링·명상, 뷰티 스파, 자연 치유(숲 치유) 장소를 **9개 언어**로 받습니다. 테마·지역·키워드·좌표 반경 검색을 지원하고, 상세 옵션에서 이용 시간·휴무일·주차·입장료·시설 이용료·화장실·예약 안내와 사진(공공누리 유형 표시)까지 영문 필드로 정리합니다.

**필요한 것:** 공공데이터포털 인증키 — 「한국관광공사_웰니스관광정보」(15144030) 활용신청 후 Decoding 키.

**요금:** 출시 기간 무료. 나중에 사전 공지 후 1,000건당 $2, 상세 포함 $5 예정.

Keywords: Korea wellness tourism, Korean spa, jjimjilbang list, hot springs Korea, Korean medicine experience, temple stay healing, forest therapy Korea, K-wellness, 웰니스 관광, 온천, 찜질방, 한방 체험, 숲 치유.
