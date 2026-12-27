import type { CustomNames } from './custom'
import { guessRenamed, matchCustom, noNames } from './custom'

const seen = (names: Record<string, number>, mage?: string) =>
  new Map(
    Object.entries(names).map(([name, count]) => [
      name,
      { count, catalyst: name === mage },
    ])
  )
const guess = (names: Partial<CustomNames>, ...args: Parameters<typeof seen>) =>
  guessRenamed(seen(...args), { ...noNames, ...names })

describe('names the player gave', () => {
  it('forgives a letter that was read wrong', () => {
    expect(matchCustom('Selcne', ['Hat Guy', 'Selene'])?.name).toBe('Selene')
    expect(matchCustom('HatGuy', ['Hat Guy', 'Selene'])?.name).toBe('Hat Guy')
    expect(matchCustom('Amber', ['Selene'])).toBeUndefined()
  })
  it('keeps short and numbered names apart', () => {
    expect(matchCustom('r', ['x'])).toBeUndefined()
    expect(matchCustom('r', ['R'])?.name).toBe('R')
    expect(matchCustom('Manekin2', ['Manekin3'])).toBeUndefined()
  })
  it('knows names in other scripts and ignores empty ones', () => {
    expect(matchCustom('散兵', ['空', '散兵'])?.name).toBe('散兵')
    expect(matchCustom('', ['', ' '])).toBeUndefined()
  })
  it('takes the names from before the scan', () => {
    const { who, ask } = guess(
      { Traveler: 'Selene', noWanderer: true },
      { Selene: 2, Manekin1: 5 }
    )
    expect(who).toEqual({ Selene: 'Traveler', Manekin1: '' })
    expect(ask.size).toBe(0)
  })
  it('asks when a given name never shows up', () => {
    const { who, ask } = guess(
      { Traveler: 'Selen', noWanderer: true },
      { Selene: 6 }
    )
    expect(who).toEqual({ Selene: '' })
    expect([...ask]).toEqual(['Selene'])
  })
  it('guesses without any names', () => {
    const { who, ask } = guess({}, { Selene: 6, x: 1, Hat: 2 }, 'Hat')
    expect(who).toEqual({ Selene: 'Traveler', x: '', Hat: 'Wanderer' })
    expect(ask.size).toBe(3)
  })
})
