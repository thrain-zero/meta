import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { getCharEle } from '@genshin-optimizer/gi/stats'
import type { Timeline } from '../auto/rules'
import type { TypedTurn } from './notation'
import type { SimMember } from './simConfig'
import { isSimulated, simConfig, simRotations } from './simConfig'
import simHits from './simHits.json'

/** Raise it when a new `reactions.wasm.gz` counts differently */
const simVersion = 7
/** Critical hits and the like are different in every run */
const simRuns = 5

export interface CountedReaction {
  /** Key in META's `reaction` section */
  name: string
  /** Who does the damage. Lunar and Stellar reactions can have several. */
  by: CharacterKey[]
  /** In one rotation */
  count: number
}
/** What the simulation of one combo said, kept with the combo */
export interface ReactionCounts {
  /** The combo, team and rotation it is for */
  id: string
  counted: CountedReaction[]
  amplified?: Amplified
  /** `combo`: it can't be simulated, `load`: the simulator didn't start */
  failed?: 'combo' | 'load'
}

/** Reactions that make the hit itself stronger and that META finds by itself */
export const amplifiers = ['vaporize', 'melt', 'spread', 'aggravate'] as const
export type Amplifier = (typeof amplifiers)[number]
/** Which part of the hits reacts, from 0 to 1 */
type Shares = Partial<Record<Amplifier, number>>
/**
 * By character, then by META's name of the hit (`skill.press`). Whole sections
 * (`skill`) stand for the hits that the simulator doesn't know apart.
 */
export type Amplified = Partial<Record<CharacterKey, Record<string, Shares>>>

export interface ReactionRequest {
  id: string
  config: string
  team: CharacterKey[]
}

/** Members without whom the reactions would be wrong */
export const notSimulated = (team: SimMember[]) =>
  team.map(({ key }) => key).filter((key) => !isSimulated(key))

/** What to simulate, or undefined when there is nothing that can react */
export function reactionRequest(
  turns: TypedTurn[],
  team: SimMember[],
  seconds: number
): ReactionRequest | undefined {
  if (notSimulated(team).length) return undefined
  if (new Set(team.map(({ key }) => getCharEle(key))).size < 2) return undefined
  const config = simConfig(turns, team, seconds)
  if (!config) return undefined
  return {
    id: `${simVersion}.${hash(config)}`,
    config,
    team: team.map(({ key }) => key),
  }
}

/** For what depends on nothing but the combo and who plays it */
export function comboId(
  turns: TypedTurn[],
  team: SimMember[],
  seconds: number
): string | undefined {
  // Places in the team don't matter
  const members = [...team].sort((a, b) => (a.key < b.key ? -1 : 1))
  const config = simConfig(turns, members, seconds)
  return config && `${simVersion}.${hash(config)}`
}

function hash(text: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++)
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
  return `${text.length}.${(hash >>> 0).toString(36)}`
}

/**
 * How much of a Lunar or Stellar reaction everyone's own damage counts, from
 * the strongest to the weakest. See "Damage Formulas" in KQM's Lunar guide.
 */
const shares = [0.6, 0.3, 0.05, 0.05]
export const sharedReactions = [
  'lunarcharged',
  'lunarcrystallize',
  'stellarswirl',
  'stellarswirl_vortex1',
  'stellarswirl_vortex2',
] as const
const isShared = (name: string) =>
  (sharedReactions as readonly string[]).includes(name)
/** Damage of each shared reaction if the character did it alone */
export type ReactionPower = Partial<Record<string, number>>

/** The reactions of one character, as counts of META's own reaction damage */
export function ownReactions(
  counted: CountedReaction[],
  character: CharacterKey,
  power: (key: CharacterKey) => ReactionPower | undefined
): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const { name, by, count } of counted) {
    if (!isShared(name)) {
      if (by.includes(character)) counts[name] = (counts[name] ?? 0) + count
      continue
    }
    const place = [...by]
      .sort((a, b) => (power(b)?.[name] ?? 0) - (power(a)?.[name] ?? 0))
      .indexOf(character)
    if (place >= 0)
      counts[name] = (counts[name] ?? 0) + count * (shares[place] ?? 0)
  }
  return counts
}

/** Reactions this character can own in this team, to fill in by hand */
export function possibleReactions(
  character: CharacterKey,
  team: CharacterKey[]
): string[] {
  const elements = new Set<string>(team.map((key) => getCharEle(key)))
  const own = getCharEle(character)
  const pairs: [string, string[], string[]][] = [
    ['overloaded', ['pyro', 'electro'], ['pyro', 'electro']],
    ['superconduct', ['cryo', 'electro'], ['cryo', 'electro']],
    ['electrocharged', ['hydro', 'electro'], ['hydro', 'electro']],
    ['lunarcharged', ['hydro', 'electro'], ['hydro', 'electro']],
    ['lunarcrystallize', ['hydro', 'geo'], ['hydro', 'geo']],
    ['stellarswirl', ['anemo', 'cryo'], ['anemo', 'cryo']],
    ['bloom', ['hydro', 'dendro'], ['hydro', 'dendro']],
    ['burning', ['pyro', 'dendro'], ['pyro', 'dendro']],
    ['hyperbloom', ['electro'], ['hydro', 'dendro']],
    ['burgeon', ['pyro'], ['hydro', 'dendro']],
    ...['pyro', 'hydro', 'electro', 'cryo'].map(
      (element): [string, string[], string[]] => [
        `${element}Swirl`,
        ['anemo'],
        [element],
      ]
    ),
  ]
  return pairs
    .filter(
      ([, owners, needed]) =>
        owners.includes(own) && needed.every((element) => elements.has(element))
    )
    .map(([name]) => name)
}

/** The simulator's name of an attack, and the hits it is in META */
const hitNames: Partial<Record<string, Partial<Record<string, string>>>> =
  simHits
/** Nicole lets others do these */
const everyonesHits: Partial<Record<string, string>> = {
  'Arcane Projection': 'nicole.burstArcaneProjectionDmg',
  'Arcane Projection: Unity': 'nicole.c1ArcaneProjectionUnityDmg',
}
const sections: Partial<Record<string, string>> = {
  auto: 'normal',
  charged: 'charged',
  plunging: 'plunging',
  skill: 'skill',
  burst: 'burst',
}
const capitalized = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1)

/** The hits in META that an attack of the simulator is, and their section */
export function metaHits(
  character: CharacterKey,
  { name, element, talent = '' }: Pick<SimHit, 'name' | 'element' | 'talent'>
): { names: string[]; section?: string } {
  const known = hitNames[character]?.[name] ?? everyonesHits[name]
  if (!known && talent.startsWith('reaction-'))
    return { names: [talent.replace('-', '.')], section: 'reaction' }
  const names = (known?.split(', ') ?? []).map((name) =>
    name.replace('{ele}', element).replace('{Ele}', capitalized(element))
  )
  // An attack whose damage is a Lunar or Stellar reaction
  return { names, section: sections[talent] ?? names[0]?.split('.')[0] }
}

/** Which hits Vaporize, Melt, Spread or Aggravate, in META's names */
export function amplifiedHits(hits: SimHit[], team: CharacterKey[]): Amplified {
  type Sum = { count: number } & Shares
  const sums: Partial<Record<CharacterKey, Record<string, Sum>>> = {}
  for (const { by, name, element, talent, count, reacted } of hits) {
    // Anemo and Geo never do, also when a part of the same attack does
    if (element === 'anemo' || element === 'geo') continue
    // Neither does damage that is a Lunar or Stellar reaction itself
    if (/^reaction-(lunar|stellar)/.test(talent ?? '')) continue
    const character = team[by]
    const own = (sums[character] ??= {})
    const { names, section } = metaHits(character, { name, element, talent })
    for (const name of section ? [...names, section] : names) {
      const sum = (own[name] ??= { count: 0 })
      sum.count += count
      for (const reaction of amplifiers)
        if (reacted?.[reaction])
          sum[reaction] = (sum[reaction] ?? 0) + reacted[reaction]
    }
  }
  const shares = ({ count, ...parts }: Sum): Shares =>
    Object.fromEntries(
      Object.entries(parts).map(([reaction, part]) => [
        reaction,
        Math.round((part / count) * 1000) / 1000,
      ])
    )
  return Object.fromEntries(
    Object.entries(sums)
      // Most characters never do
      .filter(([, own]) =>
        Object.values(own).some((sum) =>
          amplifiers.some((reaction) => sum[reaction])
        )
      )
      .map(([character, own]) => [
        character,
        Object.fromEntries(
          Object.entries(own).map(([name, sum]) => [name, shares(sum)])
        ),
      ])
  )
}

/** The part of a hit that reacts, or its whole section if it isn't known */
export function amplifiedShares(
  amplified: Amplified | undefined,
  character: CharacterKey,
  [section, name]: [string, string]
): Shares {
  const own = amplified?.[character]
  return own?.[`${section}.${name}`] ?? own?.[section] ?? {}
}

export interface SimHit {
  /** Position in the team */
  by: number
  name: string
  element: string
  talent?: string
  count: number
  reacted?: Partial<Record<string, number>>
}
interface SimResult {
  error?: string
  reactions: { name: string; by: number[]; count: number }[] | null
  hits: SimHit[] | null
}
interface SimReply<T> {
  id: number
  result?: T
  broken?: string
}

const giveUpAfter = 40_000
const running = new Map<string, Promise<ReactionCounts>>()

/** Simulates a combo in the background. Asking twice only does it once. */
export function countReactions(
  request: ReactionRequest
): Promise<ReactionCounts> {
  const known = running.get(request.id)
  if (known) return known
  const counts = simulate<SimResult>({
    config: request.config,
    rotations: simRotations,
    runs: simRuns,
  })
    .then(({ error, reactions, hits }): ReactionCounts => {
      if (error) return { id: request.id, counted: [], failed: 'combo' }
      return {
        id: request.id,
        counted: (reactions ?? []).map(({ name, by, count }) => ({
          name,
          by: by.map((place) => request.team[place]),
          count: Math.round(count * 100) / 100,
        })),
        amplified: amplifiedHits(hits ?? [], request.team),
      }
    })
    .catch((e): ReactionCounts => {
      console.warn('The reaction counter does not work', e)
      return { id: request.id, counted: [], failed: 'load' }
    })
  running.set(request.id, counts)
  return counts
}

let worker: Worker | undefined
let lastId = 0
function simulate<T>(request: {
  config: string
  rotations: number
  runs?: number
  watched?: string
}): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    worker ??= new Worker(`assets/gcsim/worker.js?v=${simVersion}`)
    const current = worker
    const id = ++lastId
    const stop = () => {
      clearTimeout(timer)
      current.removeEventListener('message', onMessage)
      current.removeEventListener('error', onError)
    }
    const fail = (reason: string) => {
      stop()
      // It may be stuck, so the next combo gets a new one
      current.terminate()
      if (worker === current) worker = undefined
      reject(new Error(reason))
    }
    const onMessage = ({ data }: MessageEvent<SimReply<T>>) => {
      if (data.id !== id) return
      if (!data.result) return fail(data.broken ?? 'no result')
      stop()
      resolve(data.result)
    }
    const onError = (e: ErrorEvent) => fail(e.message || 'no worker')
    const timer = setTimeout(() => fail('too slow'), giveUpAfter)
    current.addEventListener('message', onMessage)
    current.addEventListener('error', onError)
    current.postMessage({ id, ...request })
  })
}

/** What happens when in a combo, with the states of characters to follow */
export const comboTimeline = (
  config: string,
  watched: string[]
): Promise<Timeline> =>
  simulate<Timeline>({
    config,
    rotations: simRotations,
    watched: watched.join('\n'),
  })
