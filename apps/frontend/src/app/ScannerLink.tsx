import {
  ArrowForwardIcon,
  VideoCameraIcon,
} from '@genshin-optimizer/common/svgicons'
import { CardThemed } from '@genshin-optimizer/common/ui'
import { Box, ButtonBase, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'

/** The way to the video scanner, shown on Home and Help. */
export function ScannerLink() {
  const { t } = useTranslation('shell')
  return (
    <CardThemed>
      <ButtonBase
        component={RouterLink}
        to="/scanner"
        sx={{
          width: '100%',
          p: 2,
          gap: 2,
          textAlign: 'left',
          color: 'text.primary',
          '&:hover': { bgcolor: 'action.hover' },
        }}
      >
        <VideoCameraIcon sx={{ fontSize: 30, color: 'accent.main' }} />
        <Box sx={{ flexGrow: 1 }}>
          <Typography sx={{ fontWeight: 650 }}>{t('help.scanner')}</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t('help.scannerDesc')}
          </Typography>
        </Box>
        <ArrowForwardIcon fontSize="small" />
      </ButtonBase>
    </CardThemed>
  )
}
