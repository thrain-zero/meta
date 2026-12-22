/** biome-ignore-all assist/source/organizeImports: custom order */
import bow from './icon_bow.webp'
import catalyst from './icon_catalyst.webp'
import claymore from './icon_claymore.webp'
import polearm from './icon_polearm.webp'
import sword from './icon_sword.webp'

import condensed from './Item_Condensed_Resin.webp'
import fragile from './Item_Fragile_Resin.webp'

//EXP BOOKS
import experience from './Item_Adventurers_Experience.webp'
import wit from './Item_Heros_Wit.webp'
import advice from './Item_Wanderers_Advice.webp'

import team1 from './icon_team_1.webp'
import team2 from './icon_team_2.webp'
import team3 from './icon_team_3.webp'
import team4 from './icon_team_4.webp'

import circlet from './icon_slot_circlet.webp'
import flower from './icon_slot_flower.webp'
import goblet from './icon_slot_goblet.webp'
import plume from './icon_slot_plume.webp'
import sands from './icon_slot_sands.webp'

import hexerei from './UI_BtnIcon_Hexenzirkel.webp'
import moonsign from './UI_BtnIcon_MoonPhase.webp'

import polestarField from './UI_Buff_Element_StarSuperconductor.webp'
import stellarconduct from './UI_MessageIcon_StarSuperconductor.webp'
import superconduct from './UI_MessageIcon_Superconductivity.webp'

export const imgAssets = {
  weaponTypes: { bow, catalyst, claymore, polearm, sword },
  slot: {
    flower,
    plume,
    sands,
    goblet,
    circlet,
  },
  resin: {
    fragile,
    condensed,
  },
  exp_books: {
    advice,
    wit,
    experience,
  },
  team: {
    team1,
    team2,
    team3,
    team4,
  },
  resonance: {
    moonsign,
    hexerei,
  },
  reaction: {
    stellarconduct,
    polestarField,
    superconduct,
  },
} as const
