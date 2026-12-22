import { CardThemed } from '@genshin-optimizer/common/ui'
import { Box, Typography } from '@mui/material'
import type { ReactNode } from 'react'

/** One stage of setting up an optimization */
export function StepCard({
  title,
  description,
  children,
}: {
  title: ReactNode
  description?: ReactNode
  children: ReactNode
}) {
  return (
    <CardThemed
      component="section"
      sx={{
        p: { xs: 1.5, sm: 2 },
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
      }}
    >
      <Box>
        <Typography variant="h6" component="h2">
          {title}
        </Typography>
        {description && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {description}
          </Typography>
        )}
      </Box>
      {children}
    </CardThemed>
  )
}
