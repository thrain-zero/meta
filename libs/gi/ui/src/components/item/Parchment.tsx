import { parchmentTheme } from '@genshin-optimizer/gi/theme'
import type { BoxProps } from '@mui/material'
import { Box, ThemeProvider } from '@mui/material'

/** The lower half of an item card: ink on parchment, controls included */
export function Parchment({ sx, ...props }: BoxProps) {
  return (
    <ThemeProvider theme={parchmentTheme}>
      <Box
        sx={[
          { bgcolor: 'background.default', color: 'text.primary' },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
        {...props}
      />
    </ThemeProvider>
  )
}

/** Strip along the bottom that says who is wearing the item */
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
          bgcolor: '#f7e4bd',
          '& .MuiButton-root': { minWidth: 36, height: 36, px: 0.75, py: 0 },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...props}
    />
  )
}
