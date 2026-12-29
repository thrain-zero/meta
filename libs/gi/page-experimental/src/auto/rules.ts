/**
 * Tells from the simulation of a combo whether a condition is met.
 *
 * A rule is a line of small words: `afterSkill hit:E 6s x3 /0.3 >active` is
 * "after the Elemental Skill hits, for 6 seconds, up to 3 stacks, a new one
 * every 0.3 seconds, for whoever is on the field".
 *
 * What happens (needs a time after it):
 *   E Q N C P D, hE and tE (hold and tap)
 *   hit, hit:N+C, hit:E.hydro, hit:any.ele, hit:lunarcharged
 *   named:normal-5, hits by the start of the simulator's name for them
 *   react, react:vaporize, react:electro, react:swirl-pyro, react:lunar
 *   heal healed hp drain bond shieldmade nsburst points moondrift particle
 *   construct, in and out (coming in and leaving)
 *   With `team.` or `others.` in front it is about them, else about the owner.
 * What is the case (a time after it lets it last longer):
 *   on onfield offfield shielded unshielded polestar aura:pyro+hydro
 *   status:x own:x active:x cond:x field:x tag:x flag:x bond: hp:
 *   hp:active cons: owncost allcosts
 *   maincost, also compared as in cond:x:>=2
 *   since:Q counts seconds, kinds:hydro different reactions
 * More about time:
 *   6s how long, x3 at most 3 stacks, /1 once a second, n4 after 4 times,
 *   every2s a stack each 2 seconds, decay loses them as slowly, from5 only
 *   after 5 seconds, atQ the value when the Burst is used, attaken just before
 *   the attack takes its stats, over50 minus 50,
 *   peak the most it reaches in a rotation, first the first stack at once, zero
 *   no stacks count as well, for conditions with a state "0"
 * Together: `a,b` either, `a & b` both, `a + b` added up,
 *   `state=… | other=…` the first one that is met, `@75` met from 75% on
 * Who gets it: >active >both (the owner and whoever is on the field) >others >all >next (whoever comes in) >hydro (the others
 *   of that element), else what the condition says. `~burst+pyro`: what it makes stronger.
 * `ask:hp` is for the player to decide, and says why. `quest` is a reward for
 * quests, see `quests.ts`.
 */
import { characterRules } from './characterRules'
import { gearRules } from './gearRules'

/** What the simulator says, see `gcsim/timeline.go` */
export interface Timeline {
  error?: string
  starts: number[]
  end: number
  /** Energy of each Elemental Burst */
  costs: number[]
  events: TimelineEvent[]
}
export type TimelineEvent = [
  frame: number,
  kind: string,
  who: number,
  ...more: (string | number | boolean)[],
]

export const ruleOf = (owner: string, name: string): string | undefined =>
  allRules[owner]?.[name]

const allRules: Record<string, Record<string, string>> = Object.fromEntries(
  Object.entries({ ...characterRules, ...gearRules }).map(([owner, text]) => [
    owner,
    Object.fromEntries(
      text
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line)
        .map((line) => {
          const space = line.indexOf(' ')
          return [line.slice(0, space), line.slice(space + 1)]
        })
    ),
  ])
)
export const everyRule = allRules
export const isQuest = (rule?: string) => rule === 'quest'

/** Or an element: the others with a Vision of it */
type Receiver =
  | 'own'
  | 'active'
  | 'both'
  | 'others'
  | 'all'
  | 'next'
  | (string & {})

interface Source {
  scope: 'own' | 'team' | 'others'
  /** `hit`, `status`… */
  kind: string
  arg: string
  compare?: { sign: string; than: number }
}
/** Something with a time */
interface Part {
  sources: Source[]
  seconds?: number
  stacks?: number
  pause?: number
  times?: number
  every?: number
  decay?: boolean
  from?: number
  at?: string[]
  over?: number
  peak?: boolean
  first?: boolean
  zero?: boolean
}
interface Option {
  state?: string
  ask?: string
  absorb?: string
  /** Added up, of things that all have to be the case, of which one is enough */
  sum: Part[][][]
  from: number
  receiver?: Receiver
  boosts?: string[]
  /** The second state for 2 stacks, whatever its name */
  nth?: boolean
}

const receivers = new Set(['own', 'active', 'both', 'others', 'all', 'next'])
const happenings = new Set(
  'E Q N C P D hE tE hit named react heal healed hp drain bond shieldmade nsburst points moondrift particle construct in out'.split(
    ' '
  )
)
const isHappening = ({ kind }: Source) => happenings.has(kind)

function readSource(text: string): Source {
  const [, scope = 'own', rest] = text.match(/^(?:(team|others)\.)?(.*)$/) ?? []
  const [, name, sign, than] =
    rest.match(/^(.*?):?(?:(>=|<=|=)([\d.]+))?$/) ?? []
  // `bond:` and `hp:` are how much there is, `bond` and `hp` that it changes
  const colon = rest.indexOf(':')
  const kind = colon < 0 ? name : rest.slice(0, colon)
  return {
    scope: scope as Source['scope'],
    kind: /^(bond|hp)$/.test(kind) && colon >= 0 ? `${kind}part` : kind,
    arg: colon < 0 ? '' : name.slice(colon + 1),
    ...(sign && { compare: { sign, than: Number(than) } }),
  }
}

function readParts(text: string): Part[] {
  const parts: Part[] = []
  let at: string[] | undefined
  let waiting: Source[] = []
  const words = text.trim().split(/\s+/)
  if (words[0].startsWith('at')) at = words.shift()!.slice(2).split(',')
  // `E 3s,hit:C 3s` are two parts, `E,Q 3s` is one
  for (const chunk of words.join(' ').split(',')) {
    const [source, ...more] = chunk.split(' ')
    waiting.push(readSource(source))
    if (!more.length && isHappening(waiting[0])) continue
    const part: Part = { sources: waiting, ...(at && { at }) }
    waiting = []
    for (const word of more) {
      const [, before, number, after] = word.match(/^(\D*)([\d.]+)?(s)?$/) ?? []
      const value = Number(number)
      if (before === '' && after) part.seconds = value
      else if (before === 'x') part.stacks = value
      else if (before === '/') part.pause = value
      else if (before === 'n') part.times = value
      else if (before === 'every') part.every = value
      else if (before === 'from') part.from = value
      else if (before === 'over') part.over = value
      else if (word === 'decay') part.decay = true
      else if (word === 'peak') part.peak = true
      else if (word === 'first') part.first = true
      else if (word === 'zero') part.zero = true
      else throw new Error(`Unknown word ${word} in ${text}`)
    }
    parts.push(part)
  }
  if (waiting.length) throw new Error(`No time in ${text}`)
  return parts
}

export function readRule(rule: string): Option[] {
  return rule.split(' | ').map((text) => {
    const option: Option = { sum: [], from: 0.5 }
    const named = text.match(/^(\w+)=(?!\d)(.*)$/)
    if (named) {
      option.state = named[1]
      text = named[2]
    }
    const rest = text.split(' ').filter((word) => {
      if (word.startsWith('>'))
        option.receiver = word.slice(1) as Option['receiver']
      else if (word.startsWith('~')) option.boosts = word.slice(1).split('+')
      else if (/^@\d+$/.test(word)) option.from = Number(word.slice(1)) / 100
      else if (word === 'nth') option.nth = true
      else return true
      return false
    })
    const line = rest.join(' ')
    if (line.startsWith('ask:')) option.ask = line.slice(4)
    else if (line.startsWith('absorb:')) option.absorb = line.slice(7)
    else
      option.sum = line
        .split(' + ')
        .map((sum) => sum.split(' & ').map((both) => readParts(both)))
    return option
  })
}

const watchedKinds: Record<string, string> = {
  status: 'status',
  own: 'own',
  active: 'active',
  cond: 'condition',
  field: 'field',
  tag: 'tag',
  flag: 'flag',
  bondpart: 'bond',
  hppart: 'hp',
  cons: 'cons',
}
/** What the simulator has to follow for a rule, without who it is about */
export const watchedFor = (rule: string): string[] =>
  (isQuest(rule) ? [] : readRule(rule)).flatMap(({ sum }) =>
    sum
      .flat(2)
      .flatMap(({ sources }) => sources)
      .flatMap(({ kind, arg }) =>
        watchedKinds[kind] ? [`${watchedKinds[kind]} ${arg || '-'}`] : []
      )
  )

const swirls = ['swirl-pyro', 'swirl-hydro', 'swirl-electro', 'swirl-cryo']
const crystallizes = [
  'crystallize-pyro',
  'crystallize-hydro',
  'crystallize-electro',
  'crystallize-cryo',
]
/** Reactions by what they have in common */
const reactionGroups: Record<string, string[]> = {
  swirl: [...swirls, 'stellarswirl'],
  crystallize: crystallizes,
  lunar: ['lunarcharged', 'lunarbloom', 'lunarcrystallize'],
  stellar: ['stellarconduct', 'stellarswirl'],
  pyro: 'overloaded melt vaporize burning burgeon swirl-pyro crystallize-pyro'.split(
    ' '
  ),
  hydro:
    'vaporize frozen electrocharged bloom swirl-hydro crystallize-hydro lunarcharged lunarbloom lunarcrystallize'.split(
      ' '
    ),
  electro:
    'overloaded superconduct electrocharged swirl-electro crystallize-electro aggravate spread quicken hyperbloom lunarcharged stellarconduct'.split(
      ' '
    ),
  cryo: 'superconduct melt frozen swirl-cryo crystallize-cryo stellarconduct stellarswirl'.split(
    ' '
  ),
  dendro:
    'aggravate spread quicken bloom hyperbloom burgeon burning lunarbloom'.split(
      ' '
    ),
}
/** The talents of hits, in the simulator's words */
const talents: Record<string, string> = {
  N: 'auto',
  C: 'charged',
  P: 'plunging',
  E: 'skill',
  Q: 'burst',
}

export interface Hit {
  frame: number
  who: number
  name: string
  element: string
  /** A talent, or `reaction-lunarcharged` */
  talent: string
  damage: number
  /** On the enemy, before the hit */
  auras: string[]
  /**
   * When the attack took the stats of its owner. Many attacks keep those from
   * when the talent was used, so a buff counts if it was active then.
   */
  taken?: number
}

/** One combo, simulated for a few rotations */
export class Combo {
  readonly hits: Hit[]
  /** The last two rotations, since some moves are only in every other one */
  readonly from: number
  /** Who does the most damage while on the field */
  readonly main: number
  private readonly steps = new Map<string, Steps>()

  constructor(
    readonly timeline: Timeline,
    readonly size: number,
    private readonly watched: string[],
    /** Of the members */
    private readonly elements: string[] = []
  ) {
    const { starts, events } = timeline
    this.from = starts[starts.length - 2] ?? starts[0] ?? 0
    this.hits = events.flatMap(
      ([frame, kind, who, name, element, talent, damage, auras, taken]) =>
        kind === 'd'
          ? [
              {
                frame,
                who,
                name: String(name),
                element: String(element),
                talent: String(talent),
                damage: Number(damage),
                auras: String(auras).split(',').filter(Boolean),
                taken: Math.min(frame, Number(taken ?? frame)),
              },
            ]
          : []
    )
    // How much a hit counts must not depend on the buffs it happens to have
    const same = new Map<string, Hit[]>()
    for (const hit of this.hits) {
      const id = [hit.who, hit.name, hit.element, hit.talent].join()
      same.set(id, [...(same.get(id) ?? []), hit])
    }
    for (const hits of same.values()) {
      const sorted = hits.map(({ damage }) => damage).sort((a, b) => a - b)
      const usual = sorted[sorted.length >> 1]
      if (usual > 0) for (const hit of hits) hit.damage = usual
    }
    const sums = Array.from({ length: size }, (_, who) =>
      this.hits.reduce(
        (sum, hit) =>
          sum +
          (hit.who === who && hit.frame >= this.from
            ? hit.damage * (this.active(hit.frame) === who ? 1 : 0.01)
            : 0),
        0
      )
    )
    this.main = sums.indexOf(Math.max(...sums))
  }

  /** How something changed over time, looked up again and again */
  private changes(key: string, make: () => [number, unknown][]): Steps {
    let steps = this.steps.get(key)
    if (!steps) this.steps.set(key, (steps = new Steps(make())))
    return steps
  }
  private state(kind: string): Steps {
    return this.changes(kind, () =>
      this.timeline.events
        .filter(([, k]) => k === kind)
        .map(([frame, , , value]) => [frame, value])
    )
  }
  /** Who is on the field */
  active(frame: number): number {
    return Number(
      this.changes('active', () => [
        [0, 0],
        ...this.timeline.events
          .filter(([, kind]) => kind === 's')
          .map(([frame, , , to]): [number, unknown] => [frame, to]),
      ]).at(frame) ?? 0
    )
  }

  /** When something happened, and who came in at that time */
  private times(source: Source, owner: number): number[] {
    const { scope, kind, arg } = source
    const meant = (who: number) =>
      scope === 'team' || (scope === 'own' ? who === owner : who !== owner)
    const matches = this.matcher(kind, arg)
    return this.timeline.events
      .filter((event) => {
        const [, k, who] = event
        // About the one it happens to, not who did it
        if (kind === 'healed' || (kind === 'hp' && k === 'h'))
          return k === 'h' && meant(Number(event[3]))
        if (kind === 'in') return k === 's' && meant(Number(event[3]))
        return meant(who) && matches(event)
      })
      .map(([frame]) => frame)
  }
  private matcher(
    kind: string,
    arg: string
  ): (event: TimelineEvent) => boolean {
    const does =
      (...names: string[]) =>
      ([, k, , name]: TimelineEvent) =>
        k === 'a' && names.includes(String(name))
    const is =
      (letter: string) =>
      ([, k]: TimelineEvent) =>
        k === letter
    switch (kind) {
      case 'E':
        return does('skill')
      case 'hE':
        return (event) => does('skill')(event) && event[4] === 1
      case 'tE':
        return (event) => does('skill')(event) && event[4] !== 1
      case 'Q':
        return does('burst')
      case 'N':
        return does('attack')
      case 'C':
        return does('charge', 'aim')
      case 'P':
        return does('high_plunge', 'low_plunge')
      case 'D':
        return does('dash')
      case 'hit': {
        const hits = hitFilter(arg)
        return ([, k, , , element, talent]) =>
          k === 'd' && hits(String(element), String(talent))
      }
      case 'named':
        return ([, k, , name]) =>
          k === 'd' &&
          String(name)
            .toLowerCase()
            .replace(/[^a-z\d]+/g, '-')
            .startsWith(arg)
      case 'react': {
        const names = reactionGroups[arg] ?? [arg]
        return ([, k, , name]) =>
          k === 'r' && (!arg || names.includes(String(name)))
      }
      case 'heal':
      case 'healed':
        return is('h')
      case 'hp':
      case 'drain':
        return is('l')
      case 'bond':
        return is('b')
      case 'shieldmade':
        return is('p')
      case 'nsburst':
        return is('n')
      case 'points':
        return is('c')
      case 'moondrift':
        return is('m')
      case 'particle':
        return is('g')
      case 'construct':
        return is('k')
      case 'in':
      case 'out':
        return is('s')
    }
    throw new Error(`Unknown word ${kind}`)
  }

  /** The value of a part at the time of a hit, undefined when it isn't met */
  private partAt(part: Part, owner: number, hit: Hit): number | undefined {
    const { sources, at } = part
    let value: number | undefined
    if (at?.includes('taken'))
      value = this.stateAt(sources[0], owner, { ...hit, frame: hit.frame - 1 })
    else if (at) {
      const uses = this.changes(`at ${at} ${owner}`, () =>
        at
          .flatMap((kind) =>
            this.times({ scope: 'own', kind, arg: '' }, owner).map(
              (frame): [number, unknown] => [frame, frame]
            )
          )
          .sort(([a], [b]) => a - b)
      )
      const last = uses.at(hit.frame)
      if (last === undefined) return undefined
      const frame = Number(last)
      if (hit.frame - frame > (part.seconds ?? 0) * 60) return undefined
      value = this.stateAt(sources[0], owner, { ...hit, frame: frame - 1 })
      if (part.zero) value ??= 0
    } else if (part.peak) {
      const { starts, end } = this.timeline
      value = this.changes(`peak ${owner} ${JSON.stringify(part)}`, () =>
        starts.map((start, i) => {
          let most = 0
          for (let frame = start; frame < (starts[i + 1] ?? end); frame += 6)
            most = Math.max(
              most,
              this.stateAt(sources[0], owner, { ...hit, frame }) ?? 0
            )
          return [start, most || undefined]
        })
      ).at(hit.frame) as number | undefined
    } else if (isHappening(sources[0])) {
      value = this.stacks(part, owner).at(hit.frame) as number | undefined
    } else if (part.seconds || part.every || part.from)
      value = this.lasting(part, owner, hit)
    else value = this.stateAt(sources[0], owner, hit)
    if (value !== undefined && part.over)
      value = value > part.over ? value - part.over : undefined
    return value
  }

  /** The number of stacks from things that happen */
  private stacks(part: Part, owner: number): Steps {
    return this.changes(`stacks ${owner} ${JSON.stringify(part)}`, () => {
      const { seconds = 0, stacks = 1, pause = 0, times = 1, every } = part
      const length = seconds * 60
      const frames = part.sources
        .flatMap((source) => this.times(source, owner))
        .sort((a, b) => a - b)
      const steps: [number, unknown][] = []
      let last = Number.NEGATIVE_INFINITY
      let count = 0
      let seen = 0
      for (const frame of frames) {
        // A rotation is never timed to the frame
        if (frame - last < pause * 60 - 30 * Math.min(1, pause / 5)) continue
        if (++seen < times) continue
        seen = 0
        const ended = frame - last > length
        if (ended && steps.length) steps.push([last + length + 1, undefined])
        if (every)
          for (let n = 1; n <= stacks && n * every <= seconds; n++)
            steps.push([frame + n * every * 60, n])
        else {
          count = ended ? 1 : Math.min(stacks, count + 1)
          // The hit that gives it doesn't have it yet
          steps.push([frame + 1, count])
        }
        last = frame
      }
      if (steps.length) steps.push([last + length + 1, undefined])
      return steps.sort(([a], [b]) => a - b)
    })
  }

  /** A state that takes a while, or stays for a while */
  private lasting(part: Part, owner: number, hit: Hit): number | undefined {
    const { seconds = 0, stacks = 1, every, decay, from = 0 } = part
    const { first, zero } = part
    const steps = this.changes(
      `lasting ${owner} ${JSON.stringify(part)}`,
      () => {
        const steps: [number, unknown][] = []
        let since: number | undefined
        let count = 0
        const look = 6
        for (let frame = 0; frame <= this.timeline.end; frame += look) {
          const is = part.sources.some(
            (source) =>
              this.stateAt(source, owner, {
                ...hit,
                who: owner,
                frame,
                auras: String(this.state('u').at(frame) ?? '').split(','),
              }) !== undefined
          )
          if (is) since ??= frame
          const long = is && frame - (since ?? frame) >= from * 60
          if (every) {
            if (is) {
              if (first) count = Math.max(1, count)
              count = Math.min(stacks, count + look / 60 / every)
            } else if (decay) count = Math.max(0, count - look / 60 / every)
            else count = 0
          } else if (long) count = seconds * 60 + look
          else count = Math.max(0, count - look)
          if (!is) since = undefined
          steps.push([
            frame,
            every
              ? Math.floor(count + 1e-6) || (zero && is ? 0 : undefined)
              : count
                ? 1
                : undefined,
          ])
        }
        return steps
      }
    )
    return steps.at(hit.frame) as number | undefined
  }

  private stateAt(source: Source, owner: number, hit: Hit): number | undefined {
    const { kind, arg, compare } = source
    const { frame, who } = hit
    const { costs } = this.timeline
    const value = ((): unknown => {
      switch (kind) {
        case 'on':
          return true
        case 'onfield':
          return this.active(frame) === owner
        case 'offfield':
          return this.active(frame) !== owner
        case 'shielded':
          return this.state('q').at(frame) && who === this.active(frame)
        case 'unshielded':
          return !(this.state('q').at(frame) && who === this.active(frame))
        case 'polestar':
          return this.state('o').at(frame)
        case 'aura':
          return arg.split('+').some((aura) => hit.auras.includes(aura))
        case 'owncost':
          return costs[owner]
        case 'maincost':
          return costs[this.main]
        case 'allcosts':
          return costs.reduce((sum, cost) => sum + cost, 0)
        case 'since': {
          const last = this.changes(`since ${arg} ${owner}`, () =>
            this.times({ scope: 'own', kind: arg, arg: '' }, owner).map(
              (frame) => [frame, frame]
            )
          ).at(frame)
          const seconds = (frame - Number(last)) / 60
          // Not nothing, right after it
          return last !== undefined && seconds < 20 && seconds + 0.01
        }
        case 'kinds': {
          const names = reactionGroups[arg]
          return new Set(
            this.timeline.events.flatMap(([at, k, , name]) =>
              k === 'r' &&
              at < frame &&
              frame - at < 30 * 60 &&
              names.includes(String(name))
                ? [name]
                : []
            )
          ).size
        }
      }
      const line = `${owner} ${watchedKinds[kind]} ${arg || '-'}`
      const place = this.watched.indexOf(line)
      if (place < 0) throw new Error(`Nobody watches ${line}`)
      return this.changes(line, () =>
        this.timeline.events
          .filter(([, k, , n]) => k === 'w' && n === place)
          .map(([frame, , , , value]) => [frame, value])
      ).at(frame)
    })()
    if (compare) {
      const { sign, than } = compare
      if (value === undefined) return undefined
      const met =
        sign === '='
          ? Number(value) === than
          : sign === '>='
            ? Number(value) >= than
            : Number(value) <= than
      return met ? 1 : undefined
    }
    return Number(value ?? 0) || undefined
  }

  /** The last one who came in when the owner left, for `>next` */
  private next(part: Part, owner: number, frame: number): number | undefined {
    const last = this.stacks(part, owner).when(frame)?.valueOf()
    if (last === undefined) return undefined
    return this.active(last)
  }

  /** Whether the hit has the stats of somebody on the field */
  onField({ frame, taken = frame, who }: Hit): boolean {
    return this.active(taken) === who
  }

  private gets(hit: Hit, owner: number, receiver: Receiver): boolean {
    return (
      receiver === 'all' ||
      (receiver === 'own' && hit.who === owner) ||
      (receiver === 'others' && hit.who !== owner) ||
      (receiver === 'both' && hit.who === owner) ||
      ((receiver === 'active' || receiver === 'both') &&
        hit.who === this.active(hit.frame)) ||
      (receiver === 'next' && hit.who === this.main) ||
      (hit.who !== owner && this.elements[hit.who] === receiver)
    )
  }

  /**
   * The state of a condition for one hit, '' when it is off. undefined when
   * it doesn't matter to this hit.
   */
  stateFor(
    hit: Hit,
    options: Option[],
    owner: number,
    states: string[],
    more: { receiver: Receiver; boosts: string[]; atHit?: boolean }
  ): string | undefined {
    hit = seenBy(hit, more.atHit)
    let matters = false
    for (const option of options) {
      const receiver = option.receiver ?? more.receiver
      const boosts = option.boosts ?? more.boosts
      if (boosts.length && !boosts.some((what) => isBoosted(hit, what)))
        continue
      if (!this.gets(hit, owner, receiver)) {
        // The buff stays on the field when the main damage dealer leaves it
        if (receiver === 'active' && hit.who === this.main) matters = true
        continue
      }
      matters = true
      const value = this.valueAt(option, owner, hit)
      if (value === undefined) continue
      if (
        receiver === 'next' &&
        this.next(option.sum[0][0][0], owner, hit.frame) !== this.main
      )
        continue
      return option.state ?? nearest(states, value, option.nth)
    }
    return matters ? '' : undefined
  }

  /** What an option comes to, over the damage it could make stronger */
  measure(
    option: Option,
    owner: number,
    receiver: Receiver,
    boosts: string[],
    atHit?: boolean
  ): Measured {
    const all = this.hits
      .filter(({ frame }) => frame >= this.from)
      .map((hit) => seenBy(hit, atHit))
    const theirs = all.filter((hit) => this.gets(hit, owner, receiver))
    let relevant = theirs.filter(
      (hit) => !boosts.length || boosts.some((what) => isBoosted(hit, what))
    )
    const nobody = !theirs.length && !receivers.has(receiver)
    const unused =
      nobody || (theirs.some(({ damage }) => damage) && !relevant.length)
    // Somebody without damage still gives buffs
    if (!relevant.some(({ damage }) => damage)) relevant = all
    let total = 0
    let met = 0
    let sum = 0
    const byWho: Record<number, number> = {}
    for (const hit of relevant) {
      total += hit.damage
      const value = this.valueAt(option, owner, hit)
      if (value === undefined) continue
      if (receiver === 'next') {
        const to = this.next(option.sum[0][0][0], owner, hit.frame)
        if (to === undefined) continue
        byWho[to] = (byWho[to] ?? 0) + 1
        if (to !== this.main) continue
      }
      met += hit.damage
      sum += hit.damage * value
    }
    if (receiver === 'next')
      for (const frame of this.timeline.events
        .filter(
          ([frame, kind, who]) =>
            frame >= this.from && kind === 's' && who === owner
        )
        .map(([frame]) => frame)) {
        const to = this.active(frame)
        byWho[to] = (byWho[to] ?? 0) + 0.01
      }
    const to = Object.entries(byWho).sort(([, a], [, b]) => b - a)[0]?.[0]
    return {
      share: total ? met / total : 0,
      value: total ? sum / total : 0,
      unused,
      ...(to !== undefined && { to: Number(to) }),
    }
  }

  private valueAt(option: Option, owner: number, hit: Hit): number | undefined {
    const values = option.sum.flatMap((all) => {
      let value = 1
      for (const either of all) {
        const found = either.flatMap(
          (part) => this.partAt(part, owner, hit) ?? []
        )
        if (!found.length) return []
        value *= Math.max(...found)
      }
      return [value]
    })
    return values.length
      ? values.reduce((sum, value) => sum + value, 0)
      : undefined
  }

  /** The element that most damage of an absorbing talent had */
  absorbed(owner: number, talent: string, elements: string[]) {
    const sums: Record<string, number> = {}
    for (const hit of this.hits)
      if (
        hit.who === owner &&
        hit.talent === talents[talent] &&
        elements.includes(hit.element)
      )
        sums[hit.element] = (sums[hit.element] ?? 0) + hit.damage + 1
    return Object.entries(sums).sort(([, a], [, b]) => b - a)[0]?.[0]
  }
}

/** Buffs count if they are active when the attack takes the stats */
const seenBy = (hit: Hit, atHit?: boolean): Hit =>
  atHit || hit.taken === undefined ? hit : { ...hit, frame: hit.taken }

interface Measured {
  /** Part of the damage that has it, from 0 to 1 */
  share: number
  /** On average */
  value: number
  /** Nothing in this combo that it could make stronger */
  unused: boolean
  /** Who gets a buff for whoever comes in */
  to?: number
}

function hitFilter(arg: string): (element: string, talent: string) => boolean {
  const [what, element] = arg.split('.')
  const names = reactionGroups[what] ?? [what]
  const wanted =
    what && what !== 'any' && what.length <= 9 && /^[NCPEQ+]+$/.test(what)
      ? what.split('+').map((letter) => talents[letter])
      : undefined
  return (hitElement, talent) => {
    if (
      element === 'ele'
        ? hitElement === 'physical'
        : element && element !== hitElement
    )
      return false
    if (wanted) return wanted.includes(talent)
    if (!what || what === 'any') return !talent.startsWith('reaction-')
    return names.some((name) => talent === `reaction-${name}`)
  }
}

/** Whether a stat makes a hit stronger, from the start of the stat's name */
function isBoosted({ talent, element }: Hit, what: string): boolean {
  if (what === 'normal') return talent === 'auto'
  if (talent === what || element === what) return true
  return talent.startsWith(`reaction-${what}`)
}

/** Values that change at certain times */
class Steps {
  private readonly frames: number[]
  constructor(private readonly steps: [number, unknown][]) {
    this.frames = steps.map(([frame]) => frame)
  }
  private place(frame: number): number {
    let low = 0
    let high = this.frames.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (this.frames[middle] <= frame) low = middle + 1
      else high = middle
    }
    return low - 1
  }
  at(frame: number): unknown {
    return this.steps[this.place(frame)]?.[1]
  }
  /** Since when it is so */
  when(frame: number): number | undefined {
    const step = this.steps[this.place(frame)]
    return step?.[1] === undefined ? undefined : step[0]
  }
}

export type Verdict =
  | {
      /** Undefined turns it off */
      state?: string
      why: 'active' | 'partly' | 'never' | 'unused' | 'behind'
      share: number
      to?: number
    }
  | { why: 'ask'; ask: string }
  /** Undefined when the player hasn't finished them */
  | { why: 'quest'; state?: string }

/** Decides one condition */
export function judge(
  combo: Combo,
  rule: string,
  owner: number,
  states: string[],
  /** From the condition itself */
  {
    receiver,
    boosts,
    atHit,
  }: { receiver: Receiver; boosts: string[]; atHit?: boolean }
): Verdict {
  if (isQuest(rule)) return { why: 'quest', state: states[0] }
  let best: Verdict = { why: 'never', share: 0 }
  for (const option of readRule(rule)) {
    if (option.ask) {
      if (best.why === 'unused') return best
      return { why: 'ask', ask: option.ask }
    }
    if (option.absorb) {
      const state = combo.absorbed(owner, option.absorb, states)
      return state
        ? { state, why: 'active', share: 1 }
        : { why: 'never', share: 0 }
    }
    const { share, value, unused, to } = combo.measure(
      option,
      owner,
      option.receiver ?? receiver,
      option.boosts ?? boosts,
      atHit
    )
    const found = { share, ...(to !== undefined && { to }) }
    if (unused) {
      // Another state may be for somebody else
      if (best.why === 'never') best = { ...found, why: 'unused' }
      continue
    }
    if (share >= option.from)
      return {
        ...found,
        why: 'active',
        state: option.state ?? nearest(states, value, option.nth),
      }
    if (share >= ('share' in best ? best.share : 0))
      best = { ...found, why: share >= 0.005 ? 'partly' : 'never' }
  }
  return best
}

/** The state for a number of stacks */
function nearest(states: string[], value: number, nth?: boolean): string {
  if (states.length === 1) return states[0]
  const numbers = states.map(Number)
  if (nth || numbers.some(Number.isNaN))
    return states[Math.min(states.length, Math.max(1, Math.round(value))) - 1]
  const distance = (number: number) => Math.abs(number - value)
  return states.reduce((best, state) =>
    distance(Number(state)) < distance(Number(best)) ? state : best
  )
}
