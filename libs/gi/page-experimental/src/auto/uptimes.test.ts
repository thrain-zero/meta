import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type { ArtCharDatabase, CustomTarget } from '@genshin-optimizer/gi/db'
import type { Judged } from './auto'
import { hitCases, withChanges } from './caseData'
import type { TimelineEvent } from './rules'
import { Combo, judge, ruleOf, watchedFor } from './rules'
import type { Uptimes } from './uptimes'
import { casesOf, uptimesOf } from './uptimes'

const second = 60
const members: CharacterKey[] = ['Vodyanitsa', 'Anastasya']
const thrillingTales = ['ThrillingTalesOfDragonSlayers', 'Heritage'] as const

/** The first one leaves after a second, the other hits once a second */
function combo(attacks: number, rules: string[] = []) {
  const starts = [0, 30 * second]
  return new Combo(
    {
      starts,
      end: 60 * second,
      costs: [60, 60],
      events: starts.flatMap((start): TimelineEvent[] => [
        [start, 's', 1, 0],
        [start + second, 's', 0, 1],
        ...Array.from({ length: attacks }, (_, i): TimelineEvent => {
          const name = i % 2 ? 'Normal 1' : 'Normal 0'
          const frame = start + (1.5 + i) * second
          return [frame, 'd', 1, name, 'cryo', 'auto', 1000, 'hydro']
        }),
        [start + 25 * second, 'd', 1, 'Doom 1', 'cryo', 'burst', 1000, ''],
      ]),
    },
    2,
    rules.flatMap((rule) => watchedFor(rule).map((line) => `0 ${line}`)),
    ['hydro', 'cryo']
  )
}
function judged(
  combo: Combo,
  path: readonly [string, string],
  change: Partial<Judged> = {}
) {
  const states = change.states ?? ['on']
  return {
    owner: members[0],
    place: 0,
    from: 'weapon',
    path,
    states,
    forTeam: true,
    boosts: [],
    verdict: judge(combo, ruleOf(...path)!, 0, states, {
      receiver: 'all',
      boosts: [],
    }),
    ...change,
  } as Judged
}

describe('The uptime of effects', () => {
  it('counts Thrilling Tales for the hits it covers', () => {
    const played = combo(20)
    const one = judged(played, thrillingTales)
    // 10 seconds of 20, and the Burst after it
    expect(one.verdict).toMatchObject({ why: 'partly' })
    const uptimes = uptimesOf(played, [one], members, 'x')!
    const { cases } = uptimes.members.Anastasya!
    const on = cases.findIndex(([state]) => state === 'on')
    const part = (section: string, name: string) =>
      casesOf(uptimes.members.Anastasya!, [section, name])[on]
    expect(cases).toHaveLength(2)
    expect(part('normal', '0')).toBe(0.5)
    expect(part('burst', 'doom1Dmg')).toBe(0)
    // Hits that the simulator doesn't know go by their section
    expect(part('normal', '4')).toBe(0.5)
    // Or by all hits
    expect(part('constellation6', 'dmg')).toBeCloseTo(10 / 21, 2)
  })

  it('knows states that only show with another box', () => {
    const path = ['Navia', 'shotsHit'] as const
    const watched = watchedFor(ruleOf(...path)!).map((line) => `0 ${line}`)
    const field = watched.indexOf('0 field shrapnel')
    const shot = (start: number, shards: number): TimelineEvent[] => [
      [start, 'a', 0, 'skill', 0],
      [start + 5, 'w', 0, field, shards],
      [start + 10, 'd', 0, 'Rosula Shardshot', 'geo', 'skill', 1000, ''],
      [start + 10, 'w', 0, field, 0],
    ]
    const played = new Combo(
      {
        starts: [0, 20 * second],
        end: 40 * second,
        costs: [60],
        events: [0, 20 * second].flatMap((start): TimelineEvent[] => [
          [start, 's', 0, 0],
          ...shot(start + second, 6),
          ...shot(start + 10 * second, 0),
        ]),
      },
      1,
      watched,
      ['geo']
    )
    // Without shards in META, there are only 5 to choose from
    const one = judged(played, path, {
      states: ['1', '2', '3', '4', '5'],
      boosts: ['skill'],
      forTeam: false,
    })
    const { conditions, members } = uptimesOf(played, [one], ['Navia'], 'x')!
    expect(conditions[0].box).toBe('11')
    expect(members.Navia!.cases.flat().sort()).toEqual(['11', '5'])
  })

  it('leaves out what is always or never active', () => {
    const played = combo(5)
    const always = judged(played, thrillingTales, { boosts: ['normal'] })
    expect(always.verdict).toMatchObject({ why: 'active' })
    expect(uptimesOf(played, [always], members, 'x')).toBeUndefined()
    const ask = judged(played, thrillingTales, {
      verdict: { why: 'ask', ask: 'hp' },
    })
    expect(uptimesOf(played, [ask], members, 'x')).toBeUndefined()
  })

  it('keeps the share right when there are more moments than cases', () => {
    const played = combo(20)
    const one = judged(played, thrillingTales)
    const uptimes = uptimesOf(played, [one], members, 'x', 1)!
    expect(uptimes.members.Anastasya!.cases).toHaveLength(1)
    expect(uptimes.members.Anastasya!.hits['']).toEqual([1])
  })
})

describe('The cases of a hit', () => {
  const uptimes: Uptimes = {
    id: 'x',
    conditions: [{ owner: 'Vodyanitsa', path: [...thrillingTales], box: '' }],
    members: {
      Anastasya: { cases: [['on'], ['']], hits: { '': [0.4, 0.6] } },
    },
  }
  const target = { path: ['normal', '0'], weight: 10 } as CustomTarget
  const databaseWith = (conditional: object) =>
    ({
      teams: { get: () => ({ loadoutData: [{ teamCharId: 'v' }] }) },
      teamChars: { get: () => ({ key: 'Vodyanitsa', conditional }) },
    }) as unknown as ArtCharDatabase
  const casesWith = (conditional: object, known?: Uptimes) =>
    hitCases(databaseWith(conditional), 't', { Anastasya: [target] }, known)
      .Anastasya!

  it('have the effects of their moment', () => {
    const cases = casesWith({}, uptimes)
    expect(cases.map(({ targets }) => targets[0].weight)).toEqual([4, 6])
    const [on, off] = cases.map(
      ({ changes }) =>
        withChanges(
          databaseWith({ Other: { a: '1' } }),
          't',
          changes
        ).teamChars.get('v')!.conditional
    )
    expect(on).toEqual({
      Other: { a: '1' },
      ThrillingTalesOfDragonSlayers: { Heritage: 'on' },
    })
    expect(off).toEqual({ Other: { a: '1' } })
  })

  it('follow a box that the player changed', () => {
    const ticked = { ThrillingTalesOfDragonSlayers: { Heritage: 'on' } }
    expect(casesWith(ticked, uptimes)).toMatchObject([
      { id: '', changes: [], targets: [{ weight: 4 }, { weight: 6 }] },
    ])
    expect(casesWith({})).toMatchObject([{ id: '', targets: [{ weight: 10 }] }])
  })

  it('notices whose attacks happen while somebody else is on the field', () => {
    const played = new Combo(
      {
        starts: [0, 30 * second],
        end: 60 * second,
        costs: [60, 60],
        events: [
          [0, 's', 1, 0],
          [31 * second, 'd', 0, 'Burst', 'hydro', 'burst', 1000, ''],
          [32 * second, 's', 0, 1],
          [35 * second, 'd', 0, 'Horn', 'hydro', 'skill', 1000, ''],
          [36 * second, 'd', 1, 'Normal 0', 'cryo', 'auto', 1000, ''],
        ],
      },
      2,
      []
    )
    const uptimes = uptimesOf(played, [], members, 'x', undefined, {
      first: 'Anastasya',
      matters: ['Vodyanitsa'],
    })!
    expect(uptimes.conditions).toEqual([{ path: ['', 'field'], box: '' }])
    const own = uptimes.members.Vodyanitsa!
    const fieldOf = (hit: string[]) =>
      own.cases[casesOf(own, hit).indexOf(1)][0]
    // The formulas have Anastasya on the field, so this one is different
    expect(own.cases.map(([state]) => state).sort()).toEqual(['', 'other'])
    expect(uptimes.members.Anastasya!.cases).toEqual([['']])
    expect(fieldOf(['burst', 'nothing'])).toBe('other')
    const database = {
      teams: {
        get: () => ({
          loadoutData: [{ teamCharId: 'a' }, { teamCharId: 'v' }],
        }),
        getActiveTeamChar: () => ({ key: 'Anastasya' }),
      },
      teamChars: {
        get: (id: string) => ({ key: id === 'a' ? 'Anastasya' : 'Vodyanitsa' }),
      },
    } as unknown as ArtCharDatabase
    const target = { path: ['burst', 'x'], weight: 1 } as CustomTarget
    const changed = hitCases(
      database,
      'team',
      { Vodyanitsa: [target] },
      uptimes
    ).Vodyanitsa!.find(({ targets }) => targets.length)!
    expect(
      withChanges(database, 'team', changed.changes).teams.getActiveTeamChar(
        'team'
      )
    ).toMatchObject({ key: 'Vodyanitsa' })
  })
})
