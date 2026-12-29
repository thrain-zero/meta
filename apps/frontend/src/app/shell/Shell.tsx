import { ScrollTop, tokens, useTitle } from '@genshin-optimizer/common/ui'
import { Box, Link, Skeleton, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { Suspense, useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import { brand } from '../brand'
import landscape from '../pages/mondstadt.webp'
import { Tour } from '../tour/Tour'
import { MobileTabBar, MobileTopBar, mobileNavHeight } from './MobileNav'
import { QuickSearch } from './QuickSearch'
import { TopBar } from './TopBar'

export function Shell({ children }: { children: ReactNode }) {
  useTitle()
  const [searching, setSearching] = useState(false)
  const openSearch = useCallback(() => setSearching(true), [])
  const closeSearch = useCallback(() => setSearching(false), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        setSearching((s) => !s)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Start each page at the top, but keep position while switching tabs or
  // opening editors inside the same page.
  const { pathname } = useLocation()
  const home = pathname === '/'
  const section = pathname.split('/').slice(0, 3).join('/')
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [section])

  return (
    <Box
      sx={{
        minHeight: '100vh',
        color: 'text.primary',
        ...(!home && {
          '&::before': {
            content: '""',
            position: 'absolute',
            inset: '0 0 auto',
            height: 'clamp(320px, 32vw, 520px)',
            background: `url(${landscape}) center / cover`,
            maskImage: 'linear-gradient(#000 25%, transparent)',
            opacity: (theme) => (theme.palette.mode === 'dark' ? 0.25 : 0.12),
            pointerEvents: 'none',
            zIndex: -1,
          },
        }),
      }}
    >
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          pb: {
            xs: `calc(${mobileNavHeight}px + env(safe-area-inset-bottom))`,
            md: 0,
          },
        }}
      >
        <Box id="back-to-top-anchor" />
        <TopBar onSearch={openSearch} />
        <MobileTopBar onSearch={openSearch} />
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            width: '100%',
            maxWidth: home ? 'none' : 1480,
            mx: 'auto',
            px: home ? 0 : { xs: 1.5, sm: 3 },
            py: home ? 0 : { xs: 2, sm: 3 },
          }}
        >
          <Suspense
            fallback={
              <Skeleton
                variant="rounded"
                sx={{ width: '100%', height: '60vh' }}
              />
            }
          >
            {children}
          </Suspense>
        </Box>
        <Footer />
      </Box>
      <MobileTabBar />
      <Suspense fallback={null}>
        <QuickSearch open={searching} onClose={closeSearch} />
      </Suspense>
      <ScrollTop />
      <Tour />
    </Box>
  )
}

function Footer() {
  const { t } = useTranslation('shell')
  return (
    <Box
      component="footer"
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 1,
        px: { xs: 2, sm: 3, xl: 4 },
        py: 2,
        color: 'text.secondary',
        borderTop: `1px solid ${tokens.line}`,
      }}
    >
      <Typography variant="caption">
        {t('footer.disclaimer', { name: brand.name })}
      </Typography>
      <Link component={RouterLink} to="/help" variant="caption" color="inherit">
        {t('footer.credits')}
      </Link>
    </Box>
  )
}
