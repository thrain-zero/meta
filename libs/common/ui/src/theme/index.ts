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

export const displayFont = '"Lora", Georgia, serif'
export const activeColor = '#edca87'

/** Navy shown through badges and scrims that lie on artwork */
export const shade = (opacity: number) => `rgba(15, 23, 42, ${opacity})`
const lightShade = (opacity: number) => `rgba(166, 187, 228, ${opacity})`

/** Parchment and starlight. Keep the artwork and element colors in both modes. */
const lightTokens = {
  canvas: '#f6f3ed',
  bar: 'rgba(255, 253, 248, 0.96)',
  surface: '#fffdf9',
  surfaceSunken: '#efede7',
  tint: shade(0.05),
  tintStrong: shade(0.08),
  line: shade(0.13),
  lineStrong: '#c9c5bd',
  text: '#20283f',
  textSoft: '#3d465d',
  textMuted: '#586174',
  accent: '#856024',
  accentHover: '#6d4b13',
  accentInk: '#fffdf7',
  accentText: '#80591d',
  accentSoft: '#f9eed9',
  accentLine: '#dabe89',
  active: '#ad792b',
  star: '#c68419',
  good: '#d9efdc',
  tile: '#232e49',
  tileLine: '#52627a',
  tileInk: '#f8fafc',
  shadow: '0 5px 18px rgba(51, 46, 39, 0.06)',
  shadowStrong: '0 12px 32px rgba(15, 23, 42, 0.18)',
  inkFilter: 'none',
}
export type Tokens = Record<keyof typeof lightTokens, string>

const darkTokens: Tokens = {
  canvas: '#0d1426',
  bar: 'rgba(14, 21, 38, 0.95)',
  surface: '#182239',
  surfaceSunken: '#111b31',
  tint: lightShade(0.09),
  tintStrong: lightShade(0.16),
  line: lightShade(0.18),
  lineStrong: '#404f6b',
  text: '#faf6ee',
  textSoft: '#dbe1f0',
  textMuted: '#b2bfd6',
  accent: activeColor,
  accentHover: '#ffe4af',
  accentInk: '#222339',
  accentText: '#f6d799',
  accentSoft: '#332f32',
  accentLine: '#887351',
  active: activeColor,
  star: '#ffce6a',
  good: '#1f4a34',
  tile: '#2a3752',
  tileLine: '#536380',
  tileInk: '#f8fafc',
  shadow: '0 6px 20px rgba(3, 6, 18, 0.2)',
  shadowStrong: '0 12px 32px rgba(0, 0, 0, 0.5)',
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

/** Places a tooltip again when its content loads late and grows, so it stays on screen */
const followSize = {
  name: 'followSize',
  enabled: true,
  phase: 'main' as const,
  fn: () => {},
  effect: ({
    state,
    instance,
  }: {
    state: { elements: { popper: HTMLElement } }
    instance: { update: () => unknown }
  }) => {
    const observer = new ResizeObserver(() => instance.update())
    observer.observe(state.elements.popper)
    return () => observer.disconnect()
  },
}

/** Outlined controls and a solid gold primary action */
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
        pick('#9d5e00', '#f0b94c'),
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
        pick('#a65a11', '#f5ab57'),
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
      h4: {
        fontFamily: displayFont,
        fontSize: '2rem',
        fontWeight: 600,
        letterSpacing: '-0.015em',
      },
      h5: {
        fontFamily: displayFont,
        fontSize: '1.4375rem',
        fontWeight: 600,
        letterSpacing: '-0.01em',
      },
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
            '&::before': {
              content: '""',
              position: 'fixed',
              inset: 0,
              zIndex: -1,
              background: `radial-gradient(ellipse at 50% 0%, ${pick('rgba(211, 184, 135, .2)', 'rgba(69, 95, 161, .23)')}, transparent 66%), ${tokens.canvas}`,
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
        defaultProps: {
          enterTouchDelay: 300,
          // `fixed` keeps a box near the edge from widening the page on phones
          slotProps: {
            popper: {
              popperOptions: { strategy: 'fixed', modifiers: [followSize] },
            },
          },
        },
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
