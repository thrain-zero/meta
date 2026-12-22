/** biome-ignore-all assist/source/organizeImports: custom order */
import bow from './symbols/weapon_bow.webp'
import catalyst from './symbols/weapon_catalyst.webp'
import claymore from './symbols/weapon_claymore.webp'
import polearm from './symbols/weapon_polearm.webp'
import sword from './symbols/weapon_sword.webp'

import bowInk from './symbols/weapon_bow_ink.webp'
import catalystInk from './symbols/weapon_catalyst_ink.webp'
import claymoreInk from './symbols/weapon_claymore_ink.webp'
import polearmInk from './symbols/weapon_polearm_ink.webp'
import swordInk from './symbols/weapon_sword_ink.webp'

import anemo from './symbols/element_anemo.webp'
import cryo from './symbols/element_cryo.webp'
import dendro from './symbols/element_dendro.webp'
import electro from './symbols/element_electro.webp'
import geo from './symbols/element_geo.webp'
import hydro from './symbols/element_hydro.webp'
import pyro from './symbols/element_pyro.webp'

import archiveMenu from './symbols/menu_archive.webp'
import artifactsMenu from './symbols/menu_artifacts.webp'
import charactersMenu from './symbols/menu_characters.webp'
import helpMenu from './symbols/menu_help.webp'
import optimizeMenu from './symbols/menu_optimize.webp'
import weaponsMenu from './symbols/menu_weapons.webp'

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

import circlet from './icon_slot_circlet.svg'
import flower from './icon_slot_flower.svg'
import goblet from './icon_slot_goblet.svg'
import plume from './icon_slot_plume.svg'
import sands from './icon_slot_sands.svg'

import hexerei from './UI_BtnIcon_Hexenzirkel.webp'
import moonsign from './UI_BtnIcon_MoonPhase.webp'

import polestarField from './UI_Buff_Element_StarSuperconductor.webp'
import stellarconduct from './UI_MessageIcon_StarSuperconductor.webp'
import superconduct from './UI_MessageIcon_Superconductivity.webp'

export const imgAssets = {
  /** White, for navy tiles */
  weaponTypes: { bow, catalyst, claymore, polearm, sword },
  /** The same symbols in slate, for white cards */
  weaponTypesInk: {
    bow: bowInk,
    catalyst: catalystInk,
    claymore: claymoreInk,
    polearm: polearmInk,
    sword: swordInk,
  },
  elements: { anemo, cryo, dendro, electro, geo, hydro, pyro },
  /** Alpha masks, so they take the color of the text around them */
  menu: {
    archive: archiveMenu,
    artifacts: artifactsMenu,
    characters: charactersMenu,
    help: helpMenu,
    optimize: optimizeMenu,
    weapons: weaponsMenu,
  },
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
