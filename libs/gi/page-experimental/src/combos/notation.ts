import type { CharacterKey } from '@genshin-optimizer/gi/consts'

/** One typed move, such as N3 or hE, and how often it happens */
export interface TypedMove {
  /** N, C, A, P, LP, HP, D, or a Skill or Burst such as E, hE, sQ */
  key: string
  /** Normal Attacks only: how many hits of the string */
  hits?: number
  /** Charged Attacks with spins or slashes, such as C8F, C2 and CF */
  spins?: number
  final?: boolean
  /** Below 1 for moves that are not done in every rotation */
  weight: number
}

/** What one character does before the next one comes in */
export interface TypedTurn {
  raw: string
  /** undefined: nobody has that name */
  character?: CharacterKey
  /** The part that should have been a name, when nobody has it */
  name?: string
  moves: TypedMove[]
  /** Parts that are not a move */
  unknown: string[]
}

/** The move as it is typed, such as N3 or C8F */
export const moveLabel = ({ key, hits, spins, final }: TypedMove) =>
  `${key}${hits ?? (spins || '')}${final ? 'F' : ''}`

/** `typo`: also accept a name with a small mistake */
export type FindCharacter = (
  name: string,
  typo?: boolean
) => CharacterKey | undefined

/** Splits "Yae EEE > Tsaritsa hE Q N3D" into turns and their moves */
export function readCombo(text: string, find: FindCharacter): TypedTurn[] {
  let previous: CharacterKey | undefined
  return text
    .replace(/→|->|=>/g, '>')
    .split(/[>\n;]/)
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((raw) => {
      const { character, name, rest } = splitName(raw, find)
      const { moves, unknown } = readMoves(rest)
      // "Yae E > E" goes on with Yae
      const turn = {
        raw,
        character: character ?? (name ? undefined : previous),
        name,
        moves,
        unknown,
      }
      previous = turn.character
      return turn
    })
}

function splitName(raw: string, find: FindCharacter) {
  const words = raw.split(/[\s:]+/)
  const attempts = [
    [3, false],
    [2, false],
    [1, false],
    [1, true],
    [2, true],
  ] as const
  for (const [count, typo] of attempts) {
    if (count > words.length) continue
    const name = words.slice(0, count).join(' ')
    const character = /^[\p{L}' .-]+$/u.test(name)
      ? find(name, typo)
      : undefined
    if (character)
      return { character, name: undefined, rest: words.slice(count).join(' ') }
  }
  // Is the first word a move, or a name that nobody has?
  if (!readMoves(words[0]).unknown.length) return { rest: raw }
  return { name: words[0], rest: words.slice(1).join(' ') }
}

const repeatAfter = /^\s*[x×*]\s*(\d+)/i
/** Typed in any case. The longest ones have to come first. */
const moveKeys: [RegExp, string][] = [
  [/^sh(?:ort)?\s?E/i, 'shE'],
  [/^(?:hE|holdE|E\(hold\))/i, 'hE'],
  [/^(?:tE|tapE|E\(tap\))/i, 'tE'],
  [/^sE/i, 'sE'],
  [/^eE(?![eE])/, 'eE'],
  [/^E/i, 'E'],
  [/^sQ/i, 'sQ'],
  [/^rQ/i, 'rQ'],
  [/^mQ/i, 'mQ'],
  [/^Q/i, 'Q'],
  [/^(?:CA|C)/i, 'C'],
  [/^LP/i, 'LP'],
  [/^HP/i, 'HP'],
  [/^(?:JP|P)/i, 'P'],
  [/^A(?!A)/i, 'A'],
  [/^D/i, 'D'],
  // Jumping and walking only cancel an animation
  [/^[JW]/i, ''],
]

function readMoves(text: string): { moves: TypedMove[]; unknown: string[] } {
  const unknown: string[] = []
  const moves = readGroup(text, unknown)
  return { moves, unknown }
}

function readGroup(text: string, unknown: string[]): TypedMove[] {
  const moves: TypedMove[] = []
  let rest = text.trim()
  while (rest) {
    let found: TypedMove[] | undefined
    let length = 0
    const count = rest.match(/^(\d+)\s*(?=[[(A-Za-z])/)
    const times = count ? Number(count[1]) : 1
    const start = count?.[0].length ?? 0
    const at = rest.slice(start)
    if (at[0] === '[' || at[0] === '(') {
      const end = closing(at)
      if (end > 0) {
        const inner = readGroup(at.slice(1, end), unknown)
        // (Q): not in every rotation
        found =
          at[0] === '('
            ? inner.map((move) => ({ ...move, weight: move.weight / 2 }))
            : inner
        length = start + end + 1
      }
    } else {
      const move = readMove(at)
      if (move) {
        found = move.moves
        length = start + move.length
      }
    }
    if (!found) {
      // Up to the next space, so that a typo shows up as one piece
      const piece = rest.match(/^[\s,+/&|.-]+/)
        ? undefined
        : (rest.match(/^\S+/)?.[0] ?? rest)
      if (piece) unknown.push(piece)
      rest = piece
        ? rest.slice(piece.length).trim()
        : rest.replace(/^[\s,+/&|.-]+/, '')
      continue
    }
    const after = rest.slice(length).match(repeatAfter)
    const total = Math.min(times * (after ? Number(after[1]) : 1), maxRepeat)
    for (let i = 0; i < total; i++) moves.push(...found)
    rest = rest.slice(length + (after?.[0].length ?? 0)).trim()
  }
  return moves
}
const maxRepeat = 50

function readMove(text: string) {
  const normal = text.match(/^(?:NA|AA|N)(\d*)/i)
  if (normal) {
    const raw = normal[0]
    const hits = normal[1] ? Number(normal[1]) : 1
    return {
      moves: hits ? [{ key: 'N', hits, weight: 1 }] : [],
      length: raw.length,
    }
  }
  const spinning = text.match(/^(?:CA|C)(?:([1-9]\d?)(F?)|F)/i)
  if (spinning) {
    const [raw, count, final] = spinning
    // CF is the last hit alone
    const spins = Number(count ?? 0)
    return {
      moves: [{ key: 'C', spins, final: !count || !!final, weight: 1 }],
      length: raw.length,
    }
  }
  for (const [pattern, key] of moveKeys) {
    const raw = text.match(pattern)?.[0]
    if (raw)
      return {
        moves: key ? [{ key, weight: 1 }] : [],
        length: raw.length,
      }
  }
  return undefined
}

function closing(text: string) {
  let depth = 0
  for (let i = 0; i < text.length; i++) {
    if ('[('.includes(text[i])) depth++
    if ('])'.includes(text[i]) && !--depth) return i
  }
  return -1
}

const nicknames: Record<string, CharacterKey> = {
  tsaritsa: 'Anastasya',
  tsarista: 'Anastasya',
  tsarina: 'Anastasya',
  ayaka: 'KamisatoAyaka',
  ayato: 'KamisatoAyato',
  kazuha: 'KaedeharaKazuha',
  kaz: 'KaedeharaKazuha',
  raiden: 'RaidenShogun',
  ei: 'RaidenShogun',
  shogun: 'RaidenShogun',
  childe: 'Tartaglia',
  itto: 'AratakiItto',
  yae: 'YaeMiko',
  kokomi: 'SangonomiyaKokomi',
  koko: 'SangonomiyaKokomi',
  sara: 'KujouSara',
  kuki: 'KukiShinobu',
  shinobu: 'KukiShinobu',
  heizou: 'ShikanoinHeizou',
  mizuki: 'YumemizukiMizuki',
  neuv: 'Neuvillette',
  xq: 'Xingqiu',
  xl: 'Xiangling',
  benny: 'Bennett',
  zl: 'Zhongli',
  haitham: 'Alhaitham',
  wrio: 'Wriothesley',
  arle: 'Arlecchino',
  furi: 'Furina',
  scara: 'Wanderer',
  scaramouche: 'Wanderer',
  amc: 'TravelerAnemo',
  gmc: 'TravelerGeo',
  emc: 'TravelerElectro',
  dmc: 'TravelerDendro',
  hmc: 'TravelerHydro',
  pmc: 'TravelerPyro',
  cmc: 'TravelerCryo',
}
const plain = (name: string) =>
  name
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '')

/**
 * Finds who is meant by a name, a nickname, the start of a name ("Vodya") or a
 * name with a typo. Team members come first: with Yelan in the team, "Ye" is
 * her and nobody else.
 */
export function characterFinder(
  names: readonly (readonly [key: CharacterKey, name: string])[],
  team: CharacterKey[]
): FindCharacter {
  const all = names.map(([key, name]) => ({
    key,
    names: [
      plain(name),
      plain(key),
      ...name.split(/\s+/).map(plain),
      ...Object.keys(nicknames).filter((nick) => nicknames[nick] === key),
    ],
  }))
  const members = all.filter(({ key }) => team.includes(key))
  return (typed, allowTypo = false) => {
    const wanted = plain(typed)
    if (wanted.length < 2) return undefined
    const rules: [list: typeof all, fits: (name: string) => boolean][] = [
      [members, (name) => name === wanted],
      [all, (name) => name === wanted],
      [members, (name) => name.startsWith(wanted)],
      [all, (name) => wanted.length >= 3 && name.startsWith(wanted)],
    ]
    if (allowTypo && wanted.length >= 4) {
      const allowed = wanted.length >= 7 ? 2 : 1
      const typo = (name: string) => distance(name, wanted) <= allowed
      rules.push([members, typo], [all, typo])
    }
    for (const [list, fits] of rules) {
      const found = list.filter(({ names }) => names.some(fits))
      // Several fit: better ask than guess
      if (found.length) return found.length === 1 ? found[0].key : undefined
    }
    return undefined
  }
}

/** How many letters differ, with two swapped letters counting as one */
function distance(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 2) return 3
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i])
  for (let j = 0; j <= b.length; j++) rows[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + cost
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1)
    }
  return rows[a.length][b.length]
}
