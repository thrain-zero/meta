import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { metaHits } from '../combos/reactions'
import type { Judged } from './auto'
import type { Combo, Hit } from './rules'
import { readRule, ruleOf } from './rules'

/**
 * Many effects are active for only a part of the hits: a buff of 10 seconds in
 * a rotation of 20, or stacks that build up. A box is on or off, so with boxes
 * alone such a buff counts for everything or for nothing. This sorts the hits
 * of each member into a few cases instead, by what is active at that moment.
 * The damage of a hit is then the average over its cases.
 */
export interface Uptimes {
  /** The combo, team and rotation it is for, see `comboId` */
  id: string
  /** The effects that change, and how Auto left their boxes. '' is off. */
  conditions: UptimeCondition[]
  members: Partial<Record<CharacterKey, MemberUptimes>>
}
export interface UptimeCondition {
  /** Undefined: the whole team's */
  owner?: CharacterKey
  path: [string, string]
  box: string
}
export interface MemberUptimes {
  /** The state of every condition in every case */
  cases: string[][]
  /**
   * How a hit is spread over the cases, by META's name of it. Whole sections
   * stand for hits that the simulator doesn't know, and '' for everything.
   */
  hits: Record<string, number[]>
}

/** More cases are more precise, but make the search for artifacts slower */
const maxCases = 16
/** Not worth a case of its own: this part of the team's damage */
const negligible = 0.002
/** A set that nobody wears is only one of many that Optimize tries */
const unwornWeight = 0.05

interface Group {
  hits: Hit[]
  damage: number
  /** By condition: how much damage is in which state */
  states: Map<string, number>[]
}

const total = (states: Map<string, number>) =>
  [...states.values()].reduce((sum, damage) => sum + damage, 0)
function added(a: Map<string, number>, b: Map<string, number>) {
  const sum = new Map(a)
  for (const [state, damage] of b)
    sum.set(state, (sum.get(state) ?? 0) + damage)
  return sum
}
/** Stacks and the like, which can be averaged. 0 to 1. */
function scaleOf(states: string[]): ((state: string) => number) | undefined {
  const most = Math.max(...states.map(Number))
  return states.length > 1 && most > 0
    ? (state) => Number(state) / most
    : undefined
}
type Scale = ReturnType<typeof scaleOf>
const isState = (state?: string): state is string => !!state
/** How different the hits of a group are, times their damage */
function mixed(states: Map<string, number>, scale: Scale): number {
  if (states.size < 2) return 0
  const all = total(states)
  let sum = 0
  let squares = 0
  for (const [state, damage] of states)
    if (scale) {
      sum += damage * scale(state)
      squares += damage * scale(state) ** 2
    } else squares += damage ** 2
  return scale ? 2 * (squares - sum ** 2 / all) : all - squares / all
}

/**
 * Not a box, but who is on the field. Some buffs are only for whoever that is,
 * and META's formulas expect it to be the first in the team. `other` means the
 * opposite: the first one is off the field, or somebody else is on it.
 */
export const fieldPath: [string, string] = ['', 'field']
export interface FieldBuffs {
  /** The formulas have this one on the field */
  first: CharacterKey
  /** Whose damage depends on who is on the field */
  matters: CharacterKey[]
}

export function uptimesOf(
  combo: Combo,
  judged: Judged[],
  members: CharacterKey[],
  id: string,
  limit = maxCases,
  field?: FieldBuffs
): Uptimes | undefined {
  const hits = combo.hits.filter(
    ({ frame, damage, who }) =>
      frame >= combo.from && damage > 0 && members[who]
  )
  const allDamage = hits.reduce((sum, { damage }) => sum + damage, 0)
  const conditions = judged.flatMap((one) => {
    const { path, verdict, place, states, forTeam, boosts, atHit, owner } = one
    const rule = ruleOf(...path)
    if (!rule || ['ask', 'quest', 'unused'].includes(verdict.why)) return []
    const options = readRule(rule)
    if (options.some(({ ask, absorb }) => ask || absorb)) return []
    const box = ('state' in verdict && verdict.state) || ''
    const of = hits.map((hit) =>
      combo.stateFor(hit, options, Math.max(0, place), states, {
        receiver: forTeam || place < 0 ? 'all' : 'own',
        boosts,
        atHit,
      })
    )
    const different = hits.reduce(
      (sum, { damage }, i) =>
        of[i] !== undefined && of[i] !== box ? sum + damage : sum,
      0
    )
    // Which ones there are can depend on another box, as with Navia's shots
    const every = [...new Set([...states, box, ...of])].filter(isState)
    return different > allDamage * negligible
      ? [
          {
            condition: { owner, path: [...path] as [string, string], box },
            of,
            scale: scaleOf(every),
            choices: ['', ...every],
            weight: one.from === 'set' && !one.set?.worn ? unwornWeight : 1,
          },
        ]
      : []
  })
  const onField = hits.map((hit) => {
    const who = members[hit.who]
    if (!field?.matters.includes(who)) return undefined
    return combo.onField(hit) === (who === field.first) ? '' : 'other'
  })
  if (onField.includes('other'))
    conditions.push({
      condition: { owner: undefined, path: fieldPath, box: '' },
      of: onField,
      scale: undefined,
      choices: ['', 'other'],
      weight: 1,
    })
  if (!conditions.length) return undefined

  // Hits with the same states are together from the start
  const groups = members.map((_, who): Group[] => {
    const same = new Map<string, Group>()
    hits.forEach((hit, i) => {
      if (hit.who !== who) return
      const key = JSON.stringify(conditions.map(({ of }) => of[i] ?? null))
      let group = same.get(key)
      if (!group)
        same.set(
          key,
          (group = {
            hits: [],
            damage: 0,
            states: conditions.map(() => new Map()),
          })
        )
      group.hits.push(hit)
      group.damage += hit.damage
      conditions.forEach(({ of }, c) => {
        const state = of[i]
        if (state !== undefined)
          group.states[c].set(
            state,
            (group.states[c].get(state) ?? 0) + hit.damage
          )
      })
    })
    return [...same.values()]
  })
  const loss = (a: Group, b: Group) =>
    conditions.reduce(
      (sum, { weight, scale }, c) =>
        sum +
        weight *
          (mixed(added(a.states[c], b.states[c]), scale) -
            mixed(a.states[c], scale) -
            mixed(b.states[c], scale)),
      0
    )
  // Put those together that differ the least, wherever they are in the team
  const pairs = groups.map((own) => cheapestPairs(own, loss))
  while (true) {
    const count = groups.reduce((sum, own) => sum + own.length, 0)
    const cheapest = pairs
      .map((next) => next())
      .map((pair, who) => ({ ...pair, who }))
      .filter(({ cost }) => cost !== undefined)
      .sort((a, b) => a.cost! - b.cost!)[0]
    if (!cheapest) break
    if (count <= limit && cheapest.cost! > allDamage * negligible) break
    const { who, a, b } = cheapest
    const own = groups[who]
    const [first, second] = [own[a!], own[b!]]
    own[a!] = {
      hits: [...first.hits, ...second.hits],
      damage: first.damage + second.damage,
      states: first.states.map((states, c) => added(states, second.states[c])),
    }
    own.splice(b!, 1)
  }

  return {
    id,
    conditions: conditions.map(({ condition }) => condition),
    members: Object.fromEntries(
      members.flatMap((key, who) => {
        const own = groups[who]
        if (!own.length) return []
        own.sort((a, b) => b.damage - a.damage)
        const cases: string[][] = own.map(() => [])
        conditions.forEach(({ condition: { box }, scale, choices }, c) => {
          // What one case rounds away, the next ones make up for
          const left = new Map<string, number>()
          let rest = 0
          own.forEach(({ states }, i) => {
            const size = total(states[c])
            let state = box
            if (size && scale) {
              for (const [state, damage] of states[c])
                rest += damage * scale(state)
              const off = (state: string) =>
                Math.abs(scale(state) * size - rest)
              state = choices.reduce((a, b) => (off(b) < off(a) ? b : a))
              rest -= scale(state) * size
            } else if (size) {
              for (const [state, damage] of states[c])
                left.set(state, (left.get(state) ?? 0) + damage)
              state = [...left].reduce((a, b) => (b[1] > a[1] ? b : a))[0]
              left.set(state, left.get(state)! - size)
            }
            cases[i][c] = state
          })
        })
        return [[key, { cases, hits: spread(key, own) }]]
      })
    ),
  }
}

/** The two groups that are the cheapest to put together, again and again */
function cheapestPairs(own: Group[], loss: (a: Group, b: Group) => number) {
  const known = new Map<Group, Map<Group, number>>()
  return (): { a?: number; b?: number; cost?: number } => {
    let best: { a?: number; b?: number; cost?: number } = {}
    for (let a = 0; a < own.length; a++) {
      let costs = known.get(own[a])
      if (!costs) known.set(own[a], (costs = new Map()))
      for (let b = a + 1; b < own.length; b++) {
        let cost = costs.get(own[b])
        if (cost === undefined) costs.set(own[b], (cost = loss(own[a], own[b])))
        if (best.cost === undefined || cost < best.cost) best = { a, b, cost }
      }
    }
    return best
  }
}

/** Which part of every hit is in which group */
function spread(key: CharacterKey, own: Group[]): MemberUptimes['hits'] {
  const sums: Record<string, number[]> = {}
  own.forEach(({ hits }, i) => {
    for (const hit of hits) {
      const { names, section } = metaHits(key, hit)
      const add = (name: string, much: number) => {
        sums[name] ??= own.map(() => 0)
        sums[name][i] += much
      }
      // The same hit is as strong every time, others are not
      for (const name of names) add(name, 1)
      if (section) add(section, hit.damage)
      add('', hit.damage)
    }
  })
  return Object.fromEntries(
    Object.entries(sums).map(([name, parts]) => {
      const sum = parts.reduce((sum, part) => sum + part, 0)
      return [name, parts.map((part) => Math.round((part / sum) * 1000) / 1000)]
    })
  )
}

/** How a hit is spread over the cases of its member */
export const casesOf = (
  { hits }: MemberUptimes,
  [section, name]: readonly string[]
): number[] => hits[`${section}.${name}`] ?? hits[section] ?? hits['']
