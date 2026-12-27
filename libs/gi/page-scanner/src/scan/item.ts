import { getUnitStr } from '@genshin-optimizer/common/util'
import type {
  ArtifactRarity,
  AscensionKey,
  LocationKey,
  MainStatKey,
  RefinementKey,
  SubstatKey,
  WeaponKey,
} from '@genshin-optimizer/gi/consts'
import {
  allSubstatKeys,
  artSlotMainKeys,
  ascensionMaxLevel,
} from '@genshin-optimizer/gi/consts'
import { cachedArtifact, validateArtifact } from '@genshin-optimizer/gi/db'
import type { IArtifact, ISubstat, IWeapon } from '@genshin-optimizer/gi/good'
import { allStats } from '@genshin-optimizer/gi/stats'
import {
  getMainStatDisplayStr,
  getSubstatRolls,
} from '@genshin-optimizer/gi/util'
import type { CardLayout, LineKind } from './card'
import type { Renamed } from './custom'
import { matchCustom } from './custom'
import {
  matchCharacter,
  matchPiece,
  matchSet,
  matchWeapon,
  similarity,
} from './names'

/** What could not be read for certain. The page explains each one. */
export type Issue =
  | 'name'
  | 'mainStat'
  | 'level'
  | 'substats'
  | 'refinement'
  | 'location'
/** A substat line of the card, in the order of the card */
export type SubstatRow = {
  key: SubstatKey | ''
  value: number
  unactivated: boolean
  sure: boolean
}
export type ReadItem = {
  issues: Issue[]
  /** Who wears it, when that is a name the player picked */
  nickname?: string
} & (
  | { kind: 'artifact'; item: IArtifact; rows: SubstatRow[] }
  | { kind: 'weapon'; item: IWeapon }
)
export type LineText = { kind: LineKind; texts: string[] }

const statNames: Record<string, string> = {
  hp: 'HP',
  atk: 'ATK',
  def: 'DEF',
  eleMas: 'Elemental Mastery',
  enerRech_: 'Energy Recharge',
  critRate_: 'CRIT Rate',
  critDMG_: 'CRIT DMG',
  heal_: 'Healing Bonus',
  physical_dmg_: 'Physical DMG Bonus',
  anemo_dmg_: 'Anemo DMG Bonus',
  geo_dmg_: 'Geo DMG Bonus',
  electro_dmg_: 'Electro DMG Bonus',
  hydro_dmg_: 'Hydro DMG Bonus',
  pyro_dmg_: 'Pyro DMG Bonus',
  cryo_dmg_: 'Cryo DMG Bonus',
  dendro_dmg_: 'Dendro DMG Bonus',
}
const nameOfStat = (key: string) =>
  statNames[key] ?? statNames[key.replace(/_$/, '')]

/** Letters that are easily taken for digits, for places that hold a number */
const digits = (text: string) =>
  text
    // The edges of the box around the level
    .replace(/^[\s[|]+|[\s\]|]+$/g, '')
    .replace(/[oOQ]/g, '0')
    .replace(/[lI|!]/g, '1')
    .replace(/[sS]/g, '5')
    .replace(/[zZ]/g, '2')
    .replace(/[B]/g, '8')

type StatNumber = { value: number; percent: boolean }
/** "4,780", "46.6%" and the like */
export function readNumber(text: string): StatNumber | undefined {
  const match = /[\d][\d.,\s]*/.exec(text)
  if (!match) return undefined
  const rest = text.slice(match.index + match[0].length)
  const raw = match[0].replace(/\s/g, '').replace(/[.,]+$/, '')
  const decimal = /[.,](\d)$/.exec(raw)
  const percent = !!decimal || rest.trimStart().startsWith('%')
  const all = raw.replace(/\D/g, '')
  if (!all) return undefined
  // A percentage always has one decimal, also when the dot was missed
  return percent
    ? { value: Number(`${all.slice(0, -1)}.${all.slice(-1)}`), percent }
    : { value: Number(all), percent }
}

export function readSubstat(
  line: string,
  rarity: ArtifactRarity
): (ISubstat & { sure: boolean; unactivated: boolean }) | undefined {
  const unactivated = /unact|activated|\(un/i.test(line)
  const text = line.replace(/\(.*$/, '').replace(/^[^A-Za-z]+/, '')
  const cut = text.search(/[+#]/)
  const first = cut >= 0 ? cut : text.search(/\d/)
  if (first <= 0) return undefined
  const name = text.slice(0, first)
  const read = readNumber(digits(text.slice(first + (cut >= 0 ? 1 : 0))))
  if (!read) return undefined
  let best: { key: SubstatKey; score: number } | undefined
  for (const key of allSubstatKeys) {
    const both = `${key.replace(/_$/, '')}_`
    const hasTwin =
      (allSubstatKeys as readonly string[]).includes(both) &&
      (allSubstatKeys as readonly string[]).includes(key.replace(/_$/, ''))
    if (hasTwin && key.endsWith('_') !== read.percent) continue
    const score = similarity(name, nameOfStat(key))
    if (!best || score > best.score) best = { key, score }
  }
  if (!best || best.score < 0.5) return undefined
  const { key } = best
  let { value } = read
  // The dot of a stat that is always a percentage may be missing
  if (getUnitStr(key) === '%' && !read.percent) value /= 10
  return {
    key,
    value,
    unactivated,
    sure: best.score >= 0.7 && getSubstatRolls(key, value, rarity).length > 0,
  }
}

const asLevel = (text: string) => {
  const match = /\d{1,2}/.exec(digits(text.replace(/^[^+\d]*\+?/, '')))
  return match ? Number(match[0]) : undefined
}

function readLocation(texts: string[]): { name: string } | undefined {
  const text = texts.join(' ')
  const colon = text.indexOf(':')
  const name = (
    colon >= 0 ? text.slice(colon + 1) : text.replace(/^\W*\w+\W+/, '')
  ).trim()
  return name ? { name } : undefined
}
function matchLocation(
  texts: string[] | undefined,
  names: readonly string[],
  weapon?: WeaponKey
): { location: LocationKey; sure: boolean; nickname?: string } {
  const read = texts && readLocation(texts)
  if (!read) return { location: '', sure: !texts }
  const match = matchCharacter(read.name)
  // The player's own name for someone, unless it fits a character better
  const custom = matchCustom(read.name, names)
  if (custom && !(match && match.score >= custom.score))
    return { location: '', sure: true, nickname: custom.name }
  const type = weapon && allStats.weapon.data[weapon].weaponType
  if (match && match.score >= 0.65) {
    const char = allStats.char.data[match.value as never] as
      | { weaponType: string }
      | undefined
    if (!type || !char || char.weaponType === type)
      return { location: match.value, sure: match.score >= 0.75 }
  }
  // Close to a name, but of someone who can't hold this weapon
  if (match && match.score >= 0.65) return { location: '', sure: false }
  return { location: '', sure: true, nickname: read.name }
}

/**
 * The Traveler and the Wanderer carry a name the player picked. The page asks
 * who a name belongs to, and this puts that character on the item.
 */
export function wornBy(read: ReadItem, character: Renamed | ''): ReadItem {
  if (read.kind === 'artifact')
    return { ...read, item: { ...read.item, location: character } }
  const type = character === 'Wanderer' ? 'catalyst' : 'sword'
  const fits = allStats.weapon.data[read.item.key].weaponType === type
  return {
    ...read,
    item: { ...read.item, location: fits ? character : '' },
  }
}

/** Turns the text of a card into an item, checked against the game's data. */
export function readItem(
  layout: CardLayout,
  lines: LineText[],
  /** What the player calls the Traveler and the Wanderer */
  names: readonly string[] = []
): ReadItem | undefined {
  const of = (kind: LineKind) =>
    lines.filter((l) => l.kind === kind).flatMap((l) => l.texts)
  const title = of('title').join(' ')
  const equip = lines.some((l) => l.kind === 'equip') ? of('equip') : undefined
  return layout.kind === 'artifact'
    ? readArtifact(layout, title, of, equip, names)
    : readWeapon(layout, title, of, equip, names)
}

function readArtifact(
  { rarity: stars, lock, marked, elixir }: CardLayout,
  title: string,
  of: (kind: LineKind) => string[],
  equip: string[] | undefined,
  names: readonly string[]
): ReadItem | undefined {
  // Artifacts of 1 and 2 stars are of no use to a build
  if (stars < 3) return undefined
  const rarity = stars as ArtifactRarity
  const issues = new Set<Issue>()
  const piece = matchPiece(title)
  const set = matchSet(of('set').join(' ').replace(/:.*$/, ''))
  // Things to enhance artifacts with lie in the same bag and have no set
  if (!piece || (piece.score < 0.55 && (set?.score ?? 0) < 0.55))
    return undefined
  let { setKey, slotKey } = piece.value
  if (piece.score < 0.8) {
    if (set && set.score > piece.score) setKey = set.value
    if (setKey !== set?.value || set.score < 0.7) issues.add('name')
  }

  const head = of('head')
  const keys = artSlotMainKeys[slotKey]
  // Name and value of the main stat, the best pair of neighboring lines
  let main: { key: MainStatKey; read?: StatNumber; score: number } = {
    key: keys[0],
    score: keys.length === 1 ? 0.7 : 0,
  }
  const numbers = head.map((text) =>
    /\d/.test(text) ? readNumber(digits(text)) : undefined
  )
  const read = numbers.filter((n) => !!n).pop()
  if (keys.length > 1)
    for (const text of head) {
      if (/\d{2}/.test(text)) continue
      for (const key of keys) {
        const score = similarity(text, nameOfStat(key))
        if (score > main.score) main = { key, score }
      }
    }
  main.read = read

  const maxLevel = rarity === 3 ? 12 : rarity * 4
  const written = asLevel(of('level').join(' '))
  const shows = (key: MainStatKey, level: number) =>
    !!read &&
    getMainStatDisplayStr(key, rarity, level).replace(/\D/g, '') ===
      String(read.percent ? Math.round(read.value * 10) : read.value)
  let level = written !== undefined && written <= maxLevel ? written : undefined
  // The big number only repeats what a clear name and level already say
  const certain = !read && level !== undefined && main.score >= 0.8
  if (!certain && (level === undefined || !shows(main.key, level))) {
    // One of name, value and level was misread. The other two decide it.
    const levels = Array.from({ length: maxLevel + 1 }, (_, i) => i)
    const byValue = levels.filter((l) => shows(main.key, l))
    if (level !== undefined && main.score < 0.8) {
      const byLevel = keys.filter((key) => shows(key, level as number))
      if (byLevel.length === 1) main.key = byLevel[0]
      else issues.add('mainStat')
    } else if (byValue.length === 1) level = byValue[0]
    else issues.add(level === undefined ? 'level' : 'mainStat')
  }
  if (main.score < 0.6) issues.add('mainStat')

  const substats: ISubstat[] = []
  const unactivatedSubstats: ISubstat[] = []
  const rows: SubstatRow[] = []
  // "(unactivated)" goes to a line of its own after a long name
  const body = of('body').reduce<string[]>((lines, text) => {
    if (lines.length && /^\W*un.?act/i.test(text))
      lines.push(`${lines.pop()} ${text}`)
    else lines.push(text)
    return lines
  }, [])
  for (const text of body) {
    if (!/[A-Za-z]{2}/.test(text)) continue
    const sub = readSubstat(text, rarity)
    if (!sub) {
      issues.add('substats')
      rows.push({ key: '', value: 0, unactivated: false, sure: false })
      continue
    }
    rows.push(sub)
    if (!sub.sure) issues.add('substats')
    const { key, value } = sub
    if (sub.unactivated) unactivatedSubstats.push({ key, value })
    else if (substats.length < 4) substats.push({ key, value })
  }
  const { location, sure, nickname } = matchLocation(equip, names)
  if (!sure) issues.add('location')

  const raw: IArtifact = {
    setKey,
    slotKey,
    rarity,
    level: level ?? 0,
    mainStatKey: main.key,
    substats,
    location,
    lock,
    ...(marked && { astralMark: true }),
    ...(elixir && { elixirCrafted: true }),
    ...(unactivatedSubstats.length && { unactivatedSubstats }),
  }
  const valid = validateArtifact(raw)
  // Not a combination that exists, for example a main stat as a substat
  if (!valid) issues.add('substats')
  else if (cachedArtifact(valid, '').errors.length) issues.add('substats')
  return {
    kind: 'artifact',
    item: raw,
    rows,
    issues: [...issues],
    ...(nickname && { nickname }),
  }
}

/** Base ATK as the card shows it */
export function weaponAtk(key: WeaponKey, level: number, asc: number) {
  const { mainStat, ascensionBonus } = allStats.weapon.data[key]
  const curve = allStats.weapon.expCurve[mainStat.curve]
  return Math.round(
    mainStat.base * curve[level] +
      ((ascensionBonus as Record<string, number[]>)[mainStat.type ?? 'atk']?.[
        asc
      ] ?? 0)
  )
}

function readWeapon(
  { lock, rarity }: CardLayout,
  title: string,
  of: (kind: LineKind) => string[],
  equip: string[] | undefined,
  names: readonly string[]
): ReadItem | undefined {
  const issues = new Set<Issue>()
  const match = matchWeapon(title)
  if (!match || match.score < 0.55) return undefined
  const key = match.value
  if (match.score < 0.8 || allStats.weapon.data[key].rarity !== rarity)
    issues.add('name')

  const atk = of('head')
    .map((text) => (/\d/.test(text) ? readNumber(digits(text)) : undefined))
    .filter((n) => !!n)
    .pop()?.value
  const found = /(\d{1,2})\s*[/\\]?\s*(\d{2})\s*$/.exec(
    digits(
      of('level')
        .join(' ')
        .replace(/^\W*[Ll][Vv][^\d]*/, '')
    ).replace(/[^\d/]+$/, '')
  )
  let level = found ? Number(found[1]) : 0
  let ascension = found
    ? (ascensionMaxLevel as readonly number[]).indexOf(Number(found[2]))
    : -1
  if (
    level < 1 ||
    ascension < 0 ||
    level > ascensionMaxLevel[ascension] ||
    (atk !== undefined && Math.abs(weaponAtk(key, level, ascension) - atk) > 1)
  ) {
    // Base ATK tells the level, apart from a few ties
    const options: { level: number; ascension: number }[] = []
    if (atk !== undefined)
      ascensionMaxLevel.forEach((max, asc) => {
        for (let l = asc ? ascensionMaxLevel[asc - 1] : 1; l <= max; l++)
          if (weaponAtk(key, l, asc) === atk)
            options.push({ level: l, ascension: asc })
      })
    const pick =
      options.find((o) => o.level === level || o.ascension === ascension) ??
      options[0]
    if (options.length !== 1) issues.add('level')
    if (pick) ({ level, ascension } = pick)
    level = Math.max(1, Math.min(90, level))
    if (ascension < 0)
      ascension = ascensionMaxLevel.findIndex((max) => level <= max)
  }

  const rank = /([1-5])\W*$/.exec(of('body').join(' '))
  // Weapons of 1 and 2 stars have no rank
  const refinement = rarity < 3 ? 1 : rank ? Number(rank[1]) : 0
  if (refinement < 1 || refinement > 5) issues.add('refinement')
  const { location, sure, nickname } = matchLocation(equip, names, key)
  if (!sure) issues.add('location')
  return {
    kind: 'weapon',
    item: {
      key,
      level,
      ascension: ascension as AscensionKey,
      refinement: (refinement >= 1 && refinement <= 5
        ? refinement
        : 1) as RefinementKey,
      location,
      lock,
    },
    issues: [...issues],
    ...(nickname && { nickname }),
  }
}
