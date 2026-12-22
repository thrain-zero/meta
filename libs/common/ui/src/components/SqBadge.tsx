import type { Palette } from '@mui/material'
import { styled } from '@mui/material'
import type { HTMLAttributes } from 'react'
import { softColors } from '../theme'

interface ColorTextProps extends HTMLAttributes<HTMLSpanElement> {
  color?: keyof Palette
}

export const SqBadge = styled('span', {
  name: 'SqBadge',
  slot: 'Root',
})<ColorTextProps>(({ theme, color = 'primary' }) => ({
  display: 'inline-block',
  padding: '.3em .5em',
  lineHeight: 1,
  textAlign: 'center',
  whiteSpace: 'nowrap',
  verticalAlign: 'baseline',
  borderRadius: '.4em',
  fontWeight: 600,
  ...softColors(theme, color),
}))
