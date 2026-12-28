import { SandboxStorage } from '@genshin-optimizer/common/database'
import { objPathValue } from '@genshin-optimizer/common/util'
import { allCharacterKeys } from '@genshin-optimizer/gi/consts'
import {
  ArtCharDatabase,
  type LoadoutDatum,
  validateCustomMultiTarget,
} from '@genshin-optimizer/gi/db'
import { getTeamDataCalc } from '@genshin-optimizer/gi/ui'
import { readyCombos } from './readyCombos'

describe('ready-made combos', () => {
  it('have different ids', () => {
    const ids = readyCombos.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  // What the import would silently drop or count as 0 has to be found here
  it.each(
    readyCombos.map((combo) => [combo.id, combo] as const)
  )('%s only uses what META knows', (_, combo) => {
    const { character, team, target } = combo
    for (const key of [character, ...team])
      expect(allCharacterKeys).toContain(key)
    expect(team).toContain(character)
    expect(target.targets.length).toBeGreaterThan(0)
    expect(validateCustomMultiTarget(target)).toEqual(target)

    const database = new ArtCharDatabase(1, new SandboxStorage())
    const loadoutData = team.map((key) => {
      database.chars.set(key, {
        level: 90,
        ascension: 6,
        constellation: 6,
        talent: { auto: 9, skill: 9, burst: 9 },
      })
      return { teamCharId: database.teamChars.new(key) } as LoadoutDatum
    })
    const teamId = database.teams.new({ loadoutData } as never)
    const { target: data } = getTeamDataCalc(
      database,
      teamId,
      'F',
      loadoutData[team.indexOf(character)].teamCharId
    )![character]!
    const display = data.data[0].display!
    const missing = target.targets
      .map(({ path }) => path)
      .filter((path) => !objPathValue(display, path))
    expect(missing).toEqual([])
  })
})
