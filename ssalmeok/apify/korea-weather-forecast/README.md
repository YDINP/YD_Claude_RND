# Korea Weather Forecast API - KMA Hourly Forecast by City

**Try it in one click:** press **Start** with no key and you get 5 real sample rows (hourly forecast for Seoul). Add your free data.go.kr key for live forecasts for any city or GPS point in South Korea.

Example: *hourly forecast for the next 3 days at our hotels in Seoul, Busan and Jeju* — for travel apps, event and construction planning, delivery and agriculture.

## What you get

The **official forecast of the Korea Meteorological Administration (KMA)** — the same data Korean weather apps use — as clean English rows, one row per location and hour.

- **3 products:** short-term forecast (hourly, about 3 days ahead), ultra-short forecast (next 6 hours), and current observations.
- **Any location:** 20 built-in cities (Seoul, Busan, Jeju, Incheon, Gangneung...) or any latitude/longitude — the Actor converts GPS to KMA's 5 km grid for you.
- **Picks the latest issue automatically** (KMA publishes 8 times a day).
- **English fields:** temperature, min/max, sky (Clear / Mostly cloudy / Cloudy), precipitation type (Rain / Snow / Shower...), probability, amount in mm, snow in cm, humidity, wind speed and direction, wave height.

## Input

| Field | Meaning |
|---|---|
| `serviceKey` | Optional. Your data.go.kr key. Empty = 5 sample rows |
| `mode` | `forecast` (3 days hourly), `ultra_short` (6 hours), `now` (observations) |
| `cities` | e.g. `["Seoul", "Busan", "Jeju"]` |
| `points` | e.g. `[{"name": "Venue", "latitude": 37.51, "longitude": 127.10}]` |

## Output

```json
{
  "location": "Seoul",
  "latitude": 37.5665,
  "longitude": 126.978,
  "gridX": 60,
  "gridY": 127,
  "time": "2026-12-15T15:00:00+09:00",
  "issuedAt": "2026-12-15T11:00:00+09:00",
  "temperatureC": 3,
  "sky": "Clear",
  "precipitationType": "None",
  "precipitationProbabilityPct": 0,
  "precipitationMm": 0,
  "snowCm": 0,
  "humidityPct": 45,
  "windSpeedMs": 2.3,
  "windDirectionDeg": 290
}
```

## Get a free data.go.kr key (about 5 minutes, one time)

1. Sign up at <https://www.data.go.kr>.
2. Open <https://www.data.go.kr/data/15084084/openapi.do> and click **활용신청 (Apply for use)**. Approval is automatic.
3. Go to **마이페이지 → 개발계정** and copy the **Decoding** key into `serviceKey`.

## Pricing

**Free during launch.** You only pay Apify platform usage. Pay-per-row pricing may be introduced later with advance notice (planned: $0.50 per 1,000 rows).

## License of the data

Korea Meteorological Administration via data.go.kr, KOGL Type 1 (commercial use allowed with attribution). Credit "Korea Meteorological Administration".

---

## 한국어 안내

**기상청 단기예보 조회서비스(공식)**로 도시 20곳 또는 임의 좌표의 단기예보(약 3일, 1시간 단위)·초단기예보(6시간)·초단기실황을 받습니다. 위경도를 기상청 격자로 자동 변환하고, 최신 발표 시각을 자동으로 골라, 기온·하늘·강수 형태·강수확률·강수량·적설·습도·풍속·풍향을 영문 필드로 정리합니다. 키를 비우면 샘플 5건. 필요한 키: 「기상청_단기예보 조회서비스」(15084084).

Keywords: Korea weather API, KMA forecast, Seoul weather forecast, Busan weather, Jeju weather, South Korea hourly forecast, Korea rain forecast, weather data Korea, 기상청 단기예보, 날씨 API.
