import { characterSplash } from '@genshin-optimizer/gi/assets'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { useDBMeta } from '@genshin-optimizer/gi/db-ui'
import type { SxProps, Theme } from '@mui/material'
import { Box } from '@mui/material'
import { iconAsset } from '../../util'

/**
 * A character's wish artwork, placed so that their face lands on `at`.
 * Fills its closest positioned parent, which has to clip it.
 */
export function SplashArt({
  characterKey,
  height,
  at,
  sx,
}: {
  characterKey: CharacterKey
  /** Height of the whole artwork, such as "300%" of the parent */
  height: string
  /** [left, top] in percent of the parent */
  at: readonly [number, number]
  sx?: SxProps<Theme>
}) {
  const { gender } = useDBMeta()
  const splash = characterSplash(characterKey, gender)
  const [x, y] = splash?.focus ?? [50, 40]
  return (
    <Box
      component="img"
      src={splash?.src ?? iconAsset(characterKey, gender)}
      alt=""
      loading="lazy"
      sx={[
        {
          position: 'absolute',
          height: splash ? height : '100%',
          width: 'auto',
          maxWidth: 'none',
          left: `${at[0]}%`,
          top: `${at[1]}%`,
          transform: `translate(-${x}%, -${y}%)`,
          pointerEvents: 'none',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  )
}
