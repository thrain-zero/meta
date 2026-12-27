import {
  allTravelerKeys,
  type CharacterKey,
  selectableCharacterKeys,
  selectableWeaponKeys,
  type TravelerKey,
} from '@genshin-optimizer/gi/consts'
import type { ArtCharDatabase } from './Database'
import { initialCharacter, initialWeapon } from './Database'

const isTraveler = (key: CharacterKey) =>
  allTravelerKeys.includes(key as TravelerKey)

/** The characters and weapons of the game that are not in the inventory */
export function missingFromInventory(database: ArtCharDatabase) {
  const weapons = new Set(database.weapons.values.map(({ key }) => key))
  return {
    characters: selectableCharacterKeys.filter(
      (key) => !database.chars.keys.includes(key)
    ),
    weapons: selectableWeaponKeys.filter((key) => !weapons.has(key)),
  }
}

/**
 * Adds every character and one of every weapon, at a high level and with
 * nobody holding the weapons. What is in the inventory already stays as it is.
 */
export function addEverything(database: ArtCharDatabase) {
  const { characters, weapons } = missingFromInventory(database)
  // The Traveler has one level for all elements
  const traveler = allTravelerKeys
    .map((key) => database.chars.get(key))
    .find((char) => char)
  for (const key of characters) {
    const character = initialCharacter(key)
    if (traveler && isTraveler(key)) {
      character.level = traveler.level
      character.ascension = traveler.ascension
    }
    database.chars.set(key, character)
  }
  for (const key of weapons) database.weapons.new(initialWeapon(key))
  return { characters: characters.length, weapons: weapons.length }
}
