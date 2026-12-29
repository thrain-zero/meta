import { ExpandMoreIcon } from '@genshin-optimizer/common/svgicons'
import { PageHeader } from '@genshin-optimizer/gi/ui'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Link,
  Typography,
} from '@mui/material'
import { Trans, useTranslation } from 'react-i18next'
import { brand } from '../brand'
import { ScannerLink } from '../ScannerLink'

declare const __VERSION__: string
const topics = [
  'start',
  'goal',
  'team',
  'loadout',
  'buffs',
  'slow',
  'data',
  'move',
] as const

export default function PageHelp() {
  const { t } = useTranslation('shell')
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        maxWidth: 860,
        mx: 'auto',
      }}
    >
      <PageHeader title={t('nav.help')} description={t('help.desc')} />
      <ScannerLink />
      <Box component="section">
        <Typography variant="h5" component="h2" sx={{ mb: 1 }}>
          {t('help.questions')}
        </Typography>
        {topics.map((topic) => (
          <Accordion
            key={topic}
            disableGutters
            sx={{
              bgcolor: 'contentNormal.main',
              '&::before': { bgcolor: 'divider' },
            }}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography sx={{ fontWeight: 600 }}>
                {t(`help.${topic}.q`)}
              </Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography sx={{ color: 'text.secondary', maxWidth: '70ch' }}>
                {t(`help.${topic}.a`)}
              </Typography>
            </AccordionDetails>
          </Accordion>
        ))}
      </Box>
      <Box component="section">
        <Typography variant="h5" component="h2" sx={{ mb: 1 }}>
          {t('help.about')}
        </Typography>
        <Typography
          variant="body2"
          sx={{ color: 'text.secondary', maxWidth: '75ch' }}
        >
          {t('help.aboutBody', { name: brand.name })}{' '}
          <Trans
            t={t}
            i18nKey="help.aboutLicense"
            values={{ version: __VERSION__ }}
          >
            Based on the open source Genshin Optimizer, under the
            <Link href="./LICENSE.txt" target="_blank">
              MIT License
            </Link>
            .
          </Trans>{' '}
          {t('help.aboutModel')}{' '}
          <Trans t={t} i18nKey="help.aboutSim">
            Counted with gcsim, under the
            <Link href="assets/gcsim/LICENSE.txt" target="_blank">
              GNU AGPL
            </Link>
            .<Link href="assets/gcsim/source.tar.gz">Source code</Link>
          </Trans>
        </Typography>
      </Box>
    </Box>
  )
}
