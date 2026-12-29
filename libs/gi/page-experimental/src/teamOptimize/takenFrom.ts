import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import {
  allArtifactSlotKeys,
  charKeyToLocCharKey,
} from '@genshin-optimizer/gi/consts'
import type { ArtCharDatabase } from '@genshin-optimizer/gi/db'
import type { TeamResult } from './optimizeTeam'

/** How many artifacts others lose, by character */
export function takenFrom(
  database: ArtCharDatabase,
  { members }: TeamResult
): [CharacterKey, number][] {
  const own = new Set<string>(
    members.map(({ key }) => charKeyToLocCharKey(key))
  )
  const counts = new Map<CharacterKey, number>()
  for (const { artifactIds } of members)
    for (const id of artifactIds) {
      const location = database.arts.get(id)?.location
      if (!location || own.has(location)) continue
      const key = database.chars.LocationToCharacterKey(location)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  return [...counts].sort(([, a], [, b]) => b - a)
}

/** Whether everyone wears what was found */
export function isWorn(
  database: ArtCharDatabase,
  teamId: string,
  { members }: TeamResult
): boolean {
  return members.every(({ teamCharId, artifactIds }) => {
    const datum = database.teams.getLoadoutDatum(teamId, teamCharId)
    if (!datum || !artifactIds.length) return true
    const worn = database.teams.getLoadoutArtifacts(datum)
    return allArtifactSlotKeys.every(
      (slot, i) => (worn[slot]?.id ?? undefined) === artifactIds[i]
    )
  })
}
