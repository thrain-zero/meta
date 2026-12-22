import { PageHeader } from '@genshin-optimizer/gi/ui'
import { Box } from '@mui/material'
import { useTranslation } from 'react-i18next'
import EXPCalc from './EXPCalc'
import ResinCounter from './ResinCounter'
import TeyvatTime from './TeyvatTime'

export default function PageTools() {
  const { t } = useTranslation(['shell', 'ui'])
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <PageHeader title={t('ui:tabs.tools')} description={t('tools.desc')} />
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: '1fr 1fr' },
          gap: 2,
        }}
      >
        <ResinCounter />
        <TeyvatTime />
      </Box>
      <EXPCalc />
    </Box>
  )
}
