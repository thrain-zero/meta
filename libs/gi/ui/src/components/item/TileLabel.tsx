import {
  type AscensionKey,
  isAscendedAtCap,
} from '@genshin-optimizer/gi/consts'
import type { SxProps, Theme } from '@mui/material'
import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import { LevelText } from '../AscendedStar'

/** The line under the picture of an inventory tile */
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
          color: 'text.primary',
          textAlign: 'center',
          fontSize: '0.8125rem',
          fontWeight: 600,
          lineHeight: 1.45,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          px: 0.25,
          container: 'tile / inline-size',
        }),
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Box>
  )
}

/** The level for a tile. On the smallest ones, the star takes the room of "Lv.". */
export function TileLevel(props: { level: number; ascension: AscensionKey }) {
  const starred = isAscendedAtCap(props.level, props.ascension)
  return (
    <>
      <Box
        component="span"
        sx={
          starred
            ? { '@container tile (max-width: 48px)': { display: 'none' } }
            : undefined
        }
      >
        Lv.
      </Box>
      <LevelText {...props} />
    </>
  )
}
