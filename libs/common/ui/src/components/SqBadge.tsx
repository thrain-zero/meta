import type { ButtonBaseProps, Palette, Theme } from '@mui/material'
import { ButtonBase, styled } from '@mui/material'
import type { HTMLAttributes } from 'react'
import { softColors, tokens } from '../theme'

interface ColorTextProps extends HTMLAttributes<HTMLSpanElement> {
  color?: keyof Palette
}

const badgeStyle = (theme: Theme, color: string) => ({
  display: 'inline-block',
  padding: '.3em .5em',
  lineHeight: 1,
  textAlign: 'center' as const,
  whiteSpace: 'nowrap' as const,
  verticalAlign: 'baseline',
  borderRadius: '.4em',
  fontWeight: 600,
  ...softColors(theme, color),
})

export const SqBadge = styled('span', {
  name: 'SqBadge',
  slot: 'Root',
})<ColorTextProps>(({ theme, color = 'primary' }) => badgeStyle(theme, color))

/** A badge that can be clicked to change its value */
export const SqBadgeButton = styled(ButtonBase, {
  name: 'SqBadgeButton',
  slot: 'Root',
  shouldForwardProp: (prop) => prop !== 'color' && prop !== 'sx',
})<Omit<ButtonBaseProps, 'color'> & { color?: keyof Palette }>(
  ({ theme, color = 'primary' }) => ({
    ...badgeStyle(theme, color),
    font: 'inherit',
    fontWeight: 600,
    lineHeight: 1,
    padding: '.4em .6em',
    boxShadow: `inset 0 0 0 1px ${tokens.lineStrong}`,
    transition: 'box-shadow 0.15s',
    '&:hover, &:focus-visible, &[aria-expanded="true"]': {
      boxShadow: `inset 0 0 0 2px ${theme.palette.accent.main}`,
    },
    // Easier to hit with a finger
    '@media (pointer: coarse)': { padding: '.6em .75em' },
  })
)
