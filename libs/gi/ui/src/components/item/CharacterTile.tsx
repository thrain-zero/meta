import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { getCharEle } from '@genshin-optimizer/gi/stats'
import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import { elementBackdrop } from './elementBackdrop'
import { SplashArt } from './SplashArt'
import { TileLabel, tileArtSx } from './TileLabel'

/** Portrait tile from the wish artwork, with a parchment label under it */
export function CharacterTile({
  characterKey,
  label,
  detail,
}: {
  characterKey: CharacterKey
  label: ReactNode
  detail?: ReactNode
}) {
  return (
    <Box
      className="character-tile"
      sx={{
        width: '100%',
        borderRadius: 1.25,
        overflow: 'hidden',
        bgcolor: '#ece5d8',
        position: 'relative',
        '&::after': {
          content: '""',
          position: 'absolute',
          inset: 0,
          borderRadius: 'inherit',
          pointerEvents: 'none',
          transition: 'box-shadow 0.15s',
        },
        'a:hover &::after, button:hover &::after': {
          boxShadow: 'inset 0 0 0 3px #ece5d8, inset 0 0 0 5px #e3c88f',
        },
      }}
    >
      <Box
        sx={(theme) => ({
          ...tileArtSx,
          position: 'relative',
          aspectRatio: '5 / 6',
          background: elementBackdrop(theme, getCharEle(characterKey)),
        })}
      >
        <SplashArt characterKey={characterKey} height="235%" at={[50, 42]} />
      </Box>
      <TileLabel sx={{ fontSize: '0.875rem', py: 0.375 }}>
        {label}
        {detail && (
          <Box
            component="span"
            sx={{ display: 'block', fontWeight: 500, color: '#5f6373' }}
          >
            {detail}
          </Box>
        )}
      </TileLabel>
    </Box>
  )
}
