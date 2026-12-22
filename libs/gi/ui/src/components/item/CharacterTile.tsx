import { tokens } from '@genshin-optimizer/common/ui'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { useDBMeta } from '@genshin-optimizer/gi/db-ui'
import { getCharEle, getCharStat } from '@genshin-optimizer/gi/stats'
import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import { iconAsset } from '../../util'
import { ElementSymbol, WeaponTypeSymbol } from './Symbols'
import { TileLabel } from './TileLabel'

/** White card with a portrait, the name in the element's color and symbols */
export function CharacterTile({
  characterKey,
  label,
  detail,
}: {
  characterKey: CharacterKey
  label: ReactNode
  /** short line above the portrait */
  detail?: ReactNode
}) {
  const { gender } = useDBMeta()
  const element = getCharEle(characterKey)
  return (
    <Box
      sx={{
        width: '100%',
        height: '100%',
        borderRadius: 1.5,
        bgcolor: 'background.paper',
        border: `1px solid ${tokens.lineStrong}`,
        px: 0.75,
        py: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 0.5,
        transition: 'border-color 0.15s',
        'a:hover &, button:hover &': { borderColor: tokens.active },
      }}
    >
      {detail && <TileLabel sx={{ fontSize: '0.9375rem' }}>{detail}</TileLabel>}
      <Box
        component="img"
        src={iconAsset(characterKey, gender)}
        alt=""
        loading="lazy"
        sx={{ width: '82%', maxWidth: 112, aspectRatio: '1' }}
      />
      <TileLabel
        sx={{
          width: '100%',
          color: `${element}.main`,
          fontSize: '1rem',
          fontWeight: 700,
        }}
      >
        {label}
      </TileLabel>
      <Box sx={{ display: 'flex', gap: 0.5 }}>
        <ElementSymbol element={element} size={28} />
        <WeaponTypeSymbol
          type={getCharStat(characterKey).weaponType}
          size={28}
        />
      </Box>
    </Box>
  )
}
