import {
  CardThemed,
  SolidToggleButtonGroup,
} from '@genshin-optimizer/common/ui'
import { useDatabase, useDBMeta } from '@genshin-optimizer/gi/db-ui'
import { DatabaseCard, PageHeader } from '@genshin-optimizer/gi/ui'
import { Box, ToggleButton, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import LanguageCard from './LanguageCard'
import { StorageMeter } from './StorageMeter'

export default function PageSettings() {
  const { t } = useTranslation('shell')
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <PageHeader title={t('settings.title')} />
      <Box component="section">
        <Typography variant="h5" component="h2">
          {t('slots.title')}
        </Typography>
        <Typography
          sx={{ color: 'text.secondary', maxWidth: '70ch', mt: 0.5, mb: 2 }}
        >
          {t('slots.desc')}
        </Typography>
        <DatabaseCard />
      </Box>
      <CardThemed>
        <Row title={t('settings.language')} desc={t('settings.languageDesc')}>
          <LanguageCard />
        </Row>
        <Row title={t('settings.traveler')} desc={t('settings.travelerDesc')}>
          <TravelerToggle />
        </Row>
        <Row title={t('settings.storage')}>
          <StorageMeter />
        </Row>
      </CardThemed>
    </Box>
  )
}

function TravelerToggle() {
  const { t } = useTranslation('ui')
  const database = useDatabase()
  const { gender } = useDBMeta()
  return (
    <SolidToggleButtonGroup exclusive size="small" value={gender}>
      {(['F', 'M'] as const).map((value) => (
        <ToggleButton
          key={value}
          value={value}
          onClick={() => database.dbMeta.set({ gender: value })}
          sx={{ px: 2 }}
        >
          {t(`gender.${value}`)}
        </ToggleButton>
      ))}
    </SolidToggleButtonGroup>
  )
}

function Row({
  title,
  desc,
  children,
}: {
  title: string
  desc?: string
  children: ReactNode
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        p: 2.5,
        '& + &': { borderTop: '1px solid', borderColor: 'divider' },
      }}
    >
      <Box>
        <Typography component="h3" sx={{ fontWeight: 650 }}>
          {title}
        </Typography>
        {desc && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {desc}
          </Typography>
        )}
      </Box>
      {children}
    </Box>
  )
}
