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
import { customTargetNode } from '@genshin-optimizer/gi/wr'
import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { watchedBy } from './moves'
import type { FindCharacter } from './notation'
import { characterFinder, readCombo } from './notation'
import { countReactions, reactionRequest, sharedReactions } from './reactions'
import type { ComboMember, TypedCombo } from './typedCombos'
import { hitTargets, TypedCombos } from './typedCombos'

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

/** Simulates combos whose reactions are not known yet, in the background */
export function useCountReactions(
  teamId: string,
  combos: TypedCombo[],
  team: ComboMember[],
  find: FindCharacter
) {
  const store = typedCombosOf(useDatabase())
  useEffect(() => {
    // Not after every letter
    const timer = setTimeout(async () => {
      for (const { id, text, seconds, reactions } of combos) {
        const request = reactionRequest(readCombo(text, find), team, seconds)
        if (!request) continue
        const known =
          reactions?.id === request.id && reactions.failed !== 'load'
        if (known) continue
        const counts = await countReactions(request)
        const failedAgain =
          reactions?.id === request.id && counts.failed === 'load'
        if (!failedAgain) store.setSimulated(teamId, id, { reactions: counts })
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [store, teamId, combos, team, find])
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
  const members = JSON.stringify(comboMembers(database, loadoutData, teamData))
  return useMemo(() => JSON.parse(members), [members])
}

/** The same without waiting for React, for work in several steps */
export function comboMembers(
  database: ArtCharDatabase,
  loadoutData: (LoadoutDatum | undefined)[],
  teamData: TeamData | undefined
): ComboMember[] {
  return loadoutData.flatMap((loadoutDatum): ComboMember[] => {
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
        power: Object.fromEntries(
          sharedReactions.flatMap((name) => {
            const display = data?.data[0]?.display
            if (!data || !display?.['reaction']?.[name]) return []
            const [target] = hitTargets([
              { path: ['reaction', name], count: 1, reacted: {} },
            ])
            const node = customTargetNode(display, target, 'avgHit')
            return [[name, Math.round(data.get(node).value)]]
          })
        ),
      },
    ]
  })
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
