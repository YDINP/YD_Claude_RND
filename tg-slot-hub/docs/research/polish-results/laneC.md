# laneC(그림) 결과 — 2026-12-02

## 생성 장수 (Codex, 약 32장)
- T11 타이틀 13장(전부 첫 시도 철자 정확, 중복 실행으로 1장 낭비 가능성).
- T3 프레임 10장: royal 2, shiba 2, kraken 2(2번째는 빈 이미지라 폐기·1번째 복원), classic 1, fruit 1, hanbok 2, sheriff 1.
- 심볼·시트 7장: royal bar1~3 (+bar1 재생성 1), volcano sword/hammer/anvil 당첨 시트 3.

## 결과
- 타이틀 `games/<id>/theme/title.webp` 13종 + `theme.titleLogo`. 화면 390·430 13종 확인(astral 영어 글자 안 보임, volcano는 bottomGap .22).
- T3 프레임 7종 교체 + `frameLayout.window`(알파 실측)·`verticalBleed .3`. 셀 390/430: royal 70.3/77.5, fruit·hanbok·sheriff 70.7/78.0, kraken 68.5/75.5, shiba 66.7/73.6, classic 114.6/126.3 (빈 띠 없음).
- royal BAR 1·2·3 = 파랑·빨강·금 띠(64px에서 구별), volcano 검·망치·모루 당첨 시트 연결(`theme.sheets`).
- 도구: game-sdk `ASSET_KINDS`에 `logo`, `ASSET_SIZES`에 `1024x1280`; theme-gen `processLogo`·`titleLogo` 기록·`title-compose`(대체 경로, `titleSvg.ts`)와 테스트 추가. theme-gen 테스트 242 통과, typecheck 통과, pack:check 오류는 새 파일 «추적 안 됨» 19건뿐.

## 남은 목록 (한도 때문에 멈춤)
- shiba(66.7)·kraken(68.5) 프레임 재시도(목표 70/77), kraken 창 윗선 연두 번짐 확인.
- aurora 낮은 심볼 4종+와일드(4~5), kraken 낮은 심볼 채도(4), shiba 등급 원판(5), sheriff 낮은 심볼(5).
- 결정 대기: «심볼 90px»는 기하적으로 불가(상한 70.6/77.9).

## 새 파일 (리드가 add)
- games/*/theme/title.webp (13), games/volcano-forge/theme/sheets/{sword,hammer,anvil}-win.{webp,json}
- tools/theme-gen/src/titleComposeCli.ts, titleSvg.ts, titleSvg.test.ts
- 메모: theme-gen이 theme.json을 다시 쓰며 한 줄 객체를 여러 줄로 펼쳐 diff가 큼(내용 불변). 스크립트·스크린샷은 D:/park/tgslot-wt/_qa/polish-laneC/.

## 2차 이어서 (2026-12-02~03)
- 낮은 심볼 구별(Codex 13장): aurora flake 사파이어 블루·icicle 아쿠아·bead 보라·feather 마젠타(prompts.json 프롬프트 색 지시 추가), sheriff revolver 은색+터쿼이즈 손잡이·horseshoe 은색+터쿼이즈 보석·boot 남색 가죽. 컨택트 시트 58/28px에서 구별 확인.
- shiba 동물 6종(shiba 금·panda 빨강·capy 보라·tanuki 청록·cat 파랑·koi 남색) 배당 순 색 원판을 PIL로 합성(512·@128, 생성 장수 0). 게임 화면 390 확인.
- astral 프레임: 영어 제목 글자 없는 프레임으로 재생성(1장), frameLayout 실측 갱신(h .742→.721). 화면 확인.
- poker-tea-house: 카드 뒷면이 «판 카드=솔잎 문양 초록»·«프레임 속 덱=빨강»으로 달랐음 → frame.webp 덱 뒷면 빨강을 초록으로 칠함(2종→1종 색 통일). 딜·쪼기·덱 띠는 코드상 같은 card-back 텍스처.
- kraken 낮은 심볼: 컨택트 시트상 해파리 분홍·불가사리 주황·조개 민트로 이미 구별돼 손대지 않음.
- 남은 목록: shiba(66.7)·kraken(68.5) 프레임 재시도(70/77), kraken 창 윗선 연두 번짐 확인, marble 타이틀 재배치 확인, aurora 와일드 vs 청록 보석 유사(실루엣 육각/팔각으로 구별되어 보류). 한도 소진 아님.
- 스크린샷: D:/park/tgslot-wt/_qa/r2-art/ . 개발 서버는 종료함.
