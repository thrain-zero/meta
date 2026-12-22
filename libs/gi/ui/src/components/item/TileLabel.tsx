import type { SxProps, Theme } from '@mui/material'
import { Box } from '@mui/material'
import type { ReactNode } from 'react'

/** Rounds the lower corner of a tile's artwork over its parchment label */
export const tileArtSx = {
  borderBottomRightRadius: '26%',
  overflow: 'hidden',
} as const

/** The parchment strip under the artwork of an inventory tile */
export function TileLabel({
  children,
  sx,
}: {
  children: ReactNode
  sx?: SxProps<Theme>
}) {
  return (
    <Box
      sx={[
        (theme) => ({
          // Buttons do not pass their font on to plain elements
          fontFamily: theme.typography.fontFamily,
          color: '#3b4255',
          textAlign: 'center',
          fontSize: '0.8125rem',
          fontWeight: 600,
          lineHeight: 1.45,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          px: 0.25,
        }),
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Box>
  )
}
