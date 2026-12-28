import { TeamCharacterContext } from '@genshin-optimizer/gi/db-ui'
import { Box, Skeleton, Tab, Tabs } from '@mui/material'
import type { ReactNode } from 'react'
import { Suspense, useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, Route, Link as RouterLink, Routes } from 'react-router-dom'
import FormulaModal from './FormulaModal'
import { LoadoutHeader } from './LoadoutHeader'
import TabBuild from './Tabs/TabOptimize'
import TabOverview from './Tabs/TabOverview'
import TabTalent from './Tabs/TabTalent'
import TabTheorycraft from './Tabs/TabTheorycraft'
import TabUpopt from './Tabs/TabUpgradeOpt'

export default function Content({
  tab,
  aboveOptimize,
}: {
  tab?: string
  /** For the Experimental page */
  aboveOptimize?: ReactNode
}) {
  const {
    loadoutDatum: { buildTcId, buildType },
  } = useContext(TeamCharacterContext)
  const isTCBuild = !!buildTcId && buildType === 'tc'
  return (
    <>
      <FormulaModal />
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          mb: 1,
        }}
      >
        <CharacterTabs tab={tab} isTCBuild={isTCBuild} />
        <LoadoutHeader />
      </Box>
      <Suspense
        fallback={<Skeleton variant="rounded" width="100%" height={500} />}
      >
        <Routes>
          <Route
            path=""
            element={isTCBuild ? <TabTheorycraft /> : <TabOverview />}
          />
          <Route path="talent" element={<TabTalent />} />
          {!isTCBuild && (
            <Route
              path="optimize"
              element={
                <>
                  {aboveOptimize}
                  <TabBuild />
                </>
              }
            />
          )}
          {!isTCBuild && <Route path="upopt" element={<TabUpopt />} />}
          <Route path="*" element={<Navigate to="" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}

function CharacterTabs({
  tab,
  isTCBuild,
}: {
  tab?: string
  isTCBuild: boolean
}) {
  const { t } = useTranslation('page_character')
  const tabs = isTCBuild
    ? (['theorycraft', 'talent'] as const)
    : (['overview', 'talent', 'optimize', 'upopt'] as const)
  const first = tabs[0]
  const current = tabs.find((value) => value === tab) ?? first
  return (
    <Tabs
      value={current}
      variant="scrollable"
      scrollButtons="auto"
      allowScrollButtonsMobile
      sx={{ minHeight: 0, maxWidth: '100%' }}
    >
      {tabs.map((value) => (
        <Tab
          key={value}
          value={value}
          label={t(`tabs.${value}`)}
          component={RouterLink}
          nativeButton={false}
          to={value === first ? '' : value}
          sx={{ px: 1.75 }}
        />
      ))}
    </Tabs>
  )
}
