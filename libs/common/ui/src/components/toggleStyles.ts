import type { Palette, PaletteColor, Theme } from '@mui/material'
import { alpha } from '@mui/material'
import { activeColor, textShade, tokens } from '../theme'

/**
 * Filter-style toggles: "off" is a quiet outline, "on" is a soft tint with an
 * inset ring, so state never depends on hue alone.
 */
export function toggleStyles(
  theme: Theme,
  baseColor: keyof Palette,
  selectedColor: keyof Palette
) {
  const selected = theme.palette[selectedColor] as PaletteColor
  const base = theme.palette[baseColor] as PaletteColor
  const plain = selectedColor === 'success'
  const tint = plain ? activeColor : selected.main
  return {
    '&': {
      backgroundColor: alpha(base.main, 0.02),
      color: theme.palette.text.secondary,
    },
    '&:hover': { backgroundColor: alpha(tint, 0.1) },
    '&.Mui-selected': {
      backgroundColor: alpha(tint, plain ? 0.13 : 0.2),
      color: plain ? tokens.accentText : textShade(theme, selected),
      boxShadow: `inset 0 0 0 1px ${alpha(tint, 0.55)}`,
    },
    '&.Mui-selected:hover': {
      backgroundColor: alpha(tint, plain ? 0.18 : 0.28),
    },
    '&.Mui-disabled:not(.Mui-selected)': { opacity: 0.5 },
    // Exclusive groups disable the current choice so it cannot be unpicked;
    // it is still the active one and has to look that way.
    '&.Mui-selected.Mui-disabled': {
      color: plain ? tokens.accentText : textShade(theme, selected),
      borderColor: theme.palette.divider,
    },
  }
}
