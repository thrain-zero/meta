import { themes as commonThemes } from '@genshin-optimizer/common/ui'
import type { Theme } from '@mui/material'
import { createTheme } from '@mui/material'

declare module '@mui/material/styles' {
  interface Palette {
    geo: Palette['primary']
    dendro: Palette['primary']
    pyro: Palette['primary']
    hydro: Palette['primary']
    cryo: Palette['primary']
    electro: Palette['primary']
    anemo: Palette['primary']
    physical: Palette['primary']

    vaporize: Palette['primary']
    melt: Palette['primary']
    spread: Palette['primary']
    aggravate: Palette['primary']
    overloaded: Palette['primary']
    superconduct: Palette['primary']
    electrocharged: Palette['primary']
    lunarcharged: Palette['primary']
    shattered: Palette['primary']
    swirl: Palette['primary']
    burning: Palette['primary']
    crystallize: Palette['primary']
    heal: Palette['primary']
    bloom: Palette['primary']
    burgeon: Palette['primary']
    hyperbloom: Palette['primary']
    lunarbloom: Palette['primary']
    lunarcrystallize: Palette['primary']
    stellarconduct: Palette['primary']
    stellarcryo: Palette['primary']
    stellarswirl: Palette['primary']
  }

  interface PaletteOptions {
    geo?: PaletteOptions['primary']
    dendro?: PaletteOptions['primary']
    pyro?: PaletteOptions['primary']
    hydro?: PaletteOptions['primary']
    cryo?: PaletteOptions['primary']
    electro?: PaletteOptions['primary']
    anemo?: PaletteOptions['primary']
    physical?: PaletteOptions['primary']

    vaporize?: PaletteOptions['primary']
    melt?: PaletteOptions['primary']
    spread?: PaletteOptions['primary']
    aggravate?: PaletteOptions['primary']
    overloaded?: PaletteOptions['primary']
    superconduct?: PaletteOptions['primary']
    electrocharged?: PaletteOptions['primary']
    lunarcharged?: PaletteOptions['primary']
    shattered?: PaletteOptions['primary']
    swirl?: PaletteOptions['primary']
    burning?: PaletteOptions['primary']
    crystallize?: PaletteOptions['primary']
    heal?: PaletteOptions['primary']
    bloom?: PaletteOptions['primary']
    burgeon?: PaletteOptions['primary']
    hyperbloom?: PaletteOptions['primary']
    lunarbloom?: PaletteOptions['primary']
    lunarcrystallize?: PaletteOptions['primary']
    stellarconduct?: PaletteOptions['primary']
    stellarcryo?: PaletteOptions['primary']
    stellarswirl?: PaletteOptions['primary']
  }
}

declare module '@mui/material/Button' {
  interface ButtonPropsColorOverrides {
    geo: true
    dendro: true
    pyro: true
    hydro: true
    cryo: true
    electro: true
    anemo: true
    physical: true

    vaporize: true
    melt: true
    spread: true
    aggravate: true
    overloaded: true
    superconduct: true
    electrocharged: true
    lunarcharged: true
    shattered: true
    swirl: true
    burning: true
    crystallize: true
    heal: true
    bloom: true
    burgeon: true
    hyperbloom: true
    lunarbloom: true
    lunarcrystallize: true
    stellarconduct: true
    stellarcryo: true
    stellarswirl: true
  }
}

declare module '@mui/material/Chip' {
  interface ChipPropsColorOverrides {
    geo: true
    dendro: true
    pyro: true
    hydro: true
    cryo: true
    electro: true
    anemo: true
    physical: true

    vaporize: true
    melt: true
    spread: true
    aggravate: true
    overloaded: true
    superconduct: true
    electrocharged: true
    lunarcharged: true
    shattered: true
    swirl: true
    burning: true
    crystallize: true
    heal: true
    bloom: true
    burgeon: true
    hyperbloom: true
    lunarbloom: true
    lunarcrystallize: true
    stellarconduct: true
    stellarcryo: true
    stellarswirl: true
  }
}

declare module '@mui/material/InputBase' {
  interface InputBasePropsColorOverrides {
    geo: true
    dendro: true
    pyro: true
    hydro: true
    cryo: true
    electro: true
    anemo: true
    physical: true

    vaporize: true
    melt: true
  }
}

declare module '@mui/material/SvgIcon' {
  interface SvgIconPropsColorOverrides {
    geo: true
    dendro: true
    pyro: true
    hydro: true
    cryo: true
    electro: true
    anemo: true
    physical: true

    vaporize: true
    melt: true
    spread: true
    aggravate: true
    overloaded: true
    superconduct: true
    electrocharged: true
    lunarcharged: true
    shattered: true
    swirl: true
    burning: true
    crystallize: true
    heal: true
    bloom: true
    burgeon: true
    hyperbloom: true
    lunarbloom: true
    lunarcrystallize: true
    stellarconduct: true
    stellarcryo: true
    stellarswirl: true
  }
}

/** [deep enough for text on a white card, the game's own text color] */
const gameColors = {
  geo: ['#b3762a', '#ffe699'],
  dendro: ['#558f12', '#99ff88'],
  pyro: ['#dd3f1b', '#ff9999'],
  hydro: ['#3a80c0', '#80c0ff'],
  cryo: ['#1f8fb0', '#99ffff'],
  electro: ['#b92be8', '#ffacff'],
  anemo: ['#2b8586', '#80ffd7'],
  physical: ['#5f6373', '#c3cddb'],
  vaporize: ['#a3650c', '#ffcb65'],
  melt: ['#a3650c', '#ffcb65'],
  spread: ['#127a62', '#3bc8a7'],
  aggravate: ['#17708f', '#3ba0c8'],
  overloaded: ['#b83257', '#ff9db3'],
  superconduct: ['#5b52b8', '#b7b1ff'],
  electrocharged: ['#8d37ad', '#e299fd'],
  lunarcharged: ['#8a3fa6', '#ecb8ff'],
  shattered: ['#1b7a78', '#98fffd'],
  swirl: ['#138060', '#66ffcb'],
  burning: ['#b83c25', '#ff8f73'],
  crystallize: ['#96650f', '#f8ba4e'],
  heal: ['#567c10', '#c0e86c'],
  bloom: ['#2f7f26', '#7be070'],
  burgeon: ['#7a6a10', '#c8b33b'],
  hyperbloom: ['#22659a', '#6cb4ea'],
  lunarbloom: ['#3f7a38', '#c8efc4'],
  lunarcrystallize: ['#857018', '#fff2ba'],
  stellarconduct: ['#7650b0', '#e4d1ff'],
  stellarcryo: ['#1f7683', '#abf7ff'],
  stellarswirl: ['#1f7f50', '#a1facc'],
} as const

const withGameColors = (base: Theme, column: 0 | 1) =>
  createTheme({
    ...base,
    palette: {
      ...base.palette,
      ...Object.fromEntries(
        Object.entries(gameColors).map(([name, colors]) => [
          name,
          base.palette.augmentColor({
            color: {
              main: colors[column],
              contrastText: column ? '#0f172a' : '#fff',
            },
            name,
          }),
        ])
      ),
    },
  })

export const themes = {
  light: withGameColors(commonThemes.light, 0),
  dark: withGameColors(commonThemes.dark, 1),
}
