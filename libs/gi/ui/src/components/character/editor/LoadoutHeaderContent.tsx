import {
  DashboardCustomizeIcon,
  InfoIcon,
  PersonIcon,
  SettingsIcon,
} from '@genshin-optimizer/common/svgicons'
import { BootstrapTooltip } from '@genshin-optimizer/common/ui'
import { useDatabase, useOptGoal } from '@genshin-optimizer/gi/db-ui'
import { Box, CardContent, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { OptimizationIcon } from '../../../consts'
import { OptimizationTargetDisplay } from './OptimizationTargetDisplay'
export function LoadoutHeaderContent({
  teamCharId,
  showSetting = false,
  children,
}: {
  teamCharId: string
  showSetting?: boolean
  children?: ReactNode
}) {
  const { t } = useTranslation('loadout')
  const database = useDatabase()
  const { key, name, description, optConfigId, customMultiTargets } =
    database.teamChars.get(teamCharId)!
  const {
    optConfig: { optimizationTarget },
  } = useOptGoal(optConfigId, key)

  return (
    <CardContent
      sx={{ display: 'flex', flexDirection: 'column', gap: 1, width: '100%' }}
    >
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
        <PersonIcon />
        <Typography variant="h6">{name}</Typography>
        {!!description && (
          <BootstrapTooltip title={<Typography>{description}</Typography>}>
            <InfoIcon />
          </BootstrapTooltip>
        )}

        {showSetting && <SettingsIcon sx={{ ml: 'auto' }} />}
      </Box>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <DashboardCustomizeIcon />
        <Typography>
          {t('loadoutHeader.mltTargets')}
          <strong>{customMultiTargets.length}</strong>
        </Typography>
      </Box>
      {optimizationTarget && (
        <Typography sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <OptimizationIcon />
          <Box>{t('loadoutHeader.optTarget')}</Box>
          <OptimizationTargetDisplay
            customMultiTargets={customMultiTargets}
            optimizationTarget={optimizationTarget}
          />
        </Typography>
      )}
      {children}
    </CardContent>
  )
}
