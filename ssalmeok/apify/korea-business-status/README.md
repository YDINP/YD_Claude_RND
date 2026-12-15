# Korea Business Registration Number Check (NTS) - Bulk KYB

**Try it in one click:** press **Start** with no key and you get 5 real sample results (well-known Korean companies). Add your free data.go.kr key to check your own list.

Example: *check 5,000 supplier or merchant registration numbers before onboarding and flag closed or suspended businesses* — for KYB, payments and marketplace onboarding, B2B credit and fraud teams.

## What you get

The **official status of a Korean business registration number (사업자등록번호)** from the **National Tax Service (NTS)**:

- **Status:** Active / Suspended / Closed / Not registered (with the closure date).
- **VAT tax type** in English and Korean (general taxpayer, simplified taxpayer, VAT-exempt, non-profit...).
- **Check-digit validation** before any API call, so typos are caught for free.
- **Bulk:** any number of inputs, sent 100 at a time. Dashes and spaces are fine.

## Input

| Field | Meaning |
|---|---|
| `serviceKey` | Optional. Your data.go.kr key. Empty = 5 sample results |
| `businessNumbers` | List of 10-digit numbers, e.g. `["124-81-00998", "2208162517"]` |
| `skipChecksum` | Send numbers to the API even if the check digit looks wrong |

## Output

```json
{
  "input": "124-81-00998",
  "businessNumber": "1248100998",
  "businessNumberFormatted": "124-81-00998",
  "checksumValid": true,
  "registered": true,
  "status": "Active",
  "statusKo": "계속사업자",
  "taxType": "VAT general taxpayer",
  "taxTypeKo": "부가가치세 일반과세자",
  "closedOn": null
}
```

## Get a free data.go.kr key (about 5 minutes, one time)

1. Sign up at <https://www.data.go.kr>.
2. Open <https://www.data.go.kr/data/15081808/openapi.do> and click **활용신청 (Apply for use)**. Approval is automatic.
3. Go to **마이페이지 → 개발계정** and copy the **Decoding** key into `serviceKey`.

## Pricing

**Free during launch.** You only pay Apify platform usage. Pay-per-check pricing may be introduced later with advance notice (planned: $2 per 1,000 numbers).

## License and privacy

National Tax Service via data.go.kr, with no restriction on the scope of use. The API returns only registration status and tax type — no owner names or personal data.

---

## 한국어 안내

**국세청 사업자등록정보 상태조회(공식)**로 사업자등록번호를 대량으로 조회해 계속·휴업·폐업 여부, 과세 유형, 폐업일을 영문/국문으로 받습니다. 호출 전에 검증 숫자(체크섬)로 오타를 먼저 걸러 냅니다. 키를 비우면 샘플 5건. 필요한 키: 「국세청_사업자등록정보 진위확인 및 상태조회 서비스」(15081808).

Keywords: Korea business registration number check, Korean company verification, KYB Korea, NTS business status API, 사업자등록번호 조회, 휴폐업 조회, Korean VAT number validation, supplier verification Korea.
