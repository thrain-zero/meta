import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type { ArtCharDatabase } from '@genshin-optimizer/gi/db'
import { goalConfig } from '@genshin-optimizer/gi/db'
import { getConstraints, trialDatabase } from '../combos/trialDatabase'

interface OtherGoal {
  key: CharacterKey
  teamCharId: string
  /** The stat to raise. Without one, only the buffs count. */
  path?: string[]
}

/** The members whose damage doesn't count, because the player wants a stat */
export function otherGoals(
  database: ArtCharDatabase,
  teamId: string
): OtherGoal[] {
  return (database.teams.get(teamId)?.loadoutData ?? []).flatMap((datum) => {
    const teamChar = database.teamChars.get(datum?.teamCharId)
    if (!datum || !teamChar) return []
    const { teamCharId } = datum
    const { key, optConfigId } = teamChar
    const { max } = getConstraints(database, teamCharId)
    const { statsOnly } = database.charMeta.get(key)
    if (!max && !statsOnly) return []
    const config = trialDatabase(database, teamCharId, []).optConfigs.get(
      optConfigId
    )
    return [
      {
        key,
        teamCharId,
        path: max ?? (config && goalConfig(config, true).optimizationTarget),
      },
    ]
  })
}
