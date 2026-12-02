import { pathPositions } from '@tgslot/slot-engine'

/**
 * 릴 감속의 대응판 두 가지. 둘 다 **이미 화면에 나온 사실**에만 반응한다 — 아직 그리지 않은 결과를 미리 흘리지 않는다.
 *
 * 1. 마지막 두 줄 슬로모션: 줄 rows−2에 닿은 위치에서 남은 두 번의 방향으로 갈 수 있는 칸 중
 *    값이 `threshold`(2배) 이상인 칸이 있으면 느려진다. 결과가 가운데여도 «갈 수 있었다»는 사실이다.
 * 2. 스캐터 지연: 지금까지 발사된 구슬 중 스캐터가 trigger−1개이고 남은 구슬이 있으면 다음 발사를 늦춘다.
 *    다음 구슬이 스캐터인지 «알고» 늘이지 않는다 — 앞 구슬만 보고 같은 길이로 늘인다(그래서 대부분 miss다).
 */

/** 슬로모션 배속(0.6배속 = 구간 길이 1/0.6배). */
export const MARBLE_SLOW_SPEED = 0.6
/** 슬로모션을 거는 칸 값 문턱(총 베팅 배수). */
export const MARBLE_SLOW_VALUE = 2

/** 이 경로가 마지막 두 줄에서 슬로모션을 타는가. `values`는 이번 판 칸 값(길이 rows+1). */
export function slowFinish(path: number, rows: number, values: readonly number[], threshold = MARBLE_SLOW_VALUE): boolean {
  if (rows < 2) return false
  const positions = pathPositions(path, rows)
  const at = positions[rows - 2] ?? 0
  // 줄 rows−2에서 위치 at → 남은 두 번(줄 rows−2, rows−1의 방향)으로 칸 at..at+2.
  for (let bin = at; bin <= at + 2; bin += 1) {
    if ((values[bin] ?? 0) >= threshold) return true
  }
  return false
}

/**
 * 구슬마다 발사 직전에 붙는 스캐터 지연(ms). 인덱스 i의 값은 구슬 i를 쏘기 전 기다리는 추가 시간이다.
 * - 기본 판: 조건이 이어지는 동안 남은 구슬마다 반복한다.
 * - 폭포 판: 판당 한 번(조건이 처음 성립한 바로 다음 구슬)만.
 */
export function starTeaseDelays(stars: readonly boolean[], trigger: number, falls: boolean, delayMs: number): number[] {
  const delays = stars.map(() => 0)
  if (!(delayMs > 0) || trigger < 1) return delays
  let seen = 0
  let used = false
  for (let i = 0; i < stars.length; i += 1) {
    if (i > 0 && seen === trigger - 1 && !(falls && used)) {
      delays[i] = delayMs
      used = true
    }
    if (stars[i] === true) seen += 1
  }
  return delays
}
