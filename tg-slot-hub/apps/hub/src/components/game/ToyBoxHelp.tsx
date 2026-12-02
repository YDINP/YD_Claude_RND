/**
 * 돌아가는 장난감 상자 도움말 — 판과 길 · 상자가 돌아요 · 배수 유지 프리스핀 · 공정성 덧말.
 * 규칙은 여기서만 설명한다(판 위 글자 없음). 칸 그림은 CSS 정사각 칸이고, 회전 그림은 엔진 회전 함수로 만든다
 * (화면 그림과 실제 규칙이 어긋나지 않게). 수치는 전부 math.json에서 읽는다.
 */
import type { ReactNode } from 'react'
import { rotateGrid, type GameMath } from '@tgslot/slot-engine'
import { useT } from '../../i18n'
import './ToyBoxHelp.css'

type Cell = 'win' | 'win2' | 'win3' | 'win4' | 'win5' | 'empty' | 'new' | 'mark' | 'plain' | 'star' | 'key' | null

/** 5×5 칸 그림. `cells[row][reel]`. */
function MiniBoard({ cells, label, arrow }: { cells: readonly (readonly Cell[])[]; label?: string; arrow?: boolean }): ReactNode {
  return (
    <figure className="hub-toy-help__fig">
      <div className="hub-toy-help__board" role="img" aria-label={label ?? ''}>
        {cells.flatMap((line, row) =>
          line.map((cell, reel) => (
            <span key={`${reel}:${row}`} className={`hub-toy-help__cell hub-toy-help__cell--${cell ?? 'hole'}`} aria-hidden="true">
              {cell === 'star' ? '★' : cell === 'key' ? '⚿' : ''}
            </span>
          )),
        )}
        {arrow === true && <span className="hub-toy-help__turn-arrow" aria-hidden="true">↻</span>}
      </div>
      {label !== undefined && <figcaption className="hub-toy-help__caption">{label}</figcaption>}
    </figure>
  )
}

function emptyBoard(fill: Cell = 'plain'): Cell[][] {
  return Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => fill))
}

/** 왼쪽 열부터 열 순번으로 진해지는 당첨 칸. */
const WIN_BY_COLUMN: Cell[] = ['win', 'win2', 'win3', 'win4', 'win5']

function pathBoard(rows: readonly number[]): Cell[][] {
  const board = emptyBoard()
  rows.forEach((row, reel) => {
    const line = board[row]
    if (line !== undefined) line[reel] = WIN_BY_COLUMN[reel] ?? 'win'
  })
  return board
}

export function ToyBoxBoardHelp({ math }: { math: GameMath }): ReactNode {
  const t = useT()
  const ways = emptyBoard()
  for (const [reel, row] of [
    [0, 1],
    [0, 3],
    [1, 2],
    [2, 0],
    [2, 4],
  ] as const) {
    const line = ways[row]
    if (line !== undefined) line[reel] = WIN_BY_COLUMN[reel] ?? 'win'
  }
  return (
    <div className="hub-toy-help">
      <p className="hub-sheet__message">{t('toyBoxHelpBoardRule')}</p>
      <div className="hub-toy-help__row">
        <MiniBoard cells={pathBoard([1, 2, 0])} label={t('toyBoxHelpColumns', { n: 3 })} />
        <MiniBoard cells={pathBoard([3, 1, 2, 4])} label={t('toyBoxHelpColumns', { n: 4 })} />
        <MiniBoard cells={pathBoard([2, 0, 3, 1, 4])} label={t('toyBoxHelpColumns', { n: 5 })} />
      </div>
      <div className="hub-toy-help__row hub-toy-help__row--side">
        <MiniBoard cells={ways} />
        <p className="hub-sheet__message">{t('toyBoxHelpWaysCount')}</p>
      </div>
      <p className="hub-sheet__message hub-toy-help__strong">{t('toyBoxHelpAlwaysLeft')}</p>
      <p className="hub-sheet__message">{t('toyBoxHelpBetBasis', { divisor: math.ways?.betDivisor ?? 50 })}</p>
    </div>
  )
}

/** 4컷: 당첨 → 빠짐 → 시계 방향 회전 → 쏟아짐·채움. 회전은 엔진 `rotateGrid` 그대로다. */
function turnComic(): Cell[][][] {
  const start = emptyBoard()
  const won: [number, number][] = [
    [0, 0],
    [0, 2],
    [1, 1],
    [2, 0],
    [2, 3],
  ]
  for (const [reel, row] of won) {
    const line = start[row]
    if (line !== undefined) line[reel] = WIN_BY_COLUMN[reel] ?? 'win'
  }
  const bottom = start[4]
  if (bottom !== undefined) bottom[1] = 'star'
  const popped: Cell[][] = start.map((line) => line.map((cell) => (cell !== null && cell.startsWith('win') ? null : cell)))
  const turned = rotateGrid(popped, 'cw')
  const fallen: Cell[][] = emptyBoard()
  for (let reel = 0; reel < 5; reel += 1) {
    const kept: Cell[] = []
    for (let row = 0; row < 5; row += 1) {
      const cell = turned[row]?.[reel]
      if (cell !== null && cell !== undefined) kept.push(cell)
    }
    const column: Cell[] = [...Array.from({ length: 5 - kept.length }, (): Cell => 'new'), ...kept]
    column.forEach((cell, row) => {
      const line = fallen[row]
      if (line !== undefined) line[reel] = cell
    })
  }
  return [start, popped, turned, fallen]
}

export function ToyBoxTurnHelp({ math, keySrc }: { math: GameMath; keySrc?: string | undefined }): ReactNode {
  const t = useT()
  const [start, popped, turned, fallen] = turnComic()
  const ladder = math.cascade?.multiplierLadder ?? [1]
  const lap = math.cascade?.turn?.lap
  const bottomRow = emptyBoard()
  const firstColumn = emptyBoard()
  for (let i = 0; i < 5; i += 1) {
    const line = bottomRow[4]
    if (line !== undefined) line[i] = 'mark'
    const row = firstColumn[i]
    if (row !== undefined) row[0] = 'mark'
  }
  return (
    <div className="hub-toy-help">
      <div className="hub-toy-help__comic">
        {start && <MiniBoard cells={start} label={`① ${t('toyBoxHelpStep1')}`} />}
        {popped && <MiniBoard cells={popped} label={`② ${t('toyBoxHelpStep2')}`} />}
        {turned && <MiniBoard cells={turned} label={`③ ${t('toyBoxHelpStep3')}`} arrow />}
        {fallen && <MiniBoard cells={fallen} label={`④ ${t('toyBoxHelpStep4')}`} />}
      </div>
      <div className="hub-toy-help__row hub-toy-help__row--side">
        <MiniBoard cells={bottomRow} />
        <span className="hub-toy-help__arrow" aria-hidden="true">→</span>
        <MiniBoard cells={firstColumn} />
      </div>
      <p className="hub-sheet__message hub-toy-help__strong">{t('toyBoxHelpBottomRow')}</p>
      <div className="hub-toy-help__ladder" aria-hidden="true">
        {ladder.map((value, i) => (
          <span key={i} className="hub-toy-help__chip">
            ×{value}
          </span>
        ))}
      </div>
      <p className="hub-sheet__message">{t('toyBoxHelpMultiplier', { max: ladder[ladder.length - 1] ?? 1 })}</p>
      <p className="hub-sheet__message">{t('toyBoxHelpBaseReset')}</p>
      {lap !== undefined && (
        <div className="hub-toy-help__row hub-toy-help__row--side">
          {keySrc ? (
            <img className="hub-toy-help__icon" src={keySrc} alt="" width={44} height={44} />
          ) : (
            <span className="hub-toy-help__icon hub-toy-help__icon--glyph" aria-hidden="true">
              ⚿
            </span>
          )}
          <div>
            <p className="hub-sheet__message">
              {t('toyBoxHelpLap', { every: lap.every, count: lap.count, countFree: lap.countFree ?? lap.count })}
            </p>
            <p className="hub-sheet__message">{t('toyBoxHelpWild')}</p>
          </div>
        </div>
      )}
    </div>
  )
}

export function ToyBoxFreeHelp({
  math,
  scatterSrc,
  heartSrc,
}: {
  math: GameMath
  scatterSrc?: string | undefined
  heartSrc?: string | undefined
}): ReactNode {
  const t = useT()
  const config = math.turnBox
  if (config === undefined) return null
  const ladder = math.cascade?.multiplierLadder ?? [1]
  const lap = math.cascade?.turn?.lap
  const counts = Object.entries(config.freeSpins.counts)
    .map(([n, spins]) => [Number(n), spins] as const)
    .sort((a, b) => a[0] - b[0])
  return (
    <div className="hub-toy-help">
      <div className="hub-toy-help__row hub-toy-help__row--side">
        {scatterSrc ? (
          <img className="hub-toy-help__icon" src={scatterSrc} alt="" width={44} height={44} />
        ) : (
          <span className="hub-toy-help__icon hub-toy-help__icon--glyph" aria-hidden="true">
            ★
          </span>
        )}
        <p className="hub-sheet__message">{t('toyBoxHelpScatter')}</p>
      </div>
      <div className="hub-toy-help__ladder">
        {counts.map(([n, spins]) => (
          <span key={n} className="hub-toy-help__chip hub-toy-help__chip--wide">
            {t('toyBoxHelpScatterChip', { n, spins })}
          </span>
        ))}
      </div>
      <p className="hub-sheet__message hub-toy-help__strong">{t('toyBoxHelpFreeCarry', { max: ladder[ladder.length - 1] ?? 1 })}</p>
      <div className="hub-toy-help__carry" aria-hidden="true">
        <span className="hub-toy-help__spin">
          1 <b>×4</b>
        </span>
        <span className="hub-toy-help__arrow">→</span>
        <span className="hub-toy-help__spin">
          2 <b>×4</b>
        </span>
      </div>
      <p className="hub-sheet__message">{t('toyBoxHelpFreeExample')}</p>
      <div className="hub-toy-help__row hub-toy-help__row--side">
        {heartSrc && <img className="hub-toy-help__icon hub-toy-help__icon--crossed" src={heartSrc} alt="" width={40} height={40} />}
        <p className="hub-sheet__message">{t('toyBoxHelpFreeNoHeart')}</p>
      </div>
      {lap !== undefined && <p className="hub-sheet__message">{t('toyBoxHelpFreeKeys', { every: lap.every, countFree: lap.countFree ?? lap.count })}</p>}
      <p className="hub-sheet__message">
        {t('toyBoxHelpFreeRetrigger', { trigger: config.freeSpins.trigger, spins: config.freeSpins.retrigger, max: config.freeSpins.maxTotal })}
      </p>
    </div>
  )
}

/** 공정성 탭 맨 위 덧말: 최대 당첨 · RTP · «결과는 출발 전에 서버가 정해요». */
export function ToyBoxFairNote({ math }: { math: GameMath }): ReactNode {
  const t = useT()
  return (
    <div className="hub-toy-help hub-toy-help--fair">
      <p className="hub-sheet__message hub-toy-help__strong">{t('toyBoxHelpFair')}</p>
      {math.round !== undefined && (
        <p className="hub-sheet__message">{t('toyBoxHelpMaxWin', { cap: math.round.maxWinCap.toLocaleString('en-US') })}</p>
      )}
      <p className="hub-sheet__message">{t('toyBoxHelpRtp', { rtp: (math.rtpTarget * 100).toFixed(1) })}</p>
    </div>
  )
}
