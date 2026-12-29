import { objKeyMap, objPathValue } from '@genshin-optimizer/common/util'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import {
  allArtifactSlotKeys,
  charKeyToLocCharKey,
} from '@genshin-optimizer/gi/consts'
import type {
  ArtCharDatabase,
  ArtSetExclusion,
  CustomTarget,
} from '@genshin-optimizer/gi/db'
import {
  artifactPool,
  getLockedTeams,
  goalConfig,
} from '@genshin-optimizer/gi/db'
import type {
  ArtifactsBySlot,
  Assignment,
  Goal,
  Piece,
  SearchMember,
} from '@genshin-optimizer/gi/solver'
import {
  GOSolver,
  mergeBuilds,
  searchTogether,
  teamScore,
} from '@genshin-optimizer/gi/solver'
import { compactArtifacts } from '@genshin-optimizer/gi/solver-tc'
import { getTeamData, statFilterToNumNode } from '@genshin-optimizer/gi/ui'
import { uiDataForTeam } from '@genshin-optimizer/gi/uidata'
import type { Data, NumNode, OptNode, ReadNode } from '@genshin-optimizer/gi/wr'
import {
  constant,
  customTargetNode,
  dynamicData,
  mapFormulas,
  optimize,
  precompute,
  prod,
  sum,
} from '@genshin-optimizer/gi/wr'
import type { HitCase } from '../auto/caseData'
import { hitCases, withChanges } from '../auto/caseData'
import type { Uptimes } from '../auto/uptimes'

export interface TeamOptimizeOptions {
  database: ArtCharDatabase
  teamId: string
  /**
   * The hits of each member in the combo. Without a combo, everyone's own goal
   * from the Optimize tab counts.
   */
  combo?: Partial<Record<CharacterKey, CustomTarget[]>>
  /** Effects that are active for a part of the combo's hits */
  uptimes?: Uptimes
  /** The database as the member's Optimize tab sees it */
  databaseOf: (character: CharacterKey, teamCharId: string) => ArtCharDatabase
  /** The stat to raise as far as possible instead of the member's damage */
  maxOf: (teamCharId: string) => string[] | undefined
  workers: number
  onProgress: (progress: TeamProgress) => void
  signal: AbortSignal
}
export interface TeamProgress {
  step: 'search' | 'check'
  /** 0 to 1, within the step */
  done: number
  /** Who is being checked */
  checking?: CharacterKey
  /** Compared to the gear now: 0.1 is 10% better */
  gain: number
}
export interface MissedLimit {
  key: CharacterKey
  path: string[]
  minimum: number
  reached: number
}
export interface MemberResult {
  key: CharacterKey
  teamCharId: string
  goal?: Goal
  /** The stat or hit that counts, when it isn't the combo */
  goalPath?: string[]
  before: number
  after: number
  /** By slot */
  artifactIds: (string | undefined)[]
  beforeIds: (string | undefined)[]
}
export interface TeamResult {
  members: MemberResult[]
  /** In damage, or in everyone's goals if none of them is damage */
  gain: number
  /** Not enough artifacts for the chosen sets */
  wrongSets: CharacterKey[]
  /** Limits that no artifacts here can reach */
  missedLimits: MissedLimit[]
  /** Nobody gets better by changing only their own artifacts */
  checked: boolean
}
/** Why there is nothing to do */
export type TeamProblem = 'noGoal' | 'noArtifacts' | 'noMembers'

const searchTime = 10_000
/** Checking one member exactly can take very long with many artifacts */
const checkTime = 25_000

interface Member {
  key: CharacterKey
  teamCharId: string
  goal?: Goal
  goalPath?: string[]
  /** Added up. Each has the effects of its own hits. */
  parts: { node: NumNode; data: Data }[]
  limits: { path: string[]; value: NumNode; minimum: number }[]
  data: Data
  arts: ArtifactsBySlot
  exclusion: ArtSetExclusion
  allowPartial: boolean
  now: (string | undefined)[]
}

/** The inputs of a member's artifacts, under a name of their own */
function memberInputs(place: number): Data {
  const rename = (nodes: Record<string, ReadNode<number>>) =>
    Object.fromEntries(
      Object.entries(nodes).map(([key, node]) => [
        key,
        { ...node, path: ['dyn', `${place}:${node.path[1]}`] },
      ])
    )
  return {
    art: rename(dynamicData.art as Record<string, ReadNode<number>>),
    artSet: rename(dynamicData.artSet as Record<string, ReadNode<number>>),
  } as Data
}

function getMembers({
  database,
  teamId,
  combo,
  uptimes,
  databaseOf,
  maxOf,
}: TeamOptimizeOptions): Member[] {
  const team = database.teams.get(teamId)
  if (!team) return []
  const loadouts = team.loadoutData.flatMap((loadoutDatum) => {
    const teamChar = database.teamChars.get(loadoutDatum?.teamCharId)
    return loadoutDatum && teamChar ? [{ loadoutDatum, teamChar }] : []
  })

  // Everyone's artifacts are open, except in theory builds
  const calculate = (changes: HitCase['changes']) => {
    const teamData: Partial<Record<CharacterKey, Data[]>> = {}
    const active = withChanges(
      database,
      teamId,
      changes
    ).teams.getActiveTeamChar(teamId)
    if (!active) return {}
    loadouts.forEach(
      ({ loadoutDatum: { teamCharId, buildType }, teamChar }, i) => {
        const { key } = teamChar
        const data = getTeamData(
          withChanges(databaseOf(key, teamCharId), teamId, changes),
          teamId,
          teamCharId,
          0,
          buildType === 'tc' ? undefined : memberInputs(i)
        )?.teamData[key]
        if (data) teamData[key] = data
      }
    )
    return uiDataForTeam(teamData, database.gender, active.key)
  }
  const calculated = calculate([])
  const cases = combo && hitCases(database, teamId, combo, uptimes)
  const inCases = new Map([['', calculated]])
  const teamLocations = loadouts.map(({ teamChar }) =>
    charKeyToLocCharKey(teamChar.key)
  )

  return loadouts.flatMap(({ loadoutDatum, teamChar }): Member[] => {
    const { key, optConfigId, hitMode } = teamChar
    const { teamCharId, buildType } = loadoutDatum
    const data = calculated[key]?.target.data[0]
    if (!data) return []
    const own = databaseOf(key, teamCharId)
    const { statsOnly } = database.charMeta.get(key)
    const config = goalConfig(own.optConfigs.get(optConfigId)!, statsOnly)
    const display = data.display ?? {}

    const goalPath =
      maxOf(teamCharId) ??
      (combo && !statsOnly ? undefined : config.optimizationTarget)
    const parts: Member['parts'] = []
    if (goalPath) {
      const node = objPathValue(display, goalPath) as NumNode | undefined
      if (node) parts.push({ node, data })
    } else if (!statsOnly)
      for (const { id, changes, targets } of cases?.[key] ?? []) {
        if (!targets.length) continue
        if (!inCases.has(id)) inCases.set(id, calculate(changes))
        const data = inCases.get(id)![key]!.target.data[0]
        parts.push({
          node: sum(
            ...targets.map((target) =>
              customTargetNode(data.display ?? {}, target, hitMode)
            )
          ),
          data,
        })
      }

    const locked = Object.fromEntries(
      config.ignoreTeamLocks
        ? []
        : getLockedTeams(database, key, teamId)
            .filter(({ teamId }) => !config.ignoredTeamLocks.includes(teamId))
            .flatMap(({ itemIds }) => itemIds.map((id) => [id, true]))
    )
    const pool =
      buildType === 'tc'
        ? []
        : artifactPool(
            database.arts.values,
            {
              ...config,
              // The team's own artifacts are what this is about
              useTeammateBuild: true,
              excludedLocations: config.excludedLocations.filter(
                (location) => !teamLocations.includes(location)
              ),
            },
            key,
            locked,
            []
          )
    const gear = database.teams.getLoadoutArtifacts(loadoutDatum)
    return [
      {
        key,
        teamCharId,
        parts,
        goal: parts.length ? (goalPath ? 'share' : 'damage') : undefined,
        goalPath: parts.length ? goalPath : undefined,
        limits: statFilterToNumNode(data, config.statFilters),
        data,
        arts: compactArtifacts(pool, config.mainStatAssumptionLevel, false),
        exclusion: config.artSetExclusion,
        allowPartial: config.allowPartial,
        now:
          buildType === 'tc'
            ? []
            : allArtifactSlotKeys.map((slot) => gear[slot]?.id),
      },
    ]
  })
}

/** Finds the artifacts that are best for the team as a whole */
export async function optimizeTeam(
  options: TeamOptimizeOptions
): Promise<TeamResult | TeamProblem> {
  const { onProgress, signal } = options
  const members = getMembers(options)
  if (!members.length) return 'noMembers'
  const withGoal = members.filter(({ parts }) => parts.length)
  if (!withGoal.length) return 'noGoal'
  if (
    members.every(({ arts }) =>
      Object.values(arts.values).every((arts) => !arts.length)
    )
  )
    return 'noArtifacts'

  // Everything as one set of formulas, with the artifacts of all as input
  const limits = members.flatMap(({ key, limits, data }) =>
    limits.map((limit) => ({ ...limit, key, data }))
  )
  const resolve = (node: NumNode, data: Data) =>
    optimize([node], data, ({ path: [p] }) => p !== 'dyn')[0]
  const nodes = optimize(
    [
      ...withGoal.map(({ parts }) =>
        sum(...parts.map(({ node, data }) => resolve(node, data)))
      ),
      ...limits.map(({ value, data }) => resolve(value, data)),
    ],
    {}
  )
  const goals = withGoal.map(({ goal }) => goal!)
  const minimums = limits.map(({ minimum }) => minimum)

  const statNames: string[] = []
  const compute = precompute(
    nodes,
    {},
    ({ path }) => {
      const name = path[1]
      if (!statNames.includes(name)) statNames.push(name)
      return `${statNames.indexOf(name)}`
    },
    1
  )
  const places = new Map(statNames.map((name, i) => [name, i]))
  const searchMembers = members.map(
    ({ arts, exclusion, allowPartial }, i): SearchMember => ({
      exclusion,
      allowPartial,
      pieces: objKeyMap(allArtifactSlotKeys, (slot) =>
        arts.values[slot].map(
          ({ id, set, values }): Piece => ({
            id,
            set: set!,
            stats: Object.entries(values).flatMap(
              ([key, value]): Piece['stats'] => {
                const place = places.get(`${i}:${key}`)
                return place === undefined || !value ? [] : [[place, value]]
              }
            ),
          })
        )
      ),
    })
  )
  // What is worn now may not be allowed, but it is what to compare with
  const nowPieces = members.map(({ now }, i) => {
    const arts = compactArtifacts(
      now.flatMap((id) => options.database.arts.get(id) ?? []),
      0,
      false
    )
    return Object.values(arts.values).flatMap((arts) =>
      arts.flatMap(({ values }) =>
        Object.entries(values).map(
          ([key, value]) => [`${i}:${key}`, value] as const
        )
      )
    )
  })
  const calculate = (stats: Record<string, number>) => {
    const values = Array(statNames.length).fill(0)
    for (const [name, value] of Object.entries(stats)) {
      const place = places.get(name)
      if (place !== undefined) values[place] = value
    }
    return compute([{ values: values as unknown as Record<string, number> }])
  }
  const statsOf = (assignment: Assignment, members_ = members) => {
    const stats: Record<string, number> = {}
    members_.forEach(({ arts }) => {
      const i = members.findIndex((member) => member.arts === arts)
      allArtifactSlotKeys.forEach((slot, s) => {
        const id = assignment[i][s]
        const art = id && arts.values[slot].find((art) => art.id === id)
        if (!art) return
        for (const [key, value] of Object.entries(art.values))
          stats[`${i}:${key}`] = (stats[`${i}:${key}`] ?? 0) + value
      })
    })
    return stats
  }
  const nowStats: Record<string, number> = {}
  for (const [name, value] of nowPieces.flat())
    nowStats[name] = (nowStats[name] ?? 0) + value
  const before = calculate(nowStats)
  // Stats can't be added to damage, and going from 0 has no percentage
  const inGain = goals.map((goal, i) =>
    goals.includes('damage') ? goal === 'damage' : before[i] > 1e-6
  )
  const gainOf = (values: number[]) => {
    const [after_, before_] = [values, before].map((values) =>
      teamScore(
        values.filter((_, i) => inGain[i]),
        goals.filter((_, i) => inGain[i]),
        []
      )
    )
    return Math.exp(after_ - before_) - 1
  }

  // 1. Search for a good way to share all artifacts
  const replies = await searchTogether(
    {
      nodes,
      goals,
      minimums,
      statNames,
      members: searchMembers,
      start: members.map(({ now }) => [...now]),
      milliseconds: searchTime,
    },
    options.workers,
    signal,
    (done, best) =>
      onProgress({
        step: 'search',
        done,
        gain: gainOf(calculate(statsOf(best.assignment))),
      })
  )
  const best = replies.reduce((a, b) => (b.value > a.value ? b : a))
  const assignment = best.assignment
  const wrongSets = best.wrongSets.map((m) => members[m].key)

  // 2. Go through all builds of one member while the others keep theirs,
  // until nobody gets any better
  let checked = !wrongSets.length && !signal.aborted
  const open = members.flatMap((member, m) => (member.now.length ? [m] : []))
  let settled = 0
  for (let turn = 0; checked && settled < open.length; turn++) {
    if (turn >= open.length * 4) {
      checked = false
      break
    }
    const m = open[turn % open.length]
    const values = calculate(statsOf(assignment))
    const gain = gainOf(values)
    const progress = (done: number) =>
      onProgress({ step: 'check', done, checking: members[m].key, gain })
    progress(settled / open.length)
    const buildWith = (minimums: number[]) =>
      bestBuild(
        members[m],
        m,
        nodes,
        goals,
        minimums,
        statsOf(
          assignment,
          members.filter((_, i) => i !== m)
        ),
        new Set(assignment.flatMap((ids, i) => (i === m ? [] : ids))),
        options.workers,
        signal
      )
    let build = await buildWith(minimums)
    // A limit that is out of reach must not keep the rest from getting better
    const reached = minimums.map((minimum, i) =>
      Math.min(minimum, values[goals.length + i])
    )
    if (!build && reached.some((value, i) => value < minimums[i]))
      build = await buildWith(reached)
    if (build === 'stopped') {
      checked = false
      if (signal.aborted) break
      settled++
      continue
    }
    if (build) {
      const next = assignment.map((ids, i) => (i === m ? build : ids))
      const better =
        teamScore(calculate(statsOf(next)), goals, minimums) -
        teamScore(values, goals, minimums)
      if (better > 1e-6) {
        assignment[m] = build
        settled = 1
        continue
      }
    }
    settled++
  }

  const after = calculate(statsOf(assignment))
  return {
    gain: gainOf(after),
    wrongSets,
    missedLimits: limits.flatMap(({ key, path, minimum }, i) => {
      const reached = after[goals.length + i]
      return reached < minimum - 1e-9 ? [{ key, path, minimum, reached }] : []
    }),
    checked,
    members: members.map((member, m) => {
      const place = withGoal.indexOf(member)
      return {
        key: member.key,
        teamCharId: member.teamCharId,
        goal: member.goal,
        goalPath: member.goalPath,
        before: place < 0 ? 0 : before[place],
        after: place < 0 ? 0 : after[place],
        beforeIds: member.now,
        artifactIds: member.now.length
          ? assignment[m].map((id) => id || undefined)
          : [],
      }
    }),
  }
}

/** Tries every build of one member, with the others as they are */
async function bestBuild(
  { arts, exclusion, allowPartial }: Member,
  m: number,
  nodes: OptNode[],
  goals: Goal[],
  minimums: number[],
  others: Record<string, number>,
  taken: Set<string | undefined>,
  workers: number,
  signal: AbortSignal
): Promise<(string | undefined)[] | undefined | 'stopped'> {
  const prefix = `${m}:`
  const own = mapFormulas<OptNode, OptNode, OptNode>(
    nodes,
    (f) => f,
    (f) => {
      if (f.operation !== 'read') return f
      const name = f.path[1]
      return name.startsWith(prefix)
        ? { ...f, path: ['dyn', name.slice(prefix.length)] }
        : (constant(others[name] ?? 0) as OptNode)
    }
  )
  const damage = own.filter((_, i) => goals[i] === 'damage')
  const shares = own.filter((_, i) => goals[i] === 'share')
  const [optimizationTarget, ...limits] = optimize(
    [
      prod(...(damage.length ? [sum(...damage)] : []), ...shares),
      ...own.slice(goals.length),
    ],
    {},
    () => false
  )
  const free = objKeyMap(allArtifactSlotKeys, (slot) => {
    const free = arts.values[slot].filter(({ id }) => !taken.has(id))
    return !free.length || allowPartial
      ? [...free, { id: '', values: {} }]
      : free
  })
  const solver = new GOSolver(
    {
      arts: { base: arts.base, values: free },
      optimizationTarget,
      constraints: limits.map((value, i) => ({ value, min: minimums[i] })),
      exclusion,
      topN: 1,
    },
    {
      tested: 0,
      failed: 0,
      skipped: 0,
      total: 0,
      testedPerSecond: 0,
      skippedPerSecond: 0,
    },
    workers
  )
  const stopped = new Error('stopped')
  const stop = () => solver.cancel(stopped)
  const timer = setTimeout(stop, checkTime)
  signal.addEventListener('abort', stop)
  try {
    const results = await solver.solve()
    const [build] = mergeBuilds(
      results.map(({ builds }) => builds),
      1
    )
    return (
      build &&
      allArtifactSlotKeys.map((slot) =>
        build.artifactIds.find((id) =>
          arts.values[slot].some((art) => art.id === id)
        )
      )
    )
  } catch (e) {
    if (e === stopped) return 'stopped'
    throw e
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', stop)
    solver.cancel()
  }
}
