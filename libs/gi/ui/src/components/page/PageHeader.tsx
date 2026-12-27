import { tokens } from '@genshin-optimizer/common/ui'
import { Box, Typography } from '@mui/material'
import type { ReactNode } from 'react'

/** Title, one line of help, and the page's main actions. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 1.25,
        pt: { xs: 0.5, sm: 1 },
        pb: 1,
      }}
    >
      <Typography
        variant="h4"
        component="h1"
        sx={{
          fontSize: 'clamp(1.625rem, 3.4vw, 2.25rem)',
          textWrap: 'balance',
        }}
      >
        {title}
      </Typography>
      <Box
        aria-hidden
        sx={{
          width: 160,
          height: 1.5,
          display: 'grid',
          placeItems: 'center',
          background: `linear-gradient(90deg, transparent, ${tokens.active} 40%, transparent 46% 54%, ${tokens.active} 60%, transparent)`,
          '&::before': {
            content: '""',
            width: 8,
            height: 8,
            bgcolor: tokens.active,
            transform: 'translateY(-3px) rotate(45deg)',
          },
        }}
      />
      {description && (
        <Typography sx={{ color: 'text.secondary', maxWidth: '68ch' }}>
          {description}
        </Typography>
      )}
      {actions && (
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 1,
          }}
        >
          {actions}
        </Box>
      )}
    </Box>
  )
}
