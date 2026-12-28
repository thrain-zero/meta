import { createTestDBStorage } from '@genshin-optimizer/common/database'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { randomizeArtifact } from '@genshin-optimizer/gi/util'
import { ArtCharDatabase } from './ArtCharDatabase'
import {
  defLoadoutExportSetting,
  initialWeapon,
  type LoadoutDatum,
} from './DataManagers'
import { getLockedTeams } from './teamLocks'

describe('team locks', () => {
  let database: ArtCharDatabase
  const flower = (location: '' | 'Furina' | 'Nahida' | 'Xingqiu') =>
    database.arts.new({ ...randomizeArtifact({ slotKey: 'flower' }), location })
  const newTeam = (...members: [CharacterKey, Partial<LoadoutDatum>?][]) =>
    database.teams.new({
      loadoutData: members.map(([key, datum]) => ({
        teamCharId: database.teamChars.new(key),
        ...datum,
      })) as LoadoutDatum[],
    })
  const kept = (key?: CharacterKey, teamId?: string) =>
    getLockedTeams(database, key, teamId).flatMap(({ itemIds }) => itemIds)

  beforeEach(() => {
    database = new ArtCharDatabase(1, createTestDBStorage('go'))
    for (const key of ['Furina', 'Nahida', 'Xingqiu'] as const)
      database.chars.getOrInit(key)
  })

  it('keeps worn weapons and artifacts from others, only while locked', () => {
    const art = flower('Furina')
    const weapon = database.weapons.new({
      ...initialWeapon('FavoniusSword'),
      location: 'Furina',
    })
    const free = flower('')
    const teamId = newTeam(['Furina'], ['Nahida'])
    expect(kept('Xingqiu')).toEqual([])

    database.teams.setLocked(teamId, true)
    expect(kept('Xingqiu').sort()).toEqual([art, weapon].sort())
    expect(kept('Xingqiu')).not.toContain(free)
    expect(kept().sort()).toEqual([art, weapon].sort())

    database.teams.setLocked(teamId, false)
    expect(kept('Xingqiu')).toEqual([])
  })

  it('does not count within the team itself', () => {
    flower('Furina')
    const teamId = newTeam(['Furina'], ['Nahida'])
    database.teams.setLocked(teamId, true)
    expect(kept('Nahida', teamId)).toEqual([])
    expect(kept('Nahida', newTeam(['Nahida']))).toHaveLength(1)
  })

  it('leaves a character their own gear in another team', () => {
    const own = flower('Furina')
    const other = flower('Nahida')
    database.teams.setLocked(newTeam(['Furina'], ['Nahida']), true)
    const teamId = newTeam(['Furina'], ['Xingqiu'])
    expect(kept('Furina', teamId)).toEqual([other])
    expect(kept('Xingqiu', teamId).sort()).toEqual([own, other].sort())
  })

  it('keeps the gear of the saved build that the team uses', () => {
    const worn = flower('Furina')
    const saved = flower('')
    const buildId = database.builds.new({
      characterKey: 'Furina',
      artifactIds: { flower: saved } as never,
    })
    const teamId = newTeam(['Furina', { buildType: 'real', buildId }])
    database.teams.setLocked(teamId, true)
    expect(kept('Xingqiu')).toEqual([saved])
    expect(kept('Xingqiu')).not.toContain(worn)
  })

  it('counts for everyone again after a new lock', () => {
    const teamId = newTeam(['Furina'])
    const id = database.optConfigs.new({ ignoredTeamLocks: [teamId, 'other'] })
    database.teams.setLocked(teamId, true)
    expect(database.optConfigs.get(id)?.ignoredTeamLocks).toEqual(['other'])
  })

  it('is not copied or exported with the team', () => {
    const teamId = newTeam(['Furina'])
    database.teams.setLocked(teamId, true)
    const copy = database.teams.duplicate(teamId)
    expect(database.teams.get(copy)?.locked).toBe(false)
    expect(database.teams.get(teamId)?.locked).toBe(true)
    expect(
      database.teams.export(teamId, [defLoadoutExportSetting()])
    ).not.toHaveProperty('locked')
  })
})
