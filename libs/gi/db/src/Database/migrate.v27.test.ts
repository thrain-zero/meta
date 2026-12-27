import {
  createTestDBStorage,
  SandboxStorage,
} from '@genshin-optimizer/common/database'
import { ArtCharDatabase } from './ArtCharDatabase'
import { initialCharacter } from './DataManagers/CharacterDataManager'
import { initialWeapon } from './DataManagers/WeaponDataManager'

const starter = {
  ...initialWeapon('DullBlade'),
  level: 70,
  ascension: 4,
}
const weapons = {
  weapon_0: { ...starter, location: 'Bennett' },
  weapon_1: { ...starter, location: '' },
  // These can only be the player's own
  weapon_2: { ...starter, level: 1, ascension: 0, location: 'Xingqiu' },
  weapon_3: { ...starter, lock: true, location: '' },
  weapon_4: { ...initialWeapon('FavoniusSword'), location: 'Kaeya' },
}
const kept = ['weapon_2', 'weapon_3', 'weapon_4']

describe('migrate to 27: drop handed out starter weapons', () => {
  it('should clean up a stored inventory', () => {
    const storage = new SandboxStorage({})
    storage.setDBVersion(26)
    storage.set('char_Bennett', initialCharacter('Bennett'))
    for (const [id, weapon] of Object.entries(weapons)) storage.set(id, weapon)
    storage.set('build_0', {
      name: 'Mine',
      characterKey: 'Bennett',
      weaponId: 'weapon_0',
      artifactIds: {},
    })

    const database = new ArtCharDatabase(1, storage)
    expect([...database.weapons.keys].sort()).toEqual(kept)
    expect(database.chars.get('Bennett')?.equippedWeapon).toBe('')
    expect(database.chars.get('Xingqiu')?.equippedWeapon).toBe('weapon_2')
    expect(database.builds.get('build_0')?.name).toBe('Mine')
    expect(database.builds.get('build_0')?.weaponId).toBeUndefined()
  })

  it.each([
    ['Genshin Optimizer', 3],
    ['Some scanner', 5],
  ])('should import a file from %s with %i weapons', (source, count) => {
    const database = new ArtCharDatabase(1, createTestDBStorage('go'))
    const good = {
      format: 'GOOD',
      version: 3,
      source,
      ...(source === 'Genshin Optimizer' && { dbVersion: 26 }),
      weapons: Object.entries(weapons).map(([id, w]) => ({ ...w, id })),
    }
    database.importGOOD(good as any, true, true, false)
    expect(database.weapons.keys.length).toBe(count)
  })
})
