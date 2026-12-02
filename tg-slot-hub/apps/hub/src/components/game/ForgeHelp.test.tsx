import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { parseGameMath, type GameMath } from '@tgslot/slot-engine'
import { useSettingsStore } from '../../store/settings'
import { ForgeHelp, railExample } from './ForgeHelp'

function loadMath(gameId: string): GameMath {
  const path = resolve(process.cwd(), '..', '..', 'games', gameId, 'math.json')
  return parseGameMath(JSON.parse(readFileSync(path, 'utf8')) as unknown)
}

const forge = loadMath('volcano-forge')

beforeEach(() => useSettingsStore.setState({ locale: 'ko' }))
afterEach(cleanup)

describe('railExample', () => {
  it('volcano math로 예시를 계산하고 상한을 넘지 않는다', () => {
    const rail = forge.forgeRail!
    const values = Object.keys(rail.values).map(Number)
    const example = railExample(rail, values)
    expect(example.fullAfter).toBe(Math.min(rail.heatCap, example.fullBefore * rail.fullMultiplier))
    expect(example.lit).toBeLessThanOrEqual(rail.heatCap)
    expect(example.fullAfter).toBeLessThanOrEqual(rail.heatCap)
  })

  it('상한이 낮으면 예시도 상한에서 멈춘다', () => {
    const example = railExample({ slots: 3, fullMultiplier: 2, heatCap: 10 }, [2, 3, 4, 5])
    expect(example).toEqual({ lit: 7, fullBefore: 10, fullAfter: 10 })
  })
})

describe('ForgeHelp', () => {
  it('화로 줄 탭의 예시 값이 규칙 문장의 상한 안에 있다', () => {
    render(<ForgeHelp math={forge} locale="ko" />)
    fireEvent.click(screen.getByRole('tab', { name: '화로 줄' }))
    const rail = forge.forgeRail!
    const example = railExample(rail, Object.keys(rail.values).map(Number))
    expect(screen.getByText(`×${example.lit}`)).toBeTruthy()
    expect(screen.getByText(`×${example.fullBefore} → ×${example.fullAfter}`)).toBeTruthy()
    expect(screen.getByText(new RegExp(`최대 ×${rail.heatCap}이에요`))).toBeTruthy()
    expect(screen.queryByText(/×37/)).toBeNull()
  })

  it('프리스핀 탭에 빈손 연장 문장이 나온다', () => {
    render(<ForgeHelp math={forge} locale="ko" />)
    fireEvent.click(screen.getByRole('tab', { name: '프리스핀' }))
    const rail = forge.forgeRail!
    expect(screen.getByText(new RegExp(`${rail.noWinSpins}회가 더해져요`))).toBeTruthy()
  })
})
