import type { Judged } from './auto'
import { judgeAll, warningsFor, watchedIn } from './auto'
import type { Timeline, TimelineEvent } from './rules'
import { Combo, everyRule, judge, watchedFor } from './rules'

const second = 60
/** Two rotations of 20 seconds: 0 buffs for 5 seconds, 1 sets up, 2 attacks */
function timeline(more: TimelineEvent[] = []): Timeline {
  const starts = [0, 20 * second]
  const events = starts.flatMap((start): TimelineEvent[] => [
    [start, 's', 2, 0],
    [start + 10, 'a', 0, 'skill', 0],
    [start + 20, 'd', 0, 'Skill', 'hydro', 'skill', 1000, ''],
    [start + 5 * second, 's', 0, 1],
    [start + 5 * second + 10, 'a', 1, 'burst', 0],
    [start + 5 * second + 20, 'd', 1, 'Burst', 'pyro', 'burst', 1000, 'hydro'],
    [start + 5 * second + 20, 'r', 1, 'vaporize'],
    [start + 10 * second, 's', 1, 2],
    ...Array.from({ length: 9 }, (_, i): TimelineEvent => {
      const frame = start + (11 + i) * second
      return [frame, 'd', 2, 'Normal 0', 'cryo', 'auto', 5000, 'hydro']
    }),
  ])
  return {
    starts,
    end: 40 * second,
    costs: [60, 80, 40],
    events: [...events, ...more].sort(([a], [b]) => a - b),
  }
}
const elements = ['hydro', 'pyro', 'cryo']
const decide = (
  rule: string,
  owner: number,
  {
    states = ['on'],
    receiver = 'own',
    boosts = [] as string[],
    more = [] as TimelineEvent[],
  } = {}
) => {
  const watched = watchedFor(rule).map((line) => `${owner} ${line}`)
  const combo = new Combo(timeline(more), 3, watched, elements)
  return judge(combo, rule, owner, states, { receiver, boosts })
}

describe('Auto', () => {
  it('knows who does the most damage on the field', () => {
    expect(new Combo(timeline(), 3, []).main).toBe(2)
  })

  it('ticks what covers at least half of the damage', () => {
    expect(decide('E 20s', 0, { receiver: 'all' })).toMatchObject({
      state: 'on',
      why: 'active',
    })
    const short = decide('E 11.5s', 0, { receiver: 'all' })
    expect(short).toMatchObject({ why: 'partly' })
    expect(short).not.toHaveProperty('state')
    expect(decide('E 20s', 2)).toMatchObject({ why: 'never', share: 0 })
  })

  it('looks only at the damage that the effect makes stronger', () => {
    // Over before the attacks, but it is for the Burst
    const rule = 'E 7s'
    expect(decide(rule, 0, { receiver: 'all' })).toMatchObject({
      why: 'partly',
    })
    expect(
      decide(rule, 0, { receiver: 'all', boosts: ['burst'] })
    ).toMatchObject({ why: 'active', share: 1 })
    expect(
      decide(rule, 0, { receiver: 'all', boosts: ['plunging'] })
    ).toMatchObject({ why: 'unused' })
  })

  it('finds whether whoever comes in is the main damage dealer', () => {
    // Thrilling Tales of Dragon Slayers
    expect(decide('out 10s /20 >next', 0)).toMatchObject({
      why: 'never',
      to: 1,
    })
    expect(decide('out 10s /20 >next', 1)).toMatchObject({
      why: 'active',
      to: 2,
      state: 'on',
    })
  })

  it('takes the number of stacks that fits best', () => {
    const states = ['1', '2', '3', '4']
    expect(decide('hit:N 6s x4', 2, { states })).toMatchObject({ state: '3' })
    expect(decide('hit:N 6s x2', 2, { states })).toMatchObject({ state: '2' })
  })

  it('follows what the simulator says about a status', () => {
    const on = (from: number, to: number): TimelineEvent[] => [
      [from * second, 'w', 0, 0, true],
      [to * second, 'w', 0, 0, false],
    ]
    const options = { receiver: 'all', more: on(20, 40) }
    expect(decide('status:field', 0, options)).toMatchObject({ state: 'on' })
    expect(
      decide('status:field', 0, { ...options, more: on(20, 25) })
    ).toMatchObject({ why: 'partly' })
  })

  it('gives an element only to members of it', () => {
    expect(decide('react:vaporize 20s >cryo', 1)).toMatchObject({
      why: 'active',
      share: 1,
    })
    expect(decide('react:vaporize 20s >electro', 1)).toMatchObject({
      why: 'unused',
    })
  })

  it('counts what a team member had when the attack took their stats', () => {
    // The Burst hits when somebody else is on the field, as Pyronado does
    const late = (taken: number): TimelineEvent[] => [
      [32 * second, 'd', 1, 'Pyronado', 'pyro', 'burst', 9000, '', taken],
    ]
    const field: TimelineEvent[] = [
      [24 * second, 'w', 1, 0, true],
      [29 * second, 'w', 1, 0, false],
    ]
    const rule = 'status:field >active'
    const options = { receiver: 'all', boosts: ['burst'] }
    const share = (taken: number) =>
      decide(rule, 1, { ...options, more: [...field, ...late(taken)] })
    // Next to the two Bursts of the timeline, one of them without the field
    expect(share(26 * second)).toMatchObject({ share: 10 / 11 })
    expect(share(32 * second)).toMatchObject({ share: 1 / 2 })
  })

  it('does not count a hit as more because it had the buff', () => {
    // One of 19 hits is very strong, but it is still only one of 19
    const more: TimelineEvent[] = [
      [31.5 * second, 'd', 2, 'Normal 0', 'cryo', 'auto', 500000, ''],
      [31.4 * second, 'w', 0, 0, true],
      [31.6 * second, 'w', 0, 0, false],
    ]
    const { share } = decide('status:x', 0, {
      receiver: 'all',
      boosts: ['normal'],
      more,
    }) as { share: number }
    expect(share).toBeCloseTo(1 / 19)
  })

  it('follows the HP of the characters', () => {
    const at = (percent: number): TimelineEvent[] => [[1, 'w', 2, 0, percent]]
    const rule = 'hp:<=50 | ask:hp'
    expect(decide(rule, 2, { more: at(40) })).toMatchObject({ state: 'on' })
    expect(decide(rule, 2, { more: at(90) })).toMatchObject({ why: 'ask' })
    const states = ['10', '20', '30', '40', '50']
    expect(decide('hp: over30', 2, { states, more: at(71) })).toMatchObject({
      state: '40',
    })
  })

  it('knows who else gets it, and stacks that start at 0 or 1', () => {
    expect(decide('E 20s >both', 0, { boosts: ['skill'] })).toMatchObject({
      why: 'active',
    })
    expect(decide('E 20s >both', 0, { boosts: ['normal'] })).toMatchObject({
      why: 'active',
    })
    const states = ['0', '1', '2']
    const more: TimelineEvent[] = [[1, 'w', 2, 0, true]]
    expect(
      decide('status:x every60s x2 zero', 2, { states, more })
    ).toMatchObject({ state: '0' })
    expect(
      decide('status:x every60s x2 first', 2, { states, more })
    ).toMatchObject({ state: '1' })
  })

  it('looks at the other state when the first is for nobody here', () => {
    const rule = 'one=E 20s >geo | other=Q 20s >all'
    expect(decide(rule, 1, { states: ['one', 'other'] })).toMatchObject({
      why: 'active',
      state: 'other',
    })
    expect(decide('one=E 20s >geo', 1)).toMatchObject({ why: 'unused' })
  })

  it('counts an effect whose box hides behind one without a tick', () => {
    // "After the Skill or Burst, for 15 seconds"
    const condition = {
      id: 'one',
      owner: 'Kirara',
      place: 0,
      from: 'character',
      path: ['Kirara', 'c6AfterSkillBurst'],
      states: ['on'],
      forTeam: true,
      boosts: [],
      atHit: false,
    } as unknown as Judged
    const play = (shown: string[]) =>
      judgeAll(
        [condition],
        ['Kirara', 'Xiangling', 'Anastasya'],
        timeline(),
        watchedIn([condition]),
        '',
        undefined,
        () => new Set(shown)
      )
    expect(play(['one']).judged[0].verdict).toMatchObject({
      why: 'active',
      state: 'on',
    })
    const { judged, uptimes } = play([])
    expect(judged[0].verdict).toMatchObject({ why: 'behind' })
    expect(judged[0].verdict).not.toHaveProperty('state')
    // The combo still counts it
    expect(uptimes?.conditions).toMatchObject([{ box: '' }])
  })

  it('knows how many there were just before the attack used them', () => {
    const states = ['1', '2', '3', '4']
    const more = [0, 20 * second].flatMap((start): TimelineEvent[] => [
      [start + 5, 'w', 0, 0, 2],
      // More while aiming, and none after the shot
      [start + 15, 'w', 0, 0, 4],
      [start + 20, 'w', 0, 0, 0],
    ])
    const state = (rule: string) => {
      const verdict = decide(`${rule} ~skill`, 0, { states, more })
      return 'state' in verdict ? verdict.state : undefined
    }
    expect(state('attaken field:shards')).toBe('4')
    expect(state('atE field:shards 3s')).toBe('2')
    expect(state('field:shards')).toBeUndefined()
  })

  it('knows hits by their name', () => {
    expect(decide('named:burst 15s', 1, { receiver: 'all' }).why).toBe('active')
    expect(decide('named:burst-2 15s', 1, { receiver: 'all' }).why).toBe(
      'never'
    )
  })

  it('leaves what it cannot know to the player', () => {
    expect(decide('ask:hp', 0)).toEqual({ why: 'ask', ask: 'hp' })
  })

  it('can play every rule', () => {
    for (const [owner, rules] of Object.entries(everyRule))
      for (const [name, rule] of Object.entries(rules))
        expect(
          () => decide(rule, 1, { states: ['1', '2', '3'] }),
          `${owner}.${name}`
        ).not.toThrow()
  })
})

describe('the warnings of Auto', () => {
  const one = (change: object) =>
    ({
      owner: 'Bennett',
      place: 0,
      from: 'weapon',
      path: ['ThrillingTalesOfDragonSlayers', 'Heritage'],
      forTeam: true,
      verdict: { why: 'active', state: 'on', share: 1 },
      ...change,
    }) as Judged
  const members = ['Bennett', 'Xingqiu', 'HuTao'] as const
  const kinds = (...judged: Judged[]) =>
    warningsFor(judged, [...members], 2).map(({ kind }) => kind)

  it('come for a buff that goes to somebody else', () => {
    const verdict = { why: 'never', share: 0, to: 1 }
    expect(warningsFor([one({ verdict })], [...members], 2)).toMatchObject([
      { kind: 'receiver', to: 'Xingqiu' },
    ])
    expect(kinds(one({}))).toEqual([])
  })

  it('come for a buff that is over too early, or does nothing', () => {
    expect(kinds(one({ verdict: { why: 'partly', share: 0.3 } }))).toEqual([
      'timing',
    ])
    expect(kinds(one({ verdict: { why: 'never', share: 0 } }))).toEqual([
      'never',
    ])
  })

  it('come for the same set twice, but only when it is worn', () => {
    const set = (owner: string, place: number, worn = true) =>
      one({
        owner,
        place,
        from: 'set',
        set: { key: 'NoblesseOblige', count: 4, worn },
        path: ['NoblesseOblige', 'set4'],
      })
    expect(kinds(set('Bennett', 0), set('Xingqiu', 1))).toEqual(['twice'])
    expect(kinds(set('Bennett', 0), set('Xingqiu', 1, false))).toEqual([])
  })

  it('come for Viridescent Venerer without the element that matters', () => {
    const swirl = (element: string, why: string) =>
      one({
        from: 'set',
        set: { key: 'ViridescentVenerer', count: 4, worn: true },
        path: ['ViridescentVenerer', `swirl${element}`],
        verdict: { why, share: 0 },
      })
    expect(kinds(swirl('pyro', 'never'), swirl('hydro', 'active'))).toEqual([
      'swirl',
    ])
    expect(kinds(swirl('pyro', 'active'), swirl('hydro', 'never'))).toEqual([])
  })
})

describe('every rule', () => {
  it('can be judged, whatever happens in the combo', () => {
    // One of everything, so that every word is looked up
    const words = 'hlbpncmgk'
      .split('')
      .map((kind, i): TimelineEvent => [600 + i, kind, 1, 1])
    const broken = Object.entries(everyRule).flatMap(([owner, rules]) =>
      Object.entries(rules).flatMap(([name, rule]) => {
        try {
          const states = ['1', '2', '3']
          for (const owner of [0, 1, 2]) {
            decide(rule, owner, { states, more: words })
            decide(rule, owner, { states, receiver: 'all', more: words })
          }
          return []
        } catch (e) {
          return `${owner}.${name}: ${e}`
        }
      })
    )
    expect(broken).toEqual([])
  })

  it('counts different reactions and seconds, not just "met"', () => {
    const reactions = ['vaporize', 'bloom', 'frozen'].map(
      (name, i): TimelineEvent => [10 * second + i, 'r', 0, name]
    )
    const { Neuvillette, Mavuika } = everyRule
    const states = ['1', '2', '3']
    expect(
      decide(Neuvillette['a1Stacks'], 2, { states, more: reactions })
    ).toMatchObject({ state: '3' })
    const seconds = Array.from({ length: 20 }, (_, i) => `${i}`)
    const { state } = decide(Mavuika['a4TimeSinceBurst'], 1, {
      states: seconds,
      receiver: 'all',
      boosts: ['normal'],
    }) as { state?: string }
    expect(Number(state)).toBeGreaterThan(5)
  })

  it('takes finished quests for granted', () => {
    expect(decide('quest', 0)).toEqual({ why: 'quest', state: 'on' })
  })
})
