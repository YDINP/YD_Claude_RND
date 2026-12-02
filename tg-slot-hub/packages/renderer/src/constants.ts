/**
 * 렌더러 튜닝 상수. 매직 넘버는 전부 여기에 모은다.
 * 레이아웃 비율은 "심볼 한 변" 기준의 배수다 (해상도와 무관하게 같은 비례를 유지).
 */

/** 심볼 사이 간격 = 심볼 한 변 x 이 값. */
export const SYMBOL_GAP_RATIO = 0.06
/** 릴 영역과 프레임 테두리 사이 여백 = 심볼 한 변 x 이 값. */
export const FRAME_PADDING_RATIO = 0.1
/** 프레임 테두리 두께 = 심볼 한 변 x 이 값. */
export const FRAME_BORDER_RATIO = 0.05
/** 프레임 모서리 반경 = 심볼 한 변 x 이 값. */
export const FRAME_RADIUS_RATIO = 0.16
/**
 * 심볼 스프라이트가 셀 안에서 차지하는 비율. 1보다 작게 두어 숨 쉴 공간을 준다.
 * 심볼 PNG에도 가장자리 여백(약 8%×2)이 있어 0.86이면 보이는 크기가 칸의 68%였다(검수 R9,
 * «릴은 크게»). 0.92로 올려 약 7% 키웠다 — 이웃 칸과 겹치지 않는 선(7팩 390·430 확인).
 */
export const SYMBOL_FILL_RATIO = 0.92
/** 캔버스 최소 심볼 크기(px). 이보다 작아지면 심볼을 알아볼 수 없다. */
export const MIN_SYMBOL_SIZE = 24
/** 캔버스 최대 심볼 크기(px). 태블릿에서 과하게 커지는 것을 막는다. */
export const MAX_SYMBOL_SIZE = 200

/** 기본 스핀 길이(ms). 릴 1개 기준. */
export const DEFAULT_SPIN_DURATION_MS = 900
/** 릴 사이 정지 간격(ms). 왼쪽에서 오른쪽으로. */
export const DEFAULT_STAGGER_MS = 160
/** 첫 릴이 도는 최소 바퀴 수. 릴마다 1바퀴씩 더 돈다. */
export const BASE_REVOLUTIONS = 3
/**
 * 스핀을 시작할 때 모든 릴이 함께 뒤로 당기는 거리(심볼 단위, 위쪽).
 * 아래로 튕겨 나가기 직전의 반동이다. 레버를 당겼다 놓는 느낌을 준다.
 */
export const PULL_UP_SYMBOLS = 0.25
/** 뒤로 당기는 시간(ms). */
export const PULL_UP_MS = 110
/** 정지 직전에 아주 살짝 지나쳤다 돌아오는 거리(심볼 단위). 튕김이 아니라 마무리다. */
export const LANDING_SETTLE_SYMBOLS = 0.04
/** 마무리에 쓰는 시간(ms). */
export const LANDING_SETTLE_MS = 90
/** 마무리가 전체 스핀 시간에서 차지할 수 있는 최대 비율. 짧은 스핀에서 마무리가 잡아먹지 않게 한다. */
export const LANDING_SETTLE_MAX_PORTION = 0.3
/**
 * 마지막 릴이 완전히 멈춘 뒤(정착 트윈까지 끝난 뒤) 당첨 강조·심볼 fx·스프라이트 시트 재생·
 * 피처 배너 같은 승리 연출이 시작되기까지 두는 최소 숨 고르기 시간(ms, `normal` 기준). 사용자
 * 피드백: "각 연출은 릴스탑이 끝나고 나올 것" — "멈췄다"와 "터진다"가 같은 프레임 근처에서
 * 겹쳐 보이면 안 된다. 실제 스케일은 `SPIN_SPEED_PROFILES[speed].winStartDelayScale`이 정한다
 * (터보는 스핀 리듬 자체가 짧으니 이 여백도 비례해 줄인다). 스킵(스탑/탭/스페이스)으로 릴을
 * 곧장 스냅시킨 경우도 `showWins()`를 거치는 건 같으므로 이 여백이 동일하게 적용된다.
 */
export const WIN_START_DELAY_MS = 100

/**
 * 스핀 속도 프로파일. 프라그마틱 계열의 빠른 스핀/터보 스핀 관행을 따른다
 * (`docs/REFERENCE_PRAGMATIC.md` §3: 정지는 좌→우 순차, 릴당 0.1~0.2초 간격).
 *
 * - `normal`: 기본. 5릴 기준 총 1.65초.
 * - `quick`: 회전과 간격을 55%로 줄인다. 총 0.9초. 리듬은 그대로 남는다.
 * - `turbo`: 최소. 총 0.45초. 당김을 생략하고 릴이 거의 동시에 선다.
 *
 * `winHoldScale`은 승리 연출 A단계 홀드에 곱한다. 릴이 0.45초에 서는데 배당을 3초 붙들면
 * 빨라진 것이 하나도 없기 때문이다.
 */
export const SPIN_SPEED_PROFILES = {
  normal: {
    durationMs: DEFAULT_SPIN_DURATION_MS,
    staggerMs: DEFAULT_STAGGER_MS,
    pullUpMs: PULL_UP_MS,
    settleMs: LANDING_SETTLE_MS,
    winHoldScale: 1,
    winStartDelayScale: 1,
  },
  quick: { durationMs: 500, staggerMs: 88, pullUpMs: 60, settleMs: 60, winHoldScale: 1, winStartDelayScale: 0.7 },
  turbo: { durationMs: 380, staggerMs: 18, pullUpMs: 0, settleMs: 40, winHoldScale: 0.55, winStartDelayScale: 0.45 },
} as const

/** 아무것도 고르지 않았을 때의 스핀 속도. */
export const DEFAULT_SPIN_SPEED = 'normal'

/** 모션 축소 시 스핀 길이(ms). */
export const REDUCED_SPIN_DURATION_MS = 240
/** 모션 축소 시 릴 간격(ms). */
export const REDUCED_STAGGER_MS = 30
/** 모션 축소 시 전체 스핀이 넘으면 안 되는 상한(ms). */
export const REDUCED_TOTAL_CAP_MS = 300

/** 승리 라인을 한 줄씩 순환하는 주기(ms). */
export const WIN_CYCLE_MS = 900
/** 승리 심볼 펄스 최대 배율. */
export const WIN_PULSE_SCALE = 1.12
/** 펄스 1회 길이(ms). */
export const WIN_PULSE_MS = 420
/** 페이라인 선 두께(px). 심볼 크기와 무관하게 가늘게 유지한다. */
export const WIN_LINE_STROKE_PX = 3
/** 페이라인 선 불투명도. 심볼을 가리지 않도록 낮춘다. */
export const WIN_LINE_ALPHA = 0.6
/** 승리 심볼 테두리 두께(px). */
export const WIN_HIGHLIGHT_STROKE_PX = 2
/**
 * 승리 심볼 바깥 광채. 굵고 흐린 선부터 겹쳐 그려 블러 필터 없이 번짐을 흉내 낸다.
 * 색은 `palette.frame`(브라스)이라 페이라인 색과 달리 초록이 섞이지 않는다.
 */
export const WIN_GLOW_LAYERS = [
  { widthPx: 12, alpha: 0.1 },
  { widthPx: 7, alpha: 0.18 },
  { widthPx: 4, alpha: 0.3 },
] as const

/**
 * 승리 등급 문턱(총 베팅액 대비 배수). `docs/REFERENCE_PRAGMATIC.md` §2의 업계 관행 구간이다.
 * 배수가 큰 등급부터 검사해야 하므로 순서대로 읽을 것.
 */
export const WIN_TIER_MULTIPLIERS = { big: 10, mega: 20, epic: 50, max: 100 } as const

/** 총 배당이 베팅액의 이 배수 이상이면 빅윈(가장 낮은 등급) 이상이다. */
export const BIG_WIN_BET_MULTIPLIER = WIN_TIER_MULTIPLIERS.big
/** 코인 파티클 개수 상한. 저사양 기기 보호. */
export const MAX_COIN_PARTICLES = 60

/** 등급별 코인 샤워 세기(파티클 수). 등급이 오를수록 쏟아진다. */
export const COIN_COUNT_BY_TIER = { none: 0, big: 20, mega: 35, epic: 50, max: MAX_COIN_PARTICLES } as const

/** 색종이 개수. 최고 등급에서만 뿌린다. */
export const CONFETTI_COUNT = 36
/** 색종이 낙하 시간(ms). */
export const CONFETTI_FALL_MS = 2000
/** 색종이 색. 브라스 팔레트에 붉은/푸른 강조를 섞는다. */
export const CONFETTI_COLORS = ['#f4d98a', '#d8a94a', '#e0605c', '#4fc3d9', '#f2f4f8'] as const
/** 코인 파티클 낙하 시간(ms). */
export const COIN_FALL_MS = 1400

/** 유휴 상태에서 릴이 미세하게 흔들리는 진폭(심볼 단위). */
export const IDLE_AMPLITUDE_SYMBOLS = 0.012
/** 유휴 흔들림 왕복 주기(ms). */
export const IDLE_CYCLE_MS = 2200

/** 이미지 로딩 실패 시 그려 넣는 폴백 텍스처 한 변(px). */
export const FALLBACK_TEXTURE_SIZE = 256

/** 테마 파일 경로. `<baseUrl>/theme/theme.json`. */
export const THEME_FILE_PATH = 'theme/theme.json'

/** 가속 구간이 차지하는 시간 비율 (스핀 회전 시간 대비). */
export const ACCEL_TIME_RATIO = 0.45
/** 가속 구간이 소화하는 이동 거리 비율. 나머지는 감속 구간이 맡는다. */
export const ACCEL_DISTANCE_RATIO = 0.3
/** 모션 축소 시 승리 라인 순환 주기(ms). */
export const REDUCED_WIN_CYCLE_MS = 450
/** 컨테이너 크기를 잴 수 없을 때 쓰는 기본 폭(px). */
export const FALLBACK_CONTAINER_WIDTH = 320

/**
 * 프레임 아트 안에서 릴 창이 차지하는 비율. 프레임 이미지 크기 기준의 분수다.
 * `docs/ART_DIRECTION.md` §5의 x 8~92%, y 22~68%와 같은 값이고,
 * `theme.json`이 `frameLayout`을 주지 않을 때의 기본값이다.
 */
export const DEFAULT_FRAME_WINDOW = { x: 0.08, y: 0.22, w: 0.84, h: 0.46 } as const

/**
 * `fit: 'window'`에서 프레임이 컨테이너 폭을 넘어도 되는 비율.
 *
 * 기본 0 — **프레임은 좌우로 잘리지 않는다.** 예전 기본값 0.4는 릴 창을 컨테이너 폭까지
 * 키우는 대신 좌우 기둥과 레일을 컨테이너 밖으로 밀어냈고, 실제 화면에서 양옆이 잘려 보였다.
 * 창이 조금 좁아지더라도 아트가 온전히 보이는 쪽을 기본으로 삼는다.
 *
 * 0보다 크게 주면 그 비율만큼 다시 넘칠 수 있다. 잘림을 감수하고 릴을 키우려는 게임만 쓴다.
 */
export const DEFAULT_OVERFLOW_X = 0

/** 크로마키 판정: 초록 채널이 이 값보다 커야 후보가 된다. */
export const CHROMA_GREEN_MIN = 140
/** 크로마키 판정: 초록이 빨강·파랑보다 이만큼은 더 커야 한다. */
export const CHROMA_GREEN_DOMINANCE = 50

/** 반짝임 개수 하한. */
export const SPARKLE_MIN_COUNT = 6
/** 반짝임 개수 상한. 은은해야 하므로 낮게 잡는다. */
export const SPARKLE_MAX_COUNT = 10
/** 반짝임 최대 불투명도. 1이면 눈에 띄어 릴을 방해한다. */
export const SPARKLE_ALPHA = 0.5
/** 반짝임 1회 페이드 인/아웃 시간(ms). */
export const SPARKLE_FADE_MS = 1200
/** 반짝임 크기 범위(스프라이트 배율). */
export const SPARKLE_MIN_SCALE = 0.25
export const SPARKLE_MAX_SCALE = 0.6
/** 반짝임이 다시 나타나기까지의 최대 대기(ms). */
export const SPARKLE_MAX_DELAY_MS = 4200
/** 반짝임을 릴 창에서 밀어낼 때 두는 여유(창 크기 대비 비율). */
export const SPARKLE_WINDOW_MARGIN = 0.04
/** 반짝임 자리를 다시 뽑아 보는 최대 횟수. 못 찾으면 그 하나는 버린다. */
export const SPARKLE_PLACEMENT_ATTEMPTS = 12

/**
 * 승리 연출 A단계(전체 승리 동시 재생) 길이(ms). 등급 없는 보통 승리.
 * 실사용에서 순환이 빠르다는 지적을 받아 기존 900ms에서 1.4배로 늘렸다.
 */
export const PHASE_ALL_MS = 1260
/** BIG 등급의 A단계 길이(ms). 카운터가 올라갈 시간을 준다. */
export const PHASE_ALL_BIGWIN_MS = 2240
/** MEGA 이상의 A단계 길이(ms). 숫자가 클수록 천천히 올라가야 무게감이 산다. */
export const PHASE_ALL_MEGA_MS = 3080
/**
 * 짧은 연출(`presentation: 'brief'`, 오토스핀용) A단계 홀드에 곱하는 배율.
 * 기준은 등급별 길이가 아니라 **보통 승리의 A단계 길이**(`PHASE_ALL_MS`)다 — 빅윈/메가에서도
 * 같은 길이로 스쳐 지나가야 "짧게 1회"라는 약속(총 1.2초 이내, 터보 0.6초 이내)을 지킬 수 있다.
 * 속도 프로파일의 `winHoldScale`은 그 위에 그대로 곱해진다.
 */
export const BRIEF_PHASE_ALL_SCALE = 0.6
/**
 * 당첨이 둘 이상일 때 A단계에서 총합이 다 굴러간 뒤 머무는 시간(ms).
 * 롤업이 홀드 전체를 쓰면 최종값에 닿는 순간 라인 순환으로 넘어가 총합이 거의 안 보였다.
 */
export const PHASE_ALL_MULTI_DWELL_MS = 1200
/** 승리 연출 B단계(라인 하나씩) 한 스텝 길이(ms). 허브 문구를 읽을 시간을 준다. */
export const PHASE_LINE_MS = 1900
/** 라인이 바뀔 때 겹쳐 넘기는 시간(ms). */
export const PHASE_CROSSFADE_MS = 220
/** 연출 중 참여하지 않는 심볼의 불투명도. */
export const DIM_ALPHA = 0.5

/** fx에서 길이를 지정하지 않았을 때의 기본값(ms). */
export const FX_DEFAULT_DURATION_MS = 700
/** 내장 폴백 pulse의 주기(ms). 업계 관행 0.4~0.6초의 중간값. */
export const BUILTIN_PULSE_MS = 500
/** `flash`의 기본 구획 수. 1이면 심볼 전체가 한 번에 깜빡인다. */
export const FX_DEFAULT_SEGMENTS = 1
/** `flash` 구획 사이 지연(ms). 위에서 아래로 훑는 리듬을 만든다. */
export const FX_SEGMENT_DELAY_MS = 120
/** 구획 수 상한. 심볼 하나에 스프라이트를 무한정 쌓지 않는다. */
export const FX_MAX_SEGMENTS = 6
/** `pulse` 기본 배율. */
export const FX_DEFAULT_PULSE_SCALE = 1.12
/** `shine` 기본 기울기(도). */
export const FX_DEFAULT_SHINE_ANGLE = 25
/** `wobble` 기본 회전 폭(도). */
export const FX_DEFAULT_WOBBLE_DEGREES = 12
/** `bounce` 기본 이동량(심볼 높이 대비). */
export const FX_DEFAULT_BOUNCE_PX = 0.08
/** `burst` 기본 파티클 수. */
export const FX_DEFAULT_BURST_PARTICLES = 24
/** `burst` 파티클 수 상한. 저사양 기기 보호. */
export const FX_MAX_BURST_PARTICLES = 40
/** `glow` 기본 색. 팔레트를 못 읽는 자리에서 쓰는 브라스. */
export const FX_DEFAULT_GLOW_COLOR = '#f4d98a'
/** `flash` 스태거가 켜졌을 때 심볼 사이 지연(ms). */
export const FX_STAGGER_STEP_MS = 90

/** 프리스핀 중 스핀이 빨라지는 배수. 1보다 작으면 짧아진다. */
export const FAST_SPIN_FACTOR = 0.8

/** 스캐터 트리거 연출(파티클이 가운데로 모이는 구간) 길이(ms). */
export const PHASE_FEATURE_MS = 900
/** 스캐터 자리에서 가운데로 날아가는 파티클 수(자리 하나당). */
export const SCATTER_BURST_PARTICLES = 8
/** 스캐터를 감싸는 금빛 링의 두께(px). */
export const SCATTER_RING_STROKE_PX = 3
/** 스캐터 링이 심볼보다 커지는 배수. */
export const SCATTER_RING_SCALE = 0.62
/** 스캐터 링 맥동 주기(ms). */
export const SCATTER_RING_PULSE_MS = 700

/** 프리스핀 중 릴 창 테두리에 입히는 금빛 두께(px). */
export const FREE_SPINS_EDGE_STROKE_PX = 4
/** 프리스핀 테두리 불투명도. */
export const FREE_SPINS_EDGE_ALPHA = 0.55

/**
 * 프리스핀 진입/이탈 전환 — 화면 전체를 완전히 가리는 커튼 3단계(ms, normal 속도 기준).
 * (a) 덮기: 불투명 커튼이 알파 0→1로 캔버스 전체를 완전히 가린다.
 * (b) 배너: 완전히 가려진 채로 배경/모드를 갈아 끼우고 그 상태를 붙들어 둔다.
 * (c) 걷기: 커튼이 알파 1→0으로 걷히며 새 모드가 드러난다.
 * 셋을 더하면 normal 기준 1.5초다. 반투명 와이프로 스치듯 지나가던 예전 연출을 대신한다.
 */
export const MODE_COVER_IN_MS = 380
export const MODE_BANNER_MS = 700
/**
 * 커튼이 걷히는 구간(ms) — **클립이 없을 때의 길이이자, 있을 때의 하한**이다.
 *
 * 클립이 `durationMs`를 선언하면 걷기가 «클립을 끝까지 재생할 만큼»으로 늘어나므로
 * 이 값이 곧 걷기 길이인 것은 단색 커튼 전환뿐이다.
 *
 * 예전에 «500ms 이상 금지»라고 적어 둔 근거(복귀 클립의 커버 유지 시간 sheriff 0.50s ·
 * royal 0.60s · fruit 0.70s · shiba 1.35s)는 **더는 그대로 적용되지 않는다.** 그 경고는
 * 커튼이 클립보다 오래 남아 걷히는 도중 맨 화면이 드러나던 구조를 전제했는데, 지금은
 * 클립이 화면을 가린 순간 커튼이 물러나고(`CURTAIN_RETIRE_MS`) 걷는 일은 클립의 그림이 한다.
 * 그래도 이 값을 올릴 때는 클립 없는 팩(classic-777)의 전환 길이가 함께 늘어난다는 점을 볼 것.
 */
export const MODE_COVER_OUT_MS = 420

/**
 * 스핀 속도별 전환 길이 배율. quick/turbo에서도 화면 전환 자체는 체감이 빨라야 스핀 리듬과
 * 어긋나지 않는다 — 세 구간 모두 같은 배율로 줄인다(비율은 유지).
 */
export const MODE_TRANSITION_SPEED_SCALE = { normal: 1, quick: 0.7, turbo: 0.45 } as const

/**
 * 모션 축소 시 전환 — 애니메이션(덮기/걷기)은 최소로 줄이고 배너만 짧게 유지한다.
 * 셋을 더해도 400ms를 넘지 않는다.
 */
export const REDUCED_MODE_COVER_IN_MS = 60
export const REDUCED_MODE_BANNER_MS = 280
export const REDUCED_MODE_COVER_OUT_MS = 60

/** 커튼 색. 게임 테마와 무관하게 항상 읽히도록 어두운 중립색을 쓴다. */
export const MODE_CURTAIN_COLOR = '#0b0b12'
/** 프리스핀 배경 이미지가 없을 때 덧씌우는 금빛 틴트의 불투명도. */
export const MODE_TINT_ALPHA = 0.22

/**
 * 스킵했을 때 마지막 릴이 자리를 잡기까지의 시간(ms).
 *
 * 남은 회전을 **훑지 않는다.** 릴은 곧장 정지 위치 바로 위에 붙고 이 시간 안에 내려앉는다.
 * 예전에는 남은 거리를 260ms에 몰아 지나갔는데, 스트립이 길면 그동안 심볼이 통째로 흘러
 * "다시 돌다 멈춘다"로 보였다. 스냅은 거리와 무관하므로 그 착시가 생기지 않는다.
 */
export const SKIP_SETTLE_MS = 120
/** 스킵 시 릴 사이 착지 간격(ms). 왼쪽부터 순서대로 내려앉게 한다. */
export const SKIP_STAGGER_MS = 40
/** 스킵 착지에서 정지 위치 위로 띄웠다가 내려오는 거리(심볼 단위). 재가속 없이 내려앉기만 한다. */
export const SKIP_SETTLE_SYMBOLS = 0.06
/**
 * 스킵한 스핀의 변형 1단계 길이(ms).
 * 변형을 통째로 건너뛰고 최종 그리드를 덮으면 멈춘 릴에서 심볼이 «툭 바뀌는» 오류처럼 보인다.
 * 그래서 건너뛰지 않고 이 길이로 압축해 뒤집기·확장이 보이게 한다.
 */
export const SKIP_MUTATION_MS = 260

/**
 * 변형(뮤테이션) 연출 길이(ms). 종류마다 다른 이유가 있다.
 * 확장 와일드는 릴 한 줄이 통째로 자라므로 가장 길고, 승급은 크로스페이드뿐이라 짧다.
 */
export const MUTATION_MS_BY_TYPE = {
  mystery: 600,
  expandWild: 700,
  upgrade: 550,
  randomWild: 650,
} as const

/** 모션 축소 시 변형 1단계 길이(ms). 결과만 보여주고 넘어간다. */
export const REDUCED_MUTATION_MS = 200

/**
 * 단계 시작 기준으로 텍스처를 갈아 끼우는 시점의 비율.
 *
 * 뒤집기·크로스페이드는 한가운데에서 바꿔야 "변했다"가 읽힌다.
 * 낙하는 떨어지는 것 자체가 와일드라 시작하자마자 바꾼다.
 */
export const MUTATION_COMMIT_RATIO = {
  mystery: 0.5,
  expandWild: 0.55,
  upgrade: 0.5,
  randomWild: 0,
} as const

/** 와일드가 칸마다 차례로 떨어지는 간격(ms). */
export const MUTATION_DROP_STAGGER_MS = 90
/** 칸 사이 지연이 단계 길이에서 차지할 수 있는 최대 비율. */
export const MUTATION_MAX_STAGGER_PORTION = 0.4
/** 와일드가 떨어지기 시작하는 높이(심볼 한 변 대비). */
export const MUTATION_DROP_HEIGHT_SYMBOLS = 1.6
/** 낙하 착지 먼지 파티클 수(칸 하나당). */
export const MUTATION_DUST_PARTICLES = 10
/** 미스터리 리빌·승급에서 터지는 금빛 파티클 수(칸 하나당). */
export const MUTATION_BURST_PARTICLES = 14
/** 변형 파티클이 날아가는 거리 = 심볼 한 변 x 이 값. */
export const MUTATION_PARTICLE_DISTANCE_RATIO = 0.8
/** 확장 와일드 기둥의 최대 불투명도. */
export const MUTATION_COLUMN_ALPHA = 0.55
/** 확장 와일드 기둥이 릴 폭보다 넓어지는 배수. */
export const MUTATION_COLUMN_WIDTH_SCALE = 1.35

/** ways 게임에서 `ways.betDivisor`를 읽지 못했을 때의 기본 배당 단위. 엔진 기본값과 같다. */
export const DEFAULT_WAYS_BET_DIVISOR = 25

/**
 * 전환 클립(모드 전환 커튼 위에서 재생하는 애니메이션 WebP) 상수.
 *
 * 클립은 전환을 **늘리지 않는다** — 다만 «덮기» 구간만은 클립이 정한다. 애니메이션 WebP는
 * 탐색도 배속도 없어 언제나 처음부터 돌기 때문에, 화면이 갈리는 순간을 가리려면 클립이
 * 완전히 불투명해질 때까지 덮기를 늘리는 수밖에 없다(테마의 `opaqueMs`).
 */
/**
 * 차폐 구간(배너)이 이보다 짧으면 클립을 아예 틀지 않고 지금까지의 단색 커튼으로 남는다.
 * normal 700ms·quick 490ms는 통과하고 turbo 315ms·모션 축소 280ms는 걸러진다 —
 * 그 아래에서는 연출이 한 번 번쩍이고 사라져 오히려 산만하다.
 */
export const MODE_CLIP_MIN_COVERED_MS = 420
/**
 * 클립이 화면을 가린 뒤 단색 커튼이 물러나는 데 걸리는 시간(ms).
 *
 * 커튼은 클립이 덮기 전까지의 안전망일 뿐이라, 덮은 뒤에는 비켜 줘야 클립이 제 그림으로
 * 걷힐 때 뒤가 드러난다. 이 하강은 클립에 가려 보이지 않으므로 짧아도 된다 — 다만 0이 아닌
 * 이유는 클립이 반투명하게 덮는 순간과 겹칠 때 경계가 튀지 않게 하기 위해서다.
 */
export const CURTAIN_RETIRE_MS = 160
/**
 * 클립이 화면에서 사라지는 데 걸리는 시간(ms). 전환의 **맨 끝**에 붙는다.
 *
 * 클립이 불투명하게 끝나는 종류(진입 — 총구가 화면을 가린 채 끝난다)가 툭 끊기지 않게 하는
 * 마무리다. 제 그림으로 이미 걷힌 클립(복귀)에는 이 구간에 남은 것이 없어 무해하다.
 * 걷기 구간이 클립 길이만큼 늘어나도 이 값은 그대로다 — 길게 내리면 반투명이 겹쳐
 * 뒤가 미리 비친다.
 */
export const CLIP_FADE_MS = 420
/**
 * 정지 그림 전환(`still: true`)의 기본값. 영상 대신 Codex로 그린 9:16 그림 한 장을 코드로 살짝 움직인다.
 * - 전체 길이(`durationMs`가 없을 때) 1.8초, 덮는 시각(`opaqueMs`가 없을 때) = 나타남이 끝나는 280ms.
 * - 크기 1.00 → 1.06(전체 길이에 걸쳐 sine.out), 가장자리 흰 빛 0 → 0.35(600ms) → 0(끝).
 * 모션 축소면 크기 1.0·빛 0으로 나타남·사라짐만 한다(접지 않는다).
 */
export const STILL_DEFAULT_MS = 1800
export const STILL_FADE_IN_MS = 280
export const STILL_SCALE_TO = 1.06
export const STILL_GLOW_MAX = 0.35
export const STILL_GLOW_PEAK_MS = 600
/** 가장자리 빛 두께: 그림 짧은 변 대비(흐림 반경 8%, 퍼짐 2%). */
export const STILL_GLOW_BLUR_RATIO = 0.08
export const STILL_GLOW_SPREAD_RATIO = 0.02

/**
 * 재사용 풀 상한.
 *
 * 상한이 하는 일은 두 가지다. 하나는 상주 메모리를 예측 가능하게 만드는 것 —
 * 최악의 경우가 곧 이 숫자다. 다른 하나는 이상 상황에서 풀이 조용히 부풀지 않게 하는 것이다.
 * 상한을 넘겨 돌아온 것은 보관하지 않고 그 자리에서 파괴한다.
 */
/** 변형 파티클 보관 상한(개). 5x3 격자가 통째로 미스터리로 뒤집히는 최악을 담는다. */
export const MUTATION_SPRITE_POOL_MAX = 240
/**
 * 동시에 화면에 떠 있을 수 있는 승리 파티클 총량(개).
 * 코인 60 + 색종이 36 + 스캐터 흡입이 한꺼번에 겹치면 상한 없이 140개를 넘던 자리다.
 * 넘치는 몫은 조용히 깎인다 — 개수만 줄고 연출은 그대로 나온다.
 */
export const MAX_LIVE_PARTICLES = 120
/**
 * 참조가 끊긴 시트를 몇 벌까지 들고 있을지.
 * 아틀라스 한 장이 768x768(약 2.25MB)이라 이 숫자가 곧 상주 GPU 메모리의 상한이다.
 * 게임 하나가 시트 3벌을 쓰므로 두 게임 분량을 남겨 로비-게임 왕복에서 다시 받지 않게 한다.
 */
export const SHEET_TEXTURE_CACHE_CAPACITY = 6
/**
 * 심볼 연출 덧그림 보관 상한(개).
 * 이긴 칸마다 광채 1개와 파티클 최대 40개(`FX_MAX_BURST_PARTICLES`)가 붙는다.
 * 흔한 승리(3~5칸 x 기본 24개)를 담고, 격자 전체가 이기는 극단은 상한을 넘겨 그때만 버린다.
 */
export const FX_SPRITE_POOL_MAX = 180
/**
 * 띠+마스크 쌍 보관 상한(개).
 * 칸마다 빛줄기 1쌍 또는 분할 flash 최대 6쌍(`FX_MAX_SEGMENTS`)이 붙는다.
 */
export const FX_OVERLAY_POOL_MAX = 48

/**
 * 릴 창 뒤 패널(스크림)의 기본값.
 *
 * 밝은 배경 아트(벚꽃·석양) 위에서 심볼이 묻히는 것을 막는 최소한의 대비다.
 * 더 어둡게 하면 배경 아트가 죽고, 더 옅게 하면 심볼 테두리가 배경에 섞인다.
 * 게임별로 다르게 하고 싶으면 theme.json의 `reelBackdrop`으로 덮어쓴다.
 */
export const REEL_BACKDROP_COLOR = '#000000'
/** 기본 불투명도. 0이면 그리지 않는다. */
export const REEL_BACKDROP_ALPHA = 0.35
/** 기본 모서리 반경 = 심볼 한 변 x 이 값. */
export const REEL_BACKDROP_RADIUS_RATIO = 0.08
/** 기본 안쪽 여백 = 심볼 한 변 x 이 값. 0이면 릴 창과 정확히 같은 사각형이다. */
export const REEL_BACKDROP_INSET_RATIO = 0

/**
 * 기대감 연출(«쪼는 맛»): 스캐터가 트리거 직전 개수까지 먼저 떨어지면 남은 릴이 감속하며 천천히 선다.
 * 결과(정지 위치)는 그대로고 시간만 늘어난다. 아래 값은 `normal` 기준이다.
 *
 * - 대상 릴 순번 `i`(0부터)의 추가 시간 = min(`ANTICIPATION_REEL_CAP_MS`, `BASE + GROWTH × i`) — 뒤 릴일수록 길다.
 * - 한 판의 추가 시간 합이 `ANTICIPATION_TOTAL_CAP_MS`를 넘으면 전부 같은 비율로 줄인다(순서는 유지).
 */
export const ANTICIPATION_BASE_MS = 1300
export const ANTICIPATION_GROWTH_MS = 150
export const ANTICIPATION_REEL_CAP_MS = 1600
export const ANTICIPATION_TOTAL_CAP_MS = 4000
/** 속도 프로파일별 기대감 배율. 터보는 리듬을 깨지 않도록 끈다. 모션 축소도 끈다. */
export const ANTICIPATION_SPEED_SCALE = { normal: 1, quick: 0.55, turbo: 0 } as const
/**
 * 기대 창(앞 릴이 선 뒤 이 릴이 서기까지) 가운데 마지막 «크롤» 구간이 차지하는 비율. 나머지 앞부분은 감속이다.
 * 크롤 구간에서는 심볼이 한 칸씩 «툭, 툭» 넘어간다.
 */
export const ANTICIPATION_CRAWL_PORTION = 0.55
/** 크롤 한 칸 안에서 실제로 움직이는 몫. 남는 시간은 멈춘 듯 머문다. */
export const ANTICIPATION_STEP_MOVE_PORTION = 0.42
/** 크롤 칸 수를 정하는 기준 길이(ms). 크롤 구간이 짧으면 칸 수가 줄어든다. */
export const ANTICIPATION_STEP_TARGET_MS = 280
export const ANTICIPATION_MAX_CRAWL_STEPS = 3
/** 감속이 끝나는 속도 = 이 값 ÷ 크롤 한 칸 길이(칸/ms). 크롤 첫 칸으로 자연스럽게 이어지게 한다. */
export const ANTICIPATION_CRAWL_ENTRY_SPEED = 1.6
/** 기대 릴이 감속 전까지 내는 최고 속도가 보통 릴의 이 비율 이상이 되도록 바퀴를 더한다(느리게 도는 착시 방지). */
export const ANTICIPATION_MIN_SPEED_RATIO = 0.9
/** 바퀴를 더하는 상한. */
export const ANTICIPATION_MAX_EXTRA_TURNS = 24
/** 기대 중 나머지 릴·배경을 덮는 어둠의 불투명도. «살짝» 어둡게만 한다. */
export const ANTICIPATION_DIM_ALPHA = 0.42
/** 기대 기둥 안쪽 빛의 불투명도. */
export const ANTICIPATION_PILLAR_ALPHA = 0.16
/** 기대 기둥 테두리 광채. 굵고 흐린 선부터 겹친다(블러 필터 없이). 마지막 한 줄은 흰 심지다. */
export const ANTICIPATION_GLOW_LAYERS = [
  { widthPx: 22, alpha: 0.14, white: false },
  { widthPx: 12, alpha: 0.28, white: false },
  { widthPx: 5, alpha: 0.75, white: false },
  { widthPx: 2, alpha: 0.9, white: true },
] as const
/** 어둠·기둥이 들어오는 시간(ms). */
export const ANTICIPATION_FADE_IN_MS = 160
/** 기둥 맥동·떨어진 스캐터 맥동의 반주기(ms). */
export const ANTICIPATION_PULSE_MS = 320
/** 떨어진 스캐터가 맥동하며 커지는 배율. */
export const ANTICIPATION_PULSE_SCALE = 1.12
/** 트리거가 완성됐을 때 터지는 반짝임 길이(ms). */
export const ANTICIPATION_HIT_MS = 420
/** 빗나갔을 때 조용히 꺼지는 시간(ms). */
export const ANTICIPATION_MISS_FADE_MS = 260

/**
 * 연쇄 1단계의 기본 길이(ms): 강조 → 팝 → 낙하. 행은 속도 프로파일과 모션 축소다.
 * 12연쇄 합이 normal 13s / quick 9s / turbo 5s / 축소 2.4s를 넘지 않는다(테스트 고정).
 * 보통 속도에서 어느 클러스터가 터지는지 읽히도록 강조를 길게 둔다(사용자 지적: 너무 빨리 터짐).
 */
export const CASCADE_PHASE_MS = {
  normal: { highlightMs: 900, popMs: 300, dropMs: 420 },
  quick: { highlightMs: 600, popMs: 200, dropMs: 300 },
  turbo: { highlightMs: 260, popMs: 140, dropMs: 220 },
  reduced: { highlightMs: 100, popMs: 0, dropMs: 80 },
} as const
/** 이 인덱스(0부터)부터 단계마다 줄인다. 3단계부터다. */
export const CASCADE_DECAY_FROM_INDEX = 3
/** 단계마다 곱하는 배율. */
export const CASCADE_DECAY = 0.85
/** 줄여도 그 행 기본의 이 배율 아래로는 내려가지 않는다. */
export const CASCADE_FLOOR_RATIO = 0.4
/** 낙하에서 릴마다 늦게 출발하는 간격(ms). */
export const CASCADE_DROP_STAGGER_MS = 30
/** 스태거가 낙하 시간에서 차지할 수 있는 최대 몫. 나머지는 실제 이동이다. */
export const CASCADE_MAX_STAGGER_PORTION = 0.3
/** STOP 압축: 단계 길이 = clamp(BUDGET / 남은 단계 수, MIN, MAX). */
export const CASCADE_SKIP_BUDGET_MS = 1200
export const CASCADE_SKIP_MIN_MS = 90
export const CASCADE_SKIP_MAX_MS = 220
/** 압축한 단계에서 낙하가 차지하는 몫과 하한(ms). 낙하는 압축해도 위치 트윈이다. */
export const CASCADE_SKIP_DROP_PORTION = 0.5
export const CASCADE_SKIP_MIN_DROP_MS = 45
/** 압축한 단계에서 팝이 차지하는 몫. 남는 시간은 강조다. */
export const CASCADE_SKIP_POP_PORTION = 0.2
/** 강조 중 이긴 심볼이 부푸는 배율. */
export const CASCADE_HIGHLIGHT_SCALE = 1.1
/** 강조 구간 중 히트 연출(펄스 1회)이 차지하는 비율. 나머지는 멈춰서 보여 주는 딜레이다. */
export const CASCADE_HIT_PORTION = 0.6
/** 터진 칸 하나에서 흩어지는 파편 수. */
export const CASCADE_DEBRIS_PER_CELL = 6
/** 클러스터 외곽선 두께(px). */
export const CASCADE_OUTLINE_STROKE_PX = 3

// ------------------------------------------------------------------ 회전 연쇄(turning-toy-box)

/**
 * 회전 연쇄 1단계의 기본 길이(ms): 강조(왼쪽 열부터 차례로) → 빠짐 → 상자 회전 → 멈춤 → 낙하(+ 한 바퀴면 뚜껑·열쇠).
 * 행은 속도 프로파일·모션 축소, `under`는 스핀 총액이 베팅 미만일 때 normal 대신 쓰는 짧은 열이다(그 스핀 전체에 한 번 정한다).
 * 12단계 합(한 바퀴 제외) normal ≤ 17s · quick ≤ 12.5s · turbo ≤ 7.5s · 축소 ≤ 3.5s, under 1회전 ≤ 1.1s(테스트 고정).
 * 회전은 0.45초 이하, 연속 회전 사이 멈춤 0.15초(기획서 §7-3).
 */
export const TURN_PHASE_MS = {
  normal: { highlightMs: 760, popMs: 260, turnMs: 450, pauseMs: 150, dropMs: 380, lapMs: 500, sweepMs: 60 },
  quick: { highlightMs: 520, popMs: 180, turnMs: 340, pauseMs: 110, dropMs: 280, lapMs: 380, sweepMs: 45 },
  turbo: { highlightMs: 240, popMs: 120, turnMs: 220, pauseMs: 70, dropMs: 200, lapMs: 240, sweepMs: 25 },
  reduced: { highlightMs: 100, popMs: 0, turnMs: 160, pauseMs: 0, dropMs: 80, lapMs: 120, sweepMs: 0 },
  // 베팅 미만 판(당첨의 81%)이 게임 리듬을 정한다. 실측 1회전 2.78s·2회전 3.87s(게이트 2.7·3.8)라 단계당 약 0.1초 더 줄였다(QA 2차).
  under: { highlightMs: 240, popMs: 110, turnMs: 300, pauseMs: 90, dropMs: 200, lapMs: 300, sweepMs: 30 },
} as const
/** 4번째 단계부터 강조·빠짐·낙하가 줄어드는 하한(그 행 기본의 배율). 감쇠 자체는 연쇄와 같다(`CASCADE_DECAY`). */
export const TURN_FLOOR_RATIO = 0.4
/** 회전은 너무 빠르면 방향을 못 읽는다 — 하한을 따로 둔다. 멈춤·한 바퀴는 줄이지 않는다. */
export const TURN_SPIN_FLOOR_RATIO = 0.6
/** STOP 압축: 강조+빠짐+낙하 = clamp(BUDGET / 남은 단계 수, MIN, MAX), 회전 = clamp(같은 몫, ROTATE_MIN, ROTATE_MAX), 한 바퀴 LAP. */
export const TURN_SKIP_BUDGET_MS = 1200
export const TURN_SKIP_MIN_MS = 90
export const TURN_SKIP_MAX_MS = 220
export const TURN_SKIP_MS = [60, 120] as const
export const TURN_SKIP_LAP_MS = 150
/** STOP 뒤 남은 단계 전체가 넘지 않을 합(ms). 넘으면 모든 구간을 같은 비율로 줄인다. */
export const TURN_SKIP_TOTAL_MAX_MS = 3000
/** 회전이 멈출 때 제자리 장난감이 «털썩» 내려앉는 깊이(심볼 크기 배율, 약 2~4px). */
export const TURN_THUD_RATIO = 0.05
/** 회전 직후 왼쪽 가장자리 «▶» 표시 시간. */
export const TURN_ARROW_MS = 300
/** 연쇄 중 스캐터 2장 + 다음 단계가 있으면 다음 낙하를 이만큼 느리게(실제 판 상태로만). */
export const TURN_SCATTER_TEASE_SLOW = 1.5
/** 상자 테두리 두께(심볼 크기 배율). 창 안쪽 가장자리를 쓴다. */
export const TOY_BOX_RIM_RATIO = 0.07
