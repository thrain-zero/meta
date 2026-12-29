import {
  deepClone,
  deletePropPath,
  layeredAssignment,
} from '@genshin-optimizer/common/util'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type { ArtCharDatabase } from '@genshin-optimizer/gi/db'
import { getCharEle } from '@genshin-optimizer/gi/stats'
import type { TypedTurn } from '../combos/notation'
import { comboId, comboTimeline } from '../combos/reactions'
import type { SimMember } from '../combos/simConfig'
import { simConfig } from '../combos/simConfig'
import { withChanges } from './caseData'
import type { Condition } from './conditions'
import { fieldBuffs, teamConditions } from './conditions'
import { quests } from './quests'
import type { Timeline, Verdict } from './rules'
import { Combo, isQuest, judge, ruleOf, watchedFor } from './rules'
import type { FieldBuffs, Uptimes } from './uptimes'
import { uptimesOf } from './uptimes'

export interface Judged extends Condition {
  verdict: Verdict
  /** Who gets a buff that the main damage dealer should have */
  goesTo?: CharacterKey
}
export interface AutoResult {
  judged: Judged[]
  warnings: Warning[]
  /** Who does the most damage on the field */
  main: CharacterKey
  /** The simulator can't do someone's plunge, so it left them out */
  withoutPlunges: boolean
  /** For effects that are active for a part of the hits */
  uptimes?: Uptimes
}

/** What the simulator has to follow for these conditions */
export const watchedIn = (conditions: Condition[]): string[] => [
  ...new Set(
    conditions.flatMap(({ path, place }) =>
      place < 0
        ? watchedFor(ruleOf(...path) ?? 'ask:unknown').map(
            (line) => `0 ${line}`
          )
        : watchedFor(ruleOf(...path) ?? 'ask:unknown').map(
            (line) => `${place} ${line}`
          )
    )
  ),
]

export function judgeAll(
  conditions: Condition[],
  members: CharacterKey[],
  timeline: Timeline,
  watched: string[],
  id = '',
  /** Asks for the damage with the boxes as decided */
  fieldBuffs?: (judged: Judged[]) => FieldBuffs | undefined,
  /** The boxes that show when the others are as decided */
  shown?: (judged: Judged[]) => Set<string>
): Omit<AutoResult, 'withoutPlunges'> {
  const combo = new Combo(
    timeline,
    members.length,
    watched,
    members.map((key) => getCharEle(key))
  )
  let judged = conditions.map((condition): Judged => {
    const { path, place, states, forTeam, boosts, atHit } = condition
    const rule = ruleOf(...path) ?? 'ask:unknown'
    const verdict: Verdict =
      isQuest(rule) && quests.unfinished().includes(path[0])
        ? { why: 'quest' }
        : judge(combo, rule, Math.max(0, place), states, {
            receiver: forTeam || place < 0 ? 'all' : 'own',
            boosts,
            atHit,
          })
    const to = 'to' in verdict ? verdict.to : undefined
    return {
      ...condition,
      verdict,
      ...(to !== undefined && to !== combo.main && { goesTo: members[to] }),
    }
  })
  // An effect can need another one that is active too rarely for a tick. Then
  // it counts for the hits that have both, but its own box doesn't stay ticked.
  while (shown) {
    const boxes = shown(judged)
    const behind = (one: Judged) =>
      one.verdict.why === 'active' && !boxes.has(one.id)
    if (!judged.some(behind)) break
    judged = judged.map((one) => {
      if (!behind(one)) return one
      const { state: _, ...verdict } = one.verdict as { state?: string }
      return { ...one, verdict: { ...verdict, why: 'behind' } as Verdict }
    })
  }
  return {
    judged,
    warnings: warningsFor(judged, members, combo.main),
    main: members[combo.main],
    uptimes: uptimesOf(
      combo,
      judged,
      members,
      id,
      undefined,
      fieldBuffs?.(judged)
    ),
  }
}

const withoutPlunge = (turn: TypedTurn): TypedTurn => ({
  ...turn,
  moves: turn.moves.filter(({ key }) => !/P$/.test(key)),
})

type Boxes = Pick<Condition, 'id' | 'owner' | 'path'>[]
/** The player's data with these boxes the way Auto wants them */
const decided = (
  database: ArtCharDatabase,
  teamId: string,
  boxes: (Boxes[number] & { state?: string })[]
) =>
  withChanges(
    database,
    teamId,
    boxes.map(({ owner, path, state = '' }) => ({
      owner,
      path: [...path],
      state,
    }))
  )
const stateOf = ({ verdict }: Judged) =>
  'state' in verdict ? verdict.state : undefined

const settled = (one: Judged) =>
  one.verdict.why === 'ask' ? [] : { ...one, state: stateOf(one) }
/** The same, with everything ticked that is active at least now and then */
const everActive = (one: Judged) =>
  one.verdict.why === 'partly' ? { ...one, state: one.states[0] } : settled(one)

/** Plays the combo and decides every condition. Changes nothing yet. */
export async function judgeCombo(
  database: ArtCharDatabase,
  teamId: string,
  turns: TypedTurn[],
  team: SimMember[],
  seconds: number
): Promise<AutoResult | undefined> {
  const members = team.map(({ key }) => key)
  let conditions = teamConditions(database, teamId, members)
  // Some boxes only show when another one is ticked, so look again for those
  const reveal = (database: ArtCharDatabase): boolean => {
    const known = new Set(conditions.map(({ id }) => id))
    const more = teamConditions(database, teamId, members).filter(
      ({ id }) => !known.has(id)
    )
    conditions = [...conditions, ...more]
    return !!more.length
  }
  const { unfinished } = quests
  while (
    reveal(
      decided(
        database,
        teamId,
        conditions.flatMap((one) =>
          isQuest(ruleOf(...one.path)) && !unfinished().includes(one.path[0])
            ? { ...one, state: one.states[0] }
            : []
        )
      )
    )
  );
  let watched = watchedIn(conditions)
  const play = async (turns: TypedTurn[]) => {
    const config = simConfig(turns, team, seconds)
    const timeline = config && (await comboTimeline(config, watched))
    return timeline && !timeline.error ? timeline : undefined
  }
  let timeline = await play(turns)
  const withoutPlunges = !timeline
  timeline ??= await play(turns.map(withoutPlunge))
  if (!timeline) return undefined
  const id = comboId(turns, team, seconds)
  const field = (judged: Judged[]) =>
    fieldBuffs(decided(database, teamId, judged.flatMap(settled)), teamId)
  const shown = (judged: Judged[]) =>
    new Set(
      teamConditions(
        decided(database, teamId, judged.flatMap(settled)),
        teamId,
        members
      ).map(({ id }) => id)
    )
  const judgeIn = (timeline: Timeline) =>
    judgeAll(conditions, members, timeline, watched, id, field, shown)
  let result = judgeIn(timeline)
  const played = withoutPlunges ? turns.map(withoutPlunge) : turns
  while (reveal(decided(database, teamId, result.judged.flatMap(everActive)))) {
    const wanted = watchedIn(conditions)
    if (wanted.length > watched.length) {
      watched = wanted
      timeline = (await play(played)) ?? timeline
    }
    result = judgeIn(timeline)
  }
  return { ...result, withoutPlunges }
}

export type Warning =
  | {
      /** The buff goes to somebody else than the main damage dealer */
      kind: 'receiver'
      judged: Judged
      to?: CharacterKey
    }
  /** It is over before most of the damage, or comes after it */
  | { kind: 'timing'; judged: Judged }
  /** What somebody wears does nothing here */
  | { kind: 'never'; judged: Judged }
  /** Two members wear a set whose buff counts once */
  | { kind: 'twice'; judged: Judged[] }
  /** Viridescent Venerer without the element that matters */
  | { kind: 'swirl'; judged: Judged; element: string }

export function warningsFor(
  judged: Judged[],
  members: CharacterKey[],
  main: number
): Warning[] {
  const warnings: Warning[] = []
  const worn = judged.filter(
    ({ from, set }) => from === 'weapon' || (from === 'set' && set?.worn)
  )
  const swirls = worn.filter(({ path }) => path[0] === 'ViridescentVenerer')
  for (const one of worn) {
    const { verdict, forTeam, place } = one
    if (
      verdict.why === 'ask' ||
      verdict.why === 'quest' ||
      swirls.includes(one)
    )
      continue
    if ('to' in verdict && verdict.to !== undefined && verdict.to !== main)
      warnings.push({ kind: 'receiver', judged: one, to: members[verdict.to] })
    else if (verdict.why === 'partly') {
      if (forTeam || place === main)
        warnings.push({ kind: 'timing', judged: one })
    } else if (verdict.why === 'never') {
      // One of several effects is enough
      const others = worn.filter(
        (other) =>
          other !== one &&
          other.place === place &&
          other.path[0] === one.path[0]
      )
      if (!others.some(({ verdict }) => verdict.why !== 'never'))
        if (
          !warnings.some((w) => w.kind === 'never' && others.includes(w.judged))
        )
          warnings.push({ kind: 'never', judged: one })
    }
  }
  // Their talents only when they are for the team, and not worth nothing
  for (const one of judged) {
    const { from, forTeam, verdict } = one
    if (from === 'character' && forTeam && verdict.why === 'partly')
      if (verdict.share >= 0.1) warnings.push({ kind: 'timing', judged: one })
  }
  const element = getCharEle(members[main])
  const swirl = swirls.find(({ path }) => path[1] === `swirl${element}`)
  if (swirl && swirl.verdict.why !== 'active')
    warnings.push({ kind: 'swirl', judged: swirl, element })
  // Party buffs of a set count once
  const sets: Record<string, Judged[]> = {}
  for (const one of worn)
    if (one.from === 'set' && one.forTeam)
      (sets[one.path.join('.')] ??= []).push(one)
  for (const same of Object.values(sets))
    if (
      same.length > 1 &&
      !warnings.some(
        (w) => w.kind === 'twice' && w.judged[0].path[0] === same[0].path[0]
      )
    )
      warnings.push({ kind: 'twice', judged: same })
  return warnings
}

type Conditional = Record<string, Record<string, string>>
/** How the boxes were before */
export interface Before {
  team: Conditional
  members: Record<string, Conditional>
}

const teamCharIds = (database: ArtCharDatabase, teamId: string) =>
  database.teams
    .get(teamId)
    ?.loadoutData.flatMap((datum) => datum?.teamCharId ?? []) ?? []

/**
 * Ticks what is met and unticks what isn't. Leaves what it can't decide.
 * `changed` counts them without the sets that nobody wears.
 */
export function applyVerdicts(
  database: ArtCharDatabase,
  teamId: string,
  judged: Judged[]
): { before: Before; changed: number } {
  const before: Before = {
    team: deepClone(
      database.teams.get(teamId)?.conditional ?? {}
    ) as Conditional,
    members: Object.fromEntries(
      teamCharIds(database, teamId).map((id) => [
        id,
        deepClone(database.teamChars.get(id)?.conditional ?? {}) as Conditional,
      ])
    ),
  }
  let changed = 0
  const change = (old: Conditional, mine: Judged[]) => {
    const conditional = deepClone(old)
    for (const { path, verdict, from, set } of mine) {
      if (verdict.why === 'ask') continue
      const matters = from !== 'set' || set?.worn
      if (matters && old[path[0]]?.[path[1]] !== verdict.state) changed++
      if (verdict.state) layeredAssignment(conditional, path, verdict.state)
      else deletePropPath(conditional, path)
    }
    return conditional
  }
  restore(database, teamId, {
    team: change(
      before.team,
      judged.filter(({ owner }) => !owner)
    ),
    members: Object.fromEntries(
      Object.entries(before.members).map(([id, old]) => {
        const key = database.teamChars.get(id)?.key
        return [
          id,
          change(
            old,
            judged.filter(({ owner }) => owner && owner === key)
          ),
        ]
      })
    ),
  })
  return { before, changed }
}

/** Puts the boxes back */
export function restore(
  database: ArtCharDatabase,
  teamId: string,
  { team, members }: Before
) {
  for (const [id, conditional] of Object.entries(members))
    database.teamChars.set(id, { conditional })
  database.teams.set(teamId, (old) => {
    old.conditional = team as typeof old.conditional
  })
}
