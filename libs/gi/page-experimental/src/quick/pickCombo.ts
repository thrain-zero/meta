import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type { FindCharacter, TypedMove, TypedTurn } from '../combos/notation'
import { readCombo } from '../combos/notation'
import type { TeamCombo } from '../combos/teamCombos'
import { popularCombos } from '../combos/teamCombos'

/**
 * Chooses a combo for players who don't want to type one: a popular one for
 * exactly this team, or a simple one of what its members usually do.
 */

export interface PickedCombo {
  text: string
  seconds?: number
  /** Where a popular combo is from. A simple one has none. */
  popular?: TeamCombo
  /** Who should be on the field most of the time */
  main: CharacterKey
}
export interface PickMember {
  key: CharacterKey
  constellation: number
}

interface KnownCombo {
  team: CharacterKey[]
  main?: CharacterKey
  turns: KnownTurn[]
}
interface KnownTurn {
  character: CharacterKey
  /** Without the name */
  moves: string
  /** 0 is the start of the rotation, 1 when the main character starts */
  place: number
  attacks: number
}

const attackWeight = ({ key, hits = 1, spins, weight }: TypedMove) =>
  weight *
  (key === 'N'
    ? hits
    : key === 'C'
      ? Math.max(2, spins ?? 0)
      : /P$|^A$/.test(key)
        ? 2
        : 0)
const attacksOf = ({ moves }: TypedTurn) =>
  moves.reduce((sum, move) => sum + attackWeight(move), 0)

/** Who attacks the most, so who is on the field most of the time */
export function mainOf(turns: TypedTurn[]): CharacterKey | undefined {
  const attacks: Partial<Record<CharacterKey, number>> = {}
  for (const turn of turns)
    if (turn.character)
      attacks[turn.character] = (attacks[turn.character] ?? 0) + attacksOf(turn)
  const [first] = Object.entries(attacks).sort(([, a], [, b]) => b - a)
  return first?.[0] as CharacterKey | undefined
}

/** "Skirk on the field (C6 Kaeya)": the guide says it better than a count */
function mainOfPopular(
  { name, combo }: TeamCombo,
  find: FindCharacter
): CharacterKey | undefined {
  const named = name.match(/^(.+?) on the field/)?.[1]
  return (named && find(named)) || mainOf(readCombo(combo, find))
}

const read = new WeakMap<TeamCombo[], KnownCombo[]>()
function readAll(all: TeamCombo[], find: FindCharacter): KnownCombo[] {
  const known = read.get(all)
  if (known) return known
  const combos = all.map((entry): KnownCombo => {
    const main = mainOfPopular(entry, find)
    const turns = readCombo(entry.combo, find).filter(
      ({ character }) => character
    )
    const start = turns.findIndex(
      (turn) => turn.character === main && attacksOf(turn) >= 3
    )
    return {
      team: entry.team,
      main,
      turns: turns.map((turn, i) => ({
        character: turn.character!,
        moves: movesOf(turn, find),
        place: start > 0 ? Math.min(i / start, 1) : 0,
        attacks: attacksOf(turn),
      })),
    }
  })
  read.set(all, combos)
  return combos
}
/** What was typed after the name. A name can have several words. */
function movesOf({ raw, character }: TypedTurn, find: FindCharacter): string {
  const words = raw.split(/\s+/)
  for (let count = Math.min(3, words.length); count > 0; count--)
    if (find(words.slice(0, count).join(' ')) === character)
      return words.slice(count).join(' ')
  return raw
}

const mostCommon = (texts: string[]): string | undefined => {
  const counts = new Map<string, number>()
  for (const text of texts) counts.set(text, (counts.get(text) ?? 0) + 1)
  return [...counts].sort(([, a], [, b]) => b - a)[0]?.[0]
}

/** Where there is no guide, or its combo doesn't work in other teams */
const usualMoves: Partial<
  Record<CharacterKey, { main?: string; support?: string }>
> = {
  Vesna: { main: 'E N6 E E E Q N6' },
  Sethos: { main: 'E Q 6[N2D] N2' },
  Danica: { support: 'E Q' },
  Mitya: { support: 'E Q' },
  Valeriy: { support: 'E C Q' },
}
const plainAttacks = 'N3D N3D N3D N3'

/** What everyone usually does, without a guide for exactly this team */
export function simpleCombo(
  all: TeamCombo[],
  team: CharacterKey[],
  find: FindCharacter,
  nameOf: (key: CharacterKey) => string = (key) => key,
  /** Only moves that everyone can do at any time */
  plain = false
): { text: string; main: CharacterKey } {
  const known = readAll(all, find)
  const main = usualMain(known, team)
  const shared = (combo: KnownCombo) =>
    combo.team.filter((key) => team.includes(key)).length

  // The guide that has the most of this team shows how the main one plays
  let base: KnownCombo | undefined
  const usual = plain ? `E Q ${plainAttacks}` : usualMoves[main]?.main
  if (!usual)
    for (const combo of known)
      if (combo.main === main && (!base || shared(combo) > shared(base)))
        base = combo
  const turns: KnownTurn[] =
    base?.turns.filter(({ character }) => team.includes(character)) ??
    [
      usual ?? `${supportTurn(known, team, main, false).moves} ${plainAttacks}`,
    ].map((moves) => ({ character: main, moves, place: 1, attacks: 12 }))

  // The others come in before the main one starts, in their usual order
  const before = team
    .filter((key) => !turns.some(({ character }) => character === key))
    .map((key) => {
      const turn = supportTurn(known, team, key, true)
      return plain ? { ...turn, moves: 'E Q' } : turn
    })
    .sort((a, b) => a.place - b.place)
  const start = turns.findIndex(
    ({ character, attacks }) => character === main && attacks >= 3
  )
  for (const turn of before) {
    const at = turns.findIndex(
      ({ place }, i) => i === start || place > turn.place
    )
    turns.splice(at < 0 ? 0 : at, 0, turn)
  }
  // Someone who came in between may be gone
  const joined: { character: CharacterKey; moves: string }[] = []
  for (const { character, moves } of turns) {
    const last = joined.at(-1)
    if (last?.character === character) last.moves += ` ${moves}`
    else joined.push({ character, moves })
  }
  const typed = (key: CharacterKey) =>
    find(nameOf(key)) === key ? nameOf(key) : key
  return {
    text: joined
      .map(({ character, moves }) => `${typed(character)} ${moves}`)
      .join(' > '),
    main,
  }
}

/** The one who is on the field in most guides. When unsure, the first one. */
function usualMain(known: KnownCombo[], team: CharacterKey[]): CharacterKey {
  const share = (key: CharacterKey) => {
    if (usualMoves[key]?.main) return 1
    const combos = known.filter((combo) => combo.team.includes(key))
    return (
      combos.filter((combo) => combo.main === key).length /
      Math.max(1, combos.length)
    )
  }
  const [first] = team
  if (share(first) >= 0.5) return first
  return team.reduce((a, b) => (share(b) > share(a) ? b : a), first)
}

/** One short turn of somebody who isn't on the field for long */
function supportTurn(
  known: KnownCombo[],
  team: CharacterKey[],
  key: CharacterKey,
  mayAttack: boolean
): KnownTurn {
  const own = usualMoves[key]?.support
  if (own) return { character: key, moves: own, place: 0, attacks: 0 }
  const seen = known
    .filter(({ main }) => main !== key)
    .flatMap((combo) => {
      const turn = combo.turns.find(({ character }) => character === key)
      return turn
        ? [{ turn, shared: combo.team.filter((k) => team.includes(k)).length }]
        : []
    })
  const most = Math.max(0, ...seen.map(({ shared }) => shared))
  const close = seen
    .filter(({ shared }) => shared === most)
    .map(({ turn }) => turn)
  const short = close.filter(({ attacks }) => attacks <= (mayAttack ? 4 : 0))
  const moves = mostCommon(short.map(({ moves }) => moves)) ?? 'E Q'
  const places = short.map(({ place }) => place)
  return {
    character: key,
    moves,
    place: places.length
      ? places.reduce((sum, place) => sum + place, 0) / places.length
      : 0,
    attacks: 0,
  }
}

/** Some guides have one combo with C6 and another one without */
export function fitsConstellations(
  name: string,
  team: PickMember[],
  find: FindCharacter
): boolean {
  const note = name.match(/\((.+)\)$/)?.[1] ?? ''
  const forms = [
    /(pre-)?C(\d)(?:\s*[–-]\s*C(\d)|(\+))?\s+([A-Z][a-z]+(?: Yan)?)/gi,
    /()([A-Z][a-z]+) C(\d)(\+)/g,
  ]
  const fits = (who: string, from: number, to: number) => {
    const member = team.find(({ key }) => key === find(who))
    return (
      !member || (member.constellation >= from && member.constellation <= to)
    )
  }
  for (const [, pre, from, to, , who] of note.matchAll(forms[0])) {
    const least = pre ? 0 : Number(from)
    const most = pre ? Number(from) - 1 : to ? Number(to) : 6
    if (!fits(who, least, most)) return false
  }
  for (const [, , who, from] of note.matchAll(forms[1]))
    if (!fits(who, Number(from), 6)) return false
  return true
}

/** All that can be chosen for a team, the best choice first */
export function pickCombos(
  all: TeamCombo[],
  team: PickMember[],
  find: FindCharacter,
  nameOf?: (key: CharacterKey) => string
): PickedCombo[] {
  const keys = team.map(({ key }) => key)
  if (!keys.length) return []
  const popular = popularCombos(all, keys).map((entry) => ({
    entry,
    fits: fitsConstellations(entry.name, team, find),
  }))
  if (popular.length)
    return popular
      .sort((a, b) => +b.fits - +a.fits)
      .map(({ entry }) => ({
        text: entry.combo,
        seconds: entry.seconds,
        popular: entry,
        main: mainOfPopular(entry, find) ?? keys[0],
      }))
  return [simpleCombo(all, keys, find, nameOf)]
}
