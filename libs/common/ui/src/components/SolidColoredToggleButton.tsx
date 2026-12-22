import type { Palette, ToggleButtonProps } from '@mui/material'
import { styled, ToggleButton } from '@mui/material'
import { toggleStyles } from './toggleStyles'

type SolidColoredToggleButtonPartial = {
  baseColor?: keyof Palette
  selectedColor?: keyof Palette
}
export type SolidColoredToggleButtonProps = SolidColoredToggleButtonPartial &
  ToggleButtonProps

export const SolidColoredToggleButton = styled(ToggleButton, {
  shouldForwardProp: (prop) => prop !== 'baseColor' && prop !== 'selectedColor',
})<SolidColoredToggleButtonPartial>(
  ({ theme, baseColor = 'secondary', selectedColor = 'success' }) => {
    return toggleStyles(theme, baseColor, selectedColor)
  }
)
