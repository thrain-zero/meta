import type { RarityKey } from '@genshin-optimizer/gi/consts'
import { Box, Typography } from '@mui/material'
import type { ReactNode } from 'react'

/**
 * The top of an item card, laid out like the game's item details: the name on
 * a bar in the rarity color, then the artwork beside the main numbers.
 */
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
    <>
      <Box
        sx={{
          bgcolor: `rarity${rarity}.main`,
          color: '#fff',
          px: 1.5,
          py: 0.75,
          boxShadow: 'inset 0 0 0 2px rgba(0, 0, 0, 0.1)',
        }}
      >
        <Typography
          component="div"
          noWrap
          sx={{ fontWeight: 600, fontSize: '1.0625rem' }}
        >
          {title}
        </Typography>
      </Box>
      <Box
        className={`grad-${rarity}star`}
        sx={{
          position: 'relative',
          overflow: 'hidden',
          minHeight: 132,
          display: 'flex',
          color: '#fff',
        }}
      >
        {art}
        <Box
          sx={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            width: '62%',
            px: 1.5,
            py: 1,
            textAlign: 'left',
            textShadow: '0 1px 3px rgba(40, 28, 20, 0.55)',
            '& svg': { filter: 'drop-shadow(0 1px 1px rgba(60, 36, 16, 0.6))' },
          }}
        >
          {children}
        </Box>
      </Box>
    </>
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
        sx={{ color: 'rgba(255, 250, 240, 0.86)', lineHeight: 1.25 }}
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

/** Dark tag for the level, as under an item's name in the game */
export function LevelTag({ children }: { children: ReactNode }) {
  return (
    <Box
      component="span"
      sx={{
        bgcolor: '#3b4255',
        color: '#ece5d8',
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
