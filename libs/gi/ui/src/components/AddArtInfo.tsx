import { Alert, Link } from '@mui/material'
import { Trans, useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'

export function AddArtInfo() {
  const { t } = useTranslation('artifact')
  return (
    <Alert severity="info" variant="filled">
      <Trans t={t} i18nKey={'noArtifacts'}>
        {"Looks like you haven't added any artifacts yet. If you want, the "}
        <Link
          component={RouterLink}
          to="/scanner"
          sx={{
            color: 'warning.main',
            fontFamily: 'inherit',
          }}
        >
          video scanner
        </Link>
        {' can read them from a recording of your bag!'}
      </Trans>
    </Alert>
  )
}
