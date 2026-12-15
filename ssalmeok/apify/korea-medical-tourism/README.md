# Korean Medical Tourism Hospitals & Clinics Scraper

**Try it in one click:** press **Start** with no key and you get 5 real sample records (Seoul clinics with specialties and languages). Add your free data.go.kr key to get all ~270 facilities.

Example: *every clinic in Gangnam that has English-speaking staff and an international coordinator* — for medical-tourism agencies, insurers and B2B lead lists.

Output (one real record, shortened):

```json
{
  "contentId": "3562726",
  "language": "en",
  "name": "CM Hospital (CM병원)",
  "address": "CM Chungmu Hospital, 13 Yeongdeungpo-ro 36-gil, Yeongdeungpo-gu, Seoul",
  "zipcode": "07301",
  "latitude": 37.5188612288,
  "longitude": 126.903934718,
  "regionCode": "11",
  "districtCode": "560",
  "createdAt": "2025-11-06T14:45:27+09:00"
}
```

Get the **official list of hospitals, clinics and medical-tourism facilities in South Korea that welcome foreign patients**, straight from the **Korea Tourism Organization (KTO) Medical Tourism API**, in **English, Japanese, Chinese or Russian**.

- **Official source, not scraping.** No proxies or captchas, and nothing breaks when a website redesigns.
- **Built for foreign-patient work:** names, addresses and descriptions are already in the patient's language.
- **Search three ways:** all facilities in a region, keyword search (e.g. "dermatology", "Gangnam"), or everything within a radius of a hotel or address.
- **About 270 facilities** per language (hospitals, clinics, plastic surgery, dermatology, dental, Korean medicine, health check-up centers).
- **Medical details for each facility** (with `includeDetails`): main specialties, special treatments, languages spoken by staff, international coordinator on site, online booking, foreign-patient facilities, consultation contact (LINE, WeChat, KakaoTalk...), website and history.
- **Clean JSON:** GPS coordinates, photo, update date and image license.

Use cases: medical-tourism agencies and facilitators, hotel concierge and travel apps, insurance and assistance companies building provider lists, market research on Korea's medical-tourism supply, lead lists for B2B services to clinics.

## You need a free data.go.kr key (about 5 minutes, one time)

1. Sign up at <https://www.data.go.kr>.
2. Open <https://www.data.go.kr/data/15143913/openapi.do> and click **활용신청 (Apply for use)**. Approval is automatic.
3. Go to **마이페이지 → 개발계정** and copy the **Decoding** key.
4. Paste it into the **serviceKey** input (stored as a secret).

A new key can take up to 1 hour to start working. The development account allows 1,000 calls per day.

## Input

| Field | Meaning |
|---|---|
| `serviceKey` | Your data.go.kr key (secret) |
| `mode` | `area` (list, optional region filter), `keyword`, `nearby` |
| `language` | `en`, `ja`, `zh-CN`, `ru` |
| `keyword` | Search text for `keyword` mode |
| `regionCode` / `districtCode` | Province / district codes, e.g. 11 Seoul + 680 Gangnam-gu, 26 Busan, 50 Jeju |
| `latitude`, `longitude`, `radiusMeters` | For `nearby` mode (max 20 km) |
| `onlyWithImage` | Only facilities with a photo |
| `includeDetails` | Add overview, homepage and medical details |
| `maxItems` | Stop after N results |

Example: all medical-tourism facilities in Gangnam, in English, with details:

```json
{
  "serviceKey": "YOUR_DECODING_KEY",
  "mode": "area",
  "language": "en",
  "regionCode": "11",
  "districtCode": "680",
  "includeDetails": true
}
```

## Output

```json
{
  "contentId": "3364075",
  "language": "en",
  "name": "...",
  "address": "...",
  "latitude": 37.50,
  "longitude": 127.03,
  "tel": "...",
  "imageUrl": "...",
  "imageLicense": "Type3",
  "modifiedAt": "2026-03-11T10:00:00+09:00",
  "attributes": { "...": "other fields the API returns for this facility" },
  "overview": "...",
  "homepage": "...",
  "medical": {
    "facilityCategory": "Medical Institution",
    "institutionType": "Clinic",
    "mainSpecialties": ["Dermatology"],
    "specialTreatments": "Antiaging treatments, acne scars, pigmentation ...",
    "languagesSupported": ["English", "Japanese", "Chinese"],
    "internationalCoordinator": true,
    "onlineBooking": true,
    "consultationContact": "https://line.me/...",
    "website": "https://..."
  }
}
```

## Pricing

**Free during launch.** You only pay Apify platform usage, which is tiny because the Actor makes plain API calls. Pay-per-result pricing may be introduced later with advance notice (planned: $2 per 1,000 facilities, $5 per 1,000 with details).

## License of the data

Korea Tourism Organization via data.go.kr, with no restriction on the scope of use. Photos are marked with `imageLicense` (Type1 = KOGL type 1, commercial use with attribution; Type3 = no modification). Credit "Korea Tourism Organization". This is a directory of facilities, not medical advice.

---

## 한국어 안내

**한국관광공사 의료관광정보 API(공식)**에서 외국인 환자를 받는 병원·의원·의료관광 시설 목록을 **영어·일본어·중국어·러시아어**로 받습니다(언어별 약 270곳). 상세 옵션에서 진료과목·특화 시술·상담 가능 언어·국제 코디네이터 상주·온라인 예약·상담 채널까지 영문 필드로 정리합니다. 지역별 목록, 키워드 검색, 좌표 반경 검색을 지원하고 좌표·전화·사진·상세(개요·홈페이지·의료 정보)를 JSON으로 줍니다.

**필요한 것:** 공공데이터포털 인증키(무료, 자동 승인) — data.go.kr 에서 「한국관광공사_의료관광정보」(15143913) 활용신청 후 Decoding 키를 `serviceKey` 에 넣으세요.

**요금:** 출시 기간 무료(Apify 플랫폼 사용료만). 나중에 사전 공지 후 1,000건당 $2, 상세 포함 $5 예정.

Keywords: Korea medical tourism, Korean hospitals for foreigners, plastic surgery Korea clinics, dermatology Seoul, Gangnam clinics list, medical tourism facilitator data, 의료관광, 외국인 환자 유치 병원, 한국관광공사 API.
