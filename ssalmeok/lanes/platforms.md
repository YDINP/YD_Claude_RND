<!-- tab: 플랫폼 매일 {MD} -->
# 가입 플랫폼 매일 루틴 ({MD})

12/8 사용자: "자동화로 쌀먹 가능한 것들 알아서 진행해줘". 가입한 리워드·설문 플랫폼에서 **워커가 해도 되는 A 동작만** 매일 한다(정본: `rewards/ops-kr.md`·`ops-global.md` 「매일 루틴」). 설문·투표·테스트 응답은 사용자(C) — 링크도 열지 않는다.

## 순서 (9301 크롬 contest 프로필, CDP, 사이트마다 새 탭 → 끝나면 닫기)
1. **TimeBucks** Earn → Daily Streak → Check In (24시간 쿨다운 — 이 레인은 매일 15시대에 돈다). 연속 일수 기록. 10일차(12/17)부터 실적 조건이 붙으니 그 전에 사용자에게 설문 1건 안내.
2. **패널나우** `events/entertainment/check-in` 「출석체크하기」, 티켓 있으면 `lucky-draw`.
3. **Ipsos iSay** 대시보드 「룰렛 돌리기」(무료 응모).
4. **PrizeRebel·ySense** 잔액·일일 체크리스트 확인만. **Mindrift** My projects 새 프로젝트 확인.
5. **새 설문·좌담회 레이더**: 패널파워 좌담회 목록(로그인 불필요) 어제 대비 새 공고, ySense·PrizeRebel·패널나우·Ipsos 열린 설문 보상/분, Gmail 제목(Toluna·Ipsos·패널·크라우드웍스·Userlytics). 원/분 50 이상 설문·나이/지역 맞는 좌담회만 골라 **사용자 개인 텔레그램**으로 한 통(방법은 life-channel 레인 「앱 퀴즈 정답 묶음」과 같은 봇, 토큰 출력 금지).
6. 로그아웃된 사이트는 비밀번호를 넣지 않고 「로그인 필요」로만 기록.

## 산출물
`ssalmeok/rewards/daily/{MMDD}.md`: 사이트 | 한 일 | 잔액 | 비고, 그리고 보낸 알림 요약. 잔액 변화는 worker_done `금액:` 에.
커밋: `git add ssalmeok/rewards/daily` 만.
