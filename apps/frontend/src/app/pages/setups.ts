import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type {
  ArtCharDatabase,
  LoadoutDatum,
  Team,
} from '@genshin-optimizer/gi/db'

export type Setup = { teamId: string; team: Team; members: CharacterKey[] }

export function teamMembers(database: ArtCharDatabase, team: Team) {
  return team.loadoutData.flatMap((datum) => {
    const key = datum && database.teamChars.get(datum.teamCharId)?.key
    return key ? [key] : []
  })
}

/** How many artifacts a character wears */
export const artifactsOf = (database: ArtCharDatabase, key: CharacterKey) =>
  Object.values(database.chars.get(key)?.equippedArtifacts ?? {}).filter(
    Boolean
  ).length

/** Teams that already contain the character, most recently used first */
export function findSetups(
  database: ArtCharDatabase,
  characterKey?: CharacterKey
): Setup[] {
  return database.teams.entries
    .map(([teamId, team]) => ({
      teamId,
      team,
      members: teamMembers(database, team),
    }))
    .filter(({ members }) => !characterKey || members.includes(characterKey))
    .sort((a, b) => b.team.lastEdit - a.team.lastEdit)
}

/** Everything the optimizer needs for one character, in one step */
export function createSoloSetup(
  database: ArtCharDatabase,
  characterKey: CharacterKey,
  name: string
) {
  const teamCharId = database.teamChars.new(characterKey, { name })
  const teamId = database.teams.new({ name })
  database.teams.set(teamId, (team) => {
    team.loadoutData[0] = { teamCharId } as LoadoutDatum
  })
  return teamId
}

export const optimizePath = (teamId: string, characterKey: CharacterKey) =>
  `/teams/${teamId}/${characterKey}/optimize`
