import { useDatabases } from '@genshin-optimizer/common/database-ui'
import { ArtCharDatabase } from '@genshin-optimizer/gi/db'
import { DatabaseContext } from '@genshin-optimizer/gi/db-ui'
import '@genshin-optimizer/gi/i18n' // import to load translations
import { themes } from '@genshin-optimizer/gi/theme'
import { CssBaseline, StyledEngineProvider, ThemeProvider } from '@mui/material'
import type { ComponentType } from 'react'
import { lazy, Suspense, useCallback, useMemo } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import ErrorBoundary from './ErrorBoundary'
import PageHome from './pages/PageHome'
import { Shell } from './shell/Shell'
import { useThemeMode } from './themeMode'

// biome-ignore lint/suspicious/noExplicitAny: page modules have varied props
const page = (load: () => Promise<unknown>) =>
  lazy(load as () => Promise<{ default: ComponentType<any> }>)

const PageOptimize = page(() => import('./pages/PageOptimize.js'))
const PageHelp = page(() => import('./pages/PageHelp.js'))
const PageArtifacts = page(() => import('@genshin-optimizer/gi/page-artifacts'))
const PageWeapons = page(() => import('@genshin-optimizer/gi/page-weapons'))
const PageArchive = page(() => import('@genshin-optimizer/gi/page-archive'))
const PageDocumentation = page(() => import('@genshin-optimizer/gi/page-doc'))
const PageScanner = page(() => import('@genshin-optimizer/gi/page-scanner'))
const PageCharacters = page(
  () => import('@genshin-optimizer/gi/page-characters')
)
const PageTeams = page(() => import('@genshin-optimizer/gi/page-teams'))
const PageExperimental = page(
  () => import('@genshin-optimizer/gi/page-experimental')
)
const PageLite = page(() =>
  import('@genshin-optimizer/gi/page-experimental').then(({ Lite }) => ({
    default: Lite,
  }))
)
const PageTeam = page(() => import('@genshin-optimizer/gi/page-team'))

export default function App() {
  const dbIndex = Number.parseInt(localStorage.getItem('dbIndex') || '1')
  const [databases, setDatabases] = useDatabases(
    ArtCharDatabase,
    dbIndex,
    'GONewTabDetection'
  )
  const setDatabase = useCallback(
    (index: number, db: ArtCharDatabase) => {
      const dbs = [...databases]
      dbs[index] = db
      setDatabases(dbs)
    },
    [databases, setDatabases]
  )
  const database = databases[dbIndex - 1]
  const dbContextObj = useMemo(
    () => ({ databases, setDatabases, database, setDatabase }),
    [databases, setDatabases, database, setDatabase]
  )
  return (
    <StyledEngineProvider injectFirst>
      <ThemeProvider theme={themes[useThemeMode()]}>
        <CssBaseline enableColorScheme />
        <DatabaseContext.Provider value={dbContextObj}>
          <Suspense fallback={null}>
            <ErrorBoundary>
              <HashRouter basename="/">
                <Shell>
                  <Routes>
                    <Route index element={<PageHome />} />
                    <Route path="/optimize" element={<PageOptimize />} />
                    <Route
                      path="/optimize/:characterKey"
                      element={<PageOptimize />}
                    />
                    <Route path="/artifacts" element={<PageArtifacts />} />
                    <Route path="/weapons" element={<PageWeapons />} />
                    <Route path="/characters/*" element={<PageCharacters />} />
                    <Route path="/teams/*">
                      <Route index element={<PageTeams />} />
                      <Route path=":teamId/*" element={<PageTeam />} />
                    </Route>
                    <Route path="/archive/*" element={<PageArchive />} />
                    <Route path="/lite" element={<PageLite />} />
                    {/* Its first name */}
                    <Route
                      path="/guide"
                      element={<Navigate to="/lite" replace />}
                    />
                    <Route path="/help" element={<PageHelp />} />
                    <Route
                      path="/experimental/*"
                      element={<PageExperimental />}
                    />
                    <Route path="/doc/*" element={<PageDocumentation />} />
                    <Route path="/scanner" element={<PageScanner />} />
                    {/* There used to be one for artifacts and one for weapons */}
                    <Route
                      path="/scanner/*"
                      element={<Navigate to="/scanner" replace />}
                    />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Shell>
              </HashRouter>
            </ErrorBoundary>
          </Suspense>
        </DatabaseContext.Provider>
      </ThemeProvider>
    </StyledEngineProvider>
  )
}
