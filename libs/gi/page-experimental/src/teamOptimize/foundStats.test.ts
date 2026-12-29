import { SandboxStorage } from '@genshin-optimizer/common/database'
import { allArtifactSlotKeys } from '@genshin-optimizer/gi/consts'
import { ArtCharDatabase } from '@genshin-optimizer/gi/db'
import { getTeamDataCalc } from '@genshin-optimizer/gi/ui'
import { setMember } from '../quick/quickTeam'
import { foundTeamData, shownStats } from './foundStats'

describe('the stats of a result', () => {
  beforeEach(() => vi.stubGlobal('localStorage', { getItem: () => null }))
  afterEach(() => vi.unstubAllGlobals())
  it('are those that the member has after equipping it', () => {
    const database = new ArtCharDatabase(1, new SandboxStorage())
    const teamId = database.teams.new()
    setMember(database, teamId, 0, 'Diona')
    const mains = ['hp', 'atk', 'enerRech_', 'cryo_dmg_', 'critRate_'] as const
    const artifactIds = allArtifactSlotKeys.map((slotKey, i) =>
      database.arts.new({
        setKey: 'NoblesseOblige',
        slotKey,
        rarity: 5,
        level: 20,
        mainStatKey: mains[i],
        substats: [],
        location: '',
        lock: false,
      })
    )
    const { teamCharId } = database.teams.get(teamId)!.loadoutData[0]!
    const statsOf = (data: ReturnType<typeof getTeamDataCalc>) =>
      Object.fromEntries(
        shownStats('Diona', data!.Diona!.target).map(({ stat, value }) => [
          stat,
          value,
        ])
      )
    const now = () => statsOf(getTeamDataCalc(database, teamId, 'F', ''))

    const found = statsOf(
      foundTeamData(database, teamId, [{ teamCharId, artifactIds }])
    )
    expect(now()['critRate_']).toBeCloseTo(0.05)
    expect(found['critRate_']).toBeCloseTo(0.05 + 0.311)
    expect(found['cryo_dmg_']).toBeGreaterThan(0.46)
    expect(found).not.toHaveProperty('physical_dmg_')

    for (const id of artifactIds) database.arts.set(id, { location: 'Diona' })
    expect(now()).toEqual(found)
  })
})
