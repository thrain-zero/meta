import { SearchIcon } from '@genshin-optimizer/common/svgicons'
import { displayFont, tokens } from '@genshin-optimizer/common/ui'
import { Box, ButtonBase, Typography, useMediaQuery } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import { brand } from '../brand'
import { Logo } from './Logo'
import type { NavItem } from './nav'
import { navGroups } from './nav'
import { useCurrentPage, useInventoryCounts } from './useNavState'

/** Wide enough to spell out the full list beside the content */
const wideQuery = '(min-width: 1200px)'

/**
 * Desktop navigation. Wide screens get a full list; medium screens get a
 * narrow rail that still spells every destination out under its icon.
 */
export function Sidebar({ onSearch }: { onSearch: () => void }) {
  const wide = useMediaQuery(wideQuery, { noSsr: true })
  const { t } = useTranslation(['shell', 'ui'])
  return (
    <Box
      component="nav"
      aria-label={t('shell:nav.label')}
      sx={{
        display: { xs: 'none', md: 'flex' },
        flexDirection: 'column',
        gap: 0.25,
        position: 'sticky',
        top: 0,
        height: '100vh',
        overflowY: 'auto',
        scrollbarWidth: 'none',
        width: wide ? 256 : 104,
        flexShrink: 0,
        px: wide ? 1.5 : 1,
        py: 2,
        bgcolor: tokens.rail,
        borderRight: `1px solid ${tokens.line}`,
      }}
    >
      <Box
        component={RouterLink}
        to="/"
        aria-label={`${brand.name}: ${brand.longName}`}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: wide ? 'flex-start' : 'center',
          gap: 1.25,
          px: wide ? 1 : 0,
          pb: 1.5,
          borderRadius: 1,
          color: 'text.primary',
          textDecoration: 'none',
        }}
      >
        <Logo size={46} />
        <Box sx={{ display: wide ? 'block' : 'none', minWidth: 0 }}>
          <Typography
            variant="h5"
            component="span"
            sx={{
              display: 'block',
              fontFamily: displayFont,
              fontSize: '1.625rem',
              letterSpacing: '0.06em',
              lineHeight: 1,
            }}
          >
            {brand.name}
          </Typography>
          <Typography
            component="span"
            sx={{
              display: 'block',
              fontSize: '0.875rem',
              lineHeight: 1.25,
              color: 'text.secondary',
              mt: 0.25,
            }}
          >
            {brand.longName}
          </Typography>
        </Box>
      </Box>

      <ButtonBase
        onClick={onSearch}
        aria-label={t('shell:search.open')}
        sx={{
          display: 'flex',
          justifyContent: wide ? 'flex-start' : 'center',
          gap: 1,
          px: 1.25,
          py: 1,
          mb: 1,
          borderRadius: 1,
          color: 'text.secondary',
          border: `1px solid ${tokens.lineStrong}`,
          '&:hover': { color: 'text.primary', bgcolor: 'action.hover' },
        }}
      >
        <SearchIcon fontSize="small" />
        <Typography
          variant="body2"
          sx={{ display: wide ? 'block' : 'none', flexGrow: 1 }}
          align="left"
        >
          {t('shell:search.short')}
        </Typography>
        <Typography
          component="kbd"
          variant="caption"
          sx={{
            display: wide ? 'block' : 'none',
            fontFamily: 'inherit',
            opacity: 0.8,
          }}
        >
          Ctrl K
        </Typography>
      </ButtonBase>

      {navGroups.map(({ i18nKey, items }, i) => (
        <Box key={i18nKey ?? i} sx={{ mb: wide ? 1 : 0.5 }}>
          {i18nKey && (
            <Typography
              variant="caption"
              sx={{
                display: wide ? 'block' : 'none',
                px: 1.25,
                pt: 1,
                pb: 0.5,
                color: 'text.secondary',
              }}
            >
              {t(i18nKey as 'shell:nav.inventory')}
            </Typography>
          )}
          {items.map((item) => (
            <SidebarLink key={item.value} item={item} wide={wide} />
          ))}
        </Box>
      ))}
    </Box>
  )
}

function SidebarLink({ item, wide }: { item: NavItem; wide: boolean }) {
  const { t } = useTranslation(['shell', 'ui'])
  const active = useCurrentPage() === item.value
  const counts = useInventoryCounts()
  return (
    <ButtonBase
      component={RouterLink}
      to={item.to}
      aria-current={active ? 'page' : undefined}
      sx={{
        display: 'flex',
        width: '100%',
        flexDirection: wide ? 'row' : 'column',
        justifyContent: wide ? 'flex-start' : 'center',
        gap: wide ? 1.5 : 0.25,
        px: wide ? 1.25 : 0.25,
        py: wide ? 1 : 0.75,
        borderRadius: 1,
        color: active ? 'text.primary' : 'text.secondary',
        bgcolor: active ? 'rgba(245, 207, 133, 0.14)' : 'transparent',
        '& svg': { color: active ? 'accent.main' : 'inherit', fontSize: 25 },
        '&:hover': {
          color: 'text.primary',
          bgcolor: active ? 'rgba(245, 207, 133, 0.18)' : 'action.hover',
        },
      }}
    >
      {item.icon}
      <Box
        sx={{
          flexGrow: wide ? 1 : 0,
          minWidth: 0,
          maxWidth: '100%',
          textAlign: wide ? 'left' : 'center',
        }}
      >
        <Typography
          noWrap
          sx={{
            fontWeight: active ? 650 : 550,
            fontSize: wide ? '1.0625rem' : '0.875rem',
          }}
        >
          {t(item.i18nKey as 'shell:nav.home')}
        </Typography>
      </Box>
      {item.count && (
        <Typography
          variant="caption"
          sx={{
            display: wide ? 'block' : 'none',
            color: 'text.secondary',
          }}
        >
          {counts[item.count]}
        </Typography>
      )}
    </ButtonBase>
  )
}
