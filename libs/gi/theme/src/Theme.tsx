import {
  parchmentTheme as commonParchmentTheme,
  theme as commonTheme,
} from '@genshin-optimizer/common/ui'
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

/** [on slate, on parchment, text on a solid fill] */
const gameColors = {
  geo: ['#e9b04f', '#96650f', '#222'],
  dendro: ['#a5c83b', '#587a12', '#222'],
  pyro: ['#ef6a50', '#c23f26'],
  hydro: ['#5b96f2', '#2a62bd'],
  cryo: ['#86c5e8', '#2b7797', '#12222c'],
  electro: ['#b583e0', '#7a41ad'],
  anemo: ['#5fd0b0', '#1b7f66', '#10231e'],
  physical: ['#aaaaaa', '#5f6373'],
  vaporize: ['#ffcb65', '#a3650c'],
  melt: ['#ffcb65', '#a3650c'],
  spread: ['#3bc8a7', '#127a62', '#fff'],
  aggravate: ['#3ba0c8', '#17708f', '#fff'],
  overloaded: ['#ff7e9a', '#b83257'],
  superconduct: ['#b7b1ff', '#5b52b8'],
  electrocharged: ['#e299fd', '#8d37ad'],
  lunarcharged: ['#ecb8ff', '#8a3fa6'],
  shattered: ['#98fffd', '#1b7a78'],
  swirl: ['#66ffcb', '#138060'],
  burning: ['#e2573f', '#b83c25'],
  crystallize: ['#f8ba4e', '#96650f'],
  heal: ['#c0e86c', '#567c10'],
  bloom: ['#47c83b', '#2f7f26', '#222'],
  burgeon: ['#c8b33b', '#7a6a10', '#fff'],
  hyperbloom: ['#3b8dc8', '#22659a', '#fff'],
  lunarbloom: ['#c8efc4', '#3f7a38', '#222'],
  lunarcrystallize: ['#fff2ba', '#857018', '#222'],
  stellarconduct: ['#e4d1ff', '#7650b0', '#222'],
  stellarcryo: ['#abf7ff', '#1f7683', '#222'],
  stellarswirl: ['#a1facc', '#1f7f50', '#222'],
} as const satisfies Record<string, readonly [string, string, string?]>

function withGameColors(base: Theme, column: 0 | 1) {
  const colors = Object.fromEntries(
    Object.entries(gameColors).map(([name, [dark, light, contrastText]]) => {
      const color = column
        ? { main: light, contrastText: '#fffaf0' }
        : { main: dark, ...(contrastText && { contrastText }) }
      return [name, base.palette.augmentColor({ color, name })]
    })
  )
  return createTheme({ ...base, palette: { ...base.palette, ...colors } })
}

export const theme = withGameColors(commonTheme, 0)
export const parchmentTheme = withGameColors(commonParchmentTheme, 1)
