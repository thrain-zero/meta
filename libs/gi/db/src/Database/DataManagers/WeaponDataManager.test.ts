import { createTestDBStorage } from '@genshin-optimizer/common/database'
import type { WeaponKey } from '@genshin-optimizer/gi/consts'
import { allWeaponTypeKeys } from '@genshin-optimizer/gi/consts'
import { ArtCharDatabase } from '../ArtCharDatabase'
import type { LoadoutDatum } from './TeamDataManager'
import { emptySlotWeapon, initialWeapon } from './WeaponDataManager'

describe('WeaponDataManager', () => {
  let database: ArtCharDatabase
  let weapons: ArtCharDatabase['weapons']

  beforeEach(() => {
    const dbStorage = createTestDBStorage('go')
    database = new ArtCharDatabase(1, dbStorage)
    weapons = database.weapons
  })

  it('should clamp 1★ weapons to 70/4 and keep 5★ at 90/6', () => {
    const weaponInput = (key: WeaponKey) => ({
      key,
      level: 90,
      ascension: 6 as const,
      refinement: 1 as const,
      location: '',
      lock: false,
    })

    expect(weapons['validate'](weaponInput('DullBlade'))).toMatchObject({
      level: 70,
      ascension: 4,
    })
    expect(weapons['validate'](weaponInput('Deathmatch'))).toMatchObject({
      level: 90,
      ascension: 6,
    })
  })

  it('should calculate empty slots with a weapon that can exist', () => {
    for (const type of allWeaponTypeKeys)
      expect(weapons['validate'](emptySlotWeapon(type))).toMatchObject({
        level: 1,
        ascension: 0,
      })
    // and keep it out of the inventory
    database.chars.getOrInit('Bennett')
    const teamCharId = database.teamChars.new('Bennett')
    const teamId = database.teams.new()
    database.teams.set(teamId, (team) => {
      team.loadoutData[0] = { teamCharId } as LoadoutDatum
    })
    const loadout = database.teams.getLoadoutDatum(teamId, teamCharId)!
    expect(database.teams.getLoadoutWeapon(loadout)).toEqual(
      emptySlotWeapon('sword')
    )
    expect(weapons.values).toEqual([])
  })

  it('should find the builds that use a weapon', () => {
    const sword = weapons.new(initialWeapon('FavoniusSword'))
    const otherSword = weapons.new(initialWeapon('FavoniusSword'))
    const build1 = database.builds.new({
      characterKey: 'Bennett',
      weaponId: sword,
    })
    const build2 = database.builds.new({
      characterKey: 'Xingqiu',
      weaponId: sword,
    })
    database.builds.new({ characterKey: 'Bennett', weaponId: otherSword })

    expect(database.builds.entriesWithWeapon(sword).map(([id]) => id)).toEqual([
      build1,
      build2,
    ])
    expect(database.builds.entriesWithWeapon('nonexistent')).toEqual([])
  })

  it('should empty the weapon slot of builds that use a removed weapon', () => {
    const sword = weapons.new(initialWeapon('FavoniusSword'))
    const buildId = database.builds.new({
      characterKey: 'Bennett',
      weaponId: sword,
    })

    weapons.remove(sword)

    expect(database.builds.get(buildId)!.weaponId).toBeUndefined()
    expect(weapons.values).toEqual([])
  })

  it('should leave the slot of a character empty when its weapon goes', () => {
    const sword = weapons.new({
      ...initialWeapon('FavoniusSword'),
      location: 'Bennett',
    })
    weapons.set(sword, { location: 'Xingqiu' })
    expect(database.chars.get('Bennett')!.equippedWeapon).toBe('')
    expect(database.chars.get('Xingqiu')!.equippedWeapon).toBe(sword)

    weapons.set(sword, { location: '' })
    expect(database.chars.get('Xingqiu')!.equippedWeapon).toBe('')
    expect(weapons.values.length).toBe(1)
  })

  it('should not add weapons when only artifacts are imported', () => {
    const artifacts = ['Bennett', 'Xingqiu'].map((location) => ({
      setKey: 'GladiatorsFinale',
      slotKey: 'flower',
      level: 0,
      rarity: 5,
      mainStatKey: 'hp',
      substats: [],
      lock: false,
      location,
    }))
    const good = { format: 'GOOD', version: 3, source: 'test' }
    database.importGOOD({ ...good, artifacts } as any, true, true, false)
    expect(database.chars.keys).toEqual(['Bennett', 'Xingqiu'])
    expect(weapons.values).toEqual([])

    // The weapon scan that follows brings exactly what it saw
    const real = { ...initialWeapon('FavoniusSword'), location: 'Bennett' }
    database.importGOOD({ ...good, weapons: [real] } as any, true, true, false)
    expect(weapons.values.map(({ key }) => key)).toEqual(['FavoniusSword'])

    // and a later one moves it, without a trace on who had it before
    const moved = { ...real, location: 'Xingqiu' }
    database.importGOOD({ ...good, weapons: [moved] } as any, true, true, false)
    expect(weapons.values.length).toBe(1)
    expect(database.chars.get('Bennett')!.equippedWeapon).toBe('')
    expect(database.chars.get('Xingqiu')!.equippedWeapon).toBe(weapons.keys[0])
  })
})
