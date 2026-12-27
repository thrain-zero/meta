import type {
  ArtifactSetKey,
  ArtifactSlotKey,
  LocationCharacterKey,
  WeaponKey,
} from '@genshin-optimizer/gi/consts'
import { allArtifactSetKeys, allWeaponKeys } from '@genshin-optimizer/gi/consts'
import i18next from 'i18next'

type SetText = {
  setName: string
  pieces: Partial<Record<ArtifactSlotKey, { name: string }>>
}
/** Leaves out what the text reader can't tell apart, like I, l and 1 */
const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/[i1|!]/g, 'l')
    .replace(/0/g, 'o')
    .replace(/[^a-z0-9]/g, '')

type Entry<T> = { text: string; value: T }
export type Piece = { setKey: ArtifactSetKey; slotKey: ArtifactSlotKey }

const pieces: Entry<Piece>[] = []
const sets: Entry<ArtifactSetKey>[] = []
const weapons: Entry<WeaponKey>[] = []
const characters: Entry<LocationCharacterKey>[] = []

const setSpace = (key: ArtifactSetKey) => `artifact_${key}_gen`

/** Loads the English names of everything, whatever language the site is in. */
export async function loadNames() {
  if (characters.length) return
  await i18next.loadNamespaces([
    'charNames_gen',
    'weaponNames_gen',
    ...allArtifactSetKeys.map(setSpace),
  ])
  const texts = <T>(ns: string): T | undefined =>
    i18next.getResourceBundle('en', ns)
  const weaponNames = texts<Record<string, string>>('weaponNames_gen')
  const charNames = texts<Record<string, string>>('charNames_gen')
  if (!weaponNames || !charNames) throw new Error('Names did not load')
  for (const setKey of allArtifactSetKeys) {
    const text = texts<SetText>(setSpace(setKey))
    if (!text) throw new Error(`Names of ${setKey} did not load`)
    sets.push({ text: plain(text.setName), value: setKey })
    for (const [slot, { name }] of Object.entries(text.pieces))
      pieces.push({
        text: plain(name),
        value: { setKey, slotKey: slot as ArtifactSlotKey },
      })
  }
  for (const key of allWeaponKeys)
    if (weaponNames[key])
      weapons.push({ text: plain(weaponNames[key]), value: key })
  for (const [key, name] of Object.entries(charNames))
    characters.push({
      text: plain(name),
      value: (key.startsWith('Traveler')
        ? 'Traveler'
        : key) as LocationCharacterKey,
    })
}

export function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(
        row[j] + 1,
        next[j - 1] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      )
    row = next
  }
  return row[b.length]
}
/** 1 for the same text, 0 for nothing in common */
export function similarity(a: string, b: string) {
  const [x, y] = [plain(a), plain(b)]
  const length = Math.max(x.length, y.length)
  return length ? 1 - distance(x, y) / length : 0
}

export type Match<T> = { value: T; score: number }
export function bestMatch<T>(
  text: string,
  entries: readonly Entry<T>[]
): Match<T> | undefined {
  const query = plain(text)
  let best: Match<T> | undefined
  for (const { text, value } of entries) {
    const score =
      1 - distance(query, text) / Math.max(query.length, text.length, 1)
    if (!best || score > best.score) best = { value, score }
  }
  return best
}
export const matchPiece = (text: string) => bestMatch(text, pieces)
export const matchSet = (text: string) => bestMatch(text, sets)
export const matchWeapon = (text: string) => bestMatch(text, weapons)
export const matchCharacter = (text: string) => bestMatch(text, characters)
