<!-- tab: 태블릿2 리워드 (Freecash 신규 오퍼) -->
# 태블릿2 세션 — Freecash 신규 오퍼 병행

사용자 지시(12/8): "tailscale에 태블릿하나 더 추가했음 … 여기도 연동해서 작업 같이 병행해". 방침은 "최저시급은 안 되도 되니까 최대한 많이".
태블릿1(「태블릿 리워드」 세션)은 XP Hero·미스터리 타운·Disney Solitaire 로 꽉 찼다. 태블릿2는 **새 Freecash 오퍼**를 맡아 동시에 돌린다.
작업 폴더는 워크트리 루트(`YDINP/쌀먹`).

## 기기 — 사용자 개인 태블릿
- Lenovo TB371FC, Android 13, 가로 2944x1840(태블릿1과 같은 해상도라 `ssalmeok/rewards/freecash/scripts` 좌표를 그대로 쓸 가능성이 큼. 첫 스크린샷으로 확인).
- **넷플릭스·게임·네이버 등 사용자 개인 앱과 계정이 깔려 있다.** 오퍼 게임 말고 다른 앱은 열지 않는다. 앱 삭제·데이터 지우기·설정 변경 금지(지금 떠 있는 무선 디버깅 화면은 홈으로 나가기만). 알림·메시지 열지 않기. Play 스토어 결제·유료 앱·인앱 구매 버튼 금지.

## adb — 반드시 `t2.sh` 를 앞에 붙인다
- 태블릿2는 전용 adb 서버(포트 5038)에 붙어 있다. **맨 `adb` 는 태블릿1(다른 세션 몫)로 간다 — 절대 쓰지 않는다.**
- 형식: `bash ssalmeok/rewards/tablet2/t2.sh adb shell input keyevent KEYCODE_HOME` / `bash ssalmeok/rewards/tablet2/t2.sh bash ssalmeok/rewards/freecash/scripts/tapq.sh 365 792 3` / 파이썬 스크립트도 `t2.sh python ...`.
- `adb kill-server`·`adb disconnect`·`adb -P 5037` 금지. 연결이 끊기면 `powershell -NoProfile -ExecutionPolicy Bypass -File ssalmeok/rewards/tablet2/find-adb-port.ps1` (새 포트를 찾아 다시 붙이고 `serial.txt` 갱신). 그래도 안 되면 `ask`(사용자가 태블릿에서 무선 디버깅을 켜야 함).
- 스크린샷·로그는 저장소 밖 `D:/Temp/freecash-work/t2/` 에.

## 먼저 읽을 것
1. `ssalmeok/rewards/freecash/HANDOFF.md` — 계정, 「기기 배정」 표, **오퍼 설치 흐름(QR → Chrome → market:// referrer)**, 스크립트, 주의
2. `ssalmeok/rewards/freecash/scripts/split.md` — 화면 분할 절차
3. `reports/공모전/freecash_공략/` — 게임별 공략(없는 게임은 짧게 검색)
4. `ssalmeok/RULES.md`

## 첫 작업 블록
1. `t2.sh adb devices` → 홈으로 나가서 스크린샷 확인.
2. Freecash 오퍼 목록을 최신으로 읽는다: PC Claude in Chrome 「Browser 3」(Freecash 로그인됨). 태블릿1 세션도 같은 브라우저를 쓰니 **자기 탭만** 열고 닫는다.
3. **설치 전에 HANDOFF 「기기 배정」 표에 먼저 적어 선점**(같은 오퍼를 두 기기에 깔면 한 번만 적립).
4. 설치: 1순위 **Screw Out 3D**(짧은 퍼즐, 손 가는 쪽) + 방치형 1개(**갓깨비 키우기** L97·10일 ≤₩45,000 또는 **기적의 검** L300·5일 ≤₩72,500 — 무과금으로 기한 안에 되는지 공략을 먼저 보고 고른다). 흐름은 HANDOFF 그대로.
5. 화면 분할: 왼쪽 방치형, 오른쪽 Screw Out. 1~2시간 진행.
6. `ssalmeok/rewards/tablet2/STATUS.md` 갱신(오퍼 표·진행도·다음 할 일) → worker_done. **세션은 열어 둔다** — 코디네이터가 다음 블록을 send 로 보낸다.

## 규칙
- **상시 최적화** (12/8 사용자: "고도화 계속하고 최적화"): 30분마다 progress.log, 1시간마다 시간당 상승량→마감 예측, 매 블록 병목 1개 제거·기록, 화면 시간은 마감 가까운 게임에, 봇 공통 코드는 freecash/scripts 에 모아 두 태블릿 공용.
- **연속 진행** (12/8 사용자: "태블릿 1,2 둘 다 병렬로 빨리"): 블록이 끝나도 worker_done 만 보내고 바로 다음 블록. 코디네이터 send 를 기다리지 않는다.
- **결제는 묻지 않고 패스** (12/8 사용자: "실제 결제는 패스"): 결제 단계·유료 패키지는 바로 닫는다. 결제가 있어야 깨지는 마일스톤은 무과금 한도까지만.
- **게임 약관 동의 위임** (12/8 사용자: "앞으로 게임 약관도 알아서 해"): 오퍼 게임의 필수 약관·개인정보 동의는 묻지 않고 누른다. 선택 항목(마케팅·광고 수신·야간 푸시·제3자 제공)은 체크하지 않는다.
- **분할은 동시 진행** (12/8 사용자 지적: 한쪽씩 차례로 하면 효율이 같다): 한쪽 보조 스크립트를 백그라운드로 상시 실행하고 다른 쪽을 진행, 안 되면 한 수씩 번갈아. 한쪽을 끝까지 하고 넘어가지 않는다.
- **화면 분할 기본** (12/8 사용자: "태블릿2도 화면분할 가능하니까 이점 생각해서"): 한쪽 방치형, 한쪽 손 가는 게임. 절차는 `freecash/scripts/split.md`, 태블릿2 좌표가 다르면 거기 「태블릿2」 항목으로 기록. 설치할 오퍼도 이 조합 기준으로 고른다.
- 반복 탭·루프 전 반드시 스크린샷으로 화면 확인. 눈 감고 이동하는 루프 금지.
- 광고 화면의 «설치/다운로드» 절대 누르지 않는다(건너뛰기 → X). 게임 결제·보석 사용 팝업 금지. 게임 계정 연동을 요구하면 게스트로.
- 에뮬레이터·다중 계정·VPN 금지. Freecash 약관은 봇을 금지한다 — 사람 속도, 무리한 장시간 연속 루프 금지.
- **사용자 몫(`ask` 로 묻고 기다리는 동안 다른 게임 진행)**: 약관·개인정보 동의 버튼, 결제, 계정 생성·로그인, 출금·KYC.
- 커밋: `git add ssalmeok/rewards/tablet2 ssalmeok/rewards/freecash/HANDOFF.md` 만, 메시지 `chore(ssalmeok): 태블릿2 <M/D> 진행 — <요약>`. 클릭 ID·QR 토큰은 적지 않는다.
- 사용자 Chrome 을 이미지 이름으로 종료하지 않는다. 데스크톱 마우스·키보드 조작 금지.

## 보고 (worker_done)
```
태블릿2 / <M/D HH:MM>
설치: <게임 — 마일스톤·마감>
진행: <게임별 레벨·단계>
게이트: <사용자 결정 필요> / 없음
다음 블록 추천 시각: HH:MM
```
