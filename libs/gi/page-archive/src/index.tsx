import { AnvilIcon } from '@genshin-optimizer/common/svgicons'
import { CardThemed } from '@genshin-optimizer/common/ui'
import { FlowerIcon } from '@genshin-optimizer/gi/svgicons'
import { PageHeader } from '@genshin-optimizer/gi/ui'
import { People } from '@mui/icons-material'
import { Box, Skeleton, Tab, Tabs } from '@mui/material'
import type { ReactElement } from 'react'
import { Suspense, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Navigate,
  Route,
  Link as RouterLink,
  Routes,
  useMatch,
} from 'react-router-dom'
import TabArtifact from './TabArtifact'
import TabCharacter from './TabCharacter'
import TabWeapon from './TabWeapon'

type ArchiveTab = {
  i18Key: string
  icon: ReactElement
  value: string
  to: string
}
const artifacts: ArchiveTab = {
  i18Key: 'tabs.artifacts',
  icon: <FlowerIcon />,
  value: 'artifacts',
  to: '/artifacts',
}
const weapons: ArchiveTab = {
  i18Key: 'tabs.weapons',
  icon: <AnvilIcon />,
  value: 'weapons',
  to: '/weapons',
}

const characters: ArchiveTab = {
  i18Key: 'tabs.characters',
  icon: <People />,
  value: 'characters',
  to: '/characters',
}

const tabs = [artifacts, weapons, characters] as const
const tabValues = tabs.map(({ value }) => value)
export default function PageArchive() {
  const { t } = useTranslation(['ui', 'shell'])

  const {
    params: { tab: tabRaw },
  } = useMatch({ path: '/archive/:tab', end: false }) ?? {
    params: {},
  }
  const tab = useMemo(() => {
    const tab = tabValues.find((tv) => tv === tabRaw)
    return tab ?? 'artifacts'
  }, [tabRaw])

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <PageHeader
        title={t('ui:tabs.archive')}
        description={t('shell:archive.desc')}
      />
      <Tabs
        value={tab}
        sx={{ borderBottom: '1px solid', borderColor: 'divider' }}
      >
        {tabs.map(({ i18Key, icon, value, to }) => (
          <Tab
            icon={icon}
            iconPosition="start"
            value={value}
            key={value}
            label={t(`ui:${i18Key}`)}
            component={RouterLink}
            nativeButton={false}
            to={`/archive${to}`}
          />
        ))}
      </Tabs>
      <CardThemed>
        <Suspense
          fallback={<Skeleton variant="rounded" width="100%" height={1000} />}
        >
          <Routes>
            <Route path="artifacts" element={<TabArtifact />} />
            <Route path="weapons" element={<TabWeapon />} />
            <Route path="characters" element={<TabCharacter />} />
            <Route path="*" element={<Navigate to="artifacts" replace />} />
          </Routes>
        </Suspense>
      </CardThemed>
    </Box>
  )
}
