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
      <Typography variant="h4" component="h1">
        {title}
      </Typography>
      <Box
        aria-hidden
        sx={{
          width: 56,
          height: 2,
          background: `linear-gradient(90deg, transparent, ${tokens.active}, transparent)`,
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
