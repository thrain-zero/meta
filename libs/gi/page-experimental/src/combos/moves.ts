import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { getCharSheet } from '@genshin-optimizer/gi/sheets'
import { getCharEle, getCharStat } from '@genshin-optimizer/gi/stats'
import type { NumNode } from '@genshin-optimizer/gi/wr'
import movesJson from './moves.json'
import type { TypedMove, TypedTurn } from './notation'

/**
 * What a move does, by character. A key is the move as it is typed, or
 * `state.move` for a move while in that state. The text lists the hits of one
 * cast on one enemy, off-field ones included:
 *
 * - `skill.dmg*5`: META's hit and the count. Without a count, META's own.
 * - `skill.dmg*18/30s`: over 30 s, so fewer in a shorter rotation
 * - `skill.dmg@C<2`, `skill.dmg@C2`: only below or from that constellation
 * - `skill.{ele}Dmg`: shared between the elements of the teammates
 * - `skill.dmg?hydro`, `skill.dmg?lunarbloom`: only one element or Lunar
 *   reaction can happen, and it is this one for the team
 * - `skill.dmg*0`: not counted, but the player may add it
 * - `> state`: the moves after it are in that state, `> -` ends it
 *
 * A list is the 1st, 2nd, 3rd... Normal Attack or cast. Variants of a hit are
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

  turns.forEach(({ moves: typed }, turn) => {
    const moves = joinCasts(character, typed)
    if (turn && table[character]?.['back'])
      moves.unshift({ key: 'back', weight: 1 })
    let state = ''
    const casts: Record<string, number> = {}
    moves.forEach((move, i) => {
      const label = `${move.key}${move.hits ?? ''}`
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
          ? Array.from(
              { length: move.hits ?? 1 },
              (_, i) => steps[i % steps.length]
            )
          : [steps[cast % steps.length]]
      for (const step of done) {
        const [list, next] = step.split('>').map((part) => part.trim())
        if (next) state = next === '-' ? '' : next
        for (const item of list.split(',').filter((item) => item.trim()))
          for (const [path, count] of readItem(item, display, context)) {
            const id = path.join('.')
            const hit = hits.get(id) ?? { path, count: 0, moves: [] }
            hit.count += count * move.weight
            if (!hit.moves.includes(label)) hit.moves.push(label)
            hits.set(id, hit)
          }
      }
    })
  })
  return {
    hits: [...hits.values()].map((hit) => ({
      ...hit,
      count: Math.round(hit.count * 100) / 100,
    })),
    noHits: [...noHits],
    guessed: [...guessed],
  }
}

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
  { key }: TypedMove
): { key: string; steps: string[]; guess?: boolean } | undefined {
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
  /^(\w+)\.([\w{}]+)(?:\*([\d.]+))?(?:\/(\d+)s)?(?:\?(\w+))?(?:@C(<?)(\d))?$/
const swirlElements = ['pyro', 'hydro', 'electro', 'cryo']

function readItem(
  item: string,
  display: Sections,
  { team, constellation, seconds }: MoveContext
): [ComboHit['path'], number][] {
  const match = item.trim().match(itemPattern)
  if (!match) throw new Error(`Unreadable hit: ${item}`)
  const [, section, name, count, duration, only, compare, needed] = match
  if (needed && constellation < Number(needed) !== (compare === '<')) return []

  const elements = swirlElements.filter((element) => inTeam(team, element))
  const names = name.includes('{ele}')
    ? elements.map((element) => name.replace('{ele}', element))
    : [name]
  return names.map((name) => {
    const node = display[section]?.[name]
    const total = count === undefined ? (node?.info?.multi ?? 1) : Number(count)
    const share =
      duration && seconds ? Math.min(1, seconds / Number(duration)) : 1
    // The others stay at 0, for a player who knows better
    const happens =
      !only || only === firstElement(team) || only === lunarReaction(team)
    return [[section, name], happens ? (total * share) / names.length : 0]
  })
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
        : [steps].flat().flatMap((step) =>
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
