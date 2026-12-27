import type { Shot } from './collect'
import { collect, missingOf } from './collect'
import { merge } from './merge'

const pace = 0.1
const columns = 10
/** A tile of the grid. The rows from the third on are at the bottom. */
const placeOf = (tile: number) => ({
  x: 0.4 + (tile % columns) * 0.285,
  y: 0.32 + Math.min(2, Math.floor(tile / columns)) * 0.34,
})
const lines = [{ kind: 'set', w: 200 }]

/** An artifact without substats, so it can be there more than once */
const copies = (key: string, ...tiles: number[]) => ({ key, tiles })
/** Shows artifacts one after the other, each tile for as long as the pace */
function record(cards: ReturnType<typeof copies>[], from = 0) {
  let time = from
  return cards.map(({ key, tiles }, index) => {
    const places = tiles.map((tile, i) => ({
      ...placeOf(tile),
      time: time + i * pace,
    }))
    const segment = {
      index,
      time,
      until: time + tiles.length * pace - 0.01,
      frames: tiles.length * 6,
      places,
    }
    time += tiles.length * pace
    return {
      segment,
      layout: { kind: 'artifact', rarity: 5, lines },
      read: { issues: [], item: { setKey: key, substats: [], location: '' } },
    } as unknown as Shot
  })
}
const names = (shots: Shot[], bag?: number) => {
  const result = collect(shots, bag)
  return {
    result,
    keys: result.items.map(({ item }) => item.setKey),
    skipped: result.trail.map(({ skipped }) => skipped),
  }
}

describe('collecting the cards of a recording', () => {
  it('counts copies, also in the next row', () => {
    const { keys, skipped } = names(
      record([copies('A', 7), copies('B', 8, 9, 10, 11), copies('C', 12)])
    )
    expect(keys.join('')).toBe('ABBBBC')
    expect(skipped).toEqual([0, 0, 0, 0, 0, 0])
  })
  it('notices tiles without a card', () => {
    const { skipped } = names(
      record([copies('A', 1), copies('B', 2), copies('C', 5), copies('D', 6)])
    )
    expect(skipped).toEqual([0, 0, 2, 0])
  })
  it('does not call going back a gap', () => {
    const { skipped } = names(
      record([copies('A', 5), copies('B', 6), copies('C', 4), copies('D', 5)])
    )
    expect(skipped).toEqual([0, 0, 0, 0])
  })
  it('counts copies by time when their tiles were not found', () => {
    const shots = record([
      copies('A', 1),
      copies('B', 2),
      copies('C', 3, 4, 5, 6),
      copies('D', 7),
      copies('E', 8),
      copies('F', 9),
    ])
    shots[2].segment.places.splice(1)
    const { keys, skipped } = names(shots)
    expect(keys.join('')).toBe('ABCCCCDEF')
    expect(skipped.some(Boolean)).toBe(false)
  })
  it('gives a tile to the right card when the grid is early or late', () => {
    const shots = record([copies('A', 1), copies('B', 2), copies('C', 3)])
    const [a, b, c] = shots.map(({ segment }) => segment)
    a.places.push({ ...placeOf(2), time: a.until - 0.03 })
    c.places.unshift({ ...b.places[0], time: c.time })
    expect(names(shots).keys.join('')).toBe('ABC')
  })
  it('keeps a card of one picture only when the grid has room for it', () => {
    const brief = (tile: number) => {
      const shots = record([copies('A', 1), copies('A', 2), copies('C', tile)])
      Object.assign(shots[1].segment, { frames: 1, places: [] })
      shots[1].segment.until = shots[1].segment.time
      return names(shots).keys.join('')
    }
    expect(brief(3)).toBe('AAC')
    expect(brief(2)).toBe('AC')
  })
})

describe('weapons in a recording', () => {
  it('leaves them out', () => {
    const shots = record([copies('A', 1), copies('B', 2), copies('C', 3)])
    const { read: _, ...rest } = shots[1]
    const sword = {
      kind: 'weapon',
      rarity: 5,
      lines: [{ kind: 'level', w: 200 }],
    }
    shots[1] = { ...rest, layout: sword } as unknown as Shot
    const { result, keys } = names(shots)
    expect(keys.join('')).toBe('AC')
    expect(result.unread).toEqual([])
  })
})

describe('adding a clip', () => {
  const all = [
    copies('A', 1),
    copies('B', 2, 3),
    copies('C', 4),
    copies('D', 5),
    copies('E', 6),
  ]
  const [a, b, c, d, e] = all
  const first = names(record([a, copies('B', 2), d, e]), 6).result
  const keysOf = (result: typeof first) =>
    result.items
      .map(({ item }) => item.setKey)
      .sort()
      .join('')

  it('fills a gap, with copies of the items next to it', () => {
    const clip = names(record([b, c, d])).result
    const both = merge(first, clip)
    expect(keysOf(both)).toBe('ABBCDE')
    expect(both.trail.some(({ skipped }) => skipped)).toBe(false)
    expect(new Set(both.items.map(({ id }) => id)).size).toBe(6)
  })
  it('counts nothing twice', () => {
    const clip = names(record([b, c, d])).result
    expect(keysOf(merge(merge(first, clip), clip))).toBe('ABBCDE')
    expect(keysOf(merge(first, first))).toBe('ABDE')
  })
  it('adds what comes after the end', () => {
    const clip = names(record([e, copies('F', 7), copies('G', 8)])).result
    expect(keysOf(merge(first, clip))).toBe('ABDEFG')
  })
})

describe('what is still missing', () => {
  /** Different flowers, and `low` for one of 1 or 2 stars */
  const artifacts = (cards: [name: string, tile: number][], bag?: number) => {
    const shots = record(cards.map(([name, tile]) => copies(name, tile)))
    return collect(
      shots.map((shot, i) => {
        const low = cards[i][0] === 'low'
        const { read: _, ...rest } = shot
        const item = {
          setKey: cards[i][0],
          slotKey: 'flower',
          substats: ['hp', 'atk', 'def'].map((key) => ({ key, value: i })),
        }
        return {
          ...rest,
          layout: { kind: 'artifact', rarity: low ? 1 : 5, lines },
          ...(!low && { read: { issues: [], item } }),
        } as unknown as Shot
      }),
      bag
    )
  }

  it('says nothing about artifacts of 1 and 2 stars', () => {
    const shown: [string, number][] = [
      ['A', 1],
      ['B', 2],
      ['low', 3],
      ['low', 6],
    ]
    expect(artifacts(shown).trail[3].skipped).toBe(2)
    expect(missingOf(artifacts(shown))).toMatchObject({ missing: 0, gaps: [] })
    expect(missingOf(artifacts(shown, 6))).toMatchObject({
      missing: 0,
      lowMissing: 2,
      gaps: [],
    })
    // Stopped before the end of the bag
    expect(missingOf(artifacts(shown, 200))).toMatchObject({
      missing: 0,
      lowMissing: 196,
    })
  })
  it('tells what better ones are missing', () => {
    const result = artifacts(
      [
        ['A', 1],
        ['B', 4],
        ['low', 5],
        ['low', 7],
      ],
      7
    )
    const { missing, lowMissing, gaps } = missingOf(result)
    expect([missing, lowMissing]).toEqual([2, 1])
    expect(gaps.map(({ skipped }) => skipped)).toEqual([2])
  })
  it('expects more when no low ones were reached', () => {
    const result = artifacts(
      [
        ['A', 1],
        ['B', 2],
      ],
      9
    )
    expect(missingOf(result)).toMatchObject({ missing: 7, lowMissing: 0 })
  })
})
