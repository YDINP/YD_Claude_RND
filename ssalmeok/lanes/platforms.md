<!-- tab: 플랫폼 매일 {MD} -->
# 가입 플랫폼 매일 루틴 ({MD})

12/8 사용자: "자동화로 쌀먹 가능한 것들 알아서 진행해줘". 가입한 리워드·설문 플랫폼에서 **워커가 해도 되는 A 동작만** 매일 한다(정본: `rewards/ops-kr.md`·`ops-global.md` 「매일 루틴」). 설문·투표·테스트 응답은 사용자(C) — 링크도 열지 않는다.

## 순서 (ego lite 브라우저, 12/13~)
브라우저 조작은 `ego-browser skill` 가이드의 API 로만 한다(Playwright 아님). 이 레인 전체가 작업 공간 하나(`createTaskSpace("플랫폼 매일 {MD}")`), 사이트는 p1 을 `goto` 로 옮겨 다니고 끝나면 `task.finish({ keep: [] })`. 시작하자마자 알림 권한을 브라우저 전체에 거부한다(`Browser.setPermission` notifications=denied, origin 없이 — 안 하면 TimeBucks 등이 알림 팝업을 띄워 공간이 사용자에게 넘어감). Gmail 제목은 `bash tools/agent-browser/ego-run.sh tools/events/gmail_recent.mjs`.

### ego 로그인 대기 (12/13 확인, 사용자가 ego lite 에서 직접 로그인할 때까지 그 사이트는 「로그인 필요」로만 기록)
- TimeBucks·패널나우·Ipsos iSay·PrizeRebel·ySense·Mindrift — ego 로그인 완료(12/13 22:3x 사용자). 이제 이 레인도 ego 로 돈다(9301 은 되돌리기용).
- 패널파워 좌담회 목록: `panelpower.co.kr` 접속이 ego 에서 시간 초과 — 주소 확인 필요.
- 로그인 됨: 네이버(포인트 1,291원, 9301 과 같은 계정), Gmail(응모 계정). 로그인 불필요: 이벤트하우스·씽유·위비티.
1. **TimeBucks** 출석은 누르지 않는다(12/16 약관). 사용자에게 «24시간 지났으니 직접 Check In» 안내만, 잔액은 화면에 보이면 기록.
2. **패널나우** `events/entertainment/check-in` 「출석체크하기」, 티켓 있으면 `lucky-draw`.
3. **Ipsos iSay** 룰렛은 누르지 않는다(12/16). 새 설문 유무만.
4. **PrizeRebel** 잔액 확인만(ySense 는 열지 않음). **Mindrift** My projects 새 프로젝트 확인.
5. **(12/18 사용자: 엠브레인·패널파워 설문과 좌담회는 하지 않음 → 패널파워 좌담회 목록·엠브레인 메일은 보지도 알리지도 말 것)** **새 설문 레이더**: 패널파워 좌담회 목록(로그인 불필요) 어제 대비 새 공고, PrizeRebel·패널나우·Ipsos 열린 설문 보상/분, Gmail 제목(Toluna·Ipsos·패널·크라우드웍스·Userlytics). 원/분 50 이상 설문·나이/지역 맞는 좌담회만 골라 **사용자 개인 텔레그램**으로 한 통(방법은 life-channel 레인 「앱 퀴즈 정답 묶음」과 같은 봇, 토큰 출력 금지).
6. 로그아웃된 사이트는 비밀번호를 넣지 않고 「로그인 필요」로만 기록.

## 산출물
`ssalmeok/rewards/daily/{MMDD}.md`: 사이트 | 한 일 | 잔액 | 비고, 그리고 보낸 알림 요약. 잔액 변화는 worker_done `금액:` 에.
커밋: `git add ssalmeok/rewards/daily` 만.

## 12/16 변경
- **ySense 제외**: 약관이 자동 프로그램·매크로·크롤러·스크립트·허가받지 않은 AI 사용을 금지. 에이전트는 열지 않는다(잔액은 사용자에게 물음). 설문 도움은 사용자가 붙여 준 화면·글의 번역만.
- **TimeBucks 출석·Ipsos 룰렛 자동 클릭 중단**: TimeBucks 는 자동화된 활동의 보상을 취소할 수 있다고 적고 봇·외부 스크립트를 금지, Ipsos 는 문구가 애매하고 결과가 늘 꽝. 출석은 사용자가 직접(24시간 간격), 레인은 안내만.

> **12/22 사용자 결정: ySense·엠브레인(패널파워)·패널나우·PrizeRebel 전부 제외.** 열지도 알리지도 말 것, 현황판에서도 뺌.
