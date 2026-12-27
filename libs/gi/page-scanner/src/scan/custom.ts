import { distance } from './names'

/** Characters the player gives a name */
export const allRenamed = ['Traveler', 'Wanderer'] as const
export type Renamed = (typeof allRenamed)[number]

export type CustomNames = {
  Traveler: string
  Wanderer: string
  /** The player has no Wanderer yet */
  noWanderer: boolean
}
export const noNames: CustomNames = {
  Traveler: '',
  Wanderer: '',
  noWanderer: false,
}

export const nameOf = (names: CustomNames, who: Renamed) =>
  who === 'Wanderer' && names.noWanderer ? '' : names[who].trim()

/** Letters the text reader mixes up become the same. Any script is kept. */
const fold = (text: string) =>
  text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[i1|!]/g, 'l')
    .replace(/0/g, 'o')
    .replace(/\s/g, '')
const digits = (text: string) => text.replace(/\D/g, '')

/** Finds which of the player's own names this is, as the player wrote it */
export function matchCustom(text: string, names: readonly string[]) {
  const read = fold(text)
  let best: { name: string; score: number } | undefined
  for (const name of names) {
    const wanted = fold(name)
    if (!wanted) continue
    const score =
      1 - distance(read, wanted) / Math.max(read.length, wanted.length)
    // One wrong letter changes a short name altogether, and so does a number
    const enough = wanted.length < 4 ? 1 : 0.75
    if (score < enough || digits(read) !== digits(wanted)) continue
    if (!best || score > best.score) best = { name, score }
  }
  return best
}

/**
 * Who the names in a recording that belong to no character are, as a first
 * guess. `ask` holds the ones the player should have a look at.
 */
export function guessRenamed(
  /** How often each name was seen, and whether a catalyst was among it */
  seen: ReadonlyMap<string, { count: number; catalyst: boolean }>,
  names: CustomNames
) {
  const who: Record<string, Renamed | ''> = {}
  const ask = new Set<string>()
  const given = (key: Renamed) => nameOf(names, key)
  for (const key of allRenamed) if (seen.has(given(key))) who[given(key)] = key

  const rest = [...seen].filter(([name]) => who[name] === undefined)
  if (!names.noWanderer && !given('Wanderer'))
    // The Traveler and the Manekins can't hold a catalyst
    for (const [name, { catalyst }] of rest)
      if (catalyst) who[name] = 'Wanderer'
  if (!given('Traveler')) {
    const [likely] = rest
      .filter(([name]) => who[name] === undefined)
      .sort(([a, m], [b, n]) => n.count - m.count || b.length - a.length)
    if (likely) who[likely[0]] = 'Traveler'
  }
  // With both names known, another one can only be a Manekin. A name that was
  // given but never seen may have a typo, though.
  const settled = allRenamed.every((key) =>
    given(key) ? seen.has(given(key)) : key === 'Wanderer' && names.noWanderer
  )
  for (const [name] of rest) {
    who[name] ??= ''
    if (!settled) ask.add(name)
  }
  return { who, ask }
}
