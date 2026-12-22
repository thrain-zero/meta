import { CardThemed, shade, tokens } from '@genshin-optimizer/common/ui'
import { artifactAsset, imgAssets } from '@genshin-optimizer/gi/assets'
import type { ArtifactSlotKey } from '@genshin-optimizer/gi/consts'
import type { ICachedArtifact } from '@genshin-optimizer/gi/db'
import { StatIcon } from '@genshin-optimizer/gi/svgicons'
import { Box } from '@mui/material'
import { TileLabel, tileArtSx } from '../item/TileLabel'
import { ArtifactTooltip } from './ArtifactTooltip'

export function ArtifactCardPico({
  artifactObj: art,
  slotKey: key,
}: {
  artifactObj: ICachedArtifact | undefined
  slotKey: ArtifactSlotKey
}) {
  // Blank artifact slot icon
  if (!art)
    return (
      <CardThemed
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          height: '100%',
          borderRadius: 1,
          boxShadow: 'none',
          border: `1px dashed ${tokens.lineStrong}`,
          bgcolor: 'rgba(20, 24, 38, 0.25)',
        }}
      >
        <Box sx={{ width: '100%', pb: '100%', position: 'relative' }}>
          <Box
            sx={{
              position: 'absolute',
              width: '52%',
              height: '52%',
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
              opacity: 0.6,
            }}
            component="img"
            src={imgAssets.slot[key]}
          />
        </Box>
      </CardThemed>
    )

  // Actual artifact icon + info
  const { mainStatKey, rarity, level } = art

  return (
    <ArtifactTooltip art={art}>
      <CardThemed
        sx={{
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          borderRadius: 1,
          bgcolor: '#ece5d8',
          boxShadow: 'none',
        }}
      >
        <Box
          className={`grad-${rarity}star`}
          sx={{ ...tileArtSx, position: 'relative', aspectRatio: '1' }}
        >
          <Box
            component="img"
            alt=""
            src={artifactAsset(art.setKey, art.slotKey)}
            sx={{ display: 'block', width: '100%', height: '100%' }}
          />
          <Box
            sx={{
              position: 'absolute',
              top: 1,
              left: 1,
              display: 'grid',
              placeItems: 'center',
              width: 18,
              height: 18,
              borderRadius: '50%',
              fontSize: '0.8125rem',
              color: '#fff',
              bgcolor: shade(0.6),
            }}
          >
            <StatIcon
              statKey={mainStatKey}
              iconProps={{ fontSize: 'inherit' }}
            />
          </Box>
        </Box>
        <TileLabel>+{level}</TileLabel>
      </CardThemed>
    </ArtifactTooltip>
  )
}
