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

const defaultTheme = createTheme()

export type ThemeMode = 'light' | 'dark'

/** The same in both modes, so they can also be mixed with `alpha()` */
export const activeColor = '#ff8904'
const starColor = '#f59e0b'

/** Navy shown through badges and scrims that lie on artwork */
export const shade = (opacity: number) => `rgba(15, 23, 42, ${opacity})`
const lightShade = (opacity: number) => `rgba(148, 163, 184, ${opacity})`

/**
 * Design tokens: cards on a pale or night sky, slate text, orange for whatever
 * is active, and navy tiles behind the game's own symbols.
 */
const lightTokens = {
  canvas: '#f4f7fb',
  /** Bars that stay on screen */
  bar: 'rgba(255, 255, 255, 0.9)',
  surface: '#ffffff',
  surfaceSunken: '#f1f5f9',
  /** Faint fill that lifts an element off any surface */
  tint: shade(0.05),
  tintStrong: shade(0.08),
  line: shade(0.12),
  lineStrong: '#cbd5e1',
  text: '#0f172a',
  /** Labels of quiet buttons */
  textSoft: '#314158',
  textMuted: '#526077',
  accent: '#e65f00',
  accentHover: '#cc5200',
  accentInk: '#ffffff',
  accentText: '#c24d00',
  /** Fill of something hovered or picked */
  accentSoft: '#fff4e6',
  accentLine: '#fbd0a4',
  /** Selected symbol tile */
  active: activeColor,
  star: starColor,
  good: '#d9efdc',
  /** Navy tile behind a symbol */
  tile: '#1e293b',
  tileLine: '#52627a',
  /** Glyphs on a navy tile */
  tileInk: '#f8fafc',
  shadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
  shadowStrong: '0 12px 32px rgba(15, 23, 42, 0.18)',
  /** Turns the slate version of a symbol into the white one */
  inkFilter: 'none',
}
export type Tokens = Record<keyof typeof lightTokens, string>

const darkTokens: Tokens = {
  canvas: '#070b14',
  bar: 'rgba(15, 23, 42, 0.88)',
  surface: '#0f172a',
  surfaceSunken: '#18233a',
  tint: lightShade(0.1),
  tintStrong: lightShade(0.18),
  line: lightShade(0.18),
  lineStrong: '#3a4a63',
  text: '#f1f5f9',
  textSoft: '#e2e8f0',
  textMuted: '#a3b1c6',
  accent: activeColor,
  accentHover: '#ffa23d',
  accentInk: '#0f172a',
  accentText: '#ffa447',
  accentSoft: '#2b2118',
  accentLine: '#7c4a16',
  active: activeColor,
  star: '#fbb034',
  good: '#1f4a34',
  tile: '#334155',
  tileLine: '#52627a',
  tileInk: '#f8fafc',
  shadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
  shadowStrong: '0 12px 32px rgba(0, 0, 0, 0.6)',
  inkFilter: 'invert(1) hue-rotate(180deg)',
}

const cssName = (key: string) => `--meta-${key}`
/** Follow the mode without a render. Use the palette to compute with a color. */
export const tokens = Object.fromEntries(
  Object.keys(lightTokens).map((key) => [key, `var(${cssName(key)})`])
) as Tokens

const color = (name: string, main: string, contrastText?: string) =>
  defaultTheme.palette.augmentColor({
    color: contrastText ? { main, contrastText } : { main },
    name,
  })

/** The shade of a color that reads best as text on a card */
export const textShade = (theme: Theme, color: PaletteColor) =>
  theme.palette.mode === 'light' ? color.dark : color.main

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
    return { backgroundColor: tokens.tintStrong, color: tokens.text }
  if (colorKey === 'secondary')
    return { backgroundColor: tokens.tint, color: tokens.textMuted }
  return {
    backgroundColor: alpha(palette.main, 0.13),
    color: textShade(theme, palette),
  }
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
        backgroundColor: tokens.accentSoft,
      },
    }
  }
  const disabled = {
    '&.Mui-disabled': {
      backgroundColor: tokens.surfaceSunken,
      color: tokens.textMuted,
      opacity: 0.75,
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
      '&:hover': { backgroundColor: tokens.accentHover, boxShadow: 'none' },
    }
  if (neutral || c === 'secondary')
    return {
      ...base,
      ...disabled,
      backgroundColor: tokens.surface,
      color: neutral ? tokens.textSoft : tokens.textMuted,
      boxShadow: `inset 0 0 0 1px ${tokens.lineStrong}`,
      '&:hover': {
        color: tokens.accentText,
        backgroundColor: tokens.accentSoft,
        boxShadow: `inset 0 0 0 1px ${tokens.active}`,
      },
    }
  const palette = theme.palette[c as 'primary'] as PaletteColor | undefined
  if (!palette?.main) return base
  const { main } = palette
  return {
    ...base,
    ...disabled,
    backgroundColor: alpha(main, 0.1),
    color: textShade(theme, palette),
    boxShadow: `inset 0 0 0 1px ${alpha(main, 0.4)}`,
    '&:hover': {
      backgroundColor: alpha(main, 0.18),
      boxShadow: `inset 0 0 0 1px ${main}`,
    },
  }
}

const focusRing = { outline: `2px solid ${tokens.accent}`, outlineOffset: 2 }

/** Both modes are built from the same rules */
function makeTheme(mode: ThemeMode) {
  const tokens = mode === 'light' ? lightTokens : darkTokens
  const pick = (light: string, dark: string) =>
    mode === 'light' ? light : dark
  return createTheme({
    shape: { borderRadius: 8 },
    palette: {
      mode,
      primary: color('primary', tokens.accent, tokens.accentInk),
      accent: color('accent', tokens.accent, tokens.accentInk),
      secondary: color('secondary', tokens.textMuted),
      success: color(
        'success',
        pick('#3f7a35', '#6fd08c'),
        pick('#fff', '#0f172a')
      ),
      warning: color(
        'warning',
        pick('#b86e00', '#f0b94c'),
        pick('#fff', '#0f172a')
      ),
      error: color(
        'error',
        pick('#b53c33', '#f58b80'),
        pick('#fff', '#0f172a')
      ),
      info: color('info', pick('#2f74b5', '#7db8f0'), pick('#fff', '#0f172a')),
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

      brand500: color('brand500', pick('#314158', '#94a3b8')),
      neutral100: color('neutral100', tokens.text),
      neutral200: color('neutral200', pick('#1e293b', '#e2e8f0')),
      neutral300: color('neutral300', tokens.textMuted),
      neutral400: color('neutral400', pick('#7d899b', '#94a3b8')),
      neutral500: color('neutral500', pick('#94a3b8', '#64748b')),
      neutral600: color('neutral600', pick('#cbd5e1', '#3a4a63')),
      neutral700: color('neutral700', tokens.surface),
      neutral800: color('neutral800', tokens.canvas),
      neutral900: color('neutral900', tokens.surfaceSunken),

      roll1: color('roll1', pick('#6b7080', '#b4bfd0')),
      roll2: color('roll2', pick('#4a7a50', '#8fd6a0')),
      roll3: color('roll3', pick('#3c7f30', '#8eea83')),
      roll4: color('roll4', pick('#0d7a54', '#31e09d')),
      roll5: color('roll5', pick('#136f94', '#4cc4ee')),
      roll6: color('roll6', pick('#943aab', '#de8ff0')),

      rarity1: color(
        'rarity1',
        pick('#6b7587', '#a3b1c6'),
        pick('#fff', '#0f172a')
      ),
      rarity2: color(
        'rarity2',
        pick('#2f8056', '#74cf9d'),
        pick('#fff', '#0f172a')
      ),
      rarity3: color(
        'rarity3',
        pick('#2c7da5', '#6cbce6'),
        pick('#fff', '#0f172a')
      ),
      rarity4: color(
        'rarity4',
        pick('#8a4fc0', '#c79bf5'),
        pick('#fff', '#0f172a')
      ),
      rarity5: color(
        'rarity5',
        pick('#c46a14', '#f5ab57'),
        pick('#fff', '#0f172a')
      ),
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
          ':root': Object.fromEntries(
            Object.entries(tokens).map(([key, value]) => [cssName(key), value])
          ),
          '.ink-symbol': { filter: tokens.inkFilter },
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
              backgroundColor: tokens.accentSoft,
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
                backgroundColor: tokens.tintStrong,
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
            boxShadow: tokens.shadowStrong,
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
              backgroundColor: pick(shade(0.55), 'rgba(2, 5, 12, 0.72)'),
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
              backgroundColor: alpha(main, mode === 'light' ? 0.09 : 0.14),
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
}

export const themes = { light: makeTheme('light'), dark: makeTheme('dark') }
