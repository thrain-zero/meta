import { SandboxStorage } from '@genshin-optimizer/common/database'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import {
  ArtCharDatabase,
  type BuildTc,
  type LoadoutDatum,
  type Team,
  type TeamCharacter,
} from '@genshin-optimizer/gi/db'
import type { CalcResult } from '@genshin-optimizer/gi/uidata'
import { getTeamDataCalc } from '../'

const team = [
  ['Anastasya', 'Silverdawn'],
  ['Danica', 'TorrentsOfSpring'],
  ['Fischl', 'HuntersBow'],
  ['Kaeya', 'DullBlade'],
] as const

/** All damage numbers of a character, and the CRIT Rate used for them */
function calculate(
  key: CharacterKey,
  critRate_: number,
  hitMode: string,
  uptime: string | undefined,
  members: readonly (readonly [string, string])[] = team
) {
  const database = new ArtCharDatabase(1, new SandboxStorage())
  const loadoutData = members.map(([key, weapon]) => {
    database.chars.set(key as CharacterKey, {
      level: 90,
      ascension: 6,
      talent: { auto: 9, skill: 9, burst: 9 },
    })
    const buildTcId = database.buildTcs.new({
      name: 'test',
      description: '',
      characterKey: key,
      artifact: {
        slots: Object.fromEntries(
          [
            ['flower', 'hp'],
            ['plume', 'atk'],
            ['sands', 'atk_'],
            ['goblet', 'atk_'],
            ['circlet', 'critDMG_'],
          ].map(([slot, statKey]) => [slot, { level: 20, rarity: 5, statKey }])
        ),
        substats: {
          type: 'mid',
          stats: { critRate_, critDMG_: 100 },
          rarity: 5,
        },
        sets: {},
      },
      weapon: { key: weapon, level: 90, ascension: 6, refinement: 1 },
    } as unknown as Partial<BuildTc>)
    const teamCharId = database.teamChars.new(
      key as CharacterKey,
      { hitMode } as Partial<TeamCharacter>
    )
    return { teamCharId, buildType: 'tc', buildTcId } as LoadoutDatum
  })
  const resonance = (uptime ? { ShatteringIce: uptime } : {}) as Record<
    string,
    string
  >
  const teamId = database.teams.new({
    loadoutData,
    conditional: { resonance, reaction: {} },
  } as Partial<Team>)
  const i = members.findIndex(([k]) => k === key)
  const { target } = getTeamDataCalc(
    database,
    teamId,
    'F',
    loadoutData[i].teamCharId
  )![key]!
  const display = target.getDisplay() as Record<
    string,
    Record<string, CalcResult>
  >
  return Object.fromEntries(
    Object.entries(display).flatMap(([section, nodes]) =>
      Object.entries(nodes)
        .filter(([, node]) => node && !node.isEmpty)
        .map(([name, node]) => [`${section}.${name}`, node.value])
    )
  )
}

describe('Shattering Ice', () => {
  // From far below 100% CRIT Rate to where 15% goes over it, and above it
  it.each([
    10, 60, 72, 78, 84, 95,
  ])('averages the hits with and without it, %d%% from substats', (critRate) => {
    for (const key of ['Anastasya', 'Kaeya', 'Fischl'] as const) {
      const off = calculate(key, critRate, 'avgHit', undefined)
      const on = calculate(key, critRate, 'avgHit', 'on')
      const half = calculate(key, critRate, 'avgHit', 'half')
      expect(Object.keys(half)).toEqual(Object.keys(off))
      for (const [name, value] of Object.entries(half))
        expect(value, `${key} ${name}`).toBeCloseTo(
          (off[name] + on[name]) / 2,
          4
        )
    }
  })
  it('adds 15% or 7.5% CRIT Rate', () => {
    const rate = (uptime?: string) =>
      calculate('Kaeya', 30, 'avgHit', uptime)['basic.critRate_']
    expect(rate()).toBeCloseTo(0.35)
    expect(rate('on') - rate()).toBeCloseTo(0.15)
    expect(rate('half') - rate()).toBeCloseTo(0.075)
  })
  it('changes nothing for hits that always or never CRIT', () => {
    for (const hitMode of ['hit', 'critHit']) {
      const { 'basic.critRate_': _a, ...off } = calculate(
        'Kaeya',
        84,
        hitMode,
        undefined
      )
      const { 'basic.critRate_': _b, ...half } = calculate(
        'Kaeya',
        84,
        hitMode,
        'half'
      )
      expect(half).toEqual(off)
    }
  })
  it('needs two Cryo characters', () => {
    const one = [
      ...team.slice(0, 1),
      ...team.slice(1, 3),
      ['Amber', 'HuntersBow'],
    ] as const
    for (const uptime of ['on', 'half'])
      expect(calculate('Fischl', 90, 'avgHit', uptime, one)).toEqual(
        calculate('Fischl', 90, 'avgHit', undefined, one)
      )
  })
})
