import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { charKeyToLocCharKey } from '@genshin-optimizer/gi/consts'
import type { ICachedArtifact } from './DataManagers'
import type { OptConfig } from './DataManagers/OptConfigDataManager'

/** The artifacts that the optimizer may use for a character */
export function artifactPool(
  arts: readonly ICachedArtifact[],
  {
    mainStatKeys,
    excludedLocations,
    artExclusion,
    levelLow,
    levelHigh,
    useExcludedArts,
    useTeammateBuild,
  }: OptConfig,
  characterKey: CharacterKey,
  /** In locked teams, by artifact id */
  lockedBy: Partial<Record<string, unknown>>,
  teammateArtifactIds: string[]
): ICachedArtifact[] {
  const locKey = charKeyToLocCharKey(characterKey)
  return arts.filter((art) => {
    if (!useExcludedArts && artExclusion.includes(art.id)) return false
    if (!useTeammateBuild && teammateArtifactIds.includes(art.id)) return false
    if (lockedBy[art.id]) return false
    if (art.level < levelLow) return false
    if (art.level > levelHigh) return false
    const mainStats = mainStatKeys[art.slotKey]
    if (mainStats?.length && !mainStats.includes(art.mainStatKey)) return false
    if (
      art.location &&
      art.location !== locKey &&
      excludedLocations.includes(art.location)
    )
      return false
    return true
  })
}
