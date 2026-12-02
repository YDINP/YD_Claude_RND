# 레인 D 결과 — 소리 (T4), 2026-12-02

수치는 참고값이다. 최종 귀 판정은 사용자 몫이다. 상세 표는 `docs/SOUND_CHECK.md` «2026-12-02 공통 개선».

## 바꾼 파일
- `packages/game-sdk/src/theme.ts` SOUND_PRESETS 끝에 `'royal'`, `packages/renderer/src/types.ts` SoundPreset 끝에 `'royal'`, `games/royal-diamond-777/theme/theme.json` sound.preset `royal`, `packages/game-sdk/src/theme.test.ts` 프리셋 목록.
- `apps/hub/src/lib/audio.ts`(western·hanbok 루프·시작음), `audioGarden.ts`(루프·시작음), `audioForge.ts`(feature), `audioFrost.ts`(winSmall·winBig).

## 측정 (하네스 D:/park/tgslot-wt/_qa/polish-laneD, 13종 같은 방식)
| 항목 | 값 | 목표 | 판정 |
|---|---|---|---|
| royal↔bell 코사인 | 기대감 0.623, 롤업 0.859, 큰 당첨 0.886, 작은 당첨 0.932, 피처 0.812, 스핀 0.808 | 기대감·롤업 < 0.90 | 통과 |
| 스핀 적분 LUFS | western −38.6, hanbok −37.3, garden −37.5 (전: −28.0~−31.5) | −38 ± 1.5 | 통과 |
| volcano 피처 | −22.9 LUFS, 피크 −4.8 dBFS (전 −28.4) | −22.4 ± 1, 피크 ≤ −1 | 통과(clang ×1.6 불필요) |
| aurora 작은/큰 | 최대 순간 −19.9 / −16.2 (+3.7 LU) | ≥ +2 LU | 통과 |
| 측정만: garden | 작은 −18.3 / 큰 −16.0 (+2.3) | — | 역전 아님 |
| 측정만: deepsea | −20.0 / −16.1 (+3.9) | — | 역전 아님 |
| 측정만: forge | −23.1 / −21.3 (+1.8) | — | 차이 작음, 고치지 않음 |

주의: loop.vol 만 낮추면 스핀 적분이 안 변했다(시작음이 지배). 명세의 «부족하면 spinStart 도 같은 배율»에 따라 western·hanbok·garden 시작음을 0.4~0.45 배율로 줄였다. 하네스의 western 전 값은 명세 −30.7 이 아니라 −28.0 으로 재측정됐다.

## QA
| ID | 결과 |
|---|---|
| D1 royal 소리 | 개발 스택 390×844: 진입 후 `getSoundPreset()==='royal'`, 스핀·프리스핀 강제(진입 팝업 확인), 콘솔 오류 0. 스크린샷 `_qa/polish-laneD/royal-feature.png` |
| D2 루프 음량 | 위 표, 통과 |
| D3 volcano 피처 | 위 표, 통과 |
| D4 aurora 당첨 | 위 표, 통과 |

## 검증
- `pnpm -r typecheck` 통과, game-sdk 테스트 147 통과, hub audio·board 테스트 82 통과(전체 실행 시 BoardBonus 2건이 병렬 부하로 5초 시간 초과, 단독 실행은 통과 — 소리와 무관).
- 개발 서버 PID 로 종료함.
