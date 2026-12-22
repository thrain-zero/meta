import { TeamCharacterContext, useDatabase } from '@genshin-optimizer/gi/db-ui'
import CheckroomIcon from '@mui/icons-material/Checkroom'
import TuneIcon from '@mui/icons-material/Tune'
import { Box, Button, Tooltip } from '@mui/material'
import type { ReactNode } from 'react'
import { useContext, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BuildsEditorModal } from './BuildsEditorModal'
import { LoadoutEditorModal } from './LoadoutEditorModal'

/** Shows, and lets you change, which loadout and which build is active */
export function LoadoutHeader() {
  const { teamChar, loadoutDatum } = useContext(TeamCharacterContext)
  const database = useDatabase()
  const { t } = useTranslation('shell')
  const [open, setOpen] = useState<'loadout' | 'build' | undefined>()
  const onClose = () => setOpen(undefined)

  return (
    <Box sx={{ display: 'flex', gap: 1, minWidth: 0, flexWrap: 'wrap' }}>
      <LoadoutEditorModal open={open === 'loadout'} onClose={onClose} />
      <BuildsEditorModal open={open === 'build'} onClose={onClose} />
      <Tooltip title={t('team.loadoutHelp')}>
        <PickerButton
          label={t('team.loadout')}
          value={teamChar.name}
          icon={<TuneIcon />}
          onClick={() => setOpen('loadout')}
        />
      </Tooltip>
      <Tooltip title={t('team.buildHelp')}>
        <PickerButton
          label={t('team.build')}
          value={database.teams.getActiveBuildName(loadoutDatum)}
          icon={<CheckroomIcon />}
          onClick={() => setOpen('build')}
        />
      </Tooltip>
    </Box>
  )
}

function PickerButton({
  label,
  value,
  icon,
  ...props
}: {
  label: string
  value: ReactNode
  icon: ReactNode
  onClick: () => void
}) {
  return (
    <Button size="small" startIcon={icon} sx={{ maxWidth: 260 }} {...props}>
      <Box
        component="span"
        sx={{ color: 'text.secondary', fontWeight: 500, mr: 0.75 }}
      >
        {label}
      </Box>
      <Box
        component="span"
        sx={{
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {value}
      </Box>
    </Button>
  )
}
