import { tokens } from '@genshin-optimizer/common/ui'
import type { RarityKey } from '@genshin-optimizer/gi/consts'
import { Box, Typography } from '@mui/material'
import type { ReactNode } from 'react'

/** The top of an item card: its name in the rarity color, numbers and picture */
export function ItemBanner({
  rarity,
  title,
  art,
  children,
}: {
  rarity: RarityKey
  title: ReactNode
  art: ReactNode
  children: ReactNode
}) {
  return (
    <Box sx={{ px: 1.5, pt: 1.25, pb: 1 }}>
      <Typography
        component="div"
        noWrap
        sx={{
          color: `rarity${rarity}.main`,
          fontWeight: 700,
          fontSize: '1.0625rem',
          textAlign: 'left',
        }}
      >
        {title}
      </Typography>
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          minHeight: 124,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            flexGrow: 1,
            minWidth: 0,
            pt: 0.5,
            textAlign: 'left',
          }}
        >
          {children}
        </Box>
        <Box
          sx={{
            width: 112,
            flexShrink: 0,
            position: 'relative',
            alignSelf: 'center',
            height: 112,
          }}
        >
          {art}
        </Box>
      </Box>
    </Box>
  )
}

/** Name of a stat over its value, as on the banner of an item */
export function BannerStat({
  label,
  value,
  big,
}: {
  label: ReactNode
  value: ReactNode
  big?: boolean
}) {
  return (
    <Box sx={{ maxWidth: '100%' }}>
      <Typography
        variant="caption"
        component="div"
        noWrap
        sx={{ color: 'text.secondary', lineHeight: 1.25 }}
      >
        {label}
      </Typography>
      <Typography
        component="div"
        sx={{
          fontWeight: 700,
          fontSize: big ? '1.625rem' : '1.125rem',
          lineHeight: 1.12,
        }}
      >
        {value}
      </Typography>
    </Box>
  )
}

/** Navy tag for a level or refinement */
export function LevelTag({ children }: { children: ReactNode }) {
  return (
    <Box
      component="span"
      sx={{
        bgcolor: tokens.tile,
        color: tokens.tileInk,
        borderRadius: 1,
        px: 1,
        py: 0.25,
        fontSize: '0.9375rem',
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </Box>
  )
}
