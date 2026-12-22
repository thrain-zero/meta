import { MoreHorizIcon } from '@genshin-optimizer/common/svgicons'
import {
  Button,
  Divider,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material'
import type { ReactNode } from 'react'
import { useState } from 'react'

export type MenuAction = {
  key: string
  icon: ReactNode
  label: ReactNode
  hint?: ReactNode
  onClick: () => void
  disabled?: boolean
  danger?: boolean
  /** draw a rule above this entry */
  divider?: boolean
}

/** Keeps occasional and destructive actions one deliberate click away */
export function ActionMenu({
  label,
  hint,
  actions,
  icon = <MoreHorizIcon />,
}: {
  label: string
  /** one line above the entries that says what they affect */
  hint?: string
  actions: MenuAction[]
  icon?: ReactNode
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const close = () => setAnchor(null)
  return (
    <>
      <Button
        startIcon={icon}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        onClick={(e) => setAnchor(e.currentTarget)}
      >
        {label}
      </Button>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {hint && (
          <Typography
            variant="caption"
            component="li"
            role="presentation"
            sx={{ display: 'block', px: 2, pb: 1, color: 'text.secondary' }}
          >
            {hint}
          </Typography>
        )}
        {actions.flatMap(
          ({ key, icon, label, hint, onClick, disabled, danger, divider }) => [
            divider && <Divider key={`${key}-divider`} sx={{ my: 0.5 }} />,
            <MenuItem
              key={key}
              disabled={disabled}
              onClick={() => {
                close()
                onClick()
              }}
              sx={danger ? { color: 'error.light' } : undefined}
            >
              <ListItemIcon sx={{ color: 'inherit' }}>{icon}</ListItemIcon>
              <ListItemText primary={label} secondary={hint} />
            </MenuItem>,
          ]
        )}
      </Menu>
    </>
  )
}
