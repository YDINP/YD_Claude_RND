import { describe, expect, it } from 'vitest'
import { POINTER_LABEL_SCALE, pointerSegmentIndex, uprightLabelTransform } from './RouletteWheel'

// 공통 개선(polish) laneB · idol 룰렛: 칸 글자는 회전 중에도 수평, 포인터 칸은 1.2배.
describe('uprightLabelTransform', () => {
  it('고리 각도만큼 거꾸로 돌려 수평을 지킨다(기준점 = 칸 중앙)', () => {
    expect(uprightLabelTransform(10, -50, 90)).toBe('rotate(-90.00 10.00 -50.00)')
    expect(uprightLabelTransform(0, -50, 0)).toBe('rotate(0.00 0.00 -50.00)')
  })

  it('배율을 주면 같은 기준점에서 키운다', () => {
    expect(uprightLabelTransform(10, -50, 30, POINTER_LABEL_SCALE)).toBe(
      'rotate(-30.00 10.00 -50.00) translate(10.00 -50.00) scale(1.2) translate(-10.00 50.00)',
    )
  })
})

describe('pointerSegmentIndex', () => {
  it('고리 0도면 12시 바로 오른쪽 칸(0번)이 포인터 아래다', () => {
    expect(pointerSegmentIndex(0, 8)).toBe(0)
  })

  it('고리가 시계 방향으로 돌면 앞 번호 칸이 포인터로 온다', () => {
    // 칸 각 45도: 고리가 +50도 돌면 −50도(=310도) 자리의 칸, 즉 6번이 12시에 온다.
    expect(pointerSegmentIndex(50, 8)).toBe(6)
    expect(pointerSegmentIndex(-50, 8)).toBe(1)
    expect(pointerSegmentIndex(720 + 10, 12)).toBe(11)
  })

  it('칸이 없으면 -1', () => {
    expect(pointerSegmentIndex(10, 0)).toBe(-1)
  })
})
