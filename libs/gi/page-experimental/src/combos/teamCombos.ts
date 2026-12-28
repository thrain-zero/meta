import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type { TypedCombo } from './typedCombos'
import { defaultSeconds } from './typedCombos'

/** A combo that many players use, from a guide or from our own research */
export interface TeamCombo {
  team: CharacterKey[]
  name: string
  /** As a player would type it */
  combo: string
  /** Only when the source says it */
  seconds?: number
  source: string
  /** Put together by us from several guides, because none has the whole one */
  own?: boolean
  note?: string
}

export const maxTeamCombos = 3

/** A long list, so it only loads on a page that shows a team */
export const loadTeamCombos = async () =>
  (await import('./teamCombos.json')).default as TeamCombo[]

/** The popular combos of exactly this team, in any order */
export function popularCombos(
  all: TeamCombo[],
  team: CharacterKey[]
): TeamCombo[] {
  const wanted = [...team].sort().join()
  return all
    .filter(({ team }) => [...team].sort().join() === wanted)
    .slice(0, maxTeamCombos)
}

/**
 * Puts a popular combo in a box: an empty one, or one that still holds another
 * popular combo. What the player wrote or changed moves down one box.
 */
export function placePopular(
  combos: TypedCombo[],
  { combo: text, seconds = defaultSeconds }: TeamCombo,
  popular: TeamCombo[]
): TypedCombo[] {
  const isFree = ({ text, edits }: TypedCombo) =>
    !text.trim() ||
    (!edits && popular.some(({ combo }) => combo === text.trim()))
  const free = combos.find(isFree)
  if (free)
    return combos.map((combo) =>
      combo === free ? { id: combo.id, text, seconds } : combo
    )
  const id = `${Math.max(0, ...combos.map(({ id }) => Number(id))) + 1}`
  return [{ id, text, seconds }, ...combos]
}
