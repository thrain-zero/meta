import { SearchIcon } from '@genshin-optimizer/common/svgicons'
import { tokens } from '@genshin-optimizer/common/ui'
import { Box, ButtonBase, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import { brand } from '../brand'
import { Wordmark } from './Logo'
import type { NavItem } from './nav'
import { allNavItems } from './nav'
import { ThemeSwitch } from './ThemeSwitch'
import { useCurrentPage } from './useNavState'

/** Desktop navigation. Phones use the bars in MobileNav instead. */
export function TopBar({ onSearch }: { onSearch: () => void }) {
  const { t } = useTranslation(['shell', 'ui'])
  return (
    <Box
      component="header"
      sx={{
        display: { xs: 'none', md: 'block' },
        position: 'sticky',
        top: 0,
        zIndex: 'appBar',
        bgcolor: tokens.bar,
        backdropFilter: 'blur(12px)',
        borderBottom: `1px solid ${tokens.line}`,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          columnGap: { md: 0.75, lg: 1.5 },
          maxWidth: 1480,
          mx: 'auto',
          px: { md: 1.5, lg: 4, xl: 6 },
        }}
      >
        <Box
          component={RouterLink}
          to="/"
          aria-label={`${brand.name}: ${brand.longName}`}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            color: 'text.primary',
            textDecoration: 'none',
          }}
        >
          <Wordmark />
        </Box>
        <Box
          component="nav"
          aria-label={t('shell:nav.label')}
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: { md: 0, lg: 0.25, xl: 1 },
            flex: 1,
          }}
        >
          {allNavItems.map((item) => (
            <NavLink key={item.value} item={item} />
          ))}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <ButtonBase
            onClick={onSearch}
            aria-label={t('shell:search.open')}
            title="Ctrl K"
            sx={{
              gap: 1,
              px: { md: 1, lg: 1.5 },
              height: 38,
              borderRadius: 8,
              color: 'text.secondary',
              border: `1px solid ${tokens.line}`,
              bgcolor: tokens.tint,
              '&:hover': {
                color: 'text.primary',
                borderColor: tokens.accentLine,
              },
            }}
          >
            <SearchIcon fontSize="small" />
            <Typography
              sx={{ fontSize: 14, display: { md: 'none', lg: 'block' } }}
            >
              {t('shell:search.short')}
            </Typography>
            <Box
              component="kbd"
              sx={{
                display: 'none',
                '@media (min-width: 1400px)': { display: 'block' },
                font: 'inherit',
                fontSize: 11,
                ml: 1,
                px: 0.6,
                py: 0.15,
                borderRadius: 0.5,
                border: `1px solid ${tokens.lineStrong}`,
              }}
            >
              Ctrl K
            </Box>
          </ButtonBase>
          <ThemeSwitch />
        </Box>
      </Box>
    </Box>
  )
}

function NavLink({ item }: { item: NavItem }) {
  const { t } = useTranslation(['shell', 'ui'])
  const active = useCurrentPage() === item.value
  return (
    <ButtonBase
      component={RouterLink}
      to={item.to}
      data-tour={`nav-${item.value}`}
      aria-current={active ? 'page' : undefined}
      sx={{
        position: 'relative',
        minHeight: { md: 60, lg: 70 },
        px: { md: 0.65, lg: 1.25, xl: 1.5 },
        fontSize: { md: '0.84375rem', lg: '0.96875rem' },
        fontWeight: 600,
        color: active ? tokens.accentText : tokens.textSoft,
        '&:hover': { color: tokens.accentText, bgcolor: tokens.tint },
        ...(active && {
          background: `linear-gradient(transparent 30%, ${tokens.tint})`,
          '&::after': {
            content: '""',
            position: 'absolute',
            bottom: 0,
            insetInline: 4,
            height: 2,
            background: `linear-gradient(90deg, transparent, ${tokens.active} 30% 70%, transparent)`,
          },
          '&::before': {
            content: '""',
            position: 'absolute',
            bottom: -2,
            width: 7,
            height: 7,
            transform: 'rotate(45deg)',
            bgcolor: tokens.active,
          },
        }),
      }}
    >
      {t(item.i18nKey as 'shell:nav.home')}
    </ButtonBase>
  )
}
