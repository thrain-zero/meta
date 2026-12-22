import { MenuIcon, SearchIcon } from '@genshin-optimizer/common/svgicons'
import { tokens } from '@genshin-optimizer/common/ui'
import {
  Box,
  ButtonBase,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import { brand } from '../brand'
import { Logo } from './Logo'
import { archive, help, mobileTabs, teams, weapons } from './nav'
import { ThemeSwitch } from './ThemeSwitch'
import { useCurrentPage, useInventoryCounts } from './useNavState'

export const mobileNavHeight = 64
const moreItems = [weapons, teams, archive, help]

export function MobileTopBar({ onSearch }: { onSearch: () => void }) {
  const { t } = useTranslation('shell')
  return (
    <Box
      component="header"
      sx={{
        display: { xs: 'flex', md: 'none' },
        alignItems: 'center',
        gap: 0.25,
        px: 1.5,
        py: 0.75,
        position: 'sticky',
        top: 0,
        zIndex: 'appBar',
        backdropFilter: 'blur(12px)',
        bgcolor: tokens.bar,
        borderBottom: `1px solid ${tokens.line}`,
      }}
    >
      <Box
        component={RouterLink}
        to="/"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          flexGrow: 1,
          color: 'text.primary',
          textDecoration: 'none',
        }}
      >
        <Logo size={42} />
        <Box sx={{ minWidth: 0 }}>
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
            }}
          >
            {brand.longName}
          </Typography>
        </Box>
      </Box>
      <IconButton
        onClick={onSearch}
        aria-label={t('search.open')}
        color="inherit"
      >
        <SearchIcon />
      </IconButton>
      <ThemeSwitch />
    </Box>
  )
}

export function MobileTabBar() {
  const { t } = useTranslation(['shell', 'ui'])
  const page = useCurrentPage()
  const counts = useInventoryCounts()
  const [open, setOpen] = useState(false)
  const inMore = moreItems.some(({ value }) => value === page)
  return (
    <>
      <Box
        component="nav"
        aria-label={t('shell:nav.label')}
        sx={{
          display: { xs: 'grid', md: 'none' },
          gridTemplateColumns: 'repeat(5, 1fr)',
          position: 'fixed',
          insetInline: 0,
          bottom: 0,
          zIndex: 'appBar',
          pb: 'env(safe-area-inset-bottom)',
          bgcolor: tokens.bar,
          backdropFilter: 'blur(12px)',
          borderTop: `1px solid ${tokens.line}`,
        }}
      >
        {mobileTabs.map(({ value, to, icon, i18nKey }) => (
          <TabButton
            key={value}
            active={page === value}
            icon={icon}
            label={t(i18nKey as 'shell:nav.home')}
            to={to}
          />
        ))}
        <TabButton
          active={inMore}
          icon={<MenuIcon />}
          label={t('shell:nav.more')}
          onClick={() => setOpen(true)}
        />
      </Box>
      <Drawer
        anchor="bottom"
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{
          paper: {
            sx: {
              borderRadius: '16px 16px 0 0',
              pb: 'env(safe-area-inset-bottom)',
            },
          },
        }}
      >
        <List>
          {moreItems.map(({ value, to, icon, i18nKey, count }) => (
            <ListItemButton
              key={value}
              component={RouterLink}
              to={to}
              selected={page === value}
              onClick={() => setOpen(false)}
              sx={{ minHeight: 52 }}
            >
              <ListItemIcon sx={{ fontSize: 25, color: 'text.primary' }}>
                {icon}
              </ListItemIcon>
              <ListItemText primary={t(i18nKey as 'shell:nav.home')} />
              {count && (
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {counts[count]}
                </Typography>
              )}
            </ListItemButton>
          ))}
        </List>
      </Drawer>
    </>
  )
}

function TabButton({
  active,
  icon,
  label,
  to,
  onClick,
}: {
  active: boolean
  icon: ReactNode
  label: string
  to?: string
  onClick?: () => void
}) {
  const link = to !== undefined ? { component: RouterLink, to } : {}
  return (
    <ButtonBase
      {...link}
      onClick={onClick}
      aria-current={active && to !== undefined ? 'page' : undefined}
      sx={{
        minWidth: 0,
        height: mobileNavHeight,
        flexDirection: 'column',
        gap: 0.25,
        color: active ? tokens.accentText : 'text.secondary',
        '& svg, & .menu-symbol': { fontSize: 25 },
      }}
    >
      {icon}
      <Typography
        noWrap
        sx={{ fontSize: '0.8125rem', maxWidth: '100%', fontWeight: 600 }}
      >
        {label}
      </Typography>
    </ButtonBase>
  )
}
