import { AddIcon } from '@genshin-optimizer/common/svgicons'
import { objPathValue } from '@genshin-optimizer/common/util'
import type { StatFilters } from '@genshin-optimizer/gi/db'
import {
  TeamCharacterContext,
  useDatabase,
  useOptConfig,
  useOptGoal,
} from '@genshin-optimizer/gi/db-ui'
import { DataContext, resolveInfo } from '@genshin-optimizer/gi/ui'
import type { CalcResult } from '@genshin-optimizer/gi/uidata'
import { Box, Button } from '@mui/material'
import { useCallback, useContext } from 'react'
import { useTranslation } from 'react-i18next'
import OptimizationTargetEditorList from './OptimizationTargetEditorList'
import { StepCard } from './StepCard'

/** Limits most players reach for, offered as one click */
const commonLimits = ['enerRech_', 'critRate_', 'eleMas']

export default function StatFilterCard({
  disabled = false,
}: {
  disabled?: boolean
}) {
  const { t } = useTranslation('shell')
  const {
    teamChar: { key: characterKey, optConfigId },
  } = useContext(TeamCharacterContext)
  const { data } = useContext(DataContext)
  const { statFilters: stored } = useOptConfig(optConfigId)!
  const {
    optConfig: { statFilters: shown },
  } = useOptGoal(optConfigId, characterKey)
  const statFilters = shown
  const database = useDatabase()
  const setStatFilters = useCallback(
    (statFilters: StatFilters) =>
      database.optConfigs.set(optConfigId, {
        statFilters: {
          // Keep the limits that are left out while damage is turned off
          ...Object.fromEntries(
            Object.entries(stored).filter(([path]) => !shown[path])
          ),
          ...statFilters,
        },
      }),
    [database, optConfigId, stored, shown]
  )
  const quickAdd = commonLimits.flatMap((key) => {
    const path = JSON.stringify(['basic', key])
    const node = objPathValue(data.getDisplay(), ['basic', key]) as
      | CalcResult
      | undefined
    if (!node?.info || statFilters[path]?.length) return []
    const { name, unit } = resolveInfo(node.info)
    // Start from the current build, so the first run never comes back empty
    const value = Math.floor(unit === '%' ? node.value * 100 : node.value)
    return [{ path, name, value }]
  })

  return (
    <StepCard title={t('opt.limits')} description={t('opt.limitsDesc')}>
      {!!Object.keys(statFilters).length && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <OptimizationTargetEditorList
            statFilters={statFilters}
            setStatFilters={setStatFilters}
            disabled={disabled}
          />
        </Box>
      )}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {quickAdd.map(({ path, name, value }) => (
          <Button
            key={path}
            size="small"
            startIcon={<AddIcon />}
            disabled={disabled}
            onClick={() =>
              setStatFilters({
                ...statFilters,
                [path]: [{ value, disabled: false }],
              })
            }
          >
            {name}
          </Button>
        ))}
        {!Object.keys(statFilters).length && (
          <OptimizationTargetEditorList
            statFilters={statFilters}
            setStatFilters={setStatFilters}
            disabled={disabled}
          />
        )}
      </Box>
    </StepCard>
  )
}
