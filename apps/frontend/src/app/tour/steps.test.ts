import type { Facts } from './steps'
import { stepFor } from './steps'

const at = (path: string, change: Partial<Facts> = {}, ...places: string[]) =>
  ({
    path,
    hasArtifacts: false,
    hasRoster: false,
    hasTeams: false,
    modal: false,
    has: (place: string) => places.includes(place),
    ...change,
  }) satisfies Facts
const id = (facts: Facts, ...seen: string[]) => stepFor(facts, seen)?.id
const ready = { hasArtifacts: true, hasRoster: true }

describe('The tour', () => {
  it('leads from the home page to the artifacts', () => {
    expect(id(at('/'))).toBe('start')
    const lite = at('/lite', {}, 'nav-lite', 'artifacts')
    expect(id(lite)).toBe('lite')
    expect(id(lite, 'lite')).toBe('artifacts')
  })
  it('stays with the player while they scan', () => {
    const choose = at('/scanner', {}, 'scan-how', 'scan-names', 'scan-video')
    expect(id(choose, 'lite')).toBe('scan-how')
    expect(id(choose, 'lite', 'scan-how')).toBe('scan-names')
    expect(id(choose, 'scan-how', 'scan-names')).toBe('scan-video')
    // These need the whole page
    for (const step of ['scan-line', 'scan-scan', 'scan-done'])
      expect(stepFor(at('/scanner', {}, step), [])).not.toHaveProperty('target')
    expect(id(at('/scanner', { hasArtifacts: true }, 'scan-done'))).toBe('back')
  })
  it('leaves out what is there already', () => {
    expect(id(at('/lite', { hasArtifacts: true }), 'lite')).toBe('roster')
    expect(id(at('/lite', ready), 'lite')).toBe('new')
  })
  it('makes a team, one choice after the other', () => {
    const quick = (...places: string[]) =>
      at('/lite', ready, 'quick', ...places)
    expect(id(quick('empty-member', 'optimize'))).toBe('character')
    const picking = { ...quick('empty-member'), modal: true }
    expect(id(picking)).toBe('pick')
    const one = ['member', 'character', 'empty-member', 'no-weapon', 'sets']
    expect(id(quick(...one))).toBe('more')
    expect(id(quick(...one), 'more')).toBe('weapon')
    expect(id({ ...quick(...one), modal: true }, 'more')).toBe('pick-weapon')
    expect(id({ ...quick(...one, 'confirm'), modal: true }, 'more')).toBe(
      'confirm'
    )
    // Everyone has a weapon now
    const armed = ['member', 'character', 'weapon', 'sets', 'optimize']
    expect(id(quick(...armed))).toBe('numbers')
    expect(id(quick(...armed), 'numbers')).toBe('sets')
    expect(id(quick(...armed), 'numbers', 'sets')).toBe('optimize')
    expect(id(quick(...armed, 'running'))).toBe('running')
  })
  it('ends with a saved team and the way to add an artifact', () => {
    const done = at(
      '/lite',
      { ...ready, hasTeams: true },
      ...['quick', 'member', 'result', 'builds', 'equip', 'play', 'close']
    )
    expect(id(done)).toBe('result')
    expect(id(done, 'result', 'builds')).toBe('equip')
    expect(id(done, 'result', 'builds', 'equip', 'play')).toBe('close')
    const closed = at('/lite', { ...ready, hasTeams: true }, 'teams', 'new')
    expect(id(closed, 'lite', 'result')).toBe('saved')
    expect(stepFor(closed, ['lite', 'result', 'saved'])).toMatchObject({
      id: 'add-artifact',
      button: 'finish',
    })
    const teams = (lock: string) =>
      at('/lite', { ...ready, hasTeams: true }, 'teams', lock)
    expect(stepFor(teams('lock'), ['result', 'saved'])).toMatchObject({
      id: 'lock',
      button: 'skip',
    })
    expect(id(teams('lock'), 'result', 'saved', 'lock')).toBe('add-artifact')
    expect(id(teams('locked'), 'result', 'saved')).toBe('locked')
    for (const lock of ['lock', 'locked'])
      expect(id(teams(lock), 'result', 'saved', 'locked')).toBe('add-artifact')
    const adding = at(
      '/lite',
      { ...ready, hasTeams: true, modal: true },
      ...['teams', 'shot']
    )
    expect(stepFor(adding, ['result', 'saved'])).toEqual({
      id: 'shot',
      stage: 'equip',
      button: 'finish',
    })
  })
  it('points at the button that brings the artifacts in', () => {
    const window = (path: string, ...places: string[]) => ({
      ...at(path, {}, ...places),
      modal: true,
    })
    expect(id(window('/lite', 'artifacts'))).toBe('file')
    expect(id(window('/lite', 'artifacts', 'import'))).toBe('import')
    expect(id(window('/scanner', 'scan-done', 'import'))).toBe('import')
  })
  it('finds the way back', () => {
    expect(id(at('/teams', ready))).toBe('lost')
    const closed = at('/lite', { ...ready, hasTeams: true }, 'teams', 'new')
    expect(id(closed, 'lite', 'opened')).toBe('reopen')
    const problem = at('/lite', ready, 'quick', 'member', 'problem', 'optimize')
    expect(id(problem)).toBe('problem')
    expect(id(problem, 'problem')).toBe('optimize')
  })
})
