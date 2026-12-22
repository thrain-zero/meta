import { CardThemed } from '@genshin-optimizer/common/ui'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import DocumentScannerIcon from '@mui/icons-material/DocumentScanner'
import { Box, ButtonBase, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'

/** The way to the scanner apps, shown on Home and Help. */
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
        <DocumentScannerIcon />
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
