import type { ElementKey } from '@genshin-optimizer/gi/consts'
import type { Theme } from '@mui/material'
import { darken } from '@mui/material'

/** The colored sky behind a character on their attributes page in the game */
export function elementBackdrop(theme: Theme, element: ElementKey) {
  const { main } = theme.palette[element]
  return `radial-gradient(120% 90% at 72% 30%, ${darken(main, 0.22)}, ${darken(
    main,
    0.52
  )} 55%, ${darken(main, 0.72)})`
}
