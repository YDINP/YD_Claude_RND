<!-- tab: 해외 설문 준비 {MD} -->
# 레인: global-surveys — 해외 설문 플랫폼 준비 (사용자가 직접 답하는 것을 빠르게)

사용자(12/16 17:1x): «해외설문플랫폼도 병렬로 진행해». 약관상 에이전트가 답을 넣는 것은 안 되므로(ySense 확인됨), 사용자의 «직접 하는 시간 대비 수입»이 가장 커지게 준비한다.

## 지킬 것
- 설문·스크리너에 답하거나 시작하지 않는다. 가입·로그인·본인 인증·비밀번호·CAPTCHA 는 사용자.
- 플랫폼 약관이 자동 접속·크롤러·AI 사용을 금지하면 그 사이트에는 들어가지 않는다(공개 안내·도움말·후기만 WebSearch/WebFetch). ySense·TimeBucks 는 열지 않는다.
- 브라우저가 꼭 필요하면 ego lite 만. 개인정보는 쓰지 않는다. 이미 조사한 것은 다시 하지 않는다: `ssalmeok/research/` 의 GPT 사이트·리워드·부업 문서와 `rewards/ops-global.md` 를 먼저 읽는다.

## 할 일
1. 한국 거주자가 쓸 수 있는 해외 설문·연구 참여 플랫폼을 비교: Prolific(대기자 등록 중), CloudResearch Connect, Respondent, User Interviews, Userlytics, UserTesting, Testable Minds, dscout, Toluna, LifePoints, YouGov, Google Opinion Rewards, AttaPoll, Clickworker, Toloka 등 + 새로 찾은 것.
   칸: 한국 가입 가능 여부(공식 문구·날짜) / 한국어 설문 여부 / 필요한 영어 수준 / 실제 시간당 수입(후기 출처 2개 이상) / 최소 출금·PayPal 여부 / 첫 출금까지 예상 시간 / 탈락 보상 / AI·번역기 사용 조항 원문 / 계정 정지 위험.
2. **사용자 조건에 맞춘 순위 5개**: 만 29세 남성, 한국(경기), 한국어 모국어·영어 유창 아님, IT 개발 정규직(AI/ML), 주 0~5시간. 한국어로 답할 수 있거나 개발자를 찾는 것을 우선. 시간당 $6 미만·첫 출금 3시간 이상이면 아래로.
3. 상위 5개마다 **가입 10분 안내**: 공식 가입 주소, 순서, 물어보는 것, 사용자가 직접 할 일, 출금 설정 순서.
4. **프로필 답 시트**(한·영): `tools/events/private/profile_overseas.json` 의 값으로 자주 나오는 문항 40개의 영어 문장·뜻·사용자 값. 값이 없는 문항은 «물어볼 것»으로 모으기(소득대·가구원·자녀·차·반려동물·흡연·게임·구매 결정권 등). 이 시트는 `tools/events/private/overseas_sheet.md` 에만 저장(깃 제외), 저장소 문서에는 값 없이 문항만.
5. 매일 20분 루틴 제안: 어느 순서로 무엇을 확인하면 되는지, 하루 예상 수입(낙관/보수).

## 산출물
`ssalmeok/research/27-global-surveys.md` (결론 먼저, 10줄 요약). 커밋 `docs(research): 해외 설문 플랫폼 비교`. 푸시는 코디. worker_done 에 상위 5개·가입 주소·물어볼 문항 목록.

> **12/22 사용자 결정: ySense·엠브레인(패널파워)·패널나우·PrizeRebel 전부 제외.** 열지도 알리지도 말 것, 현황판에서도 뺌.
