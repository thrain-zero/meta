import { selectableCharacterKeys } from '@genshin-optimizer/gi/consts'
import { characterFinder, readCombo } from './notation'
import type { TeamCombo } from './teamCombos'
import { maxTeamCombos, placePopular } from './teamCombos'
import teamCombosJson from './teamCombos.json'
import { understandCombo } from './typedCombos'

const names = selectableCharacterKeys.map(
  (key) => [key, key.replace(/([a-z])([A-Z])/g, '$1 $2')] as const
)

const teamCombos = teamCombosJson as TeamCombo[]

describe('popular combos', () => {
  it.each(
    teamCombos.map((entry) => [entry.combo, entry] as const)
  )('reads all of %s', (combo, { team, seconds = 20, source }) => {
    expect(new Set(team).size).toBe(4)
    expect(source).toBeTruthy()
    expect(combo).toBe(combo.trim())
    for (const key of team) expect(selectableCharacterKeys).toContain(key)
    const find = characterFinder(names, team)
    for (const turn of readCombo(combo, find)) {
      expect(team).toContain(turn.character)
      expect(turn.unknown).toEqual([])
      expect(turn.moves).not.toEqual([])
    }
    const { members } = understandCombo(
      { id: '1', text: combo, seconds },
      team.map((key) => ({ key, constellation: 0 })),
      find
    )
    expect(members.map(({ key }) => key).sort()).toEqual([...team].sort())
    for (const { key, noHits, guessed } of members)
      expect([key, noHits, guessed]).toEqual([key, [], []])
  })
  it('has a few for each team', () => {
    const teams: Record<string, number> = {}
    for (const { team } of teamCombos) {
      const id = [...team].sort().join()
      teams[id] = (teams[id] ?? 0) + 1
    }
    expect(Math.max(0, ...Object.values(teams))).toBeLessThanOrEqual(
      maxTeamCombos
    )
  })
  it("doesn't overwrite what the player wrote", () => {
    const entry = (combo: string, seconds?: number) => ({
      team: [],
      name: combo,
      source: 'x',
      combo,
      seconds,
    })
    const popular = [entry('Yae E', 18), entry('Yae Q')]
    const first = placePopular(
      [{ id: '1', text: '', seconds: 5 }],
      popular[0],
      popular
    )
    expect(first).toEqual([{ id: '1', text: 'Yae E', seconds: 18 }])
    const second = placePopular(first, popular[1], popular)
    expect(second).toEqual([{ id: '1', text: 'Yae Q', seconds: 20 }])
    const own = [{ id: '1', text: 'Yae Q N1', seconds: 9 }]
    expect(placePopular(own, popular[0], popular)).toEqual([
      { id: '2', text: 'Yae E', seconds: 18 },
      ...own,
    ])
  })
})
