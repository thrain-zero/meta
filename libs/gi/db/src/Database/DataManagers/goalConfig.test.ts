import { createTestDBStorage } from '@genshin-optimizer/common/database'
import { ArtCharDatabase } from '../ArtCharDatabase'
import { goalConfig } from './OptConfigDataManager'

describe('goalConfig, for characters whose damage is turned off', () => {
  const database = new ArtCharDatabase(1, createTestDBStorage('go'))
  const er = JSON.stringify(['basic', 'enerRech_'])
  const hit = JSON.stringify(['burst', 'dmg'])
  const id = database.optConfigs.new({
    optimizationTarget: ['burst', 'dmg'],
    plotBase: ['skill', 'dmg'],
    statFilters: {
      [er]: [{ value: 160, disabled: false }],
      [hit]: [{ value: 1000, disabled: false }],
    },
  })
  const stored = () => database.optConfigs.get(id)!

  it('changes nothing while damage is on', () => {
    expect(goalConfig(stored(), false)).toBe(stored())
  })
  it('leaves out the goal, limits and graph about damage', () => {
    const config = goalConfig(stored(), true)
    expect(config.optimizationTarget).toBeUndefined()
    expect(config.plotBase).toBeUndefined()
    expect(Object.keys(config.statFilters)).toEqual([er])
  })
  it('keeps the damage goal next to the chosen stat', () => {
    database.optConfigs.set(id, { statTarget: ['basic', 'eleMas'] })
    expect(goalConfig(stored(), true).optimizationTarget).toEqual([
      'basic',
      'eleMas',
    ])
    expect(goalConfig(stored(), false).optimizationTarget).toEqual([
      'burst',
      'dmg',
    ])
    expect(Object.keys(stored().statFilters)).toEqual([er, hit])
  })
  it('uses a goal that already is a stat', () => {
    const config = {
      ...stored(),
      statTarget: undefined,
      optimizationTarget: ['basic', 'hp'],
    }
    expect(goalConfig(config, true).optimizationTarget).toEqual(['basic', 'hp'])
  })
  it('remembers the choice per character', () => {
    expect(database.charMeta.get('KaedeharaKazuha').statsOnly).toBe(false)
    database.charMeta.set('KaedeharaKazuha', { statsOnly: true })
    expect(database.charMeta.get('KaedeharaKazuha').statsOnly).toBe(true)
    expect(database.charMeta.get('Furina').statsOnly).toBe(false)
  })
})
