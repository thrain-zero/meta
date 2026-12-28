import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type { CustomMultiTarget } from '@genshin-optimizer/gi/db'
import readyCombosJson from './readyCombos.json'

/** A researched combo, offered on this page only */
export interface ReadyCombo {
  /** Never change or reuse it: a player's goal is remembered by it */
  id: string
  character: CharacterKey
  /** Some of the hits need this constellation */
  minConstellation?: number
  /** The team it was made for */
  team: CharacterKey[]
  rotation: string
  /** Length of the rotation */
  seconds?: number
  assumptions: string[]
  /** Buffs the player has to turn on */
  conditions: string[]
  target: CustomMultiTarget
}

export const readyCombos = readyCombosJson as unknown as ReadyCombo[]

export function getReadyCombos(characterKey: CharacterKey): ReadyCombo[] {
  return readyCombos.filter(({ character }) => character === characterKey)
}
