import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { allCharacterKeys } from '@genshin-optimizer/gi/consts'
import type { CustomTarget } from '@genshin-optimizer/gi/db'
import { computeUIData } from '@genshin-optimizer/gi/uidata'
import type { StrNode } from '@genshin-optimizer/gi/wr'
import {
  constant,
  customTargetNode,
  infusionNode,
  lookup,
} from '@genshin-optimizer/gi/wr'
import { characterFinder } from './notation'
import type { TypedCombo } from './typedCombos'
import {
  exampleCombo,
  hitTargets,
  TypedCombos,
  typedGoals,
  understandCombo,
} from './typedCombos'

const find = characterFinder(
  allCharacterKeys.map((key) => [key, key]),
  []
)
const team = (...keys: CharacterKey[]) =>
  keys.map((key) => ({ key, constellation: 0 }))
const combo = (text: string, change: Partial<TypedCombo> = {}): TypedCombo => ({
  id: '1',
  text,
  seconds: 20,
  ...change,
})

/** 2 for Pyro, 1 for the rest */
const lookupOf = (element: StrNode) => lookup(element, { pyro: constant(2) }, 1)

describe('understandCombo', () => {
  it('knows who is missing, and leaves out who does nothing', () => {
    const { members, missing } = understandCombo(
      combo('Odette EE > Yae EEE'),
      team('Odette', 'Bennett'),
      find
    )
    expect(members.map(({ key }) => key)).toEqual(['Odette'])
    expect(missing).toEqual(['YaeMiko'])
  })
  it("reads all of Rudra's example", () => {
    const { members, missing, turns } = understandCombo(
      combo(exampleCombo),
      team('Odette', 'YaeMiko', 'Vodyanitsa', 'Anastasya'),
      find
    )
    expect(missing).toEqual([])
    expect(turns.flatMap(({ unknown }) => unknown)).toEqual([])
    for (const { noHits, guessed, hits } of members) {
      expect(noHits).toEqual([])
      expect(guessed).toEqual([])
      expect(hits.length).toBeGreaterThan(0)
    }
    const count = (key: CharacterKey, name: string) =>
      members
        .find((member) => member.key === key)
        ?.hits.find(({ path }) => path.join('.') === name)?.count
    expect(count('YaeMiko', 'skill.dmg3')).toBe(15)
    expect(count('Anastasya', 'skill.spear3Dmg')).toBe(5)
    expect(count('Anastasya', 'burst.doom2StellarconductDmg')).toBe(1)
  })
  it("gives Nicole's projections to the one who attacks", () => {
    const { members } = understandCombo(
      combo('Nicole EQ > Diluc N3 > Bennett N1'),
      team('Bennett', 'Nicole', 'Diluc'),
      find
    )
    const having = members.filter(({ hits }) =>
      hits.some(({ path }) => path[0] === 'nicole')
    )
    expect(having.map(({ key }) => key)).toEqual(['Diluc'])
  })
  it("keeps the player's count until the combo gives another one", () => {
    const edits = { 'YaeMiko.skill.dmg3': { count: 9, read: 15 } }
    const count = (text: string) =>
      understandCombo(combo(text, { edits }), team('YaeMiko'), find).members[0]
        .hits[0].count
    expect(count('Yae EEE')).toBe(9)
    expect(count('Yae EE')).toBe(10)
  })
})

describe('typedGoals', () => {
  it('splits hits that only partly react', () => {
    const hit = {
      path: ['normal', '0'] as [string, string],
      read: 5,
      count: 5,
      moves: [],
    }
    const short = (hits: Parameters<typeof hitTargets>[0]) =>
      hitTargets(hits).map(({ weight, reaction }) => [weight, reaction])
    expect(short([{ ...hit, reacted: {} }])).toEqual([[5, undefined]])
    expect(short([{ ...hit, reacted: { melt: 2, vaporize: 1 } }])).toEqual([
      [1, 'vaporize'],
      [2, 'melt'],
      [2, undefined],
    ])
    expect(short([{ ...hit, reacted: { melt: 5 } }])).toEqual([[5, 'melt']])
    expect(short([{ ...hit, count: 0, reacted: {} }])).toEqual([])
  })
  it('only has the combos the character is in', () => {
    const goals = typedGoals(
      [combo('Yae E'), combo('Diluc E > Yae E > Diluc Q', { id: '2' })],
      'Diluc',
      team('Diluc', 'YaeMiko'),
      find,
      (index) => `Combo ${index + 1}`
    )
    expect(goals).toHaveLength(1)
    expect(goals[0]).toMatchObject({
      id: 'typed:2',
      rotation: 'Diluc E > Diluc Q',
      target: { name: 'Combo 2' },
    })
  })
})

describe('TypedCombos', () => {
  const memory = () => {
    const data: Record<string, string> = {}
    return {
      getItem: (key: string) => data[key] ?? null,
      setItem: (key: string, value: string) => {
        data[key] = value
      },
    }
  }
  it('remembers combos and forgets those of deleted teams', () => {
    const storage = memory()
    const store = new TypedCombos('key', storage)
    store.add('team_0', 'Yae E')
    store.add('team_0', 'Yae Q')
    store.add('team_1', 'Diluc E')
    const again = new TypedCombos('key', storage)
    expect(again.get('team_0').map(({ id, text }) => [id, text])).toEqual([
      ['1', 'Yae E'],
      ['2', 'Yae Q'],
    ])
    again.keepOnly(['team_1'])
    expect(again.get('team_0')).toEqual([])
    expect(new TypedCombos('key', storage).get('team_1')).toHaveLength(1)
  })
  it('starts empty when what is stored is broken', () => {
    const storage = memory()
    storage.setItem('key', '{oops')
    expect(new TypedCombos('key', storage).get('team_0')).toEqual([])
  })
})

describe('the hits of a combo', () => {
  it('take the infusion that a teammate gives', () => {
    const node = infusionNode
    const element = (target: CustomTarget & { teamInfusion?: boolean }) =>
      computeUIData([
        {
          infusion: { team: constant('pyro') },
          display: { normal: { hit: { ...lookupOf(node), info: {} } } },
        },
      ]).get(
        customTargetNode({ normal: { hit: lookupOf(node) } }, target, 'hit')
      ).value
    const [target] = hitTargets([
      { path: ['normal', 'hit'], count: 1, reacted: {} },
    ])
    expect(element(target)).toBe(2)
    // The goals of the player say which infusion they want
    expect(element({ ...target, teamInfusion: undefined })).toBe(1)
  })
})
