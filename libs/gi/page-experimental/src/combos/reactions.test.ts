import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { allCharacterKeys } from '@genshin-optimizer/gi/consts'
import { characterDisplay } from './moves'
import { characterFinder, readCombo } from './notation'
import {
  amplifiedHits,
  amplifiedShares,
  metaHits,
  ownReactions,
  possibleReactions,
  reactionRequest,
  sharedReactions,
} from './reactions'
import simHits from './simHits.json'
import type { HitEdit } from './typedCombos'
import { understandCombo } from './typedCombos'

const find = characterFinder(
  allCharacterKeys.map((key) => [key, key]),
  []
)
const team = (...keys: CharacterKey[]) =>
  keys.map((key) => ({ key, constellation: 0 }))
const request = (text: string, ...keys: CharacterKey[]) =>
  reactionRequest(readCombo(text, find), team(...keys), 20)

describe('reactionRequest', () => {
  it('writes the combo for the simulator', () => {
    const config = request(
      'Nahida E > Xingqiu EQ N3 (N1)',
      'Nahida',
      'Xingqiu'
    )?.config
    expect(config).toContain('nahida char lvl=90/90 cons=0')
    expect(config).toContain('nahida walk[rotation=1];\nnahida skill;')
    expect(config).toContain(
      'xingqiu skill;\nxingqiu burst;\nxingqiu attack:3;'
    )
    // Moves in brackets happen in every other rotation
    expect(config).toMatch(
      /if is_even\(r\) {\s*xingqiu walk;\s*xingqiu attack:1;/
    )
  })
  it('asks again when the combo, the team or the time changes', () => {
    const id = request('Nahida E > Xingqiu E', 'Nahida', 'Xingqiu')?.id
    expect(request('nahida E > xingqiu E', 'Nahida', 'Xingqiu')?.id).toBe(id)
    expect(request('Nahida E > Xingqiu Q', 'Nahida', 'Xingqiu')?.id).not.toBe(
      id
    )
  })
  it('lets the simulator time attacks that can Vaporize or Melt', () => {
    const timed = 'if pause > 0 { wait(pause); }'
    expect(
      request('Bennett E > Xingqiu E N1', 'Bennett', 'Xingqiu')?.config
    ).toContain(`xingqiu skill;\n${timed}\nxingqiu attack:1;`)
    expect(
      request('Nahida E > Xingqiu E N1', 'Nahida', 'Xingqiu')?.config
    ).not.toContain('pause')
  })
  it('lets the Tsaritsa free the others once she can', () => {
    const config = request(
      'Bennett EQ > Tsaritsa E hE Q N3 E',
      'Bennett',
      'Anastasya'
    )?.config
    expect(config).toContain('anastasya skill;\nanastasya skill[hold=1];')
    expect(config).toMatch(
      /attack:3;\s*while .anastasya.sealed.*\s*if .anastasya.doom > 0 { anastasya skill\[unseal=.anastasya.doom\]; }/
    )
  })
  it('needs two elements and characters the simulator knows', () => {
    expect(request('Bennett E', 'Bennett', 'Xiangling')).toBeUndefined()
    expect(request('Somnia E', 'Somnia', 'Xingqiu')).toBeUndefined()
  })
})

describe('ownReactions', () => {
  it('gives most of a shared reaction to the strongest', () => {
    const counted = [
      { name: 'lunarcharged', by: ['Ineffa', 'Furina', 'Aino'], count: 10 },
      { name: 'overloaded', by: ['Ineffa'], count: 2 },
    ] as { name: string; by: CharacterKey[]; count: number }[]
    const power = (key: CharacterKey) => ({
      lunarcharged: key === 'Furina' ? 3 : key === 'Ineffa' ? 2 : 1,
    })
    expect(ownReactions(counted, 'Furina', power)).toEqual({ lunarcharged: 6 })
    expect(ownReactions(counted, 'Ineffa', power)).toEqual({
      lunarcharged: 3,
      overloaded: 2,
    })
    expect(ownReactions(counted, 'Aino', power)).toEqual({ lunarcharged: 0.5 })
  })
})

describe('amplifiedHits', () => {
  it("has a hit of META for all of the simulator's attacks", () => {
    const wrong = Object.entries(simHits).flatMap(([character, attacks]) => {
      const display = characterDisplay(character as CharacterKey)
      return Object.entries(attacks as Record<string, string>).flatMap(
        ([attack, hits]) =>
          hits
            .split(', ')
            .flatMap((hit) =>
              ['pyro', 'hydro', 'cryo', 'electro'].map((element) =>
                hit
                  .replace('{ele}', element)
                  .replace('{Ele}', element[0].toUpperCase() + element.slice(1))
              )
            )
            .filter((hit) => {
              const [section, name] = hit.split('.')
              return !display[section]?.[name]
            })
            .map((hit) => `${character} ${attack}: ${hit}`)
      )
    })
    expect(wrong).toEqual([])
  })
  it('tells attacks that are a Stellar or Lunar reaction from the others', () => {
    const talent = 'reaction-stellarconduct'
    const fist = { name: 'Normal 5 (Enhanced) (Stellar-Conduct)', talent }
    expect(metaHits('Wriothesley', { ...fist, element: 'cryo' })).toEqual({
      names: ['passive1.hit5'],
      section: 'passive1',
    })
    const reaction = { name: 'stellarconduct', element: 'cryo', talent }
    expect(metaHits('Wriothesley', reaction)).toEqual({
      names: ['reaction.stellarconduct'],
      section: 'reaction',
    })
  })
  it('gives the reactions of an attack to its hits', () => {
    const hit = { by: 0, element: 'pyro', talent: 'charged' }
    const amplified = amplifiedHits(
      [
        {
          ...hit,
          name: 'Flamestrider Charged Attack (Cyclic)',
          count: 8,
          reacted: { melt: 2, vaporize: 4 },
        },
        { ...hit, name: 'Flamestrider Charged Attack (Final)', count: 2 },
        { ...hit, by: 1, name: 'Ice Storm DMG', element: 'cryo', count: 1 },
      ],
      ['Mavuika', 'Citlali']
    )
    const shares = (section: string, name: string) =>
      amplifiedShares(amplified, 'Mavuika', [section, name])
    expect(shares('skill', 'chargedCyclicDmg')).toEqual({
      vaporize: 0.5,
      melt: 0.25,
    })
    expect(shares('skill', 'chargedFinalDmg')).toEqual({})
    // Not known apart, so the average of the talent
    expect(shares('charged', 'dmg')).toEqual({ vaporize: 0.4, melt: 0.2 })
    expect(shares('burst', 'skillDmg')).toEqual({})
    expect(amplified).not.toHaveProperty('Citlali')
  })
  it('knows Spread and Aggravate as well', () => {
    const amplified = amplifiedHits(
      [
        {
          by: 0,
          name: 'Oz (Skill)',
          element: 'electro',
          talent: 'skill',
          count: 10,
          reacted: { aggravate: 4 },
        },
        {
          by: 1,
          name: 'Tri-Karma Purification',
          element: 'dendro',
          talent: 'skill',
          count: 5,
          reacted: { spread: 5 },
        },
      ],
      ['Fischl', 'Nahida']
    )
    expect(amplifiedShares(amplified, 'Fischl', ['skill', 'ozDmg'])).toEqual({
      aggravate: 0.4,
    })
    expect(amplifiedShares(amplified, 'Nahida', ['skill', 'karmaDmg'])).toEqual(
      { spread: 1 }
    )
  })
})

describe('possibleReactions', () => {
  it('only names reactions that META has damage for', () => {
    const keys: CharacterKey[] = [
      'Bennett',
      'Xingqiu',
      'Fischl',
      'Diona',
      'Nahida',
      'Sucrose',
      'Albedo',
    ]
    for (const key of keys)
      for (const name of [...possibleReactions(key, keys), ...sharedReactions])
        expect(characterDisplay(key)['reaction'] ?? {}, key).toSatisfy(
          (reaction: object) =>
            !Object.keys(reaction).length || name in reaction
        )
    expect(
      possibleReactions('Fischl', ['Fischl', 'Xingqiu', 'Nahida'])
    ).toEqual(['electrocharged', 'lunarcharged', 'hyperbloom'])
  })
})

describe('understandCombo', () => {
  const text = 'Nahida E > Xingqiu EQ > Fischl E'
  const members = team('Nahida', 'Xingqiu', 'Fischl')
  const id = request(text, 'Nahida', 'Xingqiu', 'Fischl')?.id ?? ''
  const counted = [{ name: 'hyperbloom', by: ['Fischl' as const], count: 8 }]
  const read = (text: string) =>
    understandCombo(
      { id: '1', text, seconds: 20, reactions: { id, counted } },
      members,
      find
    )
  const hyperblooms = (reading: ReturnType<typeof read>) =>
    reading.members
      .find(({ key }) => key === 'Fischl')
      ?.hits.find(({ path }) => path.join('.') === 'reaction.hyperbloom')?.count
  it('adds the reactions of this combo only', () => {
    expect(read(text).reactions.state).toBe('counted')
    expect(hyperblooms(read(text))).toBe(8)
    expect(read(`${text} N1`).reactions.state).toBe('counting')
    expect(hyperblooms(read(`${text} N1`))).toBe(0)
  })
  it('says whose speed is an estimate', () => {
    expect(read(text).reactions).toEqual({ state: 'counted', characters: [] })
    const typed = 'Bennett EQ > Tsaritsa hE Q N3D E'
    const members = team('Bennett', 'Anastasya')
    const id = request(typed, 'Bennett', 'Anastasya')?.id ?? ''
    expect(
      understandCombo(
        { id: '1', text: typed, seconds: 20, reactions: { id, counted: [] } },
        members,
        find
      ).reactions
    ).toEqual({ state: 'counted', characters: ['Anastasya'] })
  })
  it('says who it cannot simulate', () => {
    const { reactions } = understandCombo(
      { id: '1', text: 'Somnia E > Xingqiu E', seconds: 20 },
      team('Somnia', 'Xingqiu'),
      find
    )
    expect(reactions).toEqual({ state: 'unknown', characters: ['Somnia'] })
  })

  describe('with hits that react', () => {
    const text = 'Bennett E > Xingqiu EQ > Hu Tao E 4[N1C]'
    const members = team('Bennett', 'Xingqiu', 'HuTao')
    const id = request(text, 'Bennett', 'Xingqiu', 'HuTao')?.id ?? ''
    const amplified = { HuTao: { 'charged.dmg': { vaporize: 0.75 } } }
    const charged = (edit?: HitEdit, own = text) =>
      understandCombo(
        {
          id: '1',
          text: own,
          seconds: 20,
          reactions: { id, counted: [], amplified },
          edits: { 'HuTao.charged.dmg': edit },
        },
        members,
        find
      )
        .members.find(({ key }) => key === 'HuTao')
        ?.hits.find(({ path }) => path.join('.') === 'charged.dmg')
    it('finds out how many', () => {
      expect(charged()).toMatchObject({ count: 4, reacted: { vaporize: 3 } })
      expect(charged({ read: 4, count: 2 })?.reacted).toEqual({ vaporize: 1.5 })
    })
    it("prefers the player's numbers, until the combo is another one", () => {
      const reacted = { vaporize: 1, melt: 9 }
      const edit = { read: 4, reacted }
      expect(charged(edit)?.reacted).toEqual({ vaporize: 1, melt: 3 })
      expect(charged(edit, `${text} N1C`)).toMatchObject({
        count: 5,
        reacted: {},
      })
      expect(charged({ read: 4, reacted: {} })?.reacted).toEqual({})
    })
    it('still knows how older combos kept them', () => {
      expect(charged({ reaction: 'melt' })?.reacted).toEqual({ melt: 4 })
      expect(charged({ reaction: 'melt', reacted: 2 })?.reacted).toEqual({
        melt: 2,
      })
    })
  })
})
