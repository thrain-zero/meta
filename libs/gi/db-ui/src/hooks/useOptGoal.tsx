import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { goalConfig } from '@genshin-optimizer/gi/db'
import { useCallback, useMemo } from 'react'
import { useCharMeta } from './useCharMeta'
import { useDatabase } from './useDatabase'
import { useOptConfig } from './useOptConfig'

/**
 * The optimizer settings of a loadout, with the goal and limits that count for
 * this character (see `goalConfig`), and a way to change the goal.
 */
export function useOptGoal(optConfigId: string, characterKey: CharacterKey) {
  const database = useDatabase()
  const { statsOnly } = useCharMeta(characterKey)
  const stored = useOptConfig(optConfigId)!
  const optConfig = useMemo(
    () => goalConfig(stored, statsOnly),
    [stored, statsOnly]
  )
  const setGoal = useCallback(
    (target: string[]) =>
      database.optConfigs.set(
        optConfigId,
        statsOnly ? { statTarget: target } : { optimizationTarget: target }
      ),
    [database, optConfigId, statsOnly]
  )
  return { optConfig, statsOnly, setGoal }
}
