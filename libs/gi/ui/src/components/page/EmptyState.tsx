import { CardThemed } from '@genshin-optimizer/common/ui'
import { Box, Typography } from '@mui/material'
import type { ReactNode } from 'react'

export function EmptyState({
  icon,
  title,
  children,
  actions,
}: {
  icon?: ReactNode
  title: ReactNode
  children?: ReactNode
  actions?: ReactNode
}) {
  return (
    <CardThemed
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 1,
        px: 3,
        py: 6,
        '& > svg': { fontSize: 36, color: 'text.secondary' },
      }}
    >
      {icon}
      <Typography variant="h6">{title}</Typography>
      {children && (
        <Typography
          component="div"
          sx={{ color: 'text.secondary', maxWidth: '56ch' }}
        >
          {children}
        </Typography>
      )}
      {actions && (
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 1,
            mt: 1.5,
          }}
        >
          {actions}
        </Box>
      )}
    </CardThemed>
  )
}
