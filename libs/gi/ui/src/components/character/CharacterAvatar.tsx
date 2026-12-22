import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { useDBMeta } from '@genshin-optimizer/gi/db-ui'
import { getCharStat } from '@genshin-optimizer/gi/stats'
import type { SxProps, Theme } from '@mui/material'
import { Box } from '@mui/material'
import { iconAsset } from '../../util'

/** Character portrait on their rarity color */
export function CharacterAvatar({
  characterKey,
  size = 48,
  sx,
}: {
  characterKey: CharacterKey
  size?: number | string
  sx?: SxProps<Theme>
}) {
  const { gender } = useDBMeta()
  return (
    <Box
      component="img"
      src={iconAsset(characterKey, gender)}
      alt=""
      className={`grad-${getCharStat(characterKey).rarity}star`}
      loading="lazy"
      sx={[
        {
          width: size,
          height: size,
          flexShrink: 0,
          borderRadius: 1,
          borderBottomRightRadius: '26%',
          objectFit: 'cover',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  )
}
