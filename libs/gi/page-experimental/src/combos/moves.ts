import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { getCharSheet } from '@genshin-optimizer/gi/sheets'
import { getCharEle, getCharStat } from '@genshin-optimizer/gi/stats'
import type { NumNode } from '@genshin-optimizer/gi/wr'
import movesJson from './moves.json'
import type { TypedMove, TypedTurn } from './notation'
import { moveLabel } from './notation'

/**
 * What a move does, by character. A key is the move as it is typed, or
 * `state.move` for a move while in that state. The text lists the hits of one
 * cast on one enemy, off-field ones included:
 *
 * - `skill.dmg*5`: META's hit and the count. Without a count, META's own.
 * - `skill.dmg*18/30s`: over 30 s, so fewer in a shorter rotation, and a new
 *   cast replaces the one before. With `/30sx3` there can be 3 at a time.
 * - `skill.dmg@C<2`, `skill.dmg@C2`, `skill.dmg@C2-5`: only below, from or
 *   between those constellations
 * - `skill.dmg!passive1.dmg`: unless META has damage for the other hit, which
 *   replaces this one when its condition is ticked
 * - `skill.dmg&passive1.dmg`: only if META has damage for the other hit
 * - `skill.dmg!name`, `skill.dmg&name`: the same with one of the character's
 *   own conditions
 * - `skill.dmg*-1`: one less, because another hit takes its place
 * - `skill.{ele}Dmg`: shared between the elements of the teammates
 * - `skill.{ele}Dmg*3#`: 3 with three such elements, less with fewer
 * - `skill.dmg?+geo`, `skill.dmg?-geo`: only with, or without, a teammate of
 *   that element
 * - `skill.dmg?construct`: only if a teammate makes a Geo Construct
 * - `skill.dmg?samples`: only if less than two teammates are Pyro, Hydro, Cryo
 *   or Electro, for Xilonen
 * - `skill.dmg?reaction`, `skill.dmg?swirl`: only if the team can react with
 *   the character's element, or can be swirled
 * - `skill.dmg?hydro`, `skill.dmg?lunarbloom`: only one element or Lunar
 *   reaction can happen, and it is this one for the team
 * - `skill.dmg*0`: not counted, but the player may add it
 * - `> state`: the moves after it are in that state, `> -` ends it
 *
 * A list is the 1st, 2nd, 3rd... Normal Attack or cast, and starts again at the
 * end. With a last `=` the one before it repeats instead. Variants of a hit are
 * all listed, because only the one whose buff is on does any damage.
 *
 * Special keys: `5E` is five E in a row, `back` is what happens when the
 * character comes in again, and `later` names a move that takes the state
 * chosen after it in the same turn.
 */
const table = movesJson as Record<
  string,
  Record<string, string | string[]> | undefined
>

export interface ComboHit {
  path: [section: string, key: string]
  count: number
  /** The typed moves it comes from, each one once */
  moves: string[]
}
export interface TurnReading {
  hits: ComboHit[]
  /** Moves that META has no hit for */
  noHits: string[]
  /** Moves whose hits are a guess */
  guessed: string[]
}
export interface MoveContext {
  team: CharacterKey[]
  constellation: number
  /** Length of the rotation */
  seconds?: number
  /** Which of `watchedBy` are ticked, or do damage */
  active?: readonly string[]
}

type Sections = Record<string, Record<string, NumNode>>
export const characterDisplay = (character: CharacterKey) =>
  (getCharSheet(character, 'F')?.data.display ?? {}) as Sections

/** All hits of a character in a combo, from all their turns */
export function readTurns(
  character: CharacterKey,
  turns: TypedTurn[],
  context: MoveContext
): TurnReading {
  const display = characterDisplay(character)
  const hits = new Map<string, ComboHit>()
  const noHits = new Set<string>()
  const guessed = new Set<string>()
  const used: Record<string, number> = {}

  turns.forEach(({ moves: typed }, turn) => {
    const moves = joinCasts(character, typed)
    if (turn && table[character]?.['back'])
      moves.unshift({ key: 'back', weight: 1 })
    let state = ''
    const casts: Record<string, number> = {}
    moves.forEach((move, i) => {
      const label = moveLabel(move)
      const found = findMove(
        character,
        display,
        !state && table[character]?.['later'] === move.key
          ? lastState(character, display, moves.slice(i + 1))
          : state,
        move
      )
      if (!found) {
        // A dash is there to cancel an animation
        if (move.key !== 'D') noHits.add(label)
        return
      }
      if (found.guess) guessed.add(label)

      const cast = casts[found.key] ?? 0
      casts[found.key] = cast + 1
      const { steps } = found
      const done =
        move.key === 'N'
          ? Array.from({ length: move.hits ?? 1 }, (_, i) => stepAt(steps, i))
          : [stepAt(steps, cast)]
      for (const step of done) {
        const [list, next] = step.split('>').map((part) => part.trim())
        if (next) state = next === '-' ? '' : next
        for (const item of list.split(',').filter((item) => item.trim())) {
          const before = used[item] ?? 0
          const left = castLimit(item, context.seconds) - before
          const weight = Math.max(0, Math.min(move.weight, left))
          used[item] = before + weight
          for (const [path, count] of readItem(
            item,
            character,
            display,
            context
          )) {
            const id = path.join('.')
            const hit = hits.get(id) ?? { path, count: 0, moves: [] }
            hit.count += count * weight
            if (!hit.moves.includes(label)) hit.moves.push(label)
            hits.set(id, hit)
          }
        }
      }
    })
  })
  return {
    hits: [...hits.values()].map((hit) => ({
      ...hit,
      count: Math.max(0, Math.round(hit.count * 100) / 100),
    })),
    noHits: [...noHits],
    guessed: [...guessed],
  }
}

const stepAt = (steps: string[], i: number) =>
  steps.at(-1) === '='
    ? steps[Math.min(i, steps.length - 2)]
    : steps[i % steps.length]

/** The state a character ends up in, for a move that takes it early */
function lastState(
  character: CharacterKey,
  display: Sections,
  moves: TypedMove[]
): string {
  let state = ''
  for (const move of moves) {
    const next = findMove(character, display, state, move)
      ?.steps[0].split('>')[1]
      ?.trim()
    if (next) state = next === '-' ? '' : next
  }
  return state
}

/** Five taps of E in a row can be an attack of their own */
function joinCasts(character: CharacterKey, moves: TypedMove[]): TypedMove[] {
  if (!table[character]?.['5E']) return [...moves]
  const joined: TypedMove[] = []
  for (const move of moves) {
    joined.push(move)
    const last = joined.slice(-5)
    if (last.length === 5 && last.every(({ key }) => key === 'E'))
      joined.splice(-5, 5, { ...move, key: '5E' })
  }
  return joined
}

function findMove(
  character: CharacterKey,
  display: Sections,
  state: string,
  move: TypedMove
): { key: string; steps: string[]; guess?: boolean } | undefined {
  const { key, spins, final } = move
  // C8F: the usual Charged Attack, with other counts
  if (spins !== undefined) {
    const usual = findMove(character, display, state, { key, weight: 1 })
    const steps = usual?.steps.map((step) => spin(step, spins, !!final))
    return usual && steps?.every(Boolean) ? { ...usual, steps } : undefined
  }
  const moves = table[character] ?? {}
  // hE is an E when nothing else is known about it
  const plain = /[EQ]$/.test(key) ? key.slice(-1) : key
  const keys = [...new Set([key, plain])]
  for (const candidate of [
    ...(state ? keys.map((key) => `${state}.${key}`) : []),
    ...keys,
  ]) {
    const steps = moves[candidate]
    if (steps !== undefined)
      return { key: candidate, steps: Array.isArray(steps) ? steps : [steps] }
  }
  const steps = defaultSteps(character, display, key)
  if (!steps?.length) return undefined
  return { key, steps, guess: plain === 'E' || plain === 'Q' }
}

/** Only for attacks that have spins and a last hit */
function spin(step: string, spins: number, final: boolean): string {
  const [list, ...next] = step.split('>')
  const items = list.split(',').map((item) => item.trim())
  const spinning = items.find((item) => /(?:cyclic|spin|slash)/i.test(item))
  if (!spinning || !items.some((item) => /final/i.test(item))) return ''
  const hits = items
    .filter((item) =>
      item === spinning ? spins : final || !/final/i.test(item)
    )
    // The step can have any counts, such as no last hit without an F
    .map((item) => {
      const count = item === spinning ? spins : /final/i.test(item) ? 1 : 0
      return count ? item.replace(/^([\w.]+)(?:\*\d+)?/, `$1*${count}`) : item
    })
  return [hits.join(', '), ...next].join(' > ')
}

/** What META's own list of hits says about a move */
function defaultSteps(
  character: CharacterKey,
  {
    normal = {},
    charged = {},
    plunging = {},
    skill = {},
    burst = {},
  }: Sections,
  key: string
): string[] | undefined {
  const first = (section: string, nodes: Record<string, NumNode>) => {
    const hit = Object.keys(nodes).find((key) => !notDamage.test(key))
    return hit ? [`${section}.${hit}`] : undefined
  }
  switch (key) {
    case 'N':
      return Object.keys(normal)
        .filter((key) => /^\d+$/.test(key))
        .map((key) => `normal.${key}`)
    case 'A':
    case 'C': {
      const keys = Object.keys(charged)
      const { weaponType } = getCharStat(character)
      if (weaponType === 'bow') {
        const aimed = keys.find((key) => /^(aimedCharged|full)/.test(key))
        return aimed ? [`charged.${aimed}`] : undefined
      }
      const spin = keys.find((key) => /^(spin|cyclic)/.test(key))
      const final = keys.find((key) => /^final/.test(key))
      if (spin && final) return [`charged.${spin}*3, charged.${final}`]
      const hits = keys.filter((key) => /^dmg\d?$/.test(key))
      return hits.length
        ? [hits.map((key) => `charged.${key}`).join(', ')]
        : first('charged', charged)
    }
    case 'P':
    case 'LP':
      return plunging['low'] ? ['plunging.low'] : undefined
    case 'HP':
      return plunging['high'] ? ['plunging.high'] : undefined
  }
  if (key.endsWith('E')) return first('skill', skill)
  if (key.endsWith('Q')) return first('burst', burst)
  return undefined
}
const notDamage = /heal|shield|absorption|regen|_$|disp$|dmgInc|eleMas|hp|def/i

const itemPattern =
  /^(\w+)\.([\w{}]+)(?:\*(-?[\d.]+)(#)?)?(?:\/(\d+)s(?:x(\d))?)?(?:\?([+-]?\w+))?(?:@C(<?)(\d)(?:-(\d))?)?((?:[!&][\w.]+)*)$/
const swirlElements = ['pyro', 'hydro', 'electro', 'cryo']

const constructMakers = new Set<CharacterKey>([
  'Albedo',
  'AratakiItto',
  'Kachina',
  'Ningguang',
  'TravelerGeo',
  'Zhongli',
])

/** How often a cast can count in a rotation, because the next one ends it */
function castLimit(item: string, seconds?: number): number {
  const [, , , , , duration, together] = item.trim().match(itemPattern) ?? []
  return duration && seconds
    ? Number(together ?? 1) * Math.max(1, seconds / Number(duration))
    : Number.POSITIVE_INFINITY
}

const readRules = (rules: string) =>
  [...rules.matchAll(/([!&])([\w.]+)/g)].map(([, sign, name]) => ({
    name,
    wanted: sign === '&',
  }))

function readItem(
  item: string,
  character: CharacterKey,
  display: Sections,
  { team, constellation, seconds, active = [] }: MoveContext
): [ComboHit['path'], number][] {
  const match = item.trim().match(itemPattern)
  if (!match) throw new Error(`Unreadable hit: ${item}`)
  const [, section, name, count, perElement, duration, , only, below] = match
  const [from, to, rules] = match.slice(9)
  if (from && constellation < Number(from) !== (below === '<')) return []
  if (to && constellation > Number(to)) return []
  const isActive = readRules(rules).every(
    ({ name, wanted }) => active.includes(name) === wanted
  )
  if (!isActive) return []

  const elements = swirlElements.filter((element) => inTeam(team, element))
  const names = name.includes('{ele}')
    ? elements.map((element) => name.replace('{ele}', element))
    : [name]
  const happens = !only || canHappen(only, character, team)
  return names.map((name) => {
    const node = display[section]?.[name]
    const total = count === undefined ? (node?.info?.multi ?? 1) : Number(count)
    const times = perElement ? Math.min(3, elements.length) / 3 : 1
    const share =
      duration && seconds ? Math.min(1, seconds / Number(duration)) : 1
    // The others stay at 0, for a player who knows better
    return [
      [section, name],
      happens ? (total * times * share) / names.length : 0,
    ]
  })
}

function canHappen(
  only: string,
  character: CharacterKey,
  team: CharacterKey[]
): boolean {
  const others = team.filter((key) => key !== character)
  if (only.startsWith('+')) return inTeam(others, only.slice(1))
  if (only.startsWith('-')) return !inTeam(others, only.slice(1))
  switch (only) {
    case 'swirl':
      return swirlElements.some((element) => inTeam(others, element))
    case 'construct':
      return others.some((key) => constructMakers.has(key))
    case 'samples':
      return (
        others.filter((key) =>
          swirlElements.some((element) => element === getCharEle(key))
        ).length < 2
      )
    case 'reaction':
      return [...swirlElements, 'dendro'].some(
        (element) =>
          element !== getCharEle(character) && inTeam(others, element)
      )
  }
  return only === firstElement(team) || only === lunarReaction(team)
}

/** The hits and conditions that decide what the moves of a character do */
export function watchedBy(character: CharacterKey): string[] {
  const steps = Object.entries(table[character] ?? {}).flatMap(
    ([key, steps]) => (key === 'later' ? [] : steps)
  )
  const rules = steps
    .flatMap((step) => step.split('>')[0].split(','))
    .flatMap((item) => readRules(item.trim().match(itemPattern)?.at(-1) ?? ''))
  return [...new Set(rules.map(({ name }) => name))]
}

const inTeam = (team: CharacterKey[], element: string) =>
  team.some((key) => getCharEle(key) === element)
const firstElement = (team: CharacterKey[]) =>
  ['pyro', 'hydro', 'electro', 'cryo'].find((element) => inTeam(team, element))
const lunarReaction = (team: CharacterKey[]) =>
  !inTeam(team, 'hydro')
    ? undefined
    : inTeam(team, 'electro')
      ? 'lunarcharged'
      : inTeam(team, 'dendro')
        ? 'lunarbloom'
        : inTeam(team, 'geo')
          ? 'lunarcrystallize'
          : undefined

/** For the tests: every hit in the table, to compare with what META has */
export function allTableHits() {
  return Object.entries(table).flatMap(([character, moves]) =>
    Object.entries(moves ?? {}).flatMap(([key, steps]) =>
      key === 'later'
        ? []
        : [steps]
            .flat()
            .filter((step) => step !== '=')
            .flatMap((step) =>
              step
                .split('>')[0]
                .split(',')
                .filter((item) => item.trim())
                .map((item) => ({
                  character: character as CharacterKey,
                  key,
                  item: item.trim(),
                  match: item.trim().match(itemPattern),
                }))
            )
    )
  )
}
