import type { OptNode } from '@genshin-optimizer/gi/wr'
import { precompute } from '@genshin-optimizer/gi/wr'
import type { Goal } from './goals.js'
import { makeEvaluate } from './goals.js'
import type { Assignment, SearchMember } from './teamSearch.js'
import { TeamSearch } from './teamSearch.js'

export interface TeamSearchCommand {
  /** The goals, then the limits */
  nodes: OptNode[]
  goals: Goal[]
  minimums: number[]
  /** Which number of the stats each formula input is */
  statNames: string[]
  members: SearchMember[]
  start: Assignment
  milliseconds: number
}
export interface TeamSearchReply {
  done: boolean
  tested: number
  value: number
  assignment: Assignment
  wrongSets: number[]
}

onmessage = ({ data }: MessageEvent<TeamSearchCommand>) => {
  const { nodes, goals, minimums, statNames, members, start, milliseconds } =
    data
  const places = new Map(statNames.map((name, i) => [name, `${i}`]))
  const compute = precompute(nodes, {}, ({ path }) => places.get(path[1])!, 1)
  const search = new TeamSearch({
    members,
    statCount: statNames.length,
    evaluate: makeEvaluate(compute, goals, minimums),
    start,
  })
  const reply = (done: boolean) =>
    postMessage({
      done,
      tested: search.tested,
      ...search.best,
      wrongSets: done ? search.membersWithWrongSets() : [],
    } satisfies TeamSearchReply)
  search.run(milliseconds, () => reply(false))
  reply(true)
}

export default {}
