import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type { CustomTarget } from '@genshin-optimizer/gi/db'
import { getCharEle } from '@genshin-optimizer/gi/stats'
import type { Uptimes } from '../auto/uptimes'
import type { ComboHit, TurnReading } from './moves'
import { readTurns } from './moves'
import type { FindCharacter, TypedTurn } from './notation'
import { readCombo } from './notation'
import type { ReactionCounts, ReactionPower } from './reactions'
import {
  amplifiedShares,
  amplifiers,
  comboId,
  notSimulated,
  ownReactions,
  possibleReactions,
  reactionRequest,
} from './reactions'
import type { ReadyCombo } from './readyCombos'
import { getReadyCombos } from './readyCombos'
import { estimatedTimings } from './simConfig'

export type HitReaction = NonNullable<CustomTarget['reaction']>

/** What the player changed about one hit */
export interface HitEdit {
  count?: number
  /**
   * The count META had read when the player changed it. After an edit of the
   * combo the count is another one, and the player's no longer counts.
   */
  read?: number
  /** How many of the hits react, instead of what META found */
  reacted?: HitReactions | number
  /** @deprecated Combos of before 2026-12-29: one reaction, `reacted` times */
  reaction?: HitReaction
}
export type HitReactions = Partial<Record<HitReaction, number>>

/** A combo of the whole team, as the player typed it */
export interface TypedCombo {
  id: string
  text: string
  /** Length of the rotation */
  seconds: number
  edits?: Record<string, HitEdit | undefined>
  /** The simulated reactions. They only count for the combo they are for. */
  reactions?: ReactionCounts
  /** What Auto found active for a part of the hits, for the same combo only */
  uptimes?: Uptimes
  /** What META wrote here for the player, to tell it from their own */
  picked?: string
}

export const exampleCombo =
  'Odette EE > Yae EEE > Vodya E > Tsaritsa hE Q N3D N3D N3E N3E N3D'
export const defaultSeconds = 20

/** Combos are kept on this page, by team, and are not part of the inventory */
export class TypedCombos {
  private combos: Record<string, TypedCombo[] | undefined>
  private listeners = new Set<() => void>()

  constructor(
    private storageKey: string,
    private storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage
  ) {
    try {
      const stored = JSON.parse(storage.getItem(storageKey) ?? '{}')
      this.combos = stored && typeof stored === 'object' ? stored : {}
    } catch {
      this.combos = {}
    }
  }
  get = (teamId: string): TypedCombo[] => this.combos[teamId] ?? none

  set(teamId: string, combos: TypedCombo[]) {
    this.save({ ...this.combos, [teamId]: combos.length ? combos : undefined })
  }
  add(teamId: string, text = '') {
    const combos = this.get(teamId)
    const id = `${Math.max(0, ...combos.map(({ id }) => Number(id))) + 1}`
    this.set(teamId, [...combos, { id, text, seconds: defaultSeconds }])
  }
  /** Keeps what was simulated, unless the player deleted the combo */
  setSimulated(
    teamId: string,
    id: string,
    simulated: Pick<TypedCombo, 'reactions' | 'uptimes'>
  ) {
    const combos = this.get(teamId)
    if (combos.some((combo) => combo.id === id))
      this.set(
        teamId,
        combos.map((combo) =>
          combo.id === id ? { ...combo, ...simulated } : combo
        )
      )
  }
  /** Ids are used again, so a new team must not get an old team's combos */
  keepOnly(teamIds: readonly string[]) {
    const gone = Object.keys(this.combos).filter((id) => !teamIds.includes(id))
    if (!gone.length) return
    const combos = { ...this.combos }
    for (const id of gone) delete combos[id]
    this.save(combos)
  }
  follow = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
  private save(combos: Record<string, TypedCombo[] | undefined>) {
    this.combos = combos
    this.storage.setItem(this.storageKey, JSON.stringify(combos))
    for (const listener of [...this.listeners]) listener()
  }
}
const none: TypedCombo[] = []

export interface ComboMember {
  key: CharacterKey
  constellation: number
  /** See `MoveContext` */
  active?: string[]
  power?: ReactionPower
}
export interface ReadHit {
  path: [string, string]
  /** What META counted, and what counts after the player's changes */
  read: number
  count: number
  moves: string[]
  /** How many of the hits react. The rest doesn't. */
  reacted: HitReactions
  /** The numbers the player gave for it, if any */
  ownReacted?: HitReactions
}
export interface MemberReading extends Omit<TurnReading, 'hits'> {
  key: CharacterKey
  turns: TypedTurn[]
  hits: ReadHit[]
  /** What can make hits stronger in this team */
  stronger: HitReaction[]
}
export interface ComboReading {
  turns: TypedTurn[]
  members: MemberReading[]
  /** Named in the combo, but not in the team */
  missing: CharacterKey[]
  reactions: ReactionState
  uptimes?: Uptimes
}
export type ReactionState =
  | { state: 'none' | 'counting' | 'broken' | 'impossible' }
  /** With the characters whose speed is an estimate */
  | { state: 'counted'; characters: CharacterKey[] }
  | { state: 'unknown'; characters: CharacterKey[] }

/** Whether the reactions of this combo are known */
function reactionState(
  turns: TypedTurn[],
  { seconds, reactions }: TypedCombo,
  team: ComboMember[]
): ReactionState {
  const plays = turns.some(
    ({ character, moves }) =>
      moves.length && team.some(({ key }) => key === character)
  )
  if (!plays) return { state: 'none' }
  const characters = notSimulated(team)
  if (characters.length) return { state: 'unknown', characters }
  const request = reactionRequest(turns, team, seconds)
  if (!request) return { state: 'none' }
  if (request.id !== reactions?.id) return { state: 'counting' }
  switch (reactions.failed) {
    case 'combo':
      return { state: 'impossible' }
    case 'load':
      return { state: 'broken' }
  }
  return {
    state: 'counted',
    characters: team
      .map(({ key }) => key)
      .filter(
        (key) =>
          estimatedTimings.has(key) &&
          turns.some(({ character }) => character === key)
      ),
  }
}

/** What META understands of a combo in this team */
export function understandCombo(
  combo: TypedCombo,
  team: ComboMember[],
  find: FindCharacter
): ComboReading {
  const { text, seconds, edits } = combo
  const turns = readCombo(text, find)
  const named = [...new Set(turns.flatMap(({ character }) => character ?? []))]
  const teamKeys = team.map(({ key }) => key)
  const projections = nicoleHits(turns, team)
  const reactions = reactionState(turns, combo, team)
  const counted =
    reactions.state === 'counted' ? (combo.reactions?.counted ?? []) : []
  const amplified =
    reactions.state === 'counted' ? combo.reactions?.amplified : undefined
  const reactionHits = (key: CharacterKey): ComboHit[] => {
    const own = ownReactions(
      counted,
      key,
      (key) => team.find((member) => member.key === key)?.power
    )
    // The others stay at 0, for a player who knows better
    const names = [
      ...new Set([...Object.keys(own), ...possibleReactions(key, teamKeys)]),
    ]
    return names.map((name) => ({
      path: ['reaction', name],
      count: Math.round((own[name] ?? 0) * 100) / 100,
      moves: [],
    }))
  }
  return {
    turns,
    reactions,
    uptimes:
      combo.uptimes && combo.uptimes.id === comboId(turns, team, seconds)
        ? combo.uptimes
        : undefined,
    missing: named.filter((key) => !teamKeys.includes(key)),
    members: team
      .filter(({ key }) => named.includes(key))
      .map(({ key, constellation, active }) => {
        const own = turns.filter(({ character }) => character === key)
        const { hits: ownHits, ...reading } = readTurns(key, own, {
          team: teamKeys,
          constellation,
          seconds,
          active,
        })
        const hits = [
          ...ownHits,
          ...(key === projections.by ? projections.hits : []),
          ...reactionHits(key),
        ]
        return {
          ...reading,
          key,
          turns: own,
          stronger: strongerReactions(teamKeys),
          hits: hits.map(({ path, count: read, moves }) => {
            const edit = edits?.[hitId(key, path)]
            const count = edit?.read === read ? (edit.count ?? read) : read
            const ownReacted = ownReactedHits(edit, read, count)
            const shares = amplifiedShares(amplified, key, path)
            return {
              path,
              read,
              count,
              moves,
              reacted: limitReacted(
                count,
                ownReacted ??
                  Object.fromEntries(
                    Object.entries(shares).map(([reaction, share]) => [
                      reaction,
                      share * count,
                    ])
                  )
              ),
              ownReacted,
            }
          }),
        }
      }),
  }
}

/**
 * Nicole's Arcane Projections are dealt by whoever attacks on the field. They
 * go to the character with the most attacks.
 */
function nicoleHits(turns: TypedTurn[], team: ComboMember[]) {
  const nicole = team.find(({ key }) => key === 'Nicole')
  const attacks: Partial<Record<CharacterKey, number>> = {}
  let skills = 0
  let bursts = 0
  for (const { character, moves } of turns) {
    if (!character) continue
    for (const { key, hits = 1, weight } of moves) {
      if (/^(N|A|C|P|LP|HP)$/.test(key))
        attacks[character] = (attacks[character] ?? 0) + hits * weight
      if (character === 'Nicole' && key.endsWith('E')) skills += weight
      if (character === 'Nicole' && key.endsWith('Q')) bursts += weight
    }
  }
  const [by] = team
    .map(({ key }) => key)
    .filter((key) => attacks[key])
    .sort((a, b) => (attacks[b] ?? 0) - (attacks[a] ?? 0))
  const hits: ComboHit[] = []
  if (nicole && bursts)
    hits.push({
      path: ['nicole', 'burstArcaneProjectionDmg'],
      count: bursts * 4,
      moves: ['Nicole Q'],
    })
  if (nicole && nicole.constellation >= 1 && skills)
    hits.push({
      path: ['nicole', 'c1ArcaneProjectionUnityDmg'],
      count: skills,
      moves: ['Nicole E'],
    })
  return { by, hits }
}
/** The player's numbers, as long as they are for the same number of hits */
function ownReactedHits(
  edit: HitEdit | undefined,
  read: number,
  count: number
): HitReactions | undefined {
  if (!edit) return undefined
  const { reaction, reacted } = edit
  if (reaction)
    return { [reaction]: typeof reacted === 'number' ? reacted : count }
  return typeof reacted === 'object' && edit.read === read ? reacted : undefined
}
/** No hit can react twice */
function limitReacted(count: number, wanted: HitReactions): HitReactions {
  const reacted: HitReactions = {}
  let left = count
  for (const reaction of amplifiers) {
    const hits = Math.round(Math.min(wanted[reaction] ?? 0, left) * 100) / 100
    if (hits <= 0) continue
    reacted[reaction] = hits
    left -= hits
  }
  return reacted
}
export const hitId = (key: CharacterKey, path: string[]) =>
  [key, ...path].join('.')

const reactionPairs: Record<HitReaction, [string, string]> = {
  vaporize: ['pyro', 'hydro'],
  melt: ['pyro', 'cryo'],
  spread: ['dendro', 'electro'],
  aggravate: ['electro', 'dendro'],
}
/** The reactions that can make hits stronger in this team */
function strongerReactions(team: CharacterKey[]): HitReaction[] {
  const elements = new Set<string>(team.map((key) => getCharEle(key)))
  return amplifiers.filter((reaction) =>
    reactionPairs[reaction].every((element) => elements.has(element))
  )
}
/** The reactions that make a hit of this element stronger */
export const hitReactions = (element: string | undefined): HitReaction[] =>
  amplifiers.filter((reaction) => {
    const [first, second] = reactionPairs[reaction]
    // Dendro spreads and Electro aggravates, the others work both ways
    return element === first || (element === second && first === 'pyro')
  })

/** With what the team infuses, such as Bennett's constellation 6 */
type ComboTarget = CustomTarget & { teamInfusion: boolean }

/** The hits of one character, the way the optimizer takes them */
export function hitTargets(
  hits: Pick<ReadHit, 'path' | 'count' | 'reacted'>[]
): ComboTarget[] {
  return hits.flatMap(({ path, count, reacted }) => {
    const target = (weight: number, reaction?: HitReaction): ComboTarget[] =>
      weight >= 0.005
        ? [
            {
              weight: Math.round(weight * 100) / 100,
              path,
              hitMode: 'avgHit',
              reaction,
              infusionAura: undefined,
              teamInfusion: true,
              bonusStats: {},
              description: '',
            },
          ]
        : []
    const reacting = amplifiers.map(
      (reaction) => [reaction, reacted[reaction] ?? 0] as const
    )
    const rest = reacting.reduce((rest, [, hits]) => rest - hits, count)
    return [
      ...reacting.flatMap(([reaction, hits]) => target(hits, reaction)),
      ...target(rest),
    ]
  })
}

/** Typed combos as goals for one character, next to the ready-made ones */
export function typedGoals(
  combos: TypedCombo[],
  character: CharacterKey,
  team: ComboMember[],
  find: FindCharacter,
  name: (index: number) => string
): ReadyCombo[] {
  return combos.flatMap((combo, index) => {
    const { members } = understandCombo(combo, team, find)
    const member = members.find(({ key }) => key === character)
    const targets = member ? hitTargets(member.hits) : []
    if (!member || !targets.length) return []
    return [
      {
        id: typedGoalId(combo),
        character,
        team: team.map(({ key }) => key),
        rotation: member.turns.map(({ raw }) => raw).join(' > '),
        seconds: combo.seconds,
        assumptions: [],
        conditions: [],
        target: { name: name(index), description: undefined, targets },
      },
    ]
  })
}
/** All combos a character can be optimized for on this page, in fixed order */
export const memberGoals = (
  ...args: Parameters<typeof typedGoals>
): ReadyCombo[] => [...typedGoals(...args), ...getReadyCombos(args[1])]
export const typedGoalId = ({ id }: TypedCombo) => `typed:${id}`
export const isTyped = ({ id }: ReadyCombo) => id.startsWith('typed:')
