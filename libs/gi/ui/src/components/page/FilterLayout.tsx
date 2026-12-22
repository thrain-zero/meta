import { CloseIcon, FilterListIcon } from '@genshin-optimizer/common/svgicons'
import { CardThemed } from '@genshin-optimizer/common/ui'
import {
  Badge,
  Box,
  Button,
  Drawer,
  IconButton,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

/**
 * Inventory layout. Filters sit beside the results on wide screens and slide
 * in from a button everywhere else, so results are always visible first.
 */
export function FilterLayout({
  filters,
  activeCount,
  onReset,
  toolbar,
  resultLabel,
  onTop,
  children,
}: {
  filters: ReactNode
  /** how many filters currently narrow the list */
  activeCount: number
  onReset: () => void
  toolbar: ReactNode
  resultLabel: string
  /** few enough filters to stay in view above the results */
  onTop?: boolean
  children: ReactNode
}) {
  const { t } = useTranslation('shell')
  const theme = useTheme()
  const wide = useMediaQuery(theme.breakpoints.up('lg'), { noSsr: true })
  const [open, setOpen] = useState(false)

  const resetButton = (
    <Button
      size="small"
      variant="text"
      onClick={onReset}
      disabled={!activeCount}
    >
      {t('filters.reset')}
    </Button>
  )

  if (onTop)
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 1.25,
          }}
        >
          {filters}
          {!!activeCount && resetButton}
        </Box>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1,
          }}
        >
          {toolbar}
        </Box>
        {children}
      </Box>
    )

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          lg: '288px minmax(0, 1fr)',
        },
        gap: 2.5,
        alignItems: 'start',
      }}
    >
      {wide && (
        <CardThemed
          component="aside"
          sx={{
            position: 'sticky',
            top: 80,
            maxHeight: 'calc(100vh - 96px)',
            overflowY: 'auto',
            p: 2,
          }}
        >
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              mb: 1,
            }}
          >
            <Typography variant="h6" component="h2">
              {t('filters.title')}
            </Typography>
            {resetButton}
          </Box>
          {filters}
        </CardThemed>
      )}
      <Box
        sx={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}
      >
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1,
          }}
        >
          {!wide && (
            <Badge badgeContent={activeCount} color="primary">
              <Button
                startIcon={<FilterListIcon />}
                onClick={() => setOpen(true)}
              >
                {t('filters.title')}
              </Button>
            </Badge>
          )}
          {toolbar}
        </Box>
        {children}
      </Box>
      {!wide && (
        <Drawer
          open={open}
          onClose={() => setOpen(false)}
          slotProps={{
            paper: {
              sx: { width: 'min(420px, 92vw)', bgcolor: 'contentNormal.main' },
            },
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              px: 2,
              py: 1.5,
            }}
          >
            <Typography variant="h6" component="h2" sx={{ flexGrow: 1 }}>
              {t('filters.title')}
            </Typography>
            {resetButton}
            <IconButton
              onClick={() => setOpen(false)}
              aria-label={t('common.close')}
            >
              <CloseIcon />
            </IconButton>
          </Box>
          <Box sx={{ px: 2, pb: 2, overflowY: 'auto', flexGrow: 1 }}>
            {filters}
          </Box>
          <Box sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider' }}>
            <Button color="accent" fullWidth onClick={() => setOpen(false)}>
              {t('filters.show', { results: resultLabel })}
            </Button>
          </Box>
        </Drawer>
      )}
    </Box>
  )
}

/** A labelled group of controls inside the filter panel */
export function FilterSection({
  title,
  children,
}: {
  title: ReactNode
  children: ReactNode
}) {
  return (
    <Box
      role="group"
      sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, py: 1 }}
    >
      <Typography
        variant="body2"
        component="h3"
        sx={{ color: 'text.secondary', fontWeight: 600 }}
      >
        {title}
      </Typography>
      {children}
    </Box>
  )
}
