import {
  createTestDBStorage,
  SandboxStorage,
} from '@genshin-optimizer/common/database'
import {
  allTravelerKeys,
  selectableCharacterKeys,
  selectableWeaponKeys,
} from '@genshin-optimizer/gi/consts'
import { ArtCharDatabase, initialCharacter, initialWeapon } from './Database'
import { addEverything, missingFromInventory } from './everything'

const all = {
  characters: selectableCharacterKeys.length,
  weapons: selectableWeaponKeys.length,
}

describe('adding every character and weapon', () => {
  it('starts empty and fills up once', () => {
    const database = new ArtCharDatabase(1, createTestDBStorage('go'))
    expect(database.chars.keys.length + database.weapons.keys.length).toBe(0)
    expect(addEverything(database)).toEqual(all)
    expect(database.chars.keys.length).toBe(all.characters)
    expect(database.weapons.keys.length).toBe(all.weapons)
    expect(database.weapons.values.some(({ location }) => location)).toBe(false)
    expect(addEverything(database)).toEqual({ characters: 0, weapons: 0 })
  })

  it('leaves what is there as it is', () => {
    const database = new ArtCharDatabase(1, createTestDBStorage('go'))
    database.chars.set('Furina', { ...initialCharacter('Furina'), level: 81 })
    database.chars.set('TravelerAnemo', {
      ...initialCharacter('TravelerAnemo'),
      level: 60,
      ascension: 4,
    })
    const sword = { ...initialWeapon('FavoniusSword'), level: 20, ascension: 1 }
    const id = database.weapons.new({ ...sword, location: 'Furina' })
    const own = [database.chars.get('Furina'), database.weapons.get(id)]
    addEverything(database)
    expect([database.chars.get('Furina'), database.weapons.get(id)]).toEqual(
      own
    )
    expect(database.weapons.keys.length).toBe(all.weapons)
    for (const key of allTravelerKeys)
      expect(database.chars.get(key)?.level).toBe(60)
  })

  // Starter weapons were once handed out by themselves, and cleaned up later
  it('keeps the starter weapons when the inventory is opened again', () => {
    const storage = new SandboxStorage({})
    addEverything(new ArtCharDatabase(1, storage))
    const again = new ArtCharDatabase(1, storage)
    expect(missingFromInventory(again)).toEqual({ characters: [], weapons: [] })
    const copy = new ArtCharDatabase(2, createTestDBStorage('go'))
    copy.importGOOD(again.exportGOOD() as any, false, false, false)
    expect(copy.weapons.keys.length).toBe(all.weapons)
    expect(copy.chars.keys.length).toBe(all.characters)
  })
})
