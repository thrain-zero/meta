import { useDataManagerValues } from '@genshin-optimizer/common/database-ui'
import { objPathValue } from '@genshin-optimizer/common/util'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import {
  charKeyToLocGenderedCharKey,
  selectableCharacterKeys,
} from '@genshin-optimizer/gi/consts'
import type { ArtCharDatabase, LoadoutDatum } from '@genshin-optimizer/gi/db'
import { useDatabase, useDBMeta, useTeam } from '@genshin-optimizer/gi/db-ui'
import type { TeamData } from '@genshin-optimizer/gi/ui'
import type { NumNode } from '@genshin-optimizer/gi/wr'
import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { watchedBy } from './moves'
import type { FindCharacter } from './notation'
import { characterFinder } from './notation'
import type { ComboMember } from './typedCombos'
import { TypedCombos } from './typedCombos'

const stores: Record<string, TypedCombos | undefined> = {}
export function typedCombosOf(database: ArtCharDatabase): TypedCombos {
  const key = `experimental_combos_${database.storage.getDBIndex()}`
  stores[key] ??= new TypedCombos(key)
  return stores[key]
}

/** The combos typed for a team */
export function useTypedCombos(teamId: string) {
  const database = useDatabase()
  const store = typedCombosOf(database)
  const combos = useSyncExternalStore(store.follow, () => store.get(teamId))
  return { store, combos }
}

/** Forgets the combos of deleted teams */
export function useForgetOldCombos() {
  const database = useDatabase()
  useEffect(
    () => typedCombosOf(database).keepOnly(database.teams.keys),
    [database]
  )
}

/** Finds characters by the names a player types, in the page's language */
export function useCharacterFinder(team: CharacterKey[]): FindCharacter {
  const { t } = useTranslation('charNames_gen')
  const { gender } = useDBMeta()
  const teamKeys = team.join()
  return useMemo(
    () =>
      characterFinder(
        selectableCharacterKeys.map((key) => [
          key,
          t(`charNames_gen:${charKeyToLocGenderedCharKey(key, gender)}`),
        ]),
        teamKeys.split(',') as CharacterKey[]
      ),
    [t, gender, teamKeys]
  )
}

/** The team's characters, as far as a combo depends on them */
export function useComboMembers(
  teamId: string,
  teamData: TeamData | undefined
): ComboMember[] {
  const database = useDatabase()
  const { loadoutData } = useTeam(teamId) ?? { loadoutData: [] }
  // Constellations can change
  useDataManagerValues(database.chars)
  const members = JSON.stringify(
    loadoutData.flatMap((loadoutDatum): ComboMember[] => {
      const teamChar = database.teamChars.get(loadoutDatum?.teamCharId)
      if (!teamChar) return []
      const { key, conditional } = teamChar
      const data = teamData?.[key]?.target
      const isActive = (name: string) => {
        if (!name.includes('.')) return !!conditional[key]?.[name]
        const node: NumNode | undefined = objPathValue(
          data?.data[0]?.display,
          name.split('.')
        )
        return !!node && !!data && data.get(node).value > 0
      }
      return [
        {
          key,
          constellation: database.chars.get(key)?.constellation ?? 0,
          active: watchedBy(key).filter(isActive),
        },
      ]
    })
  )
  return useMemo(() => JSON.parse(members), [members])
}

/** Puts characters in the free places of a team */
export function addToTeam(
  database: ArtCharDatabase,
  teamId: string,
  characterKeys: CharacterKey[]
) {
  for (const key of characterKeys) {
    const slot = database.teams
      .get(teamId)
      ?.loadoutData.findIndex((loadoutDatum) => !loadoutDatum)
    if (slot === undefined || slot < 0) return
    // Make sure the character exists
    database.chars.getOrInit(key)
    const teamCharId =
      database.teamChars.keys.find(
        (id) => database.teamChars.get(id)?.key === key
      ) ?? database.teamChars.new(key)
    database.teams.set(teamId, (team) => {
      team.loadoutData[slot] = { teamCharId } as LoadoutDatum
    })
  }
}
