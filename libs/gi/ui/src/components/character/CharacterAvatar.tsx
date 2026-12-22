import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { useDBMeta } from '@genshin-optimizer/gi/db-ui'
import { getCharEle } from '@genshin-optimizer/gi/stats'
import type { SxProps, Theme } from '@mui/material'
import { alpha, Box } from '@mui/material'
import { iconAsset } from '../../util'

/** Character portrait on a soft tint of their element */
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
  const element = getCharEle(characterKey)
  return (
    <Box
      component="img"
      src={iconAsset(characterKey, gender)}
      alt=""
      loading="lazy"
      sx={[
        (theme) => ({
          width: size,
          height: size,
          flexShrink: 0,
          borderRadius: 1.25,
          objectFit: 'cover',
          background: `linear-gradient(160deg, ${alpha(
            theme.palette[element].main,
            0.45
          )}, ${alpha(theme.palette[element].main, 0.12)})`,
        }),
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  )
}
