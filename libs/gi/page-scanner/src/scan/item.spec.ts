import { mostCommon } from './collect'
import type { ReadItem } from './item'
import { readNumber, readSubstat, wornBy } from './item'
import { difference } from './scan'

describe('reading a card', () => {
  it('reads numbers', () => {
    expect(readNumber('46.6%')).toMatchObject({ value: 46.6, percent: true })
    expect(readNumber('4,780')).toMatchObject({ value: 4780 })
  })
  it('reads substats', () => {
    const sub = readSubstat('CRIT Rate+3.9%', 5)
    expect(JSON.stringify(sub)).toContain('critRate_')
  })
  it('gives a nickname to who can hold the weapon', () => {
    const bow = {
      kind: 'weapon',
      issues: [],
      item: { key: 'Silverdawn', location: '' },
    } as unknown as ReadItem
    const sword = {
      kind: 'weapon',
      issues: [],
      item: { key: 'DullBlade', location: '' },
    } as unknown as ReadItem
    expect(wornBy(bow, 'Traveler').item.location).toBe('')
    expect(wornBy(sword, 'Traveler').item.location).toBe('Traveler')
  })
  it('only trusts a counter that was read more than once', () => {
    expect(mostCommon([385, 3885, 385])).toBe(385)
    expect(mostCommon([385])).toBeUndefined()
    expect(mostCommon([1, 1, 2, 2])).toBeUndefined()
  })
  it('notices a small change', () => {
    const a = new Uint8Array(32 * 32)
    const b = a.slice()
    expect(difference(a, b, 32)).toBe(0)
    b.fill(255, 0, 4)
    expect(difference(a, b, 32)).toBeGreaterThan(9)
  })
})
