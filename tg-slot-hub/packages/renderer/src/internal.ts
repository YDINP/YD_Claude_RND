import type {
  CellRect,
  PegFrameRects,
  PaylineStyle,
  RendererFit,
  RendererOptions,
  ShowWinsOptions,
  SpinHandle,
  SpinToOptions,
} from './types.js'
import type { GardenBounds, GardenSeed, WinLine } from '@tgslot/slot-engine'
import type { FrostPlayInput } from './frost.js'
import type { RendererDiagnostics } from './diagnostics.js'
import type { RendererMode } from './features.js'
import type { SpinSpeed } from './timing.js'

/** 옵션 기본값이 모두 채워진 형태. pixi 구현은 이것만 받는다. */
export interface ResolvedRendererOptions extends RendererOptions {
  reducedMotion: boolean
  initialStops: number[]
  fit: RendererFit
  overflowX: number
  paylineStyle: PaylineStyle
}

/** pixi 구현이 노출하는 내부 인터페이스. `ready`는 파사드가 관리한다. */
export interface RendererCore {
  spinTo(stops: number[], opts?: SpinToOptions): SpinHandle
  showWins(wins: WinLine[], opts?: ShowWinsOptions): Promise<void>
  skipWins(): void
  clearWins(): void
  endRespin(): Promise<void>
  playFrost(input: FrostPlayInput): Promise<void>
  skipFrost(): void
  setSpinSpeed(speed: SpinSpeed): void
  setSpinningIdle(on: boolean): void
  setMode(mode: RendererMode): void
  setPaused(paused: boolean): void
  /** 선택 메서드: 타이틀 그림이 없는 코어(신작 전용 코어 등)는 구현하지 않아도 된다. */
  setTitleLogoHidden?(hidden: boolean): void
  resize(): void
  destroy(): void
  diagnostics(): RendererDiagnostics
  getCellRect(reel: number, row: number): CellRect
  setGardenView(view: { bounds: GardenBounds; seeds: readonly GardenSeed[] } | null, immediate?: boolean): void
  /** 핀 판 코어만. 켜진 황금 핀 복원. */
  setPegBoardView?(view: { lit: readonly number[] } | null): void
  /** 핀 판 코어만. 프레임·마퀴·창 사각형. */
  getFrameRect?(): PegFrameRects
}
