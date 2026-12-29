import { objKeyMap } from '@genshin-optimizer/common/util'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { allArtifactSlotKeys } from '@genshin-optimizer/gi/consts'
import type { ArtCharDatabase } from '@genshin-optimizer/gi/db'
import { getCharEle } from '@genshin-optimizer/gi/stats'
import type { TeamData } from '@genshin-optimizer/gi/ui'
import { getTeamDataCalc } from '@genshin-optimizer/gi/ui'
import type { UIData } from '@genshin-optimizer/gi/uidata'
import { input } from '@genshin-optimizer/gi/wr'
import { overlay } from '../combos/trialDatabase'
import type { MemberResult } from './optimizeTeam'

/** The team as if everyone already wore what was found, without equipping it */
export function foundTeamData(
  database: ArtCharDatabase,
  teamId: string,
  members: Pick<MemberResult, 'teamCharId' | 'artifactIds'>[]
): TeamData | undefined {
  const { teams, arts } = database
  const found = new Map(
    members
      .filter(({ artifactIds }) => artifactIds.length)
      .map(({ teamCharId, artifactIds }) => [teamCharId, artifactIds])
  )
  const wearing = overlay(database, {
    teams: overlay(teams, {
      getLoadoutArtifacts: (datum) => {
        const ids = found.get(datum.teamCharId)
        if (!ids) return teams.getLoadoutArtifacts(datum)
        return objKeyMap(allArtifactSlotKeys, (_, i) => arts.get(ids[i]))
      },
    }),
  })
  return getTeamDataCalc(wearing, teamId, database.gender, '')
}

/** The stats that players look at, and more only for those who have them */
export function shownStats(key: CharacterKey, data: UIData) {
  const always = [
    'hp',
    'critRate_',
    'atk',
    'critDMG_',
    'def',
    'enerRech_',
    'eleMas',
    `${getCharEle(key)}_dmg_`,
  ] as const
  const sometimes = ['physical_dmg_', 'heal_'] as const
  const withValue = (stat: (typeof always | typeof sometimes)[number]) => ({
    stat,
    value: data.get(input.total[stat]).value,
  })
  return [
    ...always.map(withValue),
    ...sometimes.map(withValue).filter(({ value }) => value > 0.0005),
  ]
}
