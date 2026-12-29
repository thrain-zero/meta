import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type {
  ArtCharDatabase,
  CustomTarget,
  Team,
  TeamCharacter,
} from '@genshin-optimizer/gi/db'
import { overlay } from '../combos/trialDatabase'
import type { UptimeCondition, Uptimes } from './uptimes'
import { casesOf, fieldPath } from './uptimes'

/**
 * The boxes that are different in a case, and who is on the field if it isn't
 * the first in the team. None: as they are ticked.
 */
type Changes = (Pick<UptimeCondition, 'owner' | 'path'> & { state: string })[]
/** Some of a member's hits, with the effects that they have */
export interface HitCase {
  /** The same for members who need the same calculation. '' for no changes. */
  id: string
  changes: Changes
  targets: CustomTarget[]
}

type Conditional = Record<string, Record<string, string> | undefined>
/** The state of a box now, '' when it isn't ticked */
export const boxOf = (
  database: ArtCharDatabase,
  teamId: string,
  {
    owner,
    path: [sheet, name],
  }: { owner?: CharacterKey; path: readonly [string, string] }
): string => {
  const team = database.teams.get(teamId)
  const conditional = owner
    ? team?.loadoutData
        .map((datum) => database.teamChars.get(datum?.teamCharId))
        .find((teamChar) => teamChar?.key === owner)?.conditional
    : team?.conditional
  return (conditional as Conditional | undefined)?.[sheet]?.[name] ?? ''
}

const isField = (path: readonly string[]) =>
  path[1] === fieldPath[1] && !path[0]

const membersOf = (database: ArtCharDatabase, teamId: string) =>
  database.teams
    .get(teamId)
    ?.loadoutData.flatMap(
      (datum) => database.teamChars.get(datum?.teamCharId)?.key ?? []
    ) ?? []

/** Splits the hits of the members by the effects that are active for them */
export function hitCases(
  database: ArtCharDatabase,
  teamId: string,
  combo: Partial<Record<CharacterKey, CustomTarget[]>>,
  uptimes: Uptimes | undefined
): Partial<Record<CharacterKey, HitCase[]>> {
  // A box that the player changed since counts the way the player wants it
  const counts = uptimes?.conditions.map(
    (condition) => boxOf(database, teamId, condition) === condition.box
  )
  return Object.fromEntries(
    Object.entries(combo).map(([key, targets]): [string, HitCase[]] => {
      const own = uptimes?.members[key as CharacterKey]
      if (!uptimes || !counts || !own)
        return [key, [{ id: '', changes: [], targets }]]
      const cases = new Map<string, HitCase>()
      const team = membersOf(database, teamId)
      const other = key === team[0] ? team[1] : (key as CharacterKey)
      own.cases.forEach((states, i) => {
        const changes = uptimes.conditions.flatMap(
          ({ owner, path, box }, c): Changes =>
            !counts[c] || states[c] === box
              ? []
              : isField(path)
                ? other
                  ? [{ path, state: other }]
                  : []
                : [{ owner, path, state: states[c] }]
        )
        const id = changes.length ? JSON.stringify(changes) : ''
        const found = targets.flatMap((target): CustomTarget[] => {
          const part = casesOf(own, target.path)[i]
          return part ? [{ ...target, weight: target.weight * part }] : []
        })
        const same = cases.get(id)
        if (same) same.targets.push(...found)
        else if (found.length) cases.set(id, { id, changes, targets: found })
      })
      return [key, [...cases.values()]]
    })
  )
}

/** The player's data, with some boxes changed */
export function withChanges(
  database: ArtCharDatabase,
  teamId: string,
  changes: Changes
): ArtCharDatabase {
  if (!changes.length) return database
  const change = <T extends { conditional: unknown }>(
    from: T,
    mine: Changes
  ): T => {
    if (!mine.length) return from
    const conditional = { ...(from.conditional as Conditional) }
    for (const { path, state } of mine) {
      const [sheet, name] = path
      const { [name]: _, ...others } = conditional[sheet] ?? {}
      conditional[sheet] = state ? { ...others, [name]: state } : others
    }
    return { ...from, conditional }
  }
  const { teams, teamChars } = database
  const active = changes.find(({ path }) => isField(path))?.state
  changes = changes.filter(({ path }) => !isField(path))
  return overlay(database, {
    teams: overlay(teams, {
      ...(active && {
        getActiveTeamChar: (id) =>
          id === teamId
            ? teams
                .get(id)
                ?.loadoutData.map((datum) => teamChars.get(datum?.teamCharId))
                .find((teamChar) => teamChar?.key === active)
            : teams.getActiveTeamChar(id),
      }),
      get: (id) => {
        const team = teams.get(id)
        return team && id === teamId
          ? change<Team>(
              team,
              changes.filter(({ owner }) => !owner)
            )
          : team
      },
    }),
    teamChars: overlay(teamChars, {
      get: (id) => {
        const teamChar = teamChars.get(id)
        return (
          teamChar &&
          change<TeamCharacter>(
            teamChar,
            changes.filter(({ owner }) => owner === teamChar.key)
          )
        )
      },
    }),
  })
}
