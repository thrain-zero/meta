import type { PaletteColor, Theme } from '@mui/material'
import { alpha, createTheme } from '@mui/material'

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
    mode: 'dark',
  },
})

/**
 * Design tokens. One slate ramp for surfaces, warm ivory for text, and a single
 * brass accent that is reserved for "the thing to do next".
 */
export const tokens = {
  canvas: '#11141b',
  rail: '#0d1016',
  surface: '#191d27',
  surfaceSunken: '#141821',
  surfaceRaised: '#222734',
  line: 'rgba(236, 231, 220, 0.09)',
  lineStrong: 'rgba(236, 231, 220, 0.18)',
  text: '#ece7dc',
  textMuted: '#a6abb9',
  accent: '#dcb56b',
  accentInk: '#1d1608',
} as const

const color = (name: string, main: string, contrastText?: string) =>
  defaultTheme.palette.augmentColor({
    color: contrastText ? { main, contrastText } : { main },
    name,
  })

/** Colours that stay solid because the fill itself carries the information. */
const solidColors = /^(roll|rarity)\d$/
const ivory = (opacity: number) => `rgba(236, 231, 220, ${opacity})`

/** Quiet, tinted fill used for status colours, so they inform without shouting */
export function softColors(theme: Theme, colorKey: string) {
  const palette = theme.palette[colorKey as 'primary'] as
    | PaletteColor
    | undefined
  if (!palette?.main) return {}
  if (solidColors.test(colorKey))
    return { backgroundColor: palette.main, color: palette.contrastText }
  if (colorKey === 'primary' || colorKey === 'info')
    return { backgroundColor: ivory(0.1), color: tokens.text }
  if (colorKey === 'secondary')
    return { backgroundColor: ivory(0.05), color: tokens.textMuted }
  return { backgroundColor: alpha(palette.main, 0.18), color: palette.light }
}

const focusRing = {
  outline: `2px solid ${tokens.accent}`,
  outlineOffset: 2,
}

function buttonStyles(theme: Theme, variant: string, c: string) {
  const base = { borderRadius: 8, '&.Mui-focusVisible': focusRing }
  if (variant !== 'contained') {
    if (c !== 'primary' && c !== 'info') return base
    return {
      ...base,
      color: tokens.text,
      borderColor: tokens.lineStrong,
      '&:hover': {
        borderColor: tokens.textMuted,
        backgroundColor: ivory(0.06),
      },
    }
  }
  const disabled = {
    '&.Mui-disabled': { backgroundColor: ivory(0.05), color: ivory(0.42) },
  }
  if (c === 'accent')
    return {
      ...base,
      ...disabled,
      boxShadow: 'none',
      '&:hover': {
        boxShadow: 'none',
        backgroundColor: theme.palette.accent.light,
      },
    }
  const palette = theme.palette[c as 'primary'] as PaletteColor | undefined
  const neutral = c === 'primary' || c === 'info' || c === 'inherit'
  const off = c === 'secondary'
  const main = palette?.main ?? tokens.text
  return {
    ...base,
    ...disabled,
    boxShadow: 'none',
    backgroundColor: neutral
      ? ivory(0.09)
      : off
        ? ivory(0.03)
        : alpha(main, 0.16),
    color: neutral ? tokens.text : off ? tokens.textMuted : palette?.light,
    '&:hover': {
      boxShadow: 'none',
      backgroundColor: neutral || off ? ivory(0.15) : alpha(main, 0.28),
    },
  }
}

export const theme = createTheme({
  shape: { borderRadius: 8 },
  palette: {
    mode: 'dark',
    primary: color('primary', tokens.accent, tokens.accentInk),
    accent: color('accent', tokens.accent, tokens.accentInk),
    secondary: color('secondary', '#7c8496'),
    success: color('success', '#5fb892', '#0c1f17'),
    warning: color('warning', '#e0a63f', '#201503'),
    error: color('error', '#e2726b', '#260a08'),
    info: color('info', '#86aee0', '#0b1626'),
    background: { default: tokens.canvas, paper: tokens.surfaceRaised },
    divider: tokens.line,
    text: { primary: tokens.text, secondary: tokens.textMuted },
    contentNormal: color('contentNormal', tokens.surface, tokens.text),
    contentDark: color('contentDark', tokens.surfaceSunken, tokens.text),
    contentLight: color('contentLight', tokens.surfaceRaised, tokens.text),

    white: color('white', '#FFFFFF'),
    red: color('red', '#ff5a4f'),

    discord: color('discord', '#5663F7'),
    twitch: color('twitch', '#6441a5'),
    twitter: color('twitter', '#55acee', '#ffffff'),
    keqing: color('keqing', '#584862'),

    brand500: color('brand500', '#3a4258'),
    neutral100: color('neutral100', tokens.text),
    neutral200: color('neutral200', '#d3d0c9'),
    neutral300: color('neutral300', tokens.textMuted),
    neutral400: color('neutral400', '#7f8597'),
    neutral500: color('neutral500', '#3d4454'),
    neutral600: color('neutral600', '#2b3140'),
    neutral700: color('neutral700', tokens.surface),
    neutral800: color('neutral800', tokens.canvas),
    neutral900: color('neutral900', tokens.rail),

    roll1: color('roll1', '#a3a7a9'),
    roll2: color('roll2', '#6fa376'),
    roll3: color('roll3', '#8eea83'),
    roll4: color('roll4', '#31e09d'),
    roll5: color('roll5', '#27bbe4'),
    roll6: color('roll6', '#de79f0'),

    rarity1: color('rarity1', '#6d7783', '#fff'),
    rarity2: color('rarity2', '#4f8060', '#fff'),
    rarity3: color('rarity3', '#4a87a0', '#fff'),
    rarity4: color('rarity4', '#8a6aa6', '#fff'),
    rarity5: color('rarity5', '#b98544', '#fff'),
  },
  typography: {
    fontFamily: [
      '"Hanken Grotesk Variable"',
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
    h4: { fontSize: '1.625rem', fontWeight: 650, letterSpacing: '-0.015em' },
    h5: { fontSize: '1.25rem', fontWeight: 650, letterSpacing: '-0.01em' },
    h6: { fontSize: '1.0625rem', fontWeight: 620, letterSpacing: '-0.005em' },
    subtitle1: { fontWeight: 600 },
    subtitle2: { fontWeight: 600 },
    body1: { fontSize: '0.9375rem' },
    body2: { fontSize: '0.875rem' },
    caption: { fontSize: '0.8125rem' },
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: 0 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          fontVariantNumeric: 'tabular-nums',
          background: tokens.canvas,
        },
        a: { color: '#9cc0ec' },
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
          boxShadow: `inset 0 0 0 1px ${tokens.line}`,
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
          '& .MuiButton-root': { borderColor: tokens.line },
        },
      },
    },
    MuiButtonBase: {
      styleOverrides: { root: { '&.Mui-focusVisible': focusRing } },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: { borderColor: tokens.line, fontWeight: 600 },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: ({ theme, ownerState }) => {
          const { color: c = 'default', variant } = ownerState
          if (variant === 'outlined') return {}
          if (c === 'default') return { backgroundColor: ivory(0.1) }
          return softColors(theme, c)
        },
      },
    },
    MuiTooltip: {
      defaultProps: { enterTouchDelay: 300 },
      styleOverrides: {
        tooltip: {
          backgroundColor: '#2c3344',
          border: `1px solid ${tokens.lineStrong}`,
          fontSize: '0.8125rem',
          padding: '8px 10px',
        },
        arrow: { color: '#2c3344' },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(0, 0, 0, 0.16)',
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: tokens.lineStrong,
          },
        },
      },
    },
    MuiTab: {
      styleOverrides: { root: { minHeight: 44, fontWeight: 600 } },
    },
    MuiMenuItem: {
      styleOverrides: { root: { borderRadius: 6, margin: '0 6px' } },
    },
    MuiBackdrop: {
      styleOverrides: {
        root: {
          '&:not(.MuiBackdrop-invisible)': {
            backgroundColor: 'rgba(8, 10, 14, 0.72)',
          },
        },
      },
    },
    MuiAlert: {
      styleOverrides: { root: { borderRadius: 10 } },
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
