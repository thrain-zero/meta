import { artSlotMainKeys } from '@genshin-optimizer/gi/consts'
import { TeamCharacterContext, useOptConfig } from '@genshin-optimizer/gi/db-ui'
import { SlotIcon } from '@genshin-optimizer/gi/svgicons'
import { ArtifactStatWithUnit } from '@genshin-optimizer/gi/ui'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Typography,
} from '@mui/material'
import { Fragment, useContext } from 'react'
import { useTranslation } from 'react-i18next'
import MainStatSelectionCard from './MainStatSelectionCard'

const slots = ['sands', 'goblet', 'circlet'] as const

/**
 * The accepted main stats, closed until opened. A choice still counts while
 * closed, so the header shows it.
 */
export default function MainStatAccordion({
  disabled,
}: {
  disabled?: boolean
}) {
  const { t } = useTranslation(['shell', 'artifact'])
  const {
    teamChar: { optConfigId },
  } = useContext(TeamCharacterContext)
  const { mainStatKeys } = useOptConfig(optConfigId)!
  const limited = slots.filter((slotKey) => {
    const { length } = mainStatKeys[slotKey]
    return length && length < artSlotMainKeys[slotKey].length
  })

  return (
    <Accordion
      disableGutters
      sx={{
        bgcolor: 'contentNormal.main',
        borderRadius: '12px !important',
        '&::before': { display: 'none' },
      }}
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Box>
          <Typography variant="h6" component="h2">
            {t('opt.artifacts')}
          </Typography>
          {limited.length ? (
            limited.map((slotKey) => (
              <Typography
                key={slotKey}
                variant="body2"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.75,
                  color: 'text.secondary',
                }}
              >
                <SlotIcon slotKey={slotKey} iconProps={{ fontSize: 'small' }} />
                <span>
                  {mainStatKeys[slotKey].map((statKey, i) => (
                    <Fragment key={statKey}>
                      {!!i && ', '}
                      <ArtifactStatWithUnit statKey={statKey} />
                    </Fragment>
                  ))}
                </span>
              </Typography>
            ))
          ) : (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {t('opt.anyMain')}
            </Typography>
          )}
        </Box>
      </AccordionSummary>
      <AccordionDetails
        sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}
      >
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('opt.mainHelp')}
        </Typography>
        <MainStatSelectionCard disabled={disabled} />
      </AccordionDetails>
    </Accordion>
  )
}
