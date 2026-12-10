# 해외 리워드 플랫폼 운영 — 2회차 (12/9)

9301 크롬(contest 프로필)에서 확인함. 12/9 낮 12시 무렵 KST. 환산은 1달러 ≈ 1,400원. 개인정보 값은 적지 않음. 1회차(12/8) 내용 중 바뀌지 않은 것은 그대로 옮김.

- 12시 무렵 9301에 주소 없는 빈 탭 하나가 CDP에 응답하지 않아 Playwright 연결(`cdp-run.mjs`)이 전부 타임아웃 났다. 남의 탭일 수 있어 닫지 않고, 내 탭만 만들어 붙는 raw CDP 도구(`D:/Temp/ssalmeok-ops/global/d9/rcdp.mjs`)로 우회했다.
- 12:09 크롬이 꺼졌다(원인 모름). 30초 넘게 비어 있어 `agent-chrome.ps1 -Name contest`로 다시 띄웠고, **그 전에 열려 있던 탭(UserTesting·Ipsos·Toluna·크라우드웍스·Userlytics·이벤트하우스·패널나우)은 복원되지 않았다.** 로그인 세션은 남아 있다.

## 사이트별 현황

| 사이트 | 로그인 | 잔액(≈원) | 출금 기준·방법 | A 기능 (워커) | B 기능 (태블릿) | C 기능 (사용자) | 오늘 한 일 |
|---|---|---|---|---|---|---|---|
| PrizeRebel | 됨 (Google 세션) | 15pt = $0.15 ≈ 210 | 브론즈 최소 $10(1,000pt), 실버부터 $5. PayPal·Amazon·은행(ACH)·Venmo·코인 등. PayPal 출금에는 PayPal 이메일 등록 필요 | 없음. 무료 스핀·출석 없음. Raffle은 응모 1장에 10pt를 써야 함 | 오퍼월 6개(RevenueUniverse·inBrain·Tapjoy·Adscend·ayeT·ToroX). PC 화면엔 기기 표시가 없음 → 태블릿에서 확인 | 설문 2개(아래 표). Profile Questionnaire는 12/9 저장됨(30일 잠금) | 잔액·일일 챌린지 확인 |
| TimeBucks | 됨 (Google 세션) | Rewards $0.121 + Bonus $0.400 = **$0.521 ≈ 729** | $3.00 이상이면 평일 자동 지급(서버 시각 23:59 마감). 남은 금액 $2.48. 지급 수단은 Settings → Payment Method(아직 안 정함) | **Daily Streak 체크인**(24시간 쿨다운, 1~9일차는 조건 없음). **Hourly Crown** 1회(5분 쿨다운, 운) | Games 탭 113개(안드로이드 68·iOS 45, 카드의 기기 아이콘으로 구분). **진행 중: Legendale(L4 달성)·Goblin Miner** — 태블릿2가 12/9 새벽에 시작, Rewards $0.121은 Legendale 마일스톤. Offerwalls 9개 | 설문 132개(합계 $110.74, 일부 +20%), 프로필은 12/9 저장됨. Tasks 탭 367개($16.41)는 가입·소셜 팔로우·구독·Gmail 새로 만들기·PC 게임 설치뿐이라 **전부 안 함**(가입=게이트, 소셜=금지, 계정 생성=다중 계정) | 잔액·Weekly Checklist 확인, 게임 목록을 기기별로 다시 뽑음, Crown 시도(버튼이 안 떠서 못 누름), **Daily Streak 2일차 체크인 못 함**(아래 「오늘 한 일 추가」) |
| ySense | 됨 (이메일 세션). Account Summary는 비밀번호 재입력 필요 | $0.00 | PayPal EUR €5~€100($5.80~) | 없음. Daily Checklist는 하루 설문 2개 또는 오퍼 2개 완료 → 보너스, 3일 연속이면 Streak | Play 탭(Android 설정): Doomsday $116.90·Lords Mobile $85.50·Game of Thrones $154.26 — 전부 과금형 전략이라 제외. Offer wall RevU($35)·TOROX($22.10)는 새 창으로만 열림 | 설문 5개(아래 표), Survey Profile 다음 문항 「Do you own a motorcycle?」(Yes/No만, 건너뛰기 없음) | 체크리스트·설문 목록 확인 |
| Userlytics | **됨** (사용자가 12/9 11:55 보안 코드로 로그인) | — | PayPal 이메일로 지급(프로필의 Payment Account 칸) | 없음 | 없음 | 프로필 33%: Basic은 「사용 언어」 1칸만 비어 있음, Advanced는 8칸 중 7칸 비어 있음(기기·OS·브라우저·학력·통화·가구 소득·고용 형태). 사용성 테스트 전부 | 로그인 확인, 프로필 빈칸 셈. **지금 열린 테스트 없음**(「프로필에 맞는 초대 없음」) |
| Mindrift (Toloka) | 됨 (12/9 세션이 풀려 있어 「Continue with Google」로 다시 들어감, 비밀번호 없음) | $0 | 첫 정산 때 확인 | 없음 | 없음 | **프로필 완성**(CV 업로드나 직접 입력), 아래 프로젝트·자격 작업 전부 사람이 직접(AI 사용 금지) | 로그인·열린 프로젝트 확인. 새 프로젝트 1개(AI 영상 비교) |

### Mindrift 지금 열린 일 (전부 C)
| 이름 | 보상 | 조건·메모 |
|---|---|---|
| **Compare two AI-generated videos** (12/9 새로 보임) | 작업당 ~$0.20, 첫 작업 +$0.54 | 자격 2단계. AI가 만든 영상 두 개를 비교 |
| Search Engine SBS Preference [KR] | 작업당 ~$0.25 | 한국 거주·한국어. 지도 검색 결과 두 목록을 5점 척도로 비교하고 이유 2~3문장. 지침 영어. 자격 3단계. 복사·AI 작성 코멘트 불합격 |
| [Feather] 설명하며 녹화하는 영상 | 작업당 ~$0.17 (승인 영상 시간당 $5) | 손으로 하는 활동을 녹화·설명. 자격 3단계 |
| Quick Selfie Task (폰 전용, 약 10분) | 작업당 ~$2.00 | 셀카 8장 + 예전 본인 사진 5~16장을 얼굴 중복 판별 연구에 쓰는 데 동의해야 함. **얼굴 생체정보 제공이라 사용자 판단** |
| 자격 작업: Kids New 2 / Selfie Video Collection 2 / Upload Selfies p.2 | 각 ~$0.30~$0.35 | 본인·가족 사진·영상 제공 → 사용자 판단 (12/8에 있던 Smile Photos·Which image is better는 목록에서 빠짐) |

## 지금 열린 설문·테스트 (원/분 높은 순, 상위 15)

설문 링크는 열지 않았다. 목록에 보이는 보상과 시간만 옮김. TimeBucks는 제공사 이름이 카드에 없어 「TimeBucks 설문」으로 적고, +20% 붙은 건 붙은 값으로 셌다.

| # | 사이트 | 내용 | 보상(≈원) | 분 | 원/분 |
|---|---|---|---|---|---|
| 1 | TimeBucks | 설문 | $1.31 ≈ 1,834 | 1 | ≈1,834 |
| 2 | TimeBucks | 설문 | $0.85 ≈ 1,190 | 1 | ≈1,190 |
| 3 | TimeBucks | 설문 | $0.83 ≈ 1,162 | 1 | ≈1,162 |
| 4 | TimeBucks | 설문 | $1.61 ≈ 2,254 | 3 | ≈751 |
| 5 | TimeBucks | 설문 | $0.77 ≈ 1,078 | 2 | ≈539 |
| 6 | TimeBucks | 설문 | $1.95 ≈ 2,730 | 6 | ≈455 |
| 7 | ySense | PureSpectrum 2304681 (영어) | $4.50 ≈ 6,300 | 14 | ≈450 |
| 8 | TimeBucks | 설문 ×2 | $0.31 ≈ 434 | 1 | ≈434 |
| 9 | TimeBucks | 설문 | $1.47 ≈ 2,058 | 5 | ≈412 |
| 10 | TimeBucks | 설문 | $0.48 ≈ 672 | 2 | ≈336 |
| 11 | TimeBucks | 설문 | $0.70 ≈ 980 | 3 | ≈327 |
| 12 | Mindrift | Quick Selfie Task (얼굴 사진 제공) | $2.00 ≈ 2,800 | 10 | ≈280 |
| 13 | TimeBucks | 설문 | $1.95 ≈ 2,730 | 10 | ≈273 |
| 14 | TimeBucks | 설문 (+20%) | $2.34 ≈ 3,276 | 13 | ≈252 |
| 15 | TimeBucks | 설문 (+20%) | $1.95 ≈ 2,730 | 11 | ≈248 |

그 아래: ySense Samplicio.us $3.26/30분(≈152), ySense 홈 $5.00/60분(≈117), ySense Sample Cube $0.62/10분(≈87), ySense $0.50/10분·$1.50/30분(≈70), PrizeRebel #99991024 30pt/10분·#99991025 15pt/5분(≈42), ySense Profile $0.05/5분(≈14).

- TimeBucks의 «1분» 설문은 목록 표시값이다. 스크리너에서 떨어지는 일이 잦고 실제 시간은 더 길 수 있다. TimeBucks에서 사용자가 먼저 해 볼 만한 건 1~6번.
- ySense·PrizeRebel 설문은 영어. Selfie는 생체정보라 할지 말지 사용자가 정한다.

## 매일 루틴 초안

| 사이트 | 워커(A) 단계 | 분 | 일일 보너스 받는 최소 조건 |
|---|---|---|---|
| TimeBucks | Earn → Daily Streak → Check In. 24시간 쿨다운이라 **매일 오후 3시 무렵** 한 번(12/8 14:45, 12/9 14:45 이후) | 1 | 1~9일차는 체크인만. **10일차(12/17 무렵)부터는 직전 체크인 이후 적립 실적이 있어야 함**(보너스의 몇 배). 태블릿2의 Legendale·Goblin Miner 마일스톤이 실적으로 잡히면 이어짐 — 12/17 전 Rewards가 매일 오르는지 볼 것 |
| TimeBucks | Weekly Checklist 확인 (월요일 0시 서버 시각 초기화) | 0 | 주간 적립 $1 → +$0.03, $3 → +$0.05, $5 → +$0.10, $10 → +$0.50 (보너스·추천 제외). 12/9 기준 $0.121 |
| TimeBucks | Hourly Crown 1회(선택). 정각 직전 누른 사람이 가져감, 하루 18,000번 넘게 눌림 | 1 | 기대값 거의 0 — 빠져도 됨 |
| PrizeRebel | 잔액·Daily Challenge 확인만 | 1 | Daily Challenge: 그날 109pt(날마다 바뀜) 벌면 +6pt. Streak: 평일 5일 연속 실적이면 +30pt |
| ySense | 체크리스트 확인만 | 1 | 하루 설문 2개 또는 오퍼 2개. 3일 연속이면 Streak |
| Userlytics | 대시보드 Test Invitations 확인 | 1 | 없음 (초대는 메일로도 옴) |
| Mindrift | Explore에서 새 프로젝트 확인. 세션이 자주 풀리면 「Continue with Google」 | 1 | 없음 |
| 메일 | Gmail에서 다섯 사이트 메일 제목 확인 (TimeBucks 마일스톤 메일로 태블릿 진행이 보임) | 1 | — |

워커만 돌리면 하루 7분에 TimeBucks 출석 몇 원이다. 실제 돈은 사용자의 설문(C)과 태블릿 게임 오퍼(B)에서 나온다.

## 사용자가 할 일 (예상 분)

- 12/10 프로필 4차: 답안지 새 값이 없어 저장 0. 막힌 필수 문항 10개(Ipsos 9·ySense 1)는 `profile.local.md` 「미응답 질문」에 보기와 함께 정리 — 사용자가 채우면 다음 회차에 입력. 결과표는 `profile-fill.md` 4차.


0. **TimeBucks Daily Streak 2일차 체크인** (오늘 14:45 이후, Earn → Daily Streak → Check In) — 10초. 워커가 못 누름(아래).
1. **TimeBucks 설문** 1~6번(위 표) — 목록상 1~6분짜리. 하나라도 끝나면 Daily Streak 10일차 조건 걱정이 줄고 Weekly $1 보너스에도 가까워짐 — 15분.
2. **TimeBucks 지급 수단 등록** (Settings → Payment Method) — 2분. $3이 되면 평일 자동 지급.
3. **Userlytics 프로필** Basic 「사용 언어」(한국어·영어 수준) + Advanced 7칸 — 5분. 33%라 초대가 안 오는 중.
4. **Mindrift 프로필 완성**(CV 업로드나 직접 입력) — 10분. 그다음 Search Engine SBS [KR] 자격 3단계(20~30분) 또는 새 AI 영상 비교(자격 2단계). 셀카·사진류는 할지 정하기.
5. **ySense** Survey Profile(오토바이 보유부터, 10문항당 $0.02) — 10분. 12/8 「게임 기기」 오답 수정은 비밀번호 필요. 그다음 PureSpectrum $4.50/14분.
6. **PrizeRebel** 설문 2개(영어, 5~10분) — 선택. PayPal 출금을 쓸 거면 PayPal 이메일 등록(비밀번호 확인 필요).
7. TimeBucks Tasks 탭의 PC 게임(War Thunder $3.82/43분·Crossout $3.51/30분·Enlisted $2.95/43분)은 이메일 가입 + PC 설치라 워커가 안 함. 하려면 사용자가 직접.

## 오늘 한 일 추가 (TimeBucks 출석)

- Daily Streak 2일차 체크인은 **못 함**. 14:45에 열리는데, 대기 타이머가 14:08 PC 메모리 부족으로 정리돼 워커를 오래 붙잡지 않고 끝냄. **사용자 또는 다음 회차가 오늘 14:45~내일 14:45 사이에 Earn → Daily Streak → Check In** 한 번(12/8 기준 24시간 안에 안 누르면 연속이 끊길 수 있음, +$0.002).
