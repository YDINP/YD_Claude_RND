# 쌀먹 허브 — 소소한 돈벌이 오케스트레이션

여러 세션에 흩어져 돌던 네이버포인트·공모전·이벤트·리워드 일을 이 워크트리(`YDINP/쌀먹`) 하나에서 돌린다.
**이 세션 = 코디네이터**, 레인마다 Orca 워커를 띄워 맡기고, 결과는 이 폴더의 보드·장부로 모은다.

## 폴더

```
ssalmeok/
├─ README.md        이 문서 (구조·실행법)
├─ RULES.md         모든 레인 공통 규칙 — 워커 스펙 맨 앞에 붙는다
├─ STATUS.md        코디네이터 보드: 레인별 마지막 실행, 사용자 결정 대기(게이트)
├─ LEDGER.md        수익 장부: 날짜·레인·금액·상태(적립/당첨/대기/지급)
├─ run-lanes.ps1    레인 스펙에 날짜를 채워 워커를 병렬로 띄우는 스크립트
├─ research/        딥리서치 — specs/(워커 스펙) + 결과 01~06 + SUMMARY.md(종합)
├─ rewards/         리워드 자료 — freecash/(인수인계·스크립트·태블릿 세션 스펙)
└─ lanes/           레인별 워커 스펙 (그대로 worker-start --spec-file 로 넘김)
   ├─ naver-points.md   네이버페이 포인트 아침 적립·저녁 라이브
   ├─ contests.md       공모전 신규 후보 조사·응모안 작성·결과 메일 확인
   ├─ events.md         이벤트하우스 등 경품 이벤트 응모
   ├─ rewards.md        Freecash 등 리워드·앱테크 (조사·기록 위주)
   └─ life-channel.md   디스코드 #핫딜·#유용정보 게시 — ⏸ 12/12 사용자 지시로 매일 실행 중지(요청 시만)
```

실제 도구·자료는 **옮기지 않는다**. 다른 세션·cron 이 아직 이 경로를 쓴다.

| 레인 | 도구 | 상태·기록 정본 |
|---|---|---|
| naver-points | `tools/naver-points/` | `reports/공모전/네이버포인트_허가대기목록.md` |
| contests | `tools/events/`(폼 채우기·첨부 받기), `reports/공모전/_kit/BRIEF.md` | `reports/공모전/제출완료목록.md`, `CURRENT_STATUS.md`, `신규후보_YYYYMMDD.md` |
| events | `tools/events/eh_*.mjs` | `reports/공모전/이벤트후보_YYYYMMDD.md` |
| rewards | (없음 — 새로 만듦) | `ssalmeok/rewards/` |
| life-channel | `tools/discord-life/` | `tools/discord-life/DAILY_ROUTINE.md`, `reports/핫딜_TOP50_*.md` |

## 하루 흐름 (코디네이터)

| 시각 | 할 일 |
|---|---|
| 09:00 | `STATUS.md` 게이트 확인 → 사용자에게 결정 대기 항목 한 번에 묻기 |
| 09:05 | `./ssalmeok/run-lanes.ps1 naver-points,contests,events` → 턴 종료 (Orca 가 깨움) |
| 워커 보고 시 | 질문(`question`)은 규칙으로 답할 수 있으면 `reply`, 아니면 사용자에게. `worker_done` 받으면 STATUS·LEDGER 반영 |
| 전원 완료 | 사용자에게 레인별 3줄 보고 → 커밋 `chore(ssalmeok): M/D 하루 정리` |
| 21:00 | `./ssalmeok/run-lanes.ps1 naver-points -Mode evening` (쇼핑라이브 1원) |
| 주 1회 | rewards 레인 (조사·장부 정리) |

- **브라우저 = ego lite (2026-12-13~)**. naver-points·contests·events·platforms 레인은 9301 크롬 대신 ego lite 를 쓴다. 옛 9301 CDP 스크립트는 `bash tools/agent-browser/ego-run.sh <script.mjs>` 로 그대로 돈다(작업 하나 = TaskSpace 하나, 끝나면 자동 `finish`, 알림 권한은 시작 때 전체 거부). 직접 조작은 `ego-browser skill` 가이드 API 만(Playwright 아님). 사용법·지원 범위는 `tools/agent-browser/ego-run.mjs` 머리말.
- ego 에서 로그인이 풀린 사이트는 비밀번호를 넣지 말고 「ego 로그인 대기」 게이트로 보고 → 사용자가 ego lite 창에서 직접 로그인. 12/13 기준 대기: TimeBucks·패널나우·Ipsos·PrizeRebel·ySense·Mindrift (`lanes/platforms.md`).
- 9301 크롬(contest 프로필)과 `cdp-run.mjs` 는 12/18 사용자 지시로 꺼졌고 다시 띄우는 것도 PreToolUse 훅이 막는다. 폼 채우기 `gform_fill`·`nform_fill` 도 ego 판(ego-run.sh)으로 옮겼다. `ego-browser` 는 PATH 의 감싸기(`C:/Users/parkk/bin`)라 창이 앞으로 안 나온다. 어느 브라우저든 창을 닫거나 프로세스를 이미지 이름으로 죽이지 않는다.
- 워커는 모두 `--worktree current`(이 워크트리). 각 레인이 쓰는 파일이 겹치지 않게 나눴고, 공용 파일(`STATUS.md`·`LEDGER.md`)은 **코디네이터만** 고친다. 워커는 보고에 반영할 줄을 적어 보낸다.
- 커밋은 워커가 자기 레인 파일만 `git add` 해서 한다(경로 지정, `git add -A` 금지).

## 워커 = 별도 Orca 세션
- 병렬 작업은 이 세션 안의 서브에이전트가 아니라 **Orca 워커 세션**으로 띄운다 (`run-lanes.ps1` → `orca orchestration worker-start --worktree current`). 이 세션이 코디네이터로 Run 을 쥐고, 워커 보고(`worker_done`)를 받아 정리한다.
- **탭 이름**: 스펙 파일 첫 줄 `<!-- tab: … -->` 를 읽어 시작 직후 `orca terminal rename` 으로 붙인다 (예: `포인트 morning 12/9`, `공모전 12/9`, `조사03 게임 쌀먹`). 새 스펙을 만들 때도 첫 줄에 넣을 것.
- **그룹 탭**: `-Group "아침 레인 {MD}"` 를 주면 워커들을 탭 하나에 화면 분할로 넣는다 (Orca 플러그인 경로로 claude 를 띄운 뒤 `worker-start --terminal` 로 작업을 붙임, 칸마다 `set-pane-title`). 이렇게 띄운 칸은 워커가 끝나도 Orca 가 닫지 않으므로 **전원 worker_done 뒤 `orca terminal close --terminal <group tab> --tab`** 으로 코디네이터가 닫는다 (스크립트가 핸들과 명령을 출력함).
- 그룹 없이 띄운 워커는 자기 탭을 갖고, 끝나면 Orca 가 알아서 닫는다.
- 워커를 지켜보며 대화할 거면 `-KeepOpen` (예: Freecash 태블릿 세션).
- 주의: PowerShell 변수는 대소문자 구분이 없다 — 스크립트에 `$group` 같은 이름을 새로 쓰면 `-Group` 매개변수와 충돌한다.
- 일회성 작업도 같은 스크립트: `-SpecDir research/specs -Common research/specs/_common.md` 처럼 스펙 폴더와 공통 규칙만 바꾼다.

## 이관 기록 (2026-12-08 완료)
- 메인 체크아웃 세션의 `[생활 채널 아침 루틴]` cron(7 9 * * *) 삭제 확인. 포인트·공모 조사는 원래 cron 없이 수동이었음.
- 이 세션 cron: 아침 `7 9 * * *`(naver-points·contests), 저녁 `7 21 * * *`(naver-points evening). 세션 cron 은 30일 뒤 만료 → 만료 전 새로 걸기. 세션을 닫으면 cron 도 사라짐.
- git 밖 파일: `grantboard/`(디스코드 봇 토큰 `.dev.vars`)·`ben_suno/`(텔레그램 전송)는 메인 체크아웃 폴더를 **정션**으로 연결 (복사 아님). `.git/info/exclude` 에 등록.
- 브랜치: 이 워크트리는 `YDINP/쌀먹`. 아침마다 `git merge --ff-only main` 으로 다른 세션 커밋을 받는다. 레인 결과를 main 에 합치는 건 사용자 확인 후 (메인 체크아웃 작업 트리를 건드리므로).
