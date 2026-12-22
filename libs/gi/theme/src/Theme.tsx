import { theme as commonTheme } from '@genshin-optimizer/common/ui'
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

/** Deep enough to read as text on a white card */
const gameColors = {
  geo: '#b3762a',
  dendro: '#558f12',
  pyro: '#dd3f1b',
  hydro: '#3a80c0',
  cryo: '#1f8fb0',
  electro: '#b92be8',
  anemo: '#2b8586',
  physical: '#5f6373',
  vaporize: '#a3650c',
  melt: '#a3650c',
  spread: '#127a62',
  aggravate: '#17708f',
  overloaded: '#b83257',
  superconduct: '#5b52b8',
  electrocharged: '#8d37ad',
  lunarcharged: '#8a3fa6',
  shattered: '#1b7a78',
  swirl: '#138060',
  burning: '#b83c25',
  crystallize: '#96650f',
  heal: '#567c10',
  bloom: '#2f7f26',
  burgeon: '#7a6a10',
  hyperbloom: '#22659a',
  lunarbloom: '#3f7a38',
  lunarcrystallize: '#857018',
  stellarconduct: '#7650b0',
  stellarcryo: '#1f7683',
  stellarswirl: '#1f7f50',
} as const

export const theme = createTheme({
  ...commonTheme,
  palette: {
    ...commonTheme.palette,
    ...Object.fromEntries(
      Object.entries(gameColors).map(([name, main]) => [
        name,
        commonTheme.palette.augmentColor({
          color: { main, contrastText: '#fff' },
          name,
        }),
      ])
    ),
  },
})
