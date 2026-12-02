/**
 * 구슬 오락실 도움말 — 판·황금 핀·스캐터·구슬 폭포·지급 예시·공정성·그 밖을 그림과 한두 문장으로.
 * 숫자는 전부 math.json에서 읽는다(칸 값·황금 핀 상한·폭포 판 수·피처 구매 가격). 판 그림은 SVG 코드 드로잉이다.
 * 구슬 그림은 테마 그림이 있으면 그것을, 없으면 코드로 그린 구슬을 쓴다.
 */
import { useState, type ReactNode } from 'react'
import { pathDirections, pathBin, type GameMath } from '@tgslot/slot-engine'
import type { SpinResponse } from '@tgslot/shared'
import { useT } from '../../../i18n'
import './PegBoardHelp.css'

interface PegBoardHelpProps {
  math: GameMath
  symbols?: Record<string, string> | undefined
}

const PINK = '#ff4fa3'
const SKY = '#36d6ff'
const MEDAL = '#ffd84a'

function valueText(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10)
}

function binStroke(value: number): string {
  if (value >= 16) return PINK
  if (value >= 2) return SKY
  if (value >= 1) return MEDAL
  return '#5a4fa0'
}

/** 작은 삼각 판. `gold`는 황금 핀 번호, `path`가 있으면 그 길의 핀을 하늘색으로 짚는다. */
function MiniBoard({
  rows,
  values,
  gold = [],
  path,
  falls = false,
  label,
}: {
  rows: number
  values: readonly number[]
  gold?: readonly number[]
  path?: number
  falls?: boolean
  label: string
}): ReactNode {
  const dx = 22
  const dy = 17
  const width = dx * (rows + 1) + 8
  const top = 14
  const binTop = top + (rows - 1) * dy + 14
  const height = binTop + 30
  const cx = width / 2
  const pathPositions: number[] = []
  if (path !== undefined) {
    let position = 0
    const dirs = pathDirections(path, rows)
    for (let row = 0; row < rows; row += 1) {
      pathPositions.push(position)
      position += dirs[row] === true ? 1 : 0
    }
  }
  const pegs: ReactNode[] = []
  let index = 0
  for (let r = 0; r < rows; r += 1) {
    for (let j = 0; j <= r; j += 1) {
      const x = cx + (j - r / 2) * dx
      const y = top + r * dy
      const isGold = gold.includes(index)
      const onPath = pathPositions[r] === j
      pegs.push(
        isGold ? (
          <g key={index}>
            <circle cx={x} cy={y} r={7} fill={MEDAL} opacity={0.28} />
            <circle cx={x} cy={y} r={4.2} fill={MEDAL} stroke="#a8680a" strokeWidth={1} />
          </g>
        ) : (
          <circle key={index} cx={x} cy={y} r={onPath ? 3.6 : 2.8} fill={onPath ? SKY : '#c9d2df'} />
        ),
      )
      index += 1
    }
  }
  const finalBin = path === undefined ? null : pathBin(path, rows)
  return (
    <svg
      className="hub-peg-help__board"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      data-falls={falls ? 'true' : 'false'}
    >
      <rect x={0} y={0} width={width} height={height} rx={10} fill={falls ? '#2b1d07' : '#140f3a'} />
      <circle cx={cx} cy={4} r={3} fill={PINK} />
      {pegs}
      {values.map((value, k) => {
        const x = cx + (k - rows / 2) * dx - dx / 2
        return (
          <g key={k}>
            <rect
              x={x + 1}
              y={binTop}
              width={dx - 2}
              height={26}
              rx={4}
              fill={finalBin === k ? 'rgba(54,214,255,0.25)' : '#0c0826'}
              stroke={binStroke(value)}
              strokeWidth={1.4}
              opacity={value > 0.5 ? 1 : 0.7}
            />
            <text
              x={x + dx / 2}
              y={binTop + 18}
              textAnchor="middle"
              fontSize={value < 1 && value > 0 ? 8.5 : 10}
              fontWeight={800}
              fill={value >= 1 ? '#fff6c9' : '#b7aee8'}
            >
              {valueText(value)}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function Marble({ src, kind, size = 30 }: { src?: string | undefined; kind: 'marble' | 'star' | 'gold'; size?: number }): ReactNode {
  const [failed, setFailed] = useState(false)
  if (src !== undefined && !failed) {
    return <img className="hub-peg-help__marble" src={src} alt="" width={size} height={size} onError={() => setFailed(true)} />
  }
  const fill = kind === 'star' ? PINK : kind === 'gold' ? MEDAL : SKY
  return (
    <svg className="hub-peg-help__marble" viewBox="0 0 30 30" width={size} height={size} aria-hidden="true">
      <circle cx={15} cy={15} r={13} fill={fill} />
      <circle cx={11} cy={10} r={3} fill="rgba(255,255,255,0.8)" />
      {kind === 'star' && (
        <polygon points="15,7 17.3,12.6 23.4,12.9 18.7,16.8 20.2,22.7 15,19.4 9.8,22.7 11.3,16.8 6.6,12.9 12.7,12.6" fill={MEDAL} />
      )}
    </svg>
  )
}

export function PegBoardHelp({ math, symbols }: PegBoardHelpProps): ReactNode {
  const t = useT()
  const config = math.pegBoard
  if (config === undefined) return null
  const starId = config.star.symbol
  const normalId = math.symbols.find((symbol) => symbol.id !== starId)?.id ?? 'marble'
  const counts = Object.keys(config.goldenPins.counts)
    .map(Number)
    .sort((a, b) => a - b)
    .join('·')
  const mid = config.falls.values[Math.floor(config.falls.values.length / 2)] ?? 0
  const rtp = math.rtpTarget !== undefined ? (math.rtpTarget * 100).toFixed(1) : null
  return (
    <div className="hub-peg-help">
      <section className="hub-peg-help__section">
        <h3 className="hub-peg-help__title">{t('marbleHelpBoardTitle')}</h3>
        <MiniBoard rows={config.rows} values={config.values} label={t('marbleHelpBoardTitle')} />
        <p className="hub-peg-help__text">{t('marbleHelpBoard', { n: config.marbles })}</p>
      </section>

      <section className="hub-peg-help__section">
        <h3 className="hub-peg-help__title">{t('marbleHelpGoldenTitle')}</h3>
        <div className="hub-peg-help__row" aria-hidden="true">
          <Marble src={symbols?.[normalId]} kind="marble" />
          {[2, 4, 8].map((x) => (
            <span key={x} className="hub-peg-help__badge">
              ×{x}
            </span>
          ))}
        </div>
        <p className="hub-peg-help__text">{t('marbleHelpGolden', { counts, cap: config.goldenPins.cap })}</p>
      </section>

      <section className="hub-peg-help__section">
        <h3 className="hub-peg-help__title">{t('marbleHelpScatterTitle')}</h3>
        <div className="hub-peg-help__row">
          <Marble src={symbols?.[starId]} kind="star" size={36} />
          <Marble src={symbols?.[starId]} kind="star" size={36} />
        </div>
        <p className="hub-peg-help__text">{t('marbleHelpScatter', { n: config.star.trigger })}</p>
      </section>

      <section className="hub-peg-help__section">
        <h3 className="hub-peg-help__title">{t('marbleHelpFallsTitle')}</h3>
        <MiniBoard rows={config.rows} values={config.falls.values} gold={[1, 4, 8, 12, 17, 23, 30, 31, 38, 44]} falls label={t('marbleHelpFallsTitle')} />
        <p className="hub-peg-help__text">
          {t('marbleHelpFalls', {
            marbles: config.falls.marbles,
            drops: config.falls.drops,
            light: config.falls.lightPerDrop,
            mid: valueText(mid),
            cap: config.falls.cap,
            n: config.star.trigger,
            retrigger: config.falls.retrigger,
            max: config.falls.maxDrops,
          })}
        </p>
      </section>

      <section className="hub-peg-help__section">
        <h3 className="hub-peg-help__title">{t('marbleHelpExampleTitle')}</h3>
        <MiniBoard rows={config.rows} values={config.values} gold={[0, 3]} path={0} label={t('marbleHelpExampleTitle')} />
        <p className="hub-peg-help__text">{t('marbleHelpExample', { value: config.values[0] ?? 16, total: (config.values[0] ?? 16) * 4 })}</p>
      </section>

      <section className="hub-peg-help__section">
        <h3 className="hub-peg-help__title">{t('marbleHelpFairTitle')}</h3>
        <p className="hub-peg-help__text">{t('marbleHelpFair', { rows: config.rows })}</p>
      </section>

      <section className="hub-peg-help__section">
        <h3 className="hub-peg-help__title">{t('marbleHelpEtcTitle')}</h3>
        <ul className="hub-peg-help__list">
          {math.featureBuy !== undefined && <li>{t('marbleHelpEtcBuy', { price: math.featureBuy.price })}</li>}
          {math.round?.maxWinCap !== undefined && <li>{t('marbleHelpEtcCap', { cap: math.round.maxWinCap.toLocaleString('en-US') })}</li>}
          {rtp !== null && <li>{t('marbleHelpEtcRtp', { rtp })}</li>}
        </ul>
      </section>
    </div>
  )
}

/** 공정성 탭: 지난 판 구슬마다 서버가 정한 길(«오왼…» 10글자)과 들어간 칸. 엔진 `pathDirections`로만 푼다. */
export function MarblePathList({ result, rows }: { result: Pick<SpinResponse, 'features'>; rows: number }): ReactNode {
  const t = useT()
  const drop = result.features.find((feature) => feature.type === 'marbleDrop')
  if (drop?.type !== 'marbleDrop') return null
  const right = t('marblePathRight')
  const left = t('marblePathLeft')
  return (
    <div className="hub-peg-help__paths">
      <p className="hub-peg-help__paths-title">{t('marblePathsTitle')}</p>
      <ul className="hub-peg-help__paths-list">
        {drop.marbles.map((marble, index) => (
          <li key={index} className="hub-sheet__mono">
            {t('marblePathRow', {
              n: index + 1,
              path: pathDirections(marble.path, rows)
                .map((dir) => (dir ? right : left))
                .join(''),
              bin: marble.bin + 1,
            })}
          </li>
        ))}
      </ul>
    </div>
  )
}
