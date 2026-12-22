import { CardThemed } from '@genshin-optimizer/common/ui'
import '@genshin-optimizer/gi/i18n'
import { themes } from '@genshin-optimizer/gi/theme'
import {
  Box,
  Button,
  CssBaseline,
  StyledEngineProvider,
  ThemeProvider,
  Typography,
} from '@mui/material'
import { Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { useThemeMode } from '../themeMode'

export default function NewTab() {
  return (
    <StyledEngineProvider injectFirst>
      <ThemeProvider theme={themes[useThemeMode()]}>
        <CssBaseline enableColorScheme />
        <Suspense fallback={null}>
          <Message />
        </Suspense>
      </ThemeProvider>
    </StyledEngineProvider>
  )
}

function Message() {
  const { t } = useTranslation('shell')
  return (
    <Box
      sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2 }}
    >
      <CardThemed sx={{ p: 4, maxWidth: 460 }}>
        <Typography variant="h5" component="h1">
          {t('newTab.title')}
        </Typography>
        <Typography sx={{ color: 'text.secondary', mt: 1, mb: 3 }}>
          {t('newTab.body')}
        </Typography>
        <Button color="accent" onClick={() => window.location.reload()}>
          {t('newTab.use')}
        </Button>
      </CardThemed>
    </Box>
  )
}
