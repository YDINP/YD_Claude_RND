# Korea Tourism API (KTO TourAPI) Scraper - Festivals & Hotels

**Try it in one click:** press **Start** with no key and you get 5 real sample records (current Korean festivals in English). Add your free data.go.kr key to get live data for all of Korea.

Example: *all festivals in Korea in the next 2 months, in English, with GPS and photos* — for a travel app, an AI trip planner or an events calendar.

Output (one real record, shortened):

```json
{
  "contentId": "1117592",
  "contentTypeId": "85",
  "contentType": "festival",
  "language": "en",
  "title": "Jumunjin Sunrise & Goblin Fireworks Festival (정미년 해맞이 행사 with 주문진 도깨비 불꽃 축제)",
  "address": "515 Gyeongpo-ro, Gangneung-si, Gangwon-do",
  "zipcode": "25460",
  "latitude": 37.8052239456,
  "longitude": 128.9067457491,
  "tel": "+82-33-640-5130"
}
```

Get **festivals, events, attractions, restaurants, hotels and travel courses across South Korea** as clean JSON, straight from the **official Korea Tourism Organization (KTO) TourAPI 4.0**, the same data behind VisitKorea.

- **Official source, not scraping.** No proxies or captchas, and nothing breaks when a website redesigns.
- **9 languages:** Korean (~260,000 records), English (~80,000), Japanese, Chinese (Simplified/Traditional), German, French, Spanish, Russian.
- **Festival calendar by date:** every festival or event running between two dates, with start/end dates, venue, GPS and photo.
- **Nearby search:** places within up to 20 km of any GPS point, with distance.
- **Optional details:** overview text, homepage, opening hours, fees, venue, organizer.
- **English field names**, ISO dates, numeric lat/lng and image license flags (KOGL Type 1/Type 3).

Use cases: travel apps and AI travel agents, K-culture and K-pop tourism sites, event calendars, hotel and tour operators tracking local festivals, tourism research, map and POI datasets for Korea.

## You need a free data.go.kr key (about 5 minutes, one time)

KTO publishes TourAPI through Korea's public data portal. The key is free and approved automatically.

1. Sign up at <https://www.data.go.kr> (top right: 회원가입 / Sign up).
2. Open the service you need and click **활용신청 (Apply for use)**:
   - Korean data: <https://www.data.go.kr/data/15101578/openapi.do>
   - English data: <https://www.data.go.kr/data/15101753/openapi.do>
   - Other languages: search "한국관광공사 관광정보서비스" (Japanese, Chinese, etc.)
3. Purpose: write anything, e.g. "travel app". It is approved automatically.
4. Go to **마이페이지 → 개발계정** and copy the **Decoding (일반 인증키 Decoding)** key.
5. Paste it into the **serviceKey** input. It is stored as a secret.

A new key can take up to 1 hour to start working. The development account allows 1,000 calls per day per service. Apply for an operating account on data.go.kr if you need more.

## Input

| Field | Meaning |
|---|---|
| `serviceKey` | Your data.go.kr key (secret) |
| `mode` | `festivals` (by date), `keyword`, `area` (region/type list), `nearby` (GPS radius), `stays` |
| `language` | `ko`, `en`, `ja`, `zh-CN`, `zh-TW`, `de`, `fr`, `es`, `ru` |
| `eventStartDate` / `eventEndDate` | Festival date range, `YYYY-MM-DD` |
| `keyword` | Search text for `keyword` mode |
| `contentType` | `attraction`, `culture`, `festival`, `leisure`, `accommodation`, `shopping`, `restaurant`, `course` (ko only), `transport` (foreign languages only) |
| `regionCode` / `districtCode` | Legal-dong province / district codes (see table) |
| `latitude`, `longitude`, `radiusMeters` | For `nearby` mode |
| `onlyWithImage` | Only places with a photo |
| `includeDetails` | Add overview, homepage, hours, fees (2 extra API calls per place) |
| `maxItems` | Stop after N results |

Example: all festivals in Korea from Dec 20 to Jan 31, in English, with details:

```json
{
  "serviceKey": "YOUR_DECODING_KEY",
  "mode": "festivals",
  "language": "en",
  "eventStartDate": "2026-12-20",
  "eventEndDate": "2027-01-31",
  "includeDetails": true,
  "maxItems": 500
}
```

Common region codes (`regionCode`): 11 Seoul, 26 Busan, 27 Daegu, 28 Incheon, 29 Gwangju, 30 Daejeon, 31 Ulsan, 36 Sejong, 41 Gyeonggi, 43 Chungbuk, 44 Chungnam, 46 Jeonnam, 47 Gyeongbuk, 48 Gyeongnam, 50 Jeju, 51 Gangwon, 52 Jeonbuk.

## Output

One row per place or event:

```json
{
  "contentId": "123456",
  "contentType": "festival",
  "language": "en",
  "title": "Seoul Lantern Festival",
  "address": "...",
  "latitude": 37.56,
  "longitude": 126.97,
  "tel": "...",
  "imageUrl": "http://tong.visitkorea.or.kr/...",
  "imageLicense": "Type3",
  "eventStartDate": "2026-12-20",
  "eventEndDate": "2027-01-05",
  "modifiedAt": "2026-12-01T12:00:00+09:00",
  "overview": "...",
  "homepage": "...",
  "intro": { "eventplace": "...", "playtime": "...", "usetimefestival": "..." }
}
```

Full field list: `contentId, contentTypeId, contentType, language, title, address, addressDetail, zipcode, latitude, longitude, distanceMeters, tel, imageUrl, thumbnailUrl, imageLicense, regionCode, districtCode, category1-3, eventStartDate, eventEndDate, createdAt, modifiedAt` plus `overview, homepage, telName, intro` when details are on.

## Pricing

**Free during launch.** You only pay Apify platform usage, which is tiny because the Actor makes plain API calls (no browser, no proxy).

Pay-per-result pricing may be introduced later with advance notice (planned: $1.00 per 1,000 places, $3.00 per 1,000 places with details). Set `maxItems` to keep runs small.

## License of the data

The data comes from the Korea Tourism Organization through data.go.kr, with no restriction on the scope of use. Photos are marked with `imageLicense`: **Type1** = KOGL Type 1 (commercial use allowed with attribution), **Type3** = KOGL Type 3 (no modification). Credit "Korea Tourism Organization" when you publish. KTO does not allow photos to be used for defamation or as a company CI/BI.

## FAQ

- **"SERVICE_KEY_IS_NOT_REGISTERED_ERROR"**: the key is new (wait up to 1 hour), you did not apply for that language's service, or you pasted the Encoding key into a tool that encodes it again. Use the Decoding key.
- **Empty result**: check the date range and region code. Korean has about three times more records than English.

---

## 한국어 안내

**한국관광공사 TourAPI 4.0(공식)**에서 전국 **축제·행사, 관광지, 음식점, 숙박, 여행 코스**를 깔끔한 JSON으로 받습니다. 사이트를 긁지 않고 공식 API를 쓰기 때문에 차단이나 구조 변경으로 멈추지 않습니다.

- 9개 언어(국문 약 26만 건, 영문 약 8만 건, 일·중·독·불·서·러)
- 기간별 축제 달력, 좌표 반경 검색(최대 20km), 키워드·지역·분류별 목록, 숙박 목록
- 상세 옵션: 개요, 홈페이지, 이용 시간, 요금, 행사 장소
- 필드 이름은 영문, 날짜는 ISO, 좌표는 숫자, 사진 공공누리 유형(Type1/Type3) 표시

**필요한 것: 공공데이터포털 인증키(무료, 자동 승인).** data.go.kr 가입 → 「한국관광공사_국문 관광정보 서비스_GW」(15101578) 또는 영문(15101753) **활용신청** → 마이페이지 개발계정에서 **일반 인증키(Decoding)** 를 복사해 `serviceKey` 에 넣으세요. 개발계정은 서비스별 하루 1,000건입니다.

**요금:** 출시 기간 무료(Apify 플랫폼 사용료만). 나중에 사전 공지 후 결과 1,000건당 $1, 상세 포함 $3 예정.

키워드: 한국 관광 API, 축제 정보, 지역 축제 일정, 관광지 데이터, TourAPI, 한국관광공사, visitkorea, 공공데이터포털, Korea festivals, Korea travel API, Korean events calendar, Seoul attractions, Busan, Jeju, K-culture tourism, POI dataset Korea.
