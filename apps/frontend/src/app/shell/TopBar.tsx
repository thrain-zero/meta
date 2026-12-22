import { SearchIcon } from '@genshin-optimizer/common/svgicons'
import { tokens } from '@genshin-optimizer/common/ui'
import { Box, ButtonBase, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import { brand } from '../brand'
import { Logo } from './Logo'
import type { NavItem } from './nav'
import { allNavItems } from './nav'
import { ThemeSwitch } from './ThemeSwitch'
import { useCurrentPage } from './useNavState'

/** From here on the pages fit beside the name; below it they get a second row */
const oneRow = '@media (min-width: 1280px)'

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
          columnGap: 2,
          rowGap: 0.75,
          maxWidth: 1480,
          mx: 'auto',
          px: 3,
          py: 1,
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
          <Logo size={44} />
          <Box>
            <Typography
              component="span"
              sx={{
                display: 'block',
                fontWeight: 700,
                fontSize: '1.375rem',
                lineHeight: 1,
              }}
            >
              {brand.name}
            </Typography>
            <Typography
              component="span"
              sx={{
                display: 'block',
                fontSize: '0.8125rem',
                lineHeight: 1.2,
                color: 'text.secondary',
                mt: 0.25,
                [oneRow]: { width: 185 },
              }}
            >
              {brand.longName}
            </Typography>
          </Box>
        </Box>
        <Box
          component="nav"
          aria-label={t('shell:nav.label')}
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 0.75,
            order: 3,
            width: '100%',
            [oneRow]: { order: 0, width: 'auto' },
          }}
        >
          {allNavItems.map((item) => (
            <NavLink key={item.value} item={item} />
          ))}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <ButtonBase
            onClick={onSearch}
            aria-label={t('shell:search.open')}
            title="Ctrl K"
            sx={{
              gap: 1,
              px: 1.25,
              height: 38,
              borderRadius: 1,
              color: 'text.secondary',
              '&:hover': { color: 'text.primary', bgcolor: 'action.hover' },
            }}
          >
            <SearchIcon fontSize="small" />
            <Typography variant="body2">{t('shell:search.short')}</Typography>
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
      aria-current={active ? 'page' : undefined}
      sx={{
        gap: 0.75,
        height: 38,
        px: 1.25,
        borderRadius: 1,
        fontSize: '0.9375rem',
        fontWeight: 700,
        color: active ? tokens.accentText : tokens.textSoft,
        bgcolor: tokens.surface,
        border: `1px solid ${active ? tokens.active : tokens.lineStrong}`,
        '& svg, & .menu-symbol': { fontSize: 21 },
        '&:hover': { color: tokens.accentText, borderColor: tokens.active },
      }}
    >
      {item.icon}
      {t(item.i18nKey as 'shell:nav.home')}
    </ButtonBase>
  )
}
