import { CardThemed } from '@genshin-optimizer/common/ui'
import { copyText } from '@genshin-optimizer/common/util'
import { DatabaseCard } from '@genshin-optimizer/gi/ui'
import { Box, Button, Typography } from '@mui/material'
import type { ErrorInfo, ReactNode } from 'react'
import { Component } from 'react'
import { useTranslation } from 'react-i18next'

/** Last resort: explain, offer a reload, and keep backups reachable. */
export default class ErrorBoundary extends Component<
  { children: ReactNode },
  { error?: Error }
> {
  public override state: { error?: Error } = {}

  public static getDerivedStateFromError(error: Error) {
    return { error }
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo)
  }

  public override render() {
    if (this.state.error) return <ErrorPage error={this.state.error} />
    return this.props.children
  }
}

function ErrorPage({ error }: { error: Error }) {
  const { t } = useTranslation('shell')
  const details = `${error.name}: ${error.message}\n${error.stack}`
  const reset = () => {
    if (!window.confirm(t('error.resetConfirm'))) return
    localStorage.clear()
    window.location.reload()
  }
  return (
    <Box
      sx={{
        maxWidth: 960,
        mx: 'auto',
        p: { xs: 2, sm: 4 },
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
      }}
    >
      <Box>
        <Typography variant="h4" component="h1">
          {t('error.title')}
        </Typography>
        <Typography sx={{ color: 'text.secondary', mt: 1, maxWidth: '65ch' }}>
          {t('error.body')}
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        <Button color="accent" onClick={() => window.location.reload()}>
          {t('error.reload')}
        </Button>
        <Button onClick={() => copyText(details)}>{t('error.copy')}</Button>
        <Button color="error" onClick={reset}>
          {t('error.reset')}
        </Button>
      </Box>
      <DatabaseCard readOnly />
      <CardThemed component="details" sx={{ p: 2 }}>
        <Typography component="summary" sx={{ cursor: 'pointer' }}>
          {t('error.details')}
        </Typography>
        <Box
          component="pre"
          sx={{
            overflowX: 'auto',
            fontSize: '0.8125rem',
            whiteSpace: 'pre-wrap',
          }}
        >
          {details}
        </Box>
      </CardThemed>
    </Box>
  )
}
