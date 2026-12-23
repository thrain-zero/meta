import type { CharacterKey } from '@genshin-optimizer/gi/consts'

/** Other names people know a character by */
export const characterAliases: Partial<
  Record<CharacterKey, readonly string[]>
> = {
  Anastasya: ['Tsaritsa'],
}

/** Whether another name of the character contains the search text */
export function matchesCharacterAlias(ck: CharacterKey, query: string) {
  const q = query.trim().toLowerCase()
  return !!characterAliases[ck]?.some((name) => name.toLowerCase().includes(q))
}
