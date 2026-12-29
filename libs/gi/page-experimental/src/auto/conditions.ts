import { evalIfFunc } from '@genshin-optimizer/common/util'
import type { ArtifactSetKey, CharacterKey } from '@genshin-optimizer/gi/consts'
import { allArtifactSetKeys } from '@genshin-optimizer/gi/consts'
import type { ArtCharDatabase } from '@genshin-optimizer/gi/db'
import type {
  DocumentConditional,
  DocumentSection,
  IFieldDisplay,
} from '@genshin-optimizer/gi/sheets'
import {
  getArtSheet,
  getCharSheet,
  getWeaponSheet,
  reactionConditionals,
  resonanceSheets,
} from '@genshin-optimizer/gi/sheets'
import { getTeamData } from '@genshin-optimizer/gi/ui'
import type { UIData } from '@genshin-optimizer/gi/uidata'
import { uiDataForTeam } from '@genshin-optimizer/gi/uidata'
import { input } from '@genshin-optimizer/gi/wr'
import type { ReactNode } from 'react'

/** Something to tick, or a choice of states */
export interface Condition {
  /** Unique in the team */
  id: string
  /** Whose it is, or the whole team's */
  owner?: CharacterKey
  /** The owner's place in the combo's team, -1 for the whole team's */
  place: number
  from: 'character' | 'weapon' | 'set' | 'team'
  /** Where it is kept: the key of a sheet, and a name */
  path: readonly [string, string]
  /** Shows and changes it. Only has this one. */
  conditional: DocumentConditional
  title: ReactNode
  name: ReactNode
  states: string[]
  /** Everybody gets it, not just the owner */
  forTeam: boolean
  /** Which damage it makes stronger, empty for all */
  boosts: string[]
  set?: { key: ArtifactSetKey; count: number; worn: boolean }
}

const statStart =
  /^(normal|charged|plunging|skill|burst|anemo|geo|electro|hydro|pyro|cryo|dendro|physical|swirl|overloaded|shattered|electrocharged|superconduct|burning|bloom|burgeon|hyperbloom|vaporize|melt|aggravate|spread|lunarcharged|lunarbloom|lunarcrystallize|stellarconduct|stellarswirl)_/
/** Named after the reaction, but they make the hits stronger */
const amplifying = new Set(['vaporize', 'melt', 'aggravate', 'spread'])

function boostsOf(fields: IFieldDisplay[]): Pick<Condition, 'boosts'> & {
  team: boolean
  stats: boolean
} {
  const boosts = new Set<string>()
  let team = false
  let anything = false
  let stats = false
  for (const field of fields) {
    if (!('node' in field) || !field.node) continue
    const { path = '', isTeamBuff } = field.node.info ?? {}
    stats = true
    if (isTeamBuff) team = true
    const start = path.match(statStart)?.[1]
    if (start && !amplifying.has(start)) boosts.add(start)
    else anything = true
  }
  return { boosts: anything ? [] : [...boosts], team, stats }
}

type Found = Omit<Condition, 'owner' | 'place' | 'from' | 'id' | 'set'>
/** The conditions of a sheet that show for at least one of the active members */
function conditionsOf(sections: DocumentSection[], views: UIData[]): Found[] {
  return sections.flatMap((section): Found[] => {
    if (!('states' in section)) return []
    const data = views.find(
      (data) => !section.canShow || data.get(section.canShow).value
    )
    if (!data) return []
    const states = evalIfFunc<
      Record<string, { fields: IFieldDisplay[]; name?: ReactNode }>,
      [UIData]
    >(section.states, data)
    const { title } = section.header
    const make = (
      conditional: DocumentConditional & { path: readonly string[] },
      states: Record<string, { fields: IFieldDisplay[] }>,
      name: ReactNode
    ): Found => {
      const { boosts, team, stats } = boostsOf(
        Object.values(states).flatMap(({ fields }) => fields)
      )
      return {
        path: [conditional.path[0], conditional.path[1]],
        conditional,
        title,
        name,
        states: Object.keys(states),
        forTeam: stats ? team : !!section.teamBuff,
        boosts,
      }
    }
    if ('path' in section) return [make(section, states, section.name)]
    // Boxes that show together, but each is on its own
    return Object.entries(evalIfFunc(section.states, data)).map(
      ([key, state]) => {
        const { path, value, name, fields } = state
        const only = { [key]: { fields } }
        return make(
          {
            header: section.header,
            teamBuff: section.teamBuff,
            path,
            value,
            name,
            states: only,
          },
          only,
          name
        )
      }
    )
  })
}

/** Each member's own numbers, with each member on the field */
export function teamViews(
  database: ArtCharDatabase,
  teamId: string
): Partial<Record<CharacterKey, UIData[]>> {
  const teamData = getTeamData(database, teamId, '')?.teamData
  if (!teamData) return {}
  const keys = Object.keys(teamData) as CharacterKey[]
  const views = keys.map((active) =>
    uiDataForTeam(teamData, database.gender, active)
  )
  return Object.fromEntries(
    keys.map((key) => [key, views.flatMap((view) => view[key]?.target ?? [])])
  )
}

/** Everything that a team can have ticked */
export function teamConditions(
  database: ArtCharDatabase,
  teamId: string,
  /** In the order of the combo's team */
  members: CharacterKey[]
): Condition[] {
  const views = teamViews(database, teamId)
  const found: Condition[] = []
  const add = (
    { path, ...more }: Found,
    rest: Pick<Condition, 'owner' | 'place' | 'from' | 'set'>
  ) => {
    const id = [rest.owner ?? 'team', ...path].join('.')
    // The same box can be on a sheet twice
    if (!found.some((other) => other.id === id))
      found.push({ id, path, ...more, ...rest })
  }
  for (const [place, owner] of members.entries()) {
    const own = views[owner]
    const loadoutDatum = database.teams
      .get(teamId)
      ?.loadoutData.find(
        (datum) => database.teamChars.get(datum?.teamCharId)?.key === owner
      )
    const teamChar = database.teamChars.get(loadoutDatum?.teamCharId)
    if (!own?.length || !loadoutDatum || !teamChar) continue
    for (const condition of conditionsOf(
      Object.values(getCharSheet(owner, database.gender).talent).flatMap(
        (talent) => talent?.sections ?? []
      ),
      own
    ))
      add(condition, { owner, place, from: 'character' })
    const weapon = database.teams.getLoadoutWeapon(loadoutDatum)
    for (const condition of conditionsOf(
      getWeaponSheet(weapon.key)?.document ?? [],
      own
    ))
      add(condition, { owner, place, from: 'weapon' })
    const { artSetExclusion } = database.optConfigs.get(
      teamChar.optConfigId
    ) ?? { artSetExclusion: {} }
    for (const key of allArtifactSetKeys)
      for (const count of [2, 4] as const) {
        const worn = own[0].get(input.artSet[key]).value >= count
        // Optimize may still put these on
        if (!worn && artSetExclusion[key]?.includes(count)) continue
        for (const condition of conditionsOf(
          getArtSheet(key)?.setEffectDocument(count) ?? [],
          own
        ))
          add(condition, {
            owner,
            place,
            from: 'set',
            set: { key, count, worn },
          })
      }
  }
  const [first] = members.flatMap((key) => views[key]?.slice(0, 1) ?? [])
  if (!first) return found
  const shared = [
    ...resonanceSheets.flatMap((sheet) =>
      sheet.canShow(first) ? sheet.sections : []
    ),
    ...reactionConditionals,
  ]
  for (const condition of conditionsOf(shared, [first]))
    add(condition, { place: -1, from: 'team' })
  return found
}
