import { range } from '@genshin-optimizer/common/util'
import { SmolProgress } from '@genshin-optimizer/gi/ui'
import { Box, Link, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'

const sections = ['rolls', 'rv', 'maxRv', 'fodder', 'dupes'] as const

function RollColors() {
  return (
    <Box
      sx={{ display: 'flex', gap: 0.5, height: '1.25rem', mt: 1 }}
      aria-hidden
    >
      {range(1, 6).map((s) => (
        <SmolProgress color={`roll${s}.main`} key={s} value={(s / 6) * 100} />
      ))}
    </Box>
  )
}

export default function ArtifactInfoDisplay() {
  const { t } = useTranslation('shell')
  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, maxWidth: 680 }}
    >
      {sections.map((key) => (
        <Box key={key}>
          <Typography variant="h6">{t(`artInfo.${key}.title`)}</Typography>
          <Typography color="text.secondary">
            {t(`artInfo.${key}.text`)}
          </Typography>
          {key === 'rolls' && <RollColors />}
        </Box>
      ))}
      <Box>
        <Typography variant="h6">{t('artInfo.add.title')}</Typography>
        <Typography color="text.secondary">
          {t('artInfo.add.text')}{' '}
          <Link component={RouterLink} to="/scanner">
            {t('help.scanner')}
          </Link>
        </Typography>
      </Box>
    </Box>
  )
}
