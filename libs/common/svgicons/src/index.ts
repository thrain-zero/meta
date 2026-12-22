import type { SvgIconProps } from '@mui/material'

export * from './icons/DiscordIcon'
export * from './icons/FriendshipIcon'
export * from './icons/TwitchIcon'
export * from './icons/ui'
export * from './icons/WeaponsIcon'

export const iconInlineProps: SvgIconProps = {
  fontSize: 'inherit',
  sx: {
    verticalAlign: '-10%',
  },
} as const
