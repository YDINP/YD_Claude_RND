import { z } from 'zod'

/**
 * `games/<id>/theme/theme.json`의 스키마 — **게임 팩 아트 계약의 단일 출처**다.
 *
 * 렌더러(`packages/renderer/src/theme.ts`)는 이 스키마를 그대로 재수출해서 쓰고,
 * URL 해석(`resolveAssetUrl`)과 런타임 폴백은 렌더러 쪽에 남는다. 여기에는 **파일의 모양**만 둔다.
 * 경로 값은 전부 `theme.json` 파일 기준 상대 경로다.
 */

const ColorSchema = z
  .string()
  .trim()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/, '색은 #RGB, #RRGGBB, #RRGGBBAA 형식이어야 한다')

export const ThemePaletteSchema = z.object({
  frame: ColorSchema,
  reelBg: ColorSchema,
  winLine: z.array(ColorSchema).min(1),
  text: ColorSchema,
})
export type ThemePalette = z.infer<typeof ThemePaletteSchema>

export const SFX_KEYS = ['spin', 'stop', 'win', 'bigwin'] as const
export type SfxKey = (typeof SFX_KEYS)[number]

/** 효과음 URL 묶음. 파일이 없는 키는 아예 빼는 것이 규약이라 전부 optional이다. */
export const SfxSchema = z.object({
  spin: z.string().min(1).optional(),
  stop: z.string().min(1).optional(),
  win: z.string().min(1).optional(),
  bigwin: z.string().min(1).optional(),
})

/** 효과음 합성 프리셋. 허브 `audio.ts`의 레시피 표 키와 같아야 한다. */
export const SOUND_PRESETS = ['bell', 'fruit', 'western', 'shrine', 'clockwork', 'candy', 'deepsea', 'hanbok', 'idol', 'forge', 'garden', 'frost', 'royal', 'arcade', 'teahouse', 'toybox'] as const
export type SoundPreset = (typeof SOUND_PRESETS)[number]

/** 게임별 소리 세트. 없으면 허브 기본(`bell`). `sfx` URL이 있으면 그 키만 파일이 대신한다. */
export const SoundSchema = z.object({
  preset: z.enum(SOUND_PRESETS),
})
export type SoundConfig = z.infer<typeof SoundSchema>

const FractionSchema = z.number().min(0).max(1)

/** 프레임 이미지 안에서 릴 창이 차지하는 영역. 프레임 크기에 대한 분수다. */
export const FrameWindowSchema = z
  .object({
    x: FractionSchema,
    y: FractionSchema,
    w: z.number().gt(0).max(1),
    h: z.number().gt(0).max(1),
  })
  .superRefine((window, ctx) => {
    if (window.x + window.w > 1) {
      ctx.addIssue({ code: 'custom', message: `창이 오른쪽으로 넘친다: x(${window.x}) + w(${window.w}) > 1`, path: ['w'] })
    }
    if (window.y + window.h > 1) {
      ctx.addIssue({ code: 'custom', message: `창이 아래로 넘친다: y(${window.y}) + h(${window.h}) > 1`, path: ['h'] })
    }
  })
export type FrameWindow = z.infer<typeof FrameWindowSchema>

/** 프레임 아트의 배치 정보. 지금은 릴 창 하나뿐이다. */
export const FrameLayoutSchema = z.object({
  window: FrameWindowSchema,
  /** 심볼 사이 간격(심볼 크기 대비). 없으면 렌더러 기본값. 6릴 팩이 좁힐 때 쓴다. */
  gapRatio: z.number().min(0).max(0.2).optional(),
  /**
   * 세로 프레임이 짧은 화면에서 위아래로 캔버스 밖에 나가도 되는 비율(프레임 높이 대비, 0~0.4).
   * 높이 상한이 «프레임 전체»에서 «프레임 × (1 − 이 값)»으로 풀려 창이 덜 줄어든다. 없거나 0이면 지금과 같다.
   */
  verticalBleed: z.number().min(0).max(0.4).optional(),
})
export type FrameLayout = z.infer<typeof FrameLayoutSchema>

/** 심볼 연출 종류. 각 타입이 쓰는 추가 필드는 아래 스키마의 주석을 볼 것. */
export const FX_TYPES = [
  'pulse',
  'shine',
  'wobble',
  'bounce',
  'burst',
  'glow',
  'flash',
  'spin',
  /** 스프라이트 시트 재생. `theme.sheets[symbol].win`이 있어야 동작한다. */
  'sheet',
] as const
export type FxType = (typeof FX_TYPES)[number]

/**
 * 심볼 연출 1개. 모든 필드가 선택이고 빠진 값은 렌더러의 `resolveFxEffect`가 채운다.
 * 타입별로 쓰는 필드가 다르지만, 게임 팩 작성자가 외우기 쉽도록 한 덩어리로 둔다.
 */
export const FxEffectSchema = z.object({
  type: z.enum(FX_TYPES),
  /** 공통. 1회 재생 길이(ms). */
  durationMs: z.number().positive().optional(),
  /** 공통. 반복 여부. 기본 true. */
  loop: z.boolean().optional(),
  /** 공통. 0~1 진폭 배수. 기본 1. */
  intensity: z.number().min(0).max(1).optional(),
  /** `pulse`. 최대 배율. */
  scale: z.number().positive().optional(),
  /** `shine`. 빛줄기 기울기(도). */
  angle: z.number().optional(),
  /** `wobble`. 좌우 회전 폭(도). */
  degrees: z.number().positive().optional(),
  /** `bounce`. 위아래 이동량(심볼 높이 대비 비율). */
  px: z.number().positive().optional(),
  /** `burst`. 파티클 개수. */
  particles: z.number().int().positive().optional(),
  /** `glow`. 광채 색. */
  color: ColorSchema.optional(),
  /** `flash`. 심볼마다 시작을 어긋나게 할지. */
  stagger: z.boolean().optional(),
  /** `flash`. 심볼을 가로 띠 N개로 나눠 위에서 아래로 훑는다. */
  segments: z.number().int().positive().optional(),
  /** 유한 반복 횟수. 다 돌면 멈춰 있는다. 없으면 `loop`를 따른다. */
  repeat: z.number().int().nonnegative().optional(),
})
export type FxEffect = z.infer<typeof FxEffectSchema>

/** `FxEffectSchema`가 아는 필드 이름 전부. 팩 검사기가 오타난 필드를 짚는 데 쓴다. */
export const FX_EFFECT_FIELDS = Object.keys(FxEffectSchema.shape)

/** 심볼 1개의 트리거별 연출. 지금은 승리(`win`)만 쓴다. */
export const FxSymbolSchema = z.object({ win: z.array(FxEffectSchema).optional() })
export type FxSymbol = z.infer<typeof FxSymbolSchema>

/** 심볼 id -> 연출. `default` 키는 항목이 없는 심볼 전부에 적용된다. */
export const FxMapSchema = z.record(z.string().min(1), FxSymbolSchema)
export type FxMap = z.infer<typeof FxMapSchema>

/** `fx` 맵에서 심볼 id가 아니라 "나머지 전부"를 뜻하는 예약 키. */
export const FX_DEFAULT_KEY = 'default'

/**
 * `games/<id>/art/fx.json`의 스키마. 손으로 쓰는 **연출 원본**이고,
 * `theme-gen`이 이 값을 `theme.json`의 `fx`로 병합한다 (`tools/theme-gen`의 `applyThemeUpdate`).
 * 파일이 없으면 `theme.json`에 이미 들어 있는 `fx`를 그대로 쓴다.
 */
export const ArtFxFileSchema = z.object({ fx: FxMapSchema })
export type ArtFxFile = z.infer<typeof ArtFxFileSchema>

/**
 * 심볼 1개의 스프라이트 시트. 값은 사이드카 JSON 경로다.
 * 아틀라스 이미지는 같은 경로의 `.webp`라 따로 적지 않는다.
 */
export const SheetSymbolSchema = z.object({ win: z.string().min(1).optional() })
export type SheetSymbol = z.infer<typeof SheetSymbolSchema>

/** 심볼 id -> 시트. `default`는 쓰지 않는다. 시트는 심볼마다 그림이 다르기 때문이다. */
export const SheetMapSchema = z.record(z.string().min(1), SheetSymbolSchema)
export type SheetMap = z.infer<typeof SheetMapSchema>

/**
 * 모드 전환 커튼 위에서 재생할 영상 클립. 경로는 `sheets`와 똑같이 theme.json 기준 상대 경로다.
 * 방향마다 따로 걸 수 있고, 없는 방향은 키를 빼면 지금까지의 단색 커튼으로 남는다.
 */
/**
 * 릴 창 뒤에 까는 어두운 패널(스크림).
 *
 * 벚꽃·석양처럼 밝고 대비가 낮은 배경 아트 위에서는 심볼이 묻힌다. 배경과 심볼 사이에
 * 반투명 판을 한 장 끼워 대비를 세우되, 배경 아트가 죽지 않을 만큼만 어둡게 한다.
 * 전부 선택이고, 키가 없으면 렌더러 기본값을 쓴다. `alpha: 0`이면 아예 그리지 않는다.
 */
export const ReelBackdropSchema = z.object({
  /** 판 색. 기본은 검정. */
  color: ColorSchema.optional(),
  /** 불투명도(0~1). 0이면 그리지 않는다. */
  alpha: z.number().min(0).max(1).optional(),
  /** 모서리 반경 = 심볼 한 변 대비 비율. 프레임 아트가 창 모서리를 덮는 게임은 크게 준다. */
  radius: z.number().min(0).max(1).optional(),
  /**
   * 안쪽 여백 = 심볼 한 변 대비 비율. 판을 릴 창보다 이만큼 좁힌다.
   * 음수면 반대로 넓어져 베젤 아래까지 깔린다 — 프레임 아트와 판 사이가 뜨는 게임에 쓴다.
   */
  inset: z.number().min(-1).max(1).optional(),
})
export type ReelBackdrop = z.infer<typeof ReelBackdropSchema>

/**
 * 모드 전환 커튼 위에서 재생할 클립 하나.
 *
 * 포맷은 **애니메이션 WebP**다. 브라우저가 프레임을 넘겨 주는 것은 DOM `<img>`로 문서에
 * 붙었을 때뿐이라(캔버스에 그리면 첫 프레임에서 멈춘다), 렌더러는 이 클립을 캔버스가 아니라
 * 캔버스의 형제 엘리먼트로 올린다.
 *
 * 경로와 `opaqueMs`는 **한 덩어리여야 한다.** 오프셋은 그 클립의 그림에서 나온 값이라,
 * 따로 두면 클립을 갈아 끼울 때 옛 오프셋이 남아 화면 교체가 엉뚱한 순간에 일어난다.
 */
export const TransitionClipSchema = z.object({
  /** 클립 경로. theme.json 기준 상대 경로. */
  src: z.string().min(1),
  /**
   * 컷 시작 기준으로 화면이 **완전히 불투명해지는 시각**(ms). 길이가 아니라 시각이다.
   * 배경·모드 교체가 정확히 이 시각에 일어난다 — 그 순간이 클립에 가려 보이지 않는다.
   *
   * **`0`과 «키 없음»은 다른 뜻이다.**
   * - `0`: 첫 프레임부터 이미 덮여 있다. 복귀 클립이 대개 이렇다. 덮기 구간이 사라지고
   *   전환이 시작되는 순간 곧바로 갈아 끼운다. **«쓰지 않음»이 아니다.**
   * - 키 없음: 렌더러의 기본 덮기 길이로 물러난다. 클립이 그때 이미 덮고 있다고 **가정**하는
   *   것이라, 실제로 더 늦게 덮이는 클립은 그 사이가 단색 커튼으로 묻힌다.
   */
  opaqueMs: z.number().min(0).optional(),
  /**
   * 클립 전체 길이(ms).
   *
   * 주면 **전환이 클립을 끝까지 재생할 만큼 지속된다.** 없으면 전환이 자기 길이대로 끝나고
   * 남은 프레임은 잘린다 — 복귀 클립처럼 «걷히는 그림»이 뒤쪽에 있는 종류는 그 연출을
   * 통째로 잃는다(실측: 3.0초 중 1.12초만 재생됐다).
   */
  durationMs: z.number().positive().optional(),
  /**
   * true면 `src`는 영상이 아니라 **정지 그림 1장**(9:16 webp, 글자 없음)이다.
   * 렌더러가 코드로 살짝 움직인다(1.00→1.06 천천히 확대·가장자리 빛). `durationMs`가 없으면 1.8초,
   * `opaqueMs`가 없으면 나타남(280ms)이 끝나는 시각이다. 모션 축소에서도 접지 않고 움직임만 뺀다.
   */
  still: z.boolean().optional(),
})
export type TransitionClip = z.infer<typeof TransitionClipSchema>

export const ThemeTransitionsSchema = z.object({
  /** 프리스핀으로 **들어갈 때**. */
  freeSpinsEnter: TransitionClipSchema.optional(),
  /** 프리스핀에서 **나올 때**. */
  freeSpinsExit: TransitionClipSchema.optional(),
})
export type ThemeTransitions = z.infer<typeof ThemeTransitionsSchema>

/** 빅윈 축하의 등급 이름. 허브 오버레이와 렌더러의 캔버스 버스트가 같은 키를 본다. */
export const CELEBRATION_TIER_KEYS = ['surge', 'blast', 'storm', 'cataclysm'] as const
export type CelebrationTierKey = (typeof CELEBRATION_TIER_KEYS)[number]

/**
 * 축하 파티클 모양. 전부 코드로 그린다(허브는 CSS clip-path, 렌더러는 캔버스 텍스처) —
 * 모양의 윤곽은 렌더러의 `celebration.ts`가 한 벌만 들고 두 쪽이 나눠 쓴다.
 */
export const CELEBRATION_SHAPES = [
  'coin',
  'star',
  'badge',
  'gem',
  'petal',
  'slice',
  'shard',
  'casing',
  'ema',
  'gear',
  'confetti',
  'spark',
] as const
export type CelebrationShape = (typeof CELEBRATION_SHAPES)[number]

/** 파티클이 지나가며 도는 방식. `flip`은 동전처럼 뒤집히고, `flutter`는 꽃잎처럼 흔들리며 내려온다. */
export const CELEBRATION_MOTIONS = ['flip', 'tumble', 'flutter'] as const
export type CelebrationMotion = (typeof CELEBRATION_MOTIONS)[number]

/** 카드 뒤 광선. `sunburst` 가는 살 / `beams` 굵은 빛기둥 / `halo` 살 없는 후광. */
export const CELEBRATION_RAY_STYLES = ['sunburst', 'beams', 'halo', 'none'] as const
export type CelebrationRayStyle = (typeof CELEBRATION_RAY_STYLES)[number]

/** 중앙에서 퍼지는 충격파 고리의 선. */
export const CELEBRATION_WAVE_STYLES = ['ring', 'double', 'dashed', 'none'] as const
export type CelebrationWaveStyle = (typeof CELEBRATION_WAVE_STYLES)[number]

/** 등급 제목 글꼴 계열. 웹폰트를 따로 받지 않고 시스템 글꼴 묶음으로 푼다. */
export const CELEBRATION_FONTS = ['sans', 'serif', 'slab', 'rounded'] as const
export type CelebrationFont = (typeof CELEBRATION_FONTS)[number]

/** 등급 제목·금액 글자의 결. 빠진 값은 기본 스킨 → 게임 공통 → 등급 순서로 채워진다. */
export const CelebrationTitleSchema = z.object({
  font: z.enum(CELEBRATION_FONTS).optional(),
  weight: z.number().int().min(400).max(950).optional(),
  /** 글자 외곽선 두께(px). 밝은 배경 아트 위에서도 금액이 읽히게 한다. */
  stroke: z.number().min(0).max(6).optional(),
  strokeColor: ColorSchema.optional(),
  /** 금액 글자 채움. 위 → (가운데) → 아래. */
  gradient: z.array(ColorSchema).min(2).max(3).optional(),
  /** 자간(em). */
  tracking: z.number().min(-0.1).max(0.4).optional(),
})
export type CelebrationTitle = z.infer<typeof CelebrationTitleSchema>

/** 한 등급의 스킨. 전부 선택이다. */
export const CelebrationTierSkinSchema = z.object({
  /** 글자·고리의 주색. */
  core: ColorSchema.optional(),
  /** 그라디언트 아래끝·파티클 그늘. */
  edge: ColorSchema.optional(),
  /** 광선·후광·그림자 색. 알파를 담으려면 #RRGGBBAA. */
  glow: ColorSchema.optional(),
  /** 광선 세기(0~1, 불투명도). */
  rays: z.number().min(0).max(1).optional(),
  /** 광선 한 바퀴(ms). 작을수록 빨리 돈다. */
  raySpinMs: z.number().min(1000).max(60000).optional(),
  /** 충격파 고리 수. */
  waves: z.number().int().min(0).max(3).optional(),
  /** 파티클 밀도 배수. 기본 1. 렌더러 예산 상한은 그대로 적용된다. */
  density: z.number().min(0).max(3).optional(),
  title: CelebrationTitleSchema.optional(),
})
export type CelebrationTierSkin = z.infer<typeof CelebrationTierSkinSchema>

/** 파티클 재료. 모양과 심볼 그림을 섞어 쓸 수 있고, 둘을 번갈아 돌린다. */
export const CelebrationParticlesSchema = z.object({
  shapes: z.array(z.enum(CELEBRATION_SHAPES)).min(1).optional(),
  /** 파티클로 쓸 심볼 id. `symbols`에 있는 그림을 작게 줄여 뿌린다. */
  symbols: z.array(z.string().min(1)).min(1).optional(),
  /** 모양 파티클의 색. 순서대로 돌려 쓴다. 심볼 그림에는 입히지 않는다. */
  colors: z.array(ColorSchema).min(1).optional(),
  motion: z.enum(CELEBRATION_MOTIONS).optional(),
  /** 크기 배수. 기본 1. */
  size: z.number().min(0.4).max(3).optional(),
})
export type CelebrationParticles = z.infer<typeof CelebrationParticlesSchema>

/**
 * 게임별 빅윈 축하 스킨. 없으면 허브 기본(금화·태양살·금→자전 팔레트)이다.
 *
 * 같은 스킨이 **허브 오버레이·프리스핀 종료 팝업·렌더러의 캔버스 버스트** 세 곳을 함께 입힌다 —
 * 한 게임의 빅윈이 화면마다 다른 게임처럼 보이면 안 된다.
 * 공통 값(`palette`·`title`)이 먼저 깔리고 등급별 값(`tiers`)이 그 위를 덮는다.
 */
/**
 * 등급 이름 하나. 문자열이면 모든 언어에 같은 이름, `{ ko, en }`이면 화면 언어에 맞춰 고른다
 * (빠진 언어는 en → 다른 언어 순으로 대신한다). 문자열 하나로는 한국어 기본·영어 사전 병행을 못 해서 넓혔다.
 */
export const CelebrationLabelSchema = z.union([
  z.string().trim().min(1),
  z
    .object({ ko: z.string().trim().min(1).optional(), en: z.string().trim().min(1).optional() })
    .strict()
    .refine((value) => value.ko !== undefined || value.en !== undefined, { message: 'ko 또는 en 중 하나는 있어야 한다' }),
])
export type CelebrationLabel = z.infer<typeof CelebrationLabelSchema>

export const CelebrationSkinSchema = z.object({
  palette: CelebrationTierSkinSchema.pick({ core: true, edge: true, glow: true }).optional(),
  particles: CelebrationParticlesSchema.optional(),
  rays: z.object({ style: z.enum(CELEBRATION_RAY_STYLES) }).optional(),
  waves: z.object({ style: z.enum(CELEBRATION_WAVE_STYLES) }).optional(),
  title: CelebrationTitleSchema.optional(),
  /** 등급 이름 덮어쓰기. 빠진 등급은 허브 기본(i18n). 값은 문자열 또는 `{ ko, en }`. */
  labels: z
    .object({
      surge: CelebrationLabelSchema.optional(),
      blast: CelebrationLabelSchema.optional(),
      storm: CelebrationLabelSchema.optional(),
      cataclysm: CelebrationLabelSchema.optional(),
    })
    .optional(),
  tiers: z
    .object({
      surge: CelebrationTierSkinSchema.optional(),
      blast: CelebrationTierSkinSchema.optional(),
      storm: CelebrationTierSkinSchema.optional(),
      cataclysm: CelebrationTierSkinSchema.optional(),
    })
    .optional(),
})
export type CelebrationSkin = z.infer<typeof CelebrationSkinSchema>

/** 카드 공개 모드. `back`은 대기 판·덮기에 쓰는 카드 뒷면 심볼 id다. */
export const RevealModeSchema = z.object({
  mode: z.literal('flip'),
  back: z.string().min(1),
})
export type RevealMode = z.infer<typeof RevealModeSchema>

/** 카드 무늬 4색. 키는 엔진 무늬 글자(S·H·D·C). */
const SuitColorsSchema = z
  .object({ S: ColorSchema, H: ColorSchema, D: ColorSchema, C: ColorSchema })
  .partial()

/**
 * 카드 앞면 합성 재료. 값은 전부 `props`의 키(그림 경로가 아니다).
 * 숫자·무늬는 코드가 그리고, 인물(J·Q·K)·조커·뒷면만 그림을 쓴다. 빠진 그림은 코드 폴백으로 그린다.
 */
export const CardFacesSchema = z.object({
  faces: z.object({ J: z.string().min(1), Q: z.string().min(1), K: z.string().min(1) }).partial().optional(),
  joker: z.string().min(1).optional(),
  back: z.string().min(1).optional(),
  suitColors: SuitColorsSchema.optional(),
  /** 카드 바탕색. */
  paper: ColorSchema.optional(),
})
export type CardFaces = z.infer<typeof CardFacesSchema>

/**
 * 릴 프레임 위 게임 제목 그림의 배치. 전부 선택이고 빠진 값은 렌더러 기본값이다.
 * 판(심볼) 크기는 바꾸지 않는다 — 이미 정해진 프레임 배치 위에 얹을 뿐이다.
 */
export const TitleLogoLayoutSchema = z.object({
  /** 그림 중심의 세로 위치(프레임 이미지 높이 대비 분수). 없으면 프레임 윗변~창 윗변의 가운데. */
  cy: FractionSchema.optional(),
  /** 그림 폭(릴 창 폭 대비, 0.4~1.1). 없으면 0.9. */
  w: z.number().min(0.4).max(1.1).optional(),
  /** 릴 창 윗변 위로 비워 둘 높이(프레임 높이 대비, 0~0.3). 없으면 0.02. */
  bottomGap: z.number().min(0).max(0.3).optional(),
})
export type TitleLogoLayout = z.infer<typeof TitleLogoLayoutSchema>

/** 대기 화면 무대 소품의 움직임 종류. */
export const STAGE_PROP_PRESETS = ['bulbs', 'fall', 'rise', 'drift', 'twinkle', 'sweep'] as const
export type StagePropPreset = (typeof STAGE_PROP_PRESETS)[number]

/** 무대 소품 모양. 전부 캔버스로 그린다(그림 파일 없음). `beam`은 세로 빛기둥이다. */
export const STAGE_PROP_SHAPES = ['petal', 'flake', 'dot', 'bubble', 'ember', 'bulb', 'tumbleweed', 'cone', 'beam'] as const
export type StagePropShape = (typeof STAGE_PROP_SHAPES)[number]

/** 무대 소품이 노는 자리. `frameTop`은 `bulbs` 전용, `line`은 `points`로 직접 지정한다. */
export const STAGE_PROP_AREAS = ['full', 'aboveFrame', 'belowFrame', 'frameTop', 'line'] as const
export type StagePropArea = (typeof STAGE_PROP_AREAS)[number]

/**
 * 대기 화면 무대 소품 루프(전구 점멸·꽃잎·불티·회전초 등). 배경 위·프레임 아래 층에서 돌아 판 위로는 지나가지 않는다.
 * `accent`는 같은 루프에 섞는 보조 모양이다(회전초 2개 + 먼지, 반짝임 + 세로 빛기둥 2개). 개수는 `count` 안에서 센다.
 */
export const StagePropSchema = z
  .object({
    preset: z.enum(STAGE_PROP_PRESETS),
    shape: z.enum(STAGE_PROP_SHAPES),
    area: z.enum(STAGE_PROP_AREAS).optional(),
    /** `area: 'line'`일 때 선분 `[x1, y1, x2, y2]`(프레임 분수 좌표). */
    points: z.tuple([FractionSchema, FractionSchema, FractionSchema, FractionSchema]).optional(),
    colors: z.array(ColorSchema).min(1).max(3),
    count: z.number().int().min(4).max(24),
    /** 빠르기 배수(0.5~2). 없으면 1. */
    speed: z.number().min(0.5).max(2).optional(),
    accent: z
      .object({ shape: z.enum(STAGE_PROP_SHAPES), count: z.number().int().min(1).max(4) })
      .optional(),
  })
  .superRefine((prop, ctx) => {
    if (prop.area === 'line' && prop.points === undefined) {
      ctx.addIssue({ code: 'custom', message: "area 'line'은 points가 있어야 한다", path: ['points'] })
    }
    if (prop.area === 'frameTop' && prop.preset !== 'bulbs') {
      ctx.addIssue({ code: 'custom', message: "area 'frameTop'은 preset 'bulbs' 전용이다", path: ['area'] })
    }
    if (prop.accent !== undefined && prop.accent.count > prop.count - 2) {
      ctx.addIssue({ code: 'custom', message: 'accent.count는 count − 2 이하여야 한다', path: ['accent', 'count'] })
    }
  })
export type StageProp = z.infer<typeof StagePropSchema>

/**
 * `games/<id>/theme/theme.json`의 스키마. 경로는 theme.json 파일 기준 상대 경로다.
 * 파일이 없는 효과음은 키 자체를 넣지 않는다 (빈 문자열 금지).
 */
export const ThemeFileSchema = z.object({
  /** 자유 형식 버전 문자열. 캐시 무효화 용도. */
  version: z.string().min(1).optional(),
  symbols: z.record(z.string().min(1), z.string().min(1)),
  background: z.string().min(1).optional(),
  /** 프리스핀 중에 쓰는 배경. 없으면 기본 배경 위에 금빛 틴트를 덧씌운다. */
  backgroundFreeSpins: z.string().min(1).optional(),
  /** 릴을 감싸는 베젤 아트. 없으면 렌더러가 벡터 베젤을 직접 그린다. */
  frame: z.string().min(1).optional(),
  /** 프레임 아트의 릴 창 위치. 없으면 렌더러의 `DEFAULT_FRAME_WINDOW`를 쓴다. */
  frameLayout: FrameLayoutSchema.optional(),
  /** 심볼 승리 연출. 없으면 전부 내장 pulse를 쓴다. 원본은 `art/fx.json`. */
  fx: FxMapSchema.optional(),
  /** 심볼별 스프라이트 시트. 있으면 승리 연출에서 정지 이미지 대신 재생한다. */
  sheets: SheetMapSchema.optional(),
  /** 모드 전환 클립. 없으면 전환은 단색 커튼 그대로다. */
  transitions: ThemeTransitionsSchema.optional(),
  /** 릴 창 뒤 패널. 없으면 렌더러 기본값(검정 반투명)으로 깔린다. */
  reelBackdrop: ReelBackdropSchema.optional(),
  /** 빅윈 축하 스킨. 없으면 허브 기본 연출이다. */
  celebration: CelebrationSkinSchema.optional(),
  /**
   * 심볼이 아닌 그림(보물 코인·촉수 등). 키는 게임 팩이 정하고 경로는 theme.json 기준 상대 경로다.
   * 코인 리스핀 팩은 `coin-small`·`coin-medium`·`coin-large`·`treasure-top`·`tentacle`을 읽는다. 없는 키는 렌더러가 코드로 대신 그린다.
   */
  props: z.record(z.string().min(1), z.string().min(1)).optional(),
  palette: ThemePaletteSchema,
  sfx: SfxSchema.optional(),
  sound: SoundSchema.optional(),
  /** 릴 프레임 위에 얹는 게임 제목 그림(투명 배경 가로형, 약 3:1~4:1). 없으면 그리지 않는다. 로캘 공통. */
  titleLogo: z.string().min(1).optional(),
  /** 제목 그림 배치. 없으면 렌더러 기본값. */
  titleLogoLayout: TitleLogoLayoutSchema.optional(),
  /** 대기 화면 무대 소품 루프. 없으면 배경 반짝임만 돈다. */
  stageProp: StagePropSchema.optional(),
  /** 카드 공개 모드(카드 판). 있으면 릴을 돌리지 않고 칸이 뒷면 → 앞면으로 차례로 뒤집힌다. */
  reveal: RevealModeSchema.optional(),
  /** 카드 앞면 합성 재료(카드 판). 그림 키는 `props`의 키다. 없으면 코드 폴백 앞면으로 그린다. */
  cardFaces: CardFacesSchema.optional(),
})
export type ThemeFile = z.infer<typeof ThemeFileSchema>

/**
 * 허브 공통 기본 팔레트. `theme.json`을 새로 만들 때 쓴다.
 * `ThemePaletteSchema`가 네 필드를 전부 요구하므로 빈 `{}`를 남기면 렌더러가 깨진다.
 */
export const THEME_DEFAULT_PALETTE: ThemePalette = {
  frame: '#d8a94a',
  reelBg: '#0b1220',
  winLine: ['#f4d98a', '#4fc3d9', '#3fae6a', '#e0605c', '#5b9dff'],
  text: '#f2f4f8',
}

/** theme.json을 새로 만들 때 쓰는 기본 버전 문자열. */
export const THEME_DEFAULT_VERSION = '1.0.0'

/**
 * 아트가 아직 없는 팩의 널 오브젝트 테마. 심볼이 하나도 없고 팔레트만 기본값이다.
 * 이것 덕분에 소비자는 "theme이 있나?"를 분기하지 않고 `pack.theme.symbols`를 그냥 읽으면 된다.
 */
export function emptyTheme(): ThemeFile {
  return { symbols: {}, palette: { ...THEME_DEFAULT_PALETTE, winLine: [...THEME_DEFAULT_PALETTE.winLine] } }
}

/** 테마가 가리키는 자산 1개. 경로는 `theme.json` 파일 기준 상대 경로다. */
export interface ThemeAssetRef {
  /** 점 표기 필드 경로. 예: `symbols.wild`, `sheets.seven.win`. */
  field: string
  path: string
  /**
   * `sheet`는 값이 사이드카 JSON이고 같은 이름의 `.webp` 아틀라스가 옆에 있어야 한다.
   * 나머지는 파일 하나만 있으면 된다.
   */
  kind: 'image' | 'video' | 'audio' | 'sheet'
}

/**
 * 테마가 참조하는 **모든** 자산 경로를 한 곳에서 뽑는다.
 *
 * 팩 검사기와 프리로더가 이 함수 하나만 보면 되도록 만든 목록이다.
 * `ThemeFileSchema`에 경로 필드를 새로 넣으면 여기에도 넣어야 한다 — 그래서 두 정의를 같은 파일에 둔다.
 */
export function themeAssetRefs(theme: ThemeFile): ThemeAssetRef[] {
  const refs: ThemeAssetRef[] = []
  const push = (field: string, path: string | undefined, kind: ThemeAssetRef['kind'] = 'image'): void => {
    if (path !== undefined) refs.push({ field, path, kind })
  }

  for (const [id, path] of Object.entries(theme.symbols)) push(`symbols.${id}`, path)
  push('background', theme.background)
  push('backgroundFreeSpins', theme.backgroundFreeSpins)
  push('frame', theme.frame)
  for (const [symbol, sheet] of Object.entries(theme.sheets ?? {})) {
    push(`sheets.${symbol}.win`, sheet.win, 'sheet')
  }
  // 클립은 애니메이션 WebP다 — 검사기에게는 다른 이미지와 같은 종류다.
  for (const [id, path] of Object.entries(theme.props ?? {})) push(`props.${id}`, path)
  push('transitions.freeSpinsEnter', theme.transitions?.freeSpinsEnter?.src)
  push('transitions.freeSpinsExit', theme.transitions?.freeSpinsExit?.src)
  for (const key of SFX_KEYS) push(`sfx.${key}`, theme.sfx?.[key], 'audio')
  push('titleLogo', theme.titleLogo)

  return refs
}

/** 스프라이트 시트 사이드카 JSON 경로 -> 아틀라스 이미지 경로. 같은 폴더, 같은 이름, 확장자만 다르다. */
export function sheetAtlasPath(sheetJsonPath: string): string {
  return sheetJsonPath.replace(/\.json$/i, '.webp')
}
