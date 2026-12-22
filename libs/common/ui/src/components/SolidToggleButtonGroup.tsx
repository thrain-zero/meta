import type { Palette, ToggleButtonGroupProps } from '@mui/material'
import { styled, ToggleButtonGroup } from '@mui/material'
import { toggleStyles } from './toggleStyles'

export type SolidToggleButtonGroupProps = SolidToggleButtonGroupPropsPartial &
  ToggleButtonGroupProps
type SolidToggleButtonGroupPropsPartial = {
  baseColor?: keyof Palette
  selectedColor?: keyof Palette
}

export const SolidToggleButtonGroup = styled(ToggleButtonGroup, {
  shouldForwardProp: (prop) => prop !== 'baseColor' && prop !== 'selectedColor',
})<SolidToggleButtonGroupPropsPartial>(
  ({ theme, baseColor = 'secondary', selectedColor = 'success' }) => {
    return {
      '& .MuiToggleButtonGroup-grouped': toggleStyles(
        theme,
        baseColor,
        selectedColor
      ),
    }
  }
)
