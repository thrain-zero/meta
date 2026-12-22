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
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 2,
        pb: 1.5,
        mb: 0.5,
        borderBottom: '1px solid',
        borderImage: `linear-gradient(90deg, ${tokens.accent}, ${tokens.line} 45%, transparent) 1`,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant="h4"
          component="h1"
          sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}
        >
          <Star />
          <span>{title}</span>
        </Typography>
        {description && (
          <Typography
            sx={{ color: 'text.secondary', maxWidth: '68ch', mt: 0.5 }}
          >
            {description}
          </Typography>
        )}
      </Box>
      {actions && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>{actions}</Box>
      )}
    </Box>
  )
}

/** The four-pointed star the game sets beside its menu titles */
function Star() {
  return (
    <Box
      component="svg"
      viewBox="0 0 24 24"
      aria-hidden
      sx={{ width: 26, height: 26, flexShrink: 0, fill: tokens.accent }}
    >
      <path d="M12 0c1 7.2 4.8 11 12 12-7.2 1-11 4.8-12 12-1-7.2-4.8-11-12-12C7.2 11 11 7.2 12 0Z" />
    </Box>
  )
}
