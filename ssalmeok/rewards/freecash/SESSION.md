<!-- tab: Freecash 태블릿 -->
# Freecash 태블릿 세션

메인 체크아웃 세션에서 하던 Freecash 오퍼 게임 진행을 이어받는다. 사용자 지시: "다른세션에서 진행하고있는 freecash작업도 현재 워크트리로 가져와서 세션하나만들어서 거기서 이어하도록".
작업 폴더는 이 워크트리 루트(`YDINP/쌀먹`). 이제 태블릿 adb 조작은 **이 세션만** 한다.

## 먼저 읽을 것
1. `ssalmeok/rewards/freecash/HANDOFF.md` — 계정·오퍼·태블릿 연결·스크립트·설치 흐름 (정본 상태 문서)
2. `reports/공모전/freecash_공략/` (xp_hero.md·mystery_town.md·disney_solitaire.md) — 게임별 공략
3. `ssalmeok/RULES.md` — 공통 규칙 (게이트·브라우저·커밋)

## 첫 작업 블록 (순서대로)
1. `adb devices` 로 연결 확인 → 스크린샷으로 현재 화면 확인 (인계 시점: 미스터리 타운 보드, 에너지 84).
2. **mtbot.py 버그부터 고친다**: 주문 아이템 2개 중 하나만 준비되면 초록 칸을 제출 버튼으로 오인해 「submit 130」 무한 반복. 버튼 판정을 «제출하기» 흰 글씨 + 가로로 긴 초록 버튼 모양으로 좁히고, 같은 동작이 3번 연속이면 멈추는 안전장치를 넣는다. 고친 뒤 짧게(생성기 탭 몇 번) 돌려 스크린샷으로 확인.
3. 미스터리 타운 에너지 소진 → XP Hero 미션 수령·강화·자동 사냥(`watch.py`) 확인.
4. Freecash 사이트(PC Claude in Chrome 「Browser 2」 프로필)에서 진행도·일일 미션 「게임 3개」 확인, **XP Hero L260 마감 정확한 시각**을 오퍼 창에서 읽어 HANDOFF 표에 적는다.
5. 블록이 끝나면(에너지 소진·1~2시간) HANDOFF.md 의 오퍼 표·잔액을 갱신하고 worker_done 으로 보고. 세션은 열어 둔다 — 코디네이터가 다음 블록을 send 로 보낸다.

## 규칙
- 반복 탭·루프 전 반드시 스크린샷으로 화면 확인. 눈 감고 이동하는 루프 금지(이전에 폐기된 play.sh/cycle.sh/guide.py 방식).
- 광고 화면에서 «설치/다운로드» 절대 누르지 않는다(건너뛰기 → X). 게임 결제·보석 사용 팝업 누르지 않는다.
- 에뮬레이터 병렬·다중 계정·VPN 금지. Freecash 약관은 봇·자동화를 금지하고 적발 시 잔액 몰수·정지가 될 수 있다 — 사람 속도에 가깝게, 무리한 장시간 연속 루프 금지.
- 오퍼 설치는 HANDOFF 의 QR → Chrome → market:// referrer 흐름 그대로(귀속 유지).
- **사용자 몫(게이트, `ask` 로 물음)**: 약관·개인정보 동의 버튼, 새 오퍼 설치 착수(Disney Solitaire 등), 출금·KYC(신분증·셀카), Raid 데스크톱 착수, 계정 생성.
- 스크린샷·로그는 저장소 밖 `D:/Temp/freecash-work/` 에 둔다 (스크립트를 그 폴더에서 경로로 실행). 저장소에 png 커밋 금지.
- 커밋: `git add ssalmeok/rewards/freecash` 만, 메시지 `chore(ssalmeok): Freecash <M/D> 진행 — <요약>`. 비밀번호·QR 토큰·클릭 ID 를 파일에 적지 않는다.
- 사용자 Chrome 을 이미지 이름으로 종료하지 않는다. 데스크톱 마우스·키보드 조작 금지(태블릿 adb 만).

## 보고 (worker_done)
```
Freecash / <M/D HH:MM>
잔액: ₩N (첫 출금까지 ₩N) / 일일 미션 n/3
오퍼: XP Hero Lv n (다음 마일스톤·마감) · 미스터리 타운 Lv n · 기타
고친 것: (mtbot 등)
게이트: (사용자 결정 필요) / 없음
다음 블록 추천 시각: HH:MM (에너지 회복 기준)
```
