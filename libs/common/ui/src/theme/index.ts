import { CloseIcon, ExpandMoreIcon } from '@genshin-optimizer/common/svgicons'
import type { PaletteColor, Theme } from '@mui/material'
import { alpha, createTheme } from '@mui/material'
import { createElement } from 'react'

declare module '@mui/material/styles' {
  interface Palette {
    warning: Palette['primary']
    accent: Palette['primary']
    contentNormal: Palette['primary']
    contentDark: Palette['primary']
    contentLight: Palette['primary']

    white: Palette['primary']
    red: Palette['primary']

    discord: Palette['primary']
    twitch: Palette['primary']
    twitter: Palette['primary']
    keqing: Palette['primary']

    brand500: Palette['primary']
    neutral100: Palette['primary']
    neutral200: Palette['primary']
    neutral300: Palette['primary']
    neutral400: Palette['primary']
    neutral500: Palette['primary']
    neutral600: Palette['primary']
    neutral700: Palette['primary']
    neutral800: Palette['primary']
    neutral900: Palette['primary']

    roll1: Palette['primary']
    roll2: Palette['primary']
    roll3: Palette['primary']
    roll4: Palette['primary']
    roll5: Palette['primary']
    roll6: Palette['primary']

    rarity1: Palette['primary']
    rarity2: Palette['primary']
    rarity3: Palette['primary']
    rarity4: Palette['primary']
    rarity5: Palette['primary']
  }

  interface PaletteOptions {
    warning?: PaletteOptions['primary']
    accent?: PaletteOptions['primary']
    contentNormal?: PaletteOptions['primary']
    contentDark?: PaletteOptions['primary']
    contentLight?: PaletteOptions['primary']
    white?: PaletteOptions['primary']
    red?: PaletteOptions['primary']

    discord?: PaletteOptions['primary']
    twitch?: PaletteOptions['primary']
    twitter?: PaletteOptions['primary']
    keqing?: PaletteOptions['primary']

    brand500?: Palette['primary']
    neutral100?: Palette['primary']
    neutral200?: Palette['primary']
    neutral300?: Palette['primary']
    neutral400?: Palette['primary']
    neutral500?: Palette['primary']
    neutral600?: Palette['primary']
    neutral700?: Palette['primary']
    neutral800?: Palette['primary']
    neutral900?: Palette['primary']

    roll1?: PaletteOptions['primary']
    roll2?: PaletteOptions['primary']
    roll3?: PaletteOptions['primary']
    roll4?: PaletteOptions['primary']
    roll5?: PaletteOptions['primary']
    roll6?: PaletteOptions['primary']

    rarity1?: PaletteOptions['primary']
    rarity2?: PaletteOptions['primary']
    rarity3?: PaletteOptions['primary']
    rarity4?: PaletteOptions['primary']
    rarity5?: PaletteOptions['primary']
  }
}

declare module '@mui/material/Button' {
  interface ButtonPropsColorOverrides {
    accent: true
    warning: true
    white: true
    red: true

    discord: true
    twitch: true
    twitter: true
    keqing: true

    roll1: true
    roll2: true
    roll3: true
    roll4: true
    roll5: true
    roll6: true

    neutral100: true
    neutral200: true
    neutral300: true
    neutral400: true
    neutral500: true
    neutral600: true
    neutral700: true
    neutral800: true
    neutral900: true
  }
}

declare module '@mui/material/Typography' {
  interface TypographyPropsColorOverrides {
    roll1: true
    roll2: true
    roll3: true
    roll4: true
    roll5: true
    roll6: true
  }
}

declare module '@mui/material/Chip' {
  interface ChipPropsColorOverrides {
    warning: true
    roll1: true
    roll2: true
    roll3: true
    roll4: true
    roll5: true
    roll6: true
  }
}

declare module '@mui/material/InputBase' {
  interface InputBasePropsColorOverrides {
    warning: true
    roll1: true
    roll2: true
    roll3: true
    roll4: true
    roll5: true
    roll6: true
  }
}

declare module '@mui/material/TextField' {
  interface TextFieldPropsColorOverrides {
    roll1: true
    roll2: true
    roll3: true
    roll4: true
    roll5: true
    roll6: true
  }
}

const defaultTheme = createTheme({
  palette: {
    tonalOffset: 0.12,
    mode: 'light',
  },
})

/**
 * Design tokens: white cards on a pale sky, slate text, orange for whatever is
 * active, and navy tiles behind the game's own symbols.
 */
export const tokens = {
  canvas: '#f4f7fb',
  /** Bars that stay on screen */
  bar: 'rgba(255, 255, 255, 0.9)',
  surface: '#ffffff',
  surfaceSunken: '#f1f5f9',
  line: 'rgba(15, 23, 42, 0.12)',
  lineStrong: '#cbd5e1',
  text: '#0f172a',
  textMuted: '#526077',
  accent: '#e65f00',
  accentInk: '#ffffff',
  accentText: '#c24d00',
  /** Selected symbol tile */
  active: '#ff8904',
  star: '#f59e0b',
  /** Navy tile behind a symbol */
  tile: '#1e293b',
  tileLine: '#52627a',
  /** Glyphs on a navy tile */
  tileInk: '#f8fafc',
  shadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
}

/** Navy shown through badges and scrims that lie on artwork */
export const shade = (opacity: number) => `rgba(15, 23, 42, ${opacity})`

const color = (name: string, main: string, contrastText?: string) =>
  defaultTheme.palette.augmentColor({
    color: contrastText ? { main, contrastText } : { main },
    name,
  })

/** Colours that stay solid because the fill itself carries the information. */
const solidColors = /^(roll|rarity)\d$/

/** Quiet, tinted fill used for status colours, so they inform without shouting */
export function softColors(theme: Theme, colorKey: string) {
  const palette = theme.palette[colorKey as 'primary'] as
    | PaletteColor
    | undefined
  if (!palette?.main) return {}
  if (solidColors.test(colorKey))
    return { backgroundColor: palette.main, color: palette.contrastText }
  if (colorKey === 'primary' || colorKey === 'info')
    return { backgroundColor: shade(0.08), color: tokens.text }
  if (colorKey === 'secondary')
    return { backgroundColor: shade(0.05), color: tokens.textMuted }
  return { backgroundColor: alpha(palette.main, 0.13), color: palette.dark }
}

/** White buttons with a slate outline, and one orange button to move forward */
function buttonStyles(theme: Theme, variant: string, c: string) {
  const neutral = c === 'primary' || c === 'info' || c === 'inherit'
  const base = {
    borderRadius: 8,
    '&.MuiButton-sizeSmall': { fontSize: '0.9375rem' },
  }
  if (variant !== 'contained') {
    if (!neutral) return base
    return {
      ...base,
      color: variant === 'text' ? tokens.accentText : tokens.text,
      borderColor: tokens.lineStrong,
      '&:hover': {
        borderColor: tokens.accent,
        backgroundColor: alpha(tokens.accent, 0.08),
      },
    }
  }
  const disabled = {
    '&.Mui-disabled': {
      backgroundColor: tokens.surfaceSunken,
      color: '#7d899b',
      boxShadow: `inset 0 0 0 1px ${tokens.line}`,
    },
  }
  if (c === 'accent')
    return {
      ...base,
      ...disabled,
      backgroundColor: tokens.accent,
      color: tokens.accentInk,
      boxShadow: 'none',
      '&:hover': { backgroundColor: '#cc5200', boxShadow: 'none' },
    }
  if (neutral || c === 'secondary')
    return {
      ...base,
      ...disabled,
      backgroundColor: tokens.surface,
      color: neutral ? '#314158' : tokens.textMuted,
      boxShadow: `inset 0 0 0 1px ${tokens.lineStrong}`,
      '&:hover': {
        color: tokens.accentText,
        backgroundColor: '#fff7ed',
        boxShadow: `inset 0 0 0 1px ${tokens.active}`,
      },
    }
  const palette = theme.palette[c as 'primary'] as PaletteColor | undefined
  const main = palette?.main ?? tokens.text
  return {
    ...base,
    ...disabled,
    backgroundColor: alpha(main, 0.1),
    color: palette?.dark,
    boxShadow: `inset 0 0 0 1px ${alpha(main, 0.4)}`,
    '&:hover': {
      backgroundColor: alpha(main, 0.18),
      boxShadow: `inset 0 0 0 1px ${main}`,
    },
  }
}

const focusRing = { outline: `2px solid ${tokens.accent}`, outlineOffset: 2 }

export const theme = createTheme({
  shape: { borderRadius: 8 },
  palette: {
    mode: 'light',
    primary: color('primary', tokens.accent, tokens.accentInk),
    accent: color('accent', tokens.accent, tokens.accentInk),
    secondary: color('secondary', tokens.textMuted),
    success: color('success', '#3f7a35', '#fff'),
    warning: color('warning', '#b86e00', '#fff'),
    error: color('error', '#b53c33', '#fff'),
    info: color('info', '#2f74b5', '#fff'),
    background: { default: tokens.canvas, paper: tokens.surface },
    divider: tokens.line,
    text: { primary: tokens.text, secondary: tokens.textMuted },
    contentNormal: color('contentNormal', tokens.surface, tokens.text),
    contentDark: color('contentDark', tokens.surfaceSunken, tokens.text),
    contentLight: color('contentLight', tokens.surface, tokens.text),

    white: color('white', '#FFFFFF'),
    red: color('red', '#ff5a4f'),

    discord: color('discord', '#5663F7'),
    twitch: color('twitch', '#6441a5'),
    twitter: color('twitter', '#55acee', '#ffffff'),
    keqing: color('keqing', '#584862'),

    brand500: color('brand500', '#314158'),
    neutral100: color('neutral100', tokens.text),
    neutral200: color('neutral200', '#1e293b'),
    neutral300: color('neutral300', tokens.textMuted),
    neutral400: color('neutral400', '#7d899b'),
    neutral500: color('neutral500', '#94a3b8'),
    neutral600: color('neutral600', '#cbd5e1'),
    neutral700: color('neutral700', tokens.surface),
    neutral800: color('neutral800', tokens.canvas),
    neutral900: color('neutral900', tokens.surfaceSunken),

    roll1: color('roll1', '#6b7080'),
    roll2: color('roll2', '#4a7a50'),
    roll3: color('roll3', '#3c7f30'),
    roll4: color('roll4', '#0d7a54'),
    roll5: color('roll5', '#136f94'),
    roll6: color('roll6', '#943aab'),

    rarity1: color('rarity1', '#6b7587', '#fff'),
    rarity2: color('rarity2', '#2f8056', '#fff'),
    rarity3: color('rarity3', '#2c7da5', '#fff'),
    rarity4: color('rarity4', '#8a4fc0', '#fff'),
    rarity5: color('rarity5', '#c46a14', '#fff'),
  },
  typography: {
    fontFamily: [
      '"Public Sans"',
      'system-ui',
      '-apple-system',
      '"Segoe UI"',
      '"Noto Sans"',
      '"Noto Sans SC"',
      '"Noto Sans JP"',
      '"Noto Sans KR"',
      '"Noto Sans Thai"',
      'sans-serif',
    ].join(','),
    h4: { fontSize: '1.875rem', fontWeight: 700, letterSpacing: '-0.01em' },
    h5: { fontSize: '1.3125rem', fontWeight: 700, letterSpacing: '-0.01em' },
    h6: { fontSize: '1.125rem', fontWeight: 600 },
    subtitle1: { fontWeight: 600 },
    subtitle2: { fontWeight: 600 },
    body1: { fontSize: '1.03125rem', letterSpacing: '-0.005em' },
    body2: { fontSize: '0.96875rem', letterSpacing: '-0.005em' },
    caption: { fontSize: '0.90625rem', letterSpacing: 0 },
    button: {
      fontSize: '1rem',
      textTransform: 'none',
      fontWeight: 600,
      letterSpacing: 0,
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          background: 'transparent',
          // A warm light on the left and a cool one on the right
          '&::before': {
            content: '""',
            position: 'fixed',
            inset: 0,
            zIndex: -1,
            background: `radial-gradient(circle at 12% -8%, rgba(245, 158, 11, 0.12), transparent min(448px, 70vw)), radial-gradient(circle at 88% 8%, rgba(14, 165, 233, 0.12), transparent min(520px, 70vw)), ${tokens.canvas}`,
          },
        },
        a: { color: tokens.accentText },
        ':focus-visible': focusRing,
        '::selection': { background: alpha(tokens.accent, 0.35) },
        '*': { scrollbarColor: `${tokens.lineStrong} transparent` },
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': {
            animationDuration: '0.01ms !important',
            transitionDuration: '0.01ms !important',
            scrollBehavior: 'auto !important',
          },
        },
      },
    },
    MuiAppBar: { defaultProps: { enableColorOnDark: true } },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: 'none' } },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          border: `1px solid ${tokens.line}`,
          boxShadow: tokens.shadow,
          // Cards inside cards stay flat
          '& .MuiCard-root': { boxShadow: 'none' },
        },
      },
    },
    MuiButton: {
      defaultProps: { variant: 'contained' },
      styleOverrides: {
        root: ({ theme, ownerState }) =>
          buttonStyles(
            theme,
            ownerState.variant ?? 'contained',
            ownerState.color ?? 'primary'
          ),
      },
    },
    MuiButtonGroup: {
      defaultProps: { variant: 'contained' },
      styleOverrides: {
        root: {
          boxShadow: 'none',
          '& .MuiButton-root': {
            borderColor: tokens.line,
            // Room for a whole row of controls on a phone
            [defaultTheme.breakpoints.down('sm')]: {
              paddingInline: 8,
              minWidth: 28,
            },
          },
        },
      },
    },
    MuiButtonBase: {
      styleOverrides: {
        root: { fontFamily: 'inherit', '&.Mui-focusVisible': focusRing },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          borderColor: tokens.lineStrong,
          borderRadius: 8,
          fontWeight: 600,
          fontSize: '0.9375rem',
          '&.Mui-selected, &.Mui-selected:hover': {
            color: tokens.accentText,
            backgroundColor: '#fff1e0',
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: ({ theme, ownerState }) => {
          const { color: c = 'default', variant } = ownerState
          if (variant === 'outlined') return {}
          if (c === 'default')
            return {
              backgroundColor: shade(0.08),
              fontSize: '0.9375rem',
            }
          return softColors(theme, c)
        },
      },
    },
    MuiTooltip: {
      defaultProps: { enterTouchDelay: 300 },
      styleOverrides: {
        tooltip: {
          backgroundColor: tokens.surface,
          color: tokens.text,
          border: `1px solid ${tokens.lineStrong}`,
          boxShadow: '0 12px 32px rgba(15, 23, 42, 0.18)',
          fontSize: '0.9375rem',
          padding: '8px 10px',
        },
        arrow: { color: tokens.lineStrong },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          backgroundColor: tokens.surface,
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: tokens.lineStrong,
          },
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 44,
          fontWeight: 600,
          '& .menu-symbol': { fontSize: 24 },
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: { root: { borderRadius: 6, margin: '0 6px' } },
    },
    MuiBackdrop: {
      styleOverrides: {
        root: {
          '&:not(.MuiBackdrop-invisible)': {
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
          },
        },
      },
    },
    MuiSelect: { defaultProps: { IconComponent: ExpandMoreIcon } },
    MuiAutocomplete: {
      defaultProps: {
        popupIcon: createElement(ExpandMoreIcon),
        clearIcon: createElement(CloseIcon, { fontSize: 'small' }),
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: ({ theme, ownerState }) => {
          const main = theme.palette[ownerState.severity ?? 'success'].main
          return {
            borderRadius: 8,
            flexWrap: 'wrap',
            alignItems: 'center',
            fontSize: '1rem',
            color: tokens.text,
            backgroundColor: alpha(main, 0.09),
            boxShadow: `inset 0 0 0 1px ${alpha(main, 0.35)}`,
          }
        },
        message: { flex: '1 1 200px' },
        action: { whiteSpace: 'nowrap', paddingTop: 0 },
      },
    },
    MuiSnackbar: {
      styleOverrides: {
        root: {
          [defaultTheme.breakpoints.down('md')]: {
            bottom: 'calc(76px + env(safe-area-inset-bottom))',
          },
        },
      },
    },
    MuiSnackbarContent: {
      styleOverrides: {
        root: {
          backgroundColor: tokens.tile,
          color: tokens.tileInk,
          fontSize: '1rem',
          borderRadius: 8,
        },
      },
    },
    MuiList: {
      styleOverrides: {
        root: {
          padding: 0,
          marginTop: defaultTheme.spacing(1),
          marginBottom: defaultTheme.spacing(1),
        },
      },
    },
    MuiTypography: {
      styleOverrides: {
        root: {
          '& ul': {
            margin: 0,
            paddingLeft: defaultTheme.spacing(3),
          },
        },
      },
    },
    MuiCardContent: {
      styleOverrides: {
        root: {
          [defaultTheme.breakpoints.down('sm')]: {
            padding: defaultTheme.spacing(1.5),
            '&:last-child': {
              paddingBottom: defaultTheme.spacing(1.5),
            },
          },
          [defaultTheme.breakpoints.up('sm')]: {
            '&:last-child': {
              paddingBottom: defaultTheme.spacing(2),
            },
          },
        },
      },
    },
    MuiPopper: {
      styleOverrides: {
        root: {
          '&:has(> div[style*="opacity: 0"])': {
            pointerEvents: 'none',
          },
        },
      },
    },
    MuiModal: {
      styleOverrides: {
        root: {
          '&:has(> div[style*="opacity: 0"])': {
            pointerEvents: 'none',
          },
        },
      },
    },
  },
})
