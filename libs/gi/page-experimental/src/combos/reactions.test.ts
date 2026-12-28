import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { allCharacterKeys } from '@genshin-optimizer/gi/consts'
import { characterDisplay } from './moves'
import { characterFinder, readCombo } from './notation'
import {
  ownReactions,
  possibleReactions,
  reactionRequest,
  sharedReactions,
} from './reactions'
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
  it('needs two elements and characters the simulator knows', () => {
    expect(request('Bennett E', 'Bennett', 'Xiangling')).toBeUndefined()
    expect(request('Nefer E', 'Nefer', 'Xingqiu')).toBeUndefined()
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
  it('says who it cannot simulate', () => {
    const { reactions } = understandCombo(
      { id: '1', text: 'Nefer E > Xingqiu E', seconds: 20 },
      team('Nefer', 'Xingqiu'),
      find
    )
    expect(reactions).toEqual({ state: 'unknown', characters: ['Nefer'] })
  })
})
