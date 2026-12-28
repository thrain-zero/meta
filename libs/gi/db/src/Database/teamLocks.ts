import { notEmpty } from '@genshin-optimizer/common/util'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { charKeyToLocCharKey } from '@genshin-optimizer/gi/consts'
import type { ArtCharDatabase } from './ArtCharDatabase'
import type { Team } from './DataManagers'

export type LockedTeam = {
  teamId: string
  name: string
  members: CharacterKey[]
  /** ids of the weapons and artifacts that are kept for this team */
  itemIds: string[]
}

/** The members of a team, with the weapon and artifacts each one uses in it. */
function teamGear(database: ArtCharDatabase, team: Team) {
  return team.loadoutData.filter(notEmpty).flatMap((loadoutDatum) => {
    const key = database.teamChars.get(loadoutDatum.teamCharId)?.key
    if (!key) return []
    const itemIds = [
      database.teams.getLoadoutWeaponId(loadoutDatum),
      ...Object.values(database.teams.getLoadoutArtifactIds(loadoutDatum)),
    ].filter((id): id is string => !!id)
    return [{ key, itemIds }]
  })
}

/**
 * The locked teams and what each of them keeps from a character. A lock doesn't
 * count within the team itself (`teamId`), and a character can always use their
 * own gear, also when they are a member of a locked team as well.
 * Without a character it is everything that a locked team uses.
 */
export function getLockedTeams(
  database: ArtCharDatabase,
  characterKey?: CharacterKey,
  teamId?: string
): LockedTeam[] {
  const self = characterKey && charKeyToLocCharKey(characterKey)
  const teams = database.teams.entries
    .filter(([id, { locked }]) => locked && id !== teamId)
    .map(([id, team]) => ({
      teamId: id,
      name: team.name,
      gear: teamGear(database, team),
    }))
  const own = new Set(
    teams.flatMap(({ gear }) =>
      gear
        .filter(({ key }) => charKeyToLocCharKey(key) === self)
        .flatMap(({ itemIds }) => itemIds)
    )
  )
  return teams.map(({ gear, ...team }) => ({
    ...team,
    members: gear.map(({ key }) => key),
    itemIds: [...new Set(gear.flatMap(({ itemIds }) => itemIds))].filter(
      (id) => !own.has(id)
    ),
  }))
}
