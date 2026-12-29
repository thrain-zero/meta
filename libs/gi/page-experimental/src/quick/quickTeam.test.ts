import { SandboxStorage } from '@genshin-optimizer/common/database'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { ArtCharDatabase } from '@genshin-optimizer/gi/db'
import { getConstraints, setConstraints } from '../combos/trialDatabase'
import type { TypedCombo } from '../combos/typedCombos'
import { otherGoals } from '../teamOptimize/otherGoals'
import { isOwn, placePicked, putFirst, setMember, setupOf } from './quickTeam'

const newTeam = (database: ArtCharDatabase, ...keys: CharacterKey[]) => {
  const teamId = database.teams.new()
  keys.forEach((key, i) => setMember(database, teamId, i, key))
  return teamId
}
const keysOf = (database: ArtCharDatabase, teamId: string) =>
  database.teams
    .get(teamId)!
    .loadoutData.map((datum) => database.teamChars.get(datum?.teamCharId)?.key)

describe('members of a quick team', () => {
  let database: ArtCharDatabase
  beforeEach(() => {
    database = new ArtCharDatabase(1, new SandboxStorage())
    const stored = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    })
  })
  afterEach(() => vi.unstubAllGlobals())
  it('come, go and change places', () => {
    const teamId = newTeam(database, 'Furina', 'Escoffier', 'Skirk')
    putFirst(database, teamId, 'Skirk')
    expect(keysOf(database, teamId)).toEqual([
      'Skirk',
      'Escoffier',
      'Furina',
      undefined,
    ])
    setMember(database, teamId, 1, undefined)
    setMember(database, teamId, 3, 'Furina')
    expect(keysOf(database, teamId)).toEqual([
      'Skirk',
      undefined,
      undefined,
      'Furina',
    ])
  })
  it('leave other teams as they are', () => {
    const teamCharOf = (teamId: string) =>
      database.teams.get(teamId)!.loadoutData[0]!.teamCharId
    const first = newTeam(database, 'Skirk')
    const second = newTeam(database, 'Skirk')
    expect(teamCharOf(second)).not.toBe(teamCharOf(first))
    // Nobody uses this one any more
    const free = teamCharOf(first)
    setMember(database, first, 0, 'Furina')
    expect(teamCharOf(newTeam(database, 'Skirk'))).toBe(free)
  })
  it('make a result out of date when they change, but not their places', () => {
    const teamId = newTeam(database, 'Furina', 'Skirk')
    const before = setupOf(database, teamId)
    putFirst(database, teamId, 'Skirk')
    expect(setupOf(database, teamId)).toBe(before)
    database.chars.set('Skirk', { constellation: 2 })
    expect(setupOf(database, teamId)).not.toBe(before)
  })
  it('say when they are for a stat instead of damage', () => {
    const teamId = newTeam(database, 'Anastasya', 'Vodyanitsa')
    const before = setupOf(database, teamId)
    expect(otherGoals(database, teamId)).toEqual([])
    database.charMeta.set('Anastasya', { statsOnly: true })
    expect(otherGoals(database, teamId)).toMatchObject([{ key: 'Anastasya' }])
    expect(setupOf(database, teamId)).not.toBe(before)
    database.charMeta.set('Anastasya', { statsOnly: false })
    expect(setupOf(database, teamId)).toBe(before)

    const { teamCharId } = database.teams.get(teamId)!.loadoutData[1]!
    const max = ['basic', 'hp']
    setConstraints(database, teamCharId, { statFilters: {}, max })
    expect(otherGoals(database, teamId)).toMatchObject([
      { key: 'Vodyanitsa', path: max },
    ])
  })
  it('get nothing from a deleted loadout with the same id', () => {
    const first = newTeam(database, 'Skirk')
    const { teamCharId } = database.teams.get(first)!.loadoutData[0]!
    setConstraints(database, teamCharId, {
      statFilters: {},
      max: ['basic', 'atk'],
    })
    database.teams.remove(first)
    database.teamChars.remove(teamCharId)
    const second = newTeam(database, 'Skirk')
    const again = database.teams.get(second)!.loadoutData[0]!.teamCharId
    expect(again).toBe(teamCharId)
    expect(getConstraints(database, again).max).toBeUndefined()
  })
})

it("keeps the player's own combos", () => {
  const picked = (text: string) => ({ text, main: 'Skirk' as const })
  const own: TypedCombo = { id: '1', text: 'Skirk E', seconds: 20 }
  const one = placePicked([own], picked('Skirk Q'), [])
  expect(one.map(({ text }) => text)).toEqual(['Skirk Q', 'Skirk E'])
  expect(one.map(isOwn)).toEqual([false, true])
  // The next one takes the place of the last one from META
  const two = placePicked(one, picked('Skirk N5'), [])
  expect(two.map(({ text }) => text)).toEqual(['Skirk N5', 'Skirk E'])
  // Unless the player changed it
  const changed = two.map((combo) =>
    combo.id === two[0].id ? { ...combo, text: 'Skirk N5 Q' } : combo
  )
  expect(placePicked(changed, picked('Skirk Q'), []).length).toBe(3)
})
