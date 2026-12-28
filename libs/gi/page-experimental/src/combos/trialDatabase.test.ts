import { SandboxStorage } from '@genshin-optimizer/common/database'
import { objKeyMap } from '@genshin-optimizer/common/util'
import { allArtifactSlotKeys } from '@genshin-optimizer/gi/consts'
import {
  ArtCharDatabase,
  initCustomMultiTarget,
} from '@genshin-optimizer/gi/db'
import type { ReadyCombo } from './readyCombos'
import { getConstraints, setConstraints, trialDatabase } from './trialDatabase'

const combo = (id: string): ReadyCombo => ({
  id,
  character: 'Furina',
  team: ['Furina'],
  rotation: 'E Q',
  assumptions: [],
  conditions: [],
  target: { name: id, targets: [] },
})
const combos = [combo('a'), combo('b')]
const builds = {
  builds: [{ artifactIds: objKeyMap(allArtifactSlotKeys, () => undefined) }],
  buildDate: 5,
}

function setup() {
  const database = new ArtCharDatabase(1, new SandboxStorage())
  const id = database.teamChars.new('Furina')
  const { optConfigId } = database.teamChars.get(id)!
  const kept = new Map<string, string>()
  const storage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  }
  const open = (list = combos) => trialDatabase(database, id, list, storage)
  /** Everything the other pages can see */
  const saved = () => {
    const { dbMeta: _, ...rest } = Object.fromEntries(database.storage.entries)
    return rest
  }
  return { database, id, optConfigId, open, saved, storage }
}

describe('trialDatabase', () => {
  it('adds the combos without saving them', () => {
    const { database, id, open, saved } = setup()
    const before = saved()
    const trial = open()
    const names = () =>
      trial.teamChars.get(id)!.customMultiTargets.map(({ name }) => name)
    expect(names()).toEqual(['a', 'b'])
    expect(trial.teamChars.get(id)).toBe(trial.teamChars.get(id))
    expect(database.teamChars.get(id)!.customMultiTargets).toEqual([])
    expect(saved()).toEqual(before)
  })
  it('keeps the goal, the limits, the graph and the builds apart', () => {
    const { database, optConfigId, open, saved } = setup()
    database.optConfigs.set(optConfigId, { optimizationTarget: ['skill', 'x'] })
    database.optConfigs.newOrSetGeneratedBuildList(optConfigId, {
      builds: [],
      buildDate: 1,
    })
    const before = saved()
    const trial = open()
    const config = () => trial.optConfigs.get(optConfigId)!
    const found = () =>
      trial.generatedBuildList.get(config().generatedBuildListId)
    // The player's own goal, until another one is chosen here
    expect(config().optimizationTarget).toEqual(['skill', 'x'])
    expect(found()).toBeUndefined()

    trial.optConfigs.set(optConfigId, { optimizationTarget: ['custom', '1'] })
    trial.optConfigs.set(optConfigId, { plotBase: ['basic', 'hp'] })
    trial.optConfigs.set(optConfigId, {
      statFilters: { enerRech_: [{ value: 180, disabled: false }] },
    })
    trial.optConfigs.newOrSetGeneratedBuildList(optConfigId, builds)
    expect(config().optimizationTarget).toEqual(['custom', '1'])
    expect(config().plotBase).toEqual(['basic', 'hp'])
    expect(config().statFilters['enerRech_'][0].value).toBe(180)
    expect(config()).toBe(config())
    expect(found()?.buildDate).toBe(5)
    expect(saved()).toEqual(before)

    // Still there on the next visit
    const next = open()
    expect(next.optConfigs.get(optConfigId)).toEqual(config())
    expect(next.generatedBuildList.get('experimentalBuilds')).toEqual(found())
  })
  it('raises one stat instead of the goal, until another goal is chosen', () => {
    const { database, id, optConfigId, open, saved, storage } = setup()
    const before = saved()
    open().optConfigs.set(optConfigId, { optimizationTarget: ['custom', '0'] })
    const max = ['basic', 'eleMas']
    const statFilters = {
      '["basic","enerRech_"]': [{ value: 160, disabled: false }],
    }
    setConstraints(database, id, { statFilters, max }, storage)
    expect(getConstraints(database, id, storage)).toEqual({ statFilters, max })
    const config = () => open().optConfigs.get(optConfigId)!
    expect(config().optimizationTarget).toEqual(max)
    expect(config().statTarget).toEqual(max)
    expect(config().statFilters).toEqual(statFilters)
    expect(saved()).toEqual(before)

    // Without it, the goal from before is back
    setConstraints(database, id, { statFilters }, storage)
    expect(config().optimizationTarget).toEqual(['custom', '0'])

    setConstraints(database, id, { statFilters, max }, storage)
    open().optConfigs.set(optConfigId, { optimizationTarget: ['custom', '1'] })
    expect(config().optimizationTarget).toEqual(['custom', '1'])
    expect(getConstraints(database, id, storage).max).toBeUndefined()
    expect(getConstraints(database, id, storage).statFilters).toEqual(
      statFilters
    )
  })
  it('can turn off something the player has set', () => {
    const { database, optConfigId, open } = setup()
    database.optConfigs.set(optConfigId, { plotBase: ['basic', 'hp'] })
    open().optConfigs.set(optConfigId, { plotBase: undefined })
    expect(open().optConfigs.get(optConfigId)!.plotBase).toBeUndefined()
    expect(database.optConfigs.get(optConfigId)!.plotBase).toBeDefined()
  })
  it('shares all other settings, also when set with a function', () => {
    const { database, optConfigId, open } = setup()
    const trial = open()
    trial.optConfigs.set(optConfigId, { optimizationTarget: ['custom', '0'] })
    trial.optConfigs.set(optConfigId, (config) => {
      config.allowPartial = true
    })
    trial.optConfigs.set(optConfigId, ({ levelHigh }) => ({
      levelLow: levelHigh - 4,
    }))
    const shared = database.optConfigs.get(optConfigId)!
    expect(shared.allowPartial).toBe(true)
    expect(shared.levelLow).toBe(16)
    expect(shared.optimizationTarget).toBeUndefined()
    expect(shared.generatedBuildListId).toBeUndefined()
    database.optConfigs.set(optConfigId, { maxBuildsToShow: 10 })
    expect(trial.optConfigs.get(optConfigId)!.maxBuildsToShow).toBe(10)
  })
  it("keeps the goal when the player's own combos or the list change", () => {
    const { database, id, optConfigId, open } = setup()
    const trial = open()
    trial.optConfigs.set(optConfigId, { optimizationTarget: ['custom', '1'] })
    trial.teamChars.set(id, { customMultiTargets: [initCustomMultiTarget(1)] })
    expect(database.teamChars.get(id)!.customMultiTargets).toHaveLength(1)
    const goal = (db: ArtCharDatabase) =>
      db.optConfigs.get(optConfigId)!.optimizationTarget
    expect(goal(trial)).toEqual(['custom', '2'])
    expect(goal(open([combo('b'), combo('c')]))).toEqual(['custom', '1'])
    expect(goal(open([combo('c')]))).toBeUndefined()
  })
  it('tells listeners about both kinds of changes', () => {
    const { database, optConfigId, open } = setup()
    const trial = open()
    const listener = vi.fn()
    const unfollow = trial.optConfigs.follow(optConfigId, listener)
    trial.optConfigs.set(optConfigId, { optimizationTarget: ['custom', '0'] })
    expect(listener).toHaveBeenCalledTimes(1)
    database.optConfigs.set(optConfigId, { allowPartial: true })
    expect(listener).toHaveBeenCalledTimes(2)
    unfollow()
    trial.optConfigs.set(optConfigId, { optimizationTarget: ['custom', '1'] })
    database.optConfigs.set(optConfigId, { allowPartial: false })
    expect(listener).toHaveBeenCalledTimes(2)
  })
  it('leaves other characters alone', () => {
    const { database, open } = setup()
    const other = database.teamChars.new('Skirk')
    const { optConfigId } = database.teamChars.get(other)!
    const trial = open()
    trial.optConfigs.set(optConfigId, { optimizationTarget: ['skill', 'y'] })
    expect(database.optConfigs.get(optConfigId)!.optimizationTarget).toEqual([
      'skill',
      'y',
    ])
    expect(trial.teamChars.get(other)).toBe(database.teamChars.get(other))
  })
})
