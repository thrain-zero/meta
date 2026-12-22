import {
  ThemeDarkIcon,
  ThemeDayIcon,
  ThemeSystemIcon,
} from '@genshin-optimizer/common/svgicons'
import {
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { setThemeChoice, themeChoices, useThemeChoice } from '../themeMode'

const icons = {
  system: ThemeSystemIcon,
  light: ThemeDayIcon,
  dark: ThemeDarkIcon,
}

/** System, Day or Dark */
export function ThemeSwitch() {
  const { t } = useTranslation('shell')
  const choice = useThemeChoice()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const close = () => setAnchor(null)
  const Current = icons[choice]
  const label = `${t('theme.label')}: ${t(`theme.${choice}`)}`
  return (
    <>
      <IconButton
        color="inherit"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        onClick={(e) => setAnchor(e.currentTarget)}
      >
        <Current />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {themeChoices.map((value) => {
          const Icon = icons[value]
          return (
            <MenuItem
              key={value}
              role="menuitemradio"
              aria-checked={value === choice}
              selected={value === choice}
              onClick={() => {
                setThemeChoice(value)
                close()
              }}
            >
              <ListItemIcon sx={{ color: 'inherit' }}>
                <Icon />
              </ListItemIcon>
              <ListItemText primary={t(`theme.${value}`)} />
            </MenuItem>
          )
        })}
      </Menu>
    </>
  )
}
