import { tokens } from '@genshin-optimizer/common/ui'
import type { BoxProps } from '@mui/material'
import { Box } from '@mui/material'

/** Strip along the bottom of an item card that says who is wearing it */
export function EquippedStrip({ sx, ...props }: BoxProps) {
  return (
    <Box
      sx={[
        {
          p: 0.75,
          minHeight: 52,
          display: 'flex',
          gap: 1,
          justifyContent: 'space-between',
          alignItems: 'center',
          bgcolor: tokens.surfaceSunken,
          borderTop: `1px solid ${tokens.line}`,
          '& .MuiButton-root': { minWidth: 36, height: 36, px: 0.75, py: 0 },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...props}
    />
  )
}
