import type { ElementKey } from '@genshin-optimizer/gi/consts'
import type { Theme } from '@mui/material'
import { alpha } from '@mui/material'

/** A pale glow in the color of the character's element */
export const elementBackdrop = (theme: Theme, element: ElementKey) =>
  `radial-gradient(90% 70% at 50% 30%, ${alpha(
    theme.palette[element].main,
    0.2
  )}, transparent), ${theme.palette.background.paper}`
