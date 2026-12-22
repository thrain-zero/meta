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
    mode: 'dark',
  },
})

/**
 * Design tokens, taken from the game's own menus: slate panels with parchment
 * text and gold trim. Item details are printed on parchment instead, which is
 * the second set.
 */
export type Tokens = Record<
  | 'canvas'
  | 'rail'
  | 'surface'
  | 'surfaceSunken'
  | 'surfaceRaised'
  | 'line'
  | 'lineStrong'
  | 'text'
  | 'textMuted'
  | 'accent'
  | 'accentInk'
  /** The button that moves you forward */
  | 'action'
  | 'actionHover'
  | 'actionInk'
  | 'field'
  | 'tooltip',
  string
> & {
  /** r, g, b of the tint laid over a surface to lift an element from it */
  tint: string
}

export const tokens: Tokens = {
  canvas: '#262d42',
  rail: '#1f2537',
  surface: '#333c54',
  surfaceSunken: '#2a3248',
  surfaceRaised: '#3e4863',
  line: 'rgba(236, 229, 216, 0.15)',
  lineStrong: 'rgba(236, 229, 216, 0.34)',
  text: '#f5f0e6',
  textMuted: '#cdc9c1',
  accent: '#e3c88f',
  accentInk: '#3b4255',
  action: '#ece5d8',
  actionHover: '#fffaf0',
  actionInk: '#3b4255',
  field: 'rgba(20, 24, 38, 0.38)',
  tooltip: '#454f6b',
  tint: '236, 229, 216',
}

export const parchmentTokens: Tokens = {
  canvas: '#ece5d8',
  rail: '#e2d9c8',
  surface: '#ece5d8',
  surfaceSunken: '#e0d7c6',
  surfaceRaised: '#f5f0e6',
  line: 'rgba(73, 83, 102, 0.2)',
  lineStrong: 'rgba(73, 83, 102, 0.42)',
  text: '#3b4255',
  textMuted: '#5f6373',
  accent: '#8f6425',
  accentInk: '#fffaf0',
  action: '#495366',
  actionHover: '#3b4255',
  actionInk: '#ece5d8',
  field: 'rgba(255, 252, 245, 0.55)',
  tooltip: '#fbf7ee',
  tint: '73, 83, 102',
}

/** Deep slate shown through artwork, badges and scrims, in both themes */
export const shade = (opacity: number) => `rgba(28, 33, 50, ${opacity})`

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
  const light = theme.palette.mode === 'light'
  const { tint, text, textMuted } = light ? parchmentTokens : tokens
  if (colorKey === 'primary' || colorKey === 'info')
    return {
      backgroundColor: `rgba(${tint}, 0.14)`,
      color: text,
    }
  if (colorKey === 'secondary')
    return {
      backgroundColor: `rgba(${tint}, 0.08)`,
      color: textMuted,
    }
  return {
    backgroundColor: alpha(palette.main, 0.18),
    color: light ? palette.main : palette.light,
  }
}

/**
 * Pill buttons like the game's: parchment for the step forward, slate for the
 * rest, with the icon in its own round seat.
 */
function buttonStyles(theme: Theme, t: Tokens, variant: string, c: string) {
  const tint = (opacity: number) => `rgba(${t.tint}, ${opacity})`
  const base = {
    borderRadius: 999,
    paddingInline: 18,
    '&.MuiButton-sizeSmall': { fontSize: '0.9375rem', paddingInline: 13 },
  }
  if (variant !== 'contained') {
    if (c !== 'primary' && c !== 'info') return base
    return {
      ...base,
      color: variant === 'text' ? t.accent : t.text,
      borderColor: t.lineStrong,
      '&:hover': { borderColor: t.accent, backgroundColor: tint(0.08) },
    }
  }
  const disabled = {
    '&.Mui-disabled': {
      backgroundColor: tint(0.07),
      color: tint(0.5),
      boxShadow: 'none',
    },
  }
  if (c === 'accent')
    return {
      ...base,
      ...disabled,
      backgroundColor: t.action,
      color: t.actionInk,
      boxShadow: `inset 0 0 0 2px ${t.action}, inset 0 0 0 3px rgba(150, 128, 92, 0.45)`,
      '&:hover': {
        backgroundColor: t.actionHover,
        boxShadow: `inset 0 0 0 2px ${t.actionHover}, inset 0 0 0 3px rgba(150, 128, 92, 0.7), 0 0 0 3px rgba(227, 200, 143, 0.35)`,
      },
      '&:not(.Mui-disabled) .MuiButton-startIcon': {
        backgroundColor: t.actionInk,
        color: t.accent,
        borderRadius: '50%',
        width: 28,
        height: 28,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: -11,
        '& > *': { fontSize: '18px !important' },
      },
    }
  const palette = theme.palette[c as 'primary'] as PaletteColor | undefined
  const neutral = c === 'primary' || c === 'info' || c === 'inherit'
  const off = c === 'secondary'
  const main = palette?.main ?? t.text
  const light = theme.palette.mode === 'light'
  return {
    ...base,
    ...disabled,
    boxShadow: `inset 0 0 0 1px ${neutral || off ? t.line : alpha(main, 0.45)}`,
    backgroundColor: neutral
      ? tint(0.12)
      : off
        ? tint(0.05)
        : alpha(main, 0.16),
    color: neutral
      ? t.text
      : off
        ? t.textMuted
        : light
          ? palette?.dark
          : palette?.light,
    '&:hover': {
      boxShadow: `inset 0 0 0 1px ${neutral || off ? t.accent : main}`,
      backgroundColor: neutral || off ? tint(0.18) : alpha(main, 0.28),
    },
  }
}

/** A small tile of faint four-pointed stars and dots */
const stars = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="520" height="460" fill="#ece5d8"><g opacity=".34"><path d="M96 70c.6 4.3 2.9 6.6 7.2 7.2-4.3.6-6.6 2.9-7.2 7.2-.6-4.3-2.9-6.6-7.2-7.2 4.3-.6 6.6-2.9 7.2-7.2Z"/><path d="M402 250c.8 5.7 3.9 8.8 9.6 9.6-5.7.8-8.8 3.9-9.6 9.6-.8-5.7-3.9-8.8-9.6-9.6 5.7-.8 8.8-3.9 9.6-9.6Z"/></g><g opacity=".22"><circle cx="230" cy="40" r="1.3"/><circle cx="330" cy="120" r="1"/><circle cx="60" cy="210" r="1.2"/><circle cx="180" cy="300" r="1"/><circle cx="470" cy="70" r="1.3"/><circle cx="290" cy="410" r="1.2"/><circle cx="90" cy="390" r="1"/><circle cx="480" cy="380" r="1.1"/></g></svg>'
)}")`

/** One dark and one parchment theme are built from the same rules */
function makeTheme(tokens: Tokens, mode: 'dark' | 'light') {
  const light = mode === 'light'
  /** Colors are picked for slate and deepened for text on parchment */
  const ink = (main: string, onParchment: string) =>
    light ? onParchment : main
  const focusRing = {
    outline: `2px solid ${tokens.accent}`,
    outlineOffset: 2,
  }
  return createTheme({
    shape: { borderRadius: 8 },
    palette: {
      mode,
      primary: color('primary', tokens.accent, tokens.accentInk),
      accent: color('accent', tokens.accent, tokens.accentInk),
      secondary: color('secondary', tokens.textMuted),
      success: color('success', ink('#8fd6a0', '#3f7a35'), '#0c1f17'),
      warning: color('warning', ink('#f0b94c', '#a86a12'), '#201503'),
      error: color('error', ink('#f08a80', '#b53c33'), '#260a08'),
      info: color('info', ink('#9fc0e8', '#3a6394'), '#0b1626'),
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

      brand500: color('brand500', '#5b6787'),
      neutral100: color('neutral100', tokens.text),
      neutral200: color('neutral200', '#e6e3dc'),
      neutral300: color('neutral300', tokens.textMuted),
      neutral400: color('neutral400', '#a6abb9'),
      neutral500: color('neutral500', '#58637f'),
      neutral600: color('neutral600', '#46506c'),
      neutral700: color('neutral700', tokens.surface),
      neutral800: color('neutral800', tokens.canvas),
      neutral900: color('neutral900', tokens.rail),

      roll1: color('roll1', ink('#c3c9d8', '#6b7080')),
      roll2: color('roll2', ink('#93d69c', '#4a7a50')),
      roll3: color('roll3', ink('#8eea83', '#3c7f30')),
      roll4: color('roll4', ink('#31e09d', '#0d7a54')),
      roll5: color('roll5', ink('#27bbe4', '#136f94')),
      roll6: color('roll6', ink('#de79f0', '#943aab')),

      rarity1: color('rarity1', '#6b717b', '#fff'),
      rarity2: color('rarity2', '#467a59', '#fff'),
      rarity3: color('rarity3', '#46769d', '#fff'),
      rarity4: color('rarity4', '#8660a8', '#fff'),
      rarity5: color('rarity5', '#ad6029', '#fff'),
    },
    typography: {
      fontFamily: [
        '"Proza Libre"',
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
            fontVariantNumeric: 'tabular-nums',
            background: light ? tokens.canvas : 'transparent',
            // Dusk over Teyvat, with the stars that open every menu
            ...(!light && {
              '&::before': {
                content: '""',
                position: 'fixed',
                inset: 0,
                zIndex: -1,
                background: `${stars}, radial-gradient(90% 70% at 85% 0%, #4d5a80, transparent 70%), linear-gradient(180deg, #333d59, ${tokens.canvas} 62%)`,
              },
            }),
          },
          a: { color: tokens.accent },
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
            borderRadius: 10,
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
              tokens,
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
            borderColor: tokens.line,
            borderRadius: 999,
            fontWeight: 600,
            fontSize: '0.9375rem',
            '&.Mui-selected, &.Mui-selected:hover': {
              color: tokens.actionInk,
              backgroundColor: tokens.action,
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
                backgroundColor: `rgba(${tokens.tint}, 0.14)`,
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
            backgroundColor: tokens.tooltip,
            color: tokens.text,
            border: `1px solid ${tokens.lineStrong}`,
            fontSize: '0.9375rem',
            padding: '8px 10px',
          },
          arrow: { color: tokens.tooltip },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            backgroundColor: tokens.field,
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
              backgroundColor: 'rgba(17, 21, 34, 0.78)',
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
              borderRadius: 10,
              flexWrap: 'wrap',
              alignItems: 'center',
              fontSize: '1rem',
              color: tokens.text,
              backgroundColor: alpha(main, 0.12),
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
            backgroundColor: tokens.action,
            color: tokens.actionInk,
            fontSize: '1rem',
            borderRadius: 10,
            boxShadow: `inset 0 0 0 1px ${tokens.accent}`,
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
}

export const theme = makeTheme(tokens, 'dark')
/** For item cards. Everything inside, menus included, becomes parchment. */
export const parchmentTheme = makeTheme(parchmentTokens, 'light')
