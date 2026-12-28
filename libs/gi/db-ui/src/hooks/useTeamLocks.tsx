import { useDataManagerValues } from '@genshin-optimizer/common/database-ui'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type { LockedTeam, OptConfig } from '@genshin-optimizer/gi/db'
import { getLockedTeams } from '@genshin-optimizer/gi/db'
import { useCallback, useContext, useMemo, useState } from 'react'
import { CharacterContext, TeamCharacterContext } from '../contexts'
import { useDatabase } from './useDatabase'
import { useOptConfig } from './useOptConfig'

type IgnoredLocks = Pick<OptConfig, 'ignoreTeamLocks' | 'ignoredTeamLocks'>
const noIgnored: IgnoredLocks = { ignoreTeamLocks: false, ignoredTeamLocks: [] }

export type TeamLocks = IgnoredLocks & {
  lockedTeams: LockedTeam[]
  /** which locked team keeps an item from this character, by item id */
  lockedBy: Partial<Record<string, LockedTeam>>
  setIgnored: (ignored: Partial<IgnoredLocks>) => void
}

/** Locked teams, kept up to date. See `getLockedTeams`. */
export function useLockedTeams(characterKey?: CharacterKey, teamId?: string) {
  const database = useDatabase()
  const teams = useDataManagerValues(database.teams)
  const teamChars = useDataManagerValues(database.teamChars)
  const chars = useDataManagerValues(database.chars)
  const builds = useDataManagerValues(database.builds)
  return useMemo(() => {
    // The gear of a team depends on all of these
    void [teams, teamChars, chars, builds]
    return getLockedTeams(database, characterKey, teamId)
  }, [database, characterKey, teamId, teams, teamChars, chars, builds])
}

/**
 * What locked teams keep from a character, minus the locks that the player
 * chose to ignore. That choice is part of the optimizer settings, or lasts as
 * long as the component where there are none (outside of a team).
 */
export function useTeamLocks(
  characterKey: CharacterKey | undefined,
  teamId?: string,
  optConfigId?: string
): TeamLocks {
  const database = useDatabase()
  const lockedTeams = useLockedTeams(characterKey, teamId)
  const optConfig = useOptConfig(optConfigId ?? '')
  const [local, setLocal] = useState(noIgnored)
  const { ignoreTeamLocks, ignoredTeamLocks } = optConfig ?? local

  const lockedBy = useMemo(() => {
    if (ignoreTeamLocks) return {}
    return Object.fromEntries(
      lockedTeams
        .filter(({ teamId }) => !ignoredTeamLocks.includes(teamId))
        .flatMap((team) => team.itemIds.map((id) => [id, team]))
    )
  }, [lockedTeams, ignoreTeamLocks, ignoredTeamLocks])
  const setIgnored = useCallback(
    (ignored: Partial<IgnoredLocks>) => {
      if (optConfigId) database.optConfigs.set(optConfigId, ignored)
      else setLocal((local) => ({ ...local, ...ignored }))
    },
    [database, optConfigId]
  )
  return {
    lockedTeams,
    lockedBy,
    ignoreTeamLocks,
    ignoredTeamLocks,
    setIgnored,
  }
}

/** `useTeamLocks` for the character that is being edited. */
export function useCurrentTeamLocks() {
  const { teamId, teamChar } = useContext(TeamCharacterContext)
  const { character } = useContext(CharacterContext)
  return useTeamLocks(
    teamChar.key ?? character?.key,
    teamId,
    teamChar.optConfigId
  )
}
