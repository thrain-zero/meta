import type { ArtifactSetKey } from '@genshin-optimizer/gi/consts'
import { allArtifactSlotKeys } from '@genshin-optimizer/gi/consts'
import type { ArtSetExclusion } from '@genshin-optimizer/gi/db'
import type { Assignment, Piece, SearchProblem } from './teamSearch.js'
import { TeamSearch } from './teamSearch.js'

/** The same numbers in every run */
function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}
const sets: ArtifactSetKey[] = [
  'GoldenTroupe',
  'EmblemOfSeveredFate',
  'NoblesseOblige',
]

/** Two or more members with their own stats [atk, crit, buff], from one bag */
function makeProblem(
  seed: number,
  members: number,
  perSlot: number,
  exclusions: ArtSetExclusion[] = []
): SearchProblem {
  const random = seeded(seed)
  const bag = allArtifactSlotKeys.map((slot) =>
    Array.from({ length: perSlot }, (_, i) => ({
      id: `${slot}${i}`,
      set: sets[Math.floor(random() * sets.length)],
      values: [random(), random(), random()],
    }))
  )
  return {
    members: Array.from({ length: members }, (_, m) => ({
      pieces: Object.fromEntries(
        allArtifactSlotKeys.map((slot, s) => [
          slot,
          bag[s].map(
            ({ id, set, values }): Piece => ({
              id,
              set,
              stats: [
                ...values.map((v, i): [number, number] => [m * 6 + i, v]),
                [m * 6 + 3 + sets.indexOf(set), 1],
              ],
            })
          ),
        ])
      ) as SearchProblem['members'][number]['pieces'],
      exclusion: exclusions[m] ?? {},
      allowPartial: false,
    })),
    statCount: members * 6,
    // Damage is a product, sets help, and the last stat helps the others
    evaluate: (stats) => {
      let total = 0
      for (let m = 0; m < members; m++) {
        const [atk, crit, , golden, emblem] = stats.slice(m * 6)
        const buff = stats.reduce(
          (sum, v, i) => (i % 6 === 2 && i !== m * 6 + 2 ? sum + v : sum),
          0
        )
        total +=
          (1 + atk + (golden >= 4 ? 1.5 : 0)) *
          (1 + crit) *
          (1 + 0.3 * buff + (emblem >= 2 ? 0.2 : 0)) *
          (m ? 1 : 2)
      }
      return Math.log(total)
    },
    start: Array.from({ length: members }, () => Array(5).fill(undefined)),
    random,
  }
}

function scoreOf(
  { members, statCount, evaluate }: SearchProblem,
  all: Assignment
) {
  const stats = Array(statCount).fill(0)
  all.forEach((slots, m) =>
    slots.forEach((id, s) => {
      const piece = members[m].pieces[allArtifactSlotKeys[s]].find(
        (piece) => piece.id === id
      )
      for (const [stat, value] of piece?.stats ?? []) stats[stat] += value
    })
  )
  return evaluate(stats)
}
function bruteForce(problem: SearchProblem, perSlot: number) {
  let best = Number.NEGATIVE_INFINITY
  const build: Assignment = [[], []]
  const next = (s: number) => {
    if (s === 5) {
      best = Math.max(best, scoreOf(problem, build))
      return
    }
    for (let a = 0; a < perSlot; a++)
      for (let b = 0; b < perSlot; b++) {
        if (a === b) continue
        build[0][s] = `${allArtifactSlotKeys[s]}${a}`
        build[1][s] = `${allArtifactSlotKeys[s]}${b}`
        next(s + 1)
      }
  }
  next(0)
  return best
}
const setCounts = (problem: SearchProblem, all: Assignment, m: number) => {
  const counts: Record<string, number> = {}
  all[m].forEach((id, s) => {
    const { set } = problem.members[m].pieces[allArtifactSlotKeys[s]].find(
      (piece) => piece.id === id
    )!
    counts[set] = (counts[set] ?? 0) + 1
  })
  return counts
}

describe('TeamSearch', () => {
  it.each([1, 2, 3, 4])('finds the very best split (%s)', (seed) => {
    const problem = makeProblem(seed, 2, 4)
    const search = new TeamSearch(problem)
    search.run(400)
    const { assignment } = search.best
    expect(scoreOf(problem, assignment)).toBeCloseTo(bruteForce(problem, 4), 8)
  })
  it('never gives one artifact to two members', () => {
    const search = new TeamSearch(makeProblem(5, 4, 12))
    search.run(300)
    const ids = search.best.assignment.flat()
    expect(ids).toHaveLength(20)
    expect(new Set(ids).size).toBe(20)
    expect(ids).not.toContain(undefined)
  })
  it('keeps to the chosen sets', () => {
    const only = (set: 'GoldenTroupe' | 'NoblesseOblige'): ArtSetExclusion => ({
      GoldenTroupe: [2, 4],
      EmblemOfSeveredFate: [2, 4],
      NoblesseOblige: [2, 4],
      rainbow: [2, 4],
      [set]: [2],
    })
    const problem = makeProblem(6, 2, 20, [
      only('NoblesseOblige'),
      only('GoldenTroupe'),
    ])
    const search = new TeamSearch(problem)
    search.run(400)
    expect(search.membersWithWrongSets()).toEqual([])
    const { assignment } = search.best
    expect(
      setCounts(problem, assignment, 0)['NoblesseOblige']
    ).toBeGreaterThanOrEqual(4)
    expect(
      setCounts(problem, assignment, 1)['GoldenTroupe']
    ).toBeGreaterThanOrEqual(4)
  })
  it('says who cannot have the chosen sets', () => {
    const problem = makeProblem(7, 2, 3, [
      {},
      {
        GoldenTroupe: [2, 4],
        EmblemOfSeveredFate: [2, 4],
        NoblesseOblige: [2, 4],
        rainbow: [2, 4],
      },
    ])
    const search = new TeamSearch(problem)
    search.run(100)
    expect(search.membersWithWrongSets()).toEqual([1])
  })
  it('leaves everything as it is when nothing gets better', () => {
    const problem = makeProblem(8, 2, 10)
    const start = [0, 1].map((m) =>
      allArtifactSlotKeys.map((slot) => `${slot}${m}`)
    )
    const search = new TeamSearch({ ...problem, evaluate: () => 1, start })
    search.run(200)
    expect(search.best.assignment).toEqual(start)
  })
})
