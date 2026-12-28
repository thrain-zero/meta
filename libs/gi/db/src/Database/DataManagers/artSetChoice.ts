import type { ArtSetExclusion } from './OptConfigDataManager'
import {
  type ArtSetExclusionKey,
  allArtifactSetExclusionKeys,
  handleArtSetExclusion,
} from './OptConfigDataManager'

export type SetChoice = {
  setKey: Exclude<ArtSetExclusionKey, 'rainbow'>
  /** 2-piece, 4-piece or both */
  nums: (2 | 4)[]
}
const setKeys = allArtifactSetExclusionKeys.filter(
  (key): key is SetChoice['setKey'] => key !== 'rainbow'
)
const bothNums = [2, 4] as const

/** The sets that builds may use. undefined: any set, nothing is left out. */
export function getSetChoice(
  exclusion: ArtSetExclusion
): SetChoice[] | undefined {
  if (!Object.values(exclusion).some((nums) => nums?.length)) return undefined
  return setKeys.flatMap((setKey) => {
    const nums = bothNums.filter((num) => !exclusion[setKey]?.includes(num))
    return nums.length ? [{ setKey, nums }] : []
  })
}

/**
 * Chooses a set, or takes the choice back. The first choice leaves out all
 * other sets, and without any choice every set is allowed again.
 */
export function toggleSetChoice(
  exclusion: ArtSetExclusion,
  setKey: SetChoice['setKey'],
  num: 2 | 4
): ArtSetExclusion {
  const onlyChosen = !!exclusion.rainbow?.includes(4)
  const start = getSetChoice(exclusion)
    ? exclusion
    : Object.fromEntries(
        allArtifactSetExclusionKeys.map((key) => [key, [...bothNums]])
      )
  const result = Object.fromEntries(
    Object.entries(handleArtSetExclusion(start, setKey, num)).flatMap(
      ([key, nums]) =>
        nums?.length ? [[key, bothNums.filter((n) => nums.includes(n))]] : []
    )
  ) as ArtSetExclusion
  const choice = getSetChoice(result)
  if (choice && !choice.length) return {}
  if (!onlyChosen && start === exclusion) return result
  // Three pieces of other sets are fine next to a 2-piece, but not with a 4
  return {
    ...result,
    rainbow: choice?.some(({ nums }) => nums.includes(2)) ? [4] : [2, 4],
  }
}
