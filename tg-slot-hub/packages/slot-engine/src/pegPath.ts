/**
 * 핀 판(pegBoard) 경로의 순수 함수. **«경로 비트 → 최종 칸·닿은 핀»의 진실은 여기 한 곳뿐이다.**
 * 엔진(지급)·렌더러(구슬 키프레임)·rtp-sim(정확식)이 같은 함수를 import 한다.
 *
 * 판: 줄 r(0..rows−1)에 핀 r+1개, 핀 번호 `pegIndex(r, j) = r(r+1)/2 + j`(위→아래, 왼→오른).
 * 구슬은 줄마다 딱 한 핀에 닿는다. 줄 r에서 위치 j의 핀에 닿고, 경로 비트 r(아래 비트부터)이
 * 1이면 다음 줄 j+1(오른쪽), 0이면 j(왼쪽)로 간다. 시작 j = 0. 최종 칸 = 경로의 1 비트 수.
 */

/** 줄 수 → 핀 수(삼각수). */
export function pegCount(rows: number): number {
  return (rows * (rows + 1)) / 2
}

/** 경로 가짓수 = 2^rows. 경로 비트 추첨 `nextInt(pathCount(rows))`의 범위다. */
export function pathCount(rows: number): number {
  return 2 ** rows
}

/** 줄 r, 위치 j(0..r)의 핀 번호. */
export function pegIndex(row: number, position: number): number {
  return (row * (row + 1)) / 2 + position
}

/** 핀 번호 → [줄, 위치]. `pegIndex`의 역함수. */
export function pegRowOf(peg: number): [number, number] {
  let row = 0
  while (pegIndex(row + 1, 0) <= peg) row += 1
  return [row, peg - pegIndex(row, 0)]
}

function assertPath(path: number, rows: number): void {
  if (!Number.isInteger(path) || path < 0 || path >= pathCount(rows)) {
    throw new RangeError(`경로 ${path}가 0..${pathCount(rows) - 1} 범위를 벗어났다`)
  }
}

/** 최종 바닥 칸(0..rows) = 경로의 1 비트 수. */
export function pathBin(path: number, rows: number): number {
  assertPath(path, rows)
  let bin = 0
  for (let row = 0; row < rows; row += 1) bin += (path >> row) & 1
  return bin
}

/** 줄마다 구슬이 닿는 핀의 위치 j. 길이 = rows, 첫 값 0, 이웃 줄 차이는 0 또는 1. */
export function pathPositions(path: number, rows: number): number[] {
  assertPath(path, rows)
  const positions: number[] = []
  let position = 0
  for (let row = 0; row < rows; row += 1) {
    positions.push(position)
    position += (path >> row) & 1
  }
  return positions
}

/** 줄마다 구슬이 닿는 핀 번호(줄 순). 길이 = rows. */
export function pathPegs(path: number, rows: number): number[] {
  return pathPositions(path, rows).map((position, row) => pegIndex(row, position))
}

/** 줄 r의 방향 비트(1 = 오른쪽). 공정성 화면의 «오왼…» 표기에 쓴다. */
export function pathDirections(path: number, rows: number): boolean[] {
  assertPath(path, rows)
  const directions: boolean[] = []
  for (let row = 0; row < rows; row += 1) directions.push(((path >> row) & 1) === 1)
  return directions
}
