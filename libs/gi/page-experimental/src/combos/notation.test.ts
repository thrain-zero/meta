import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { allCharacterKeys } from '@genshin-optimizer/gi/consts'
import { characterFinder, readCombo } from './notation'

const names = allCharacterKeys.map((key): [CharacterKey, string] => [
  key,
  key.replace(/([a-z])([A-Z])/g, '$1 $2'),
])
const find = characterFinder(names, [])
const read = (text: string, team: CharacterKey[] = []) =>
  readCombo(text, characterFinder(names, team)).map(
    ({ character, moves, unknown, name }) =>
      [
        character ?? `?${name}`,
        moves
          .map(
            ({ key, hits, weight }) =>
              `${key}${hits ?? ''}${weight === 1 ? '' : `*${weight}`}`
          )
          .join(' '),
        ...(unknown.length ? [unknown] : []),
      ] as const
  )

describe('readCombo', () => {
  it("reads Rudra's example", () => {
    expect(
      read(
        'Odette EE > Yae EEE > Vodya e > Tsarista hE Q N3D N3D N3E N3E N3D .'
      )
    ).toEqual([
      ['Odette', 'E E'],
      ['YaeMiko', 'E E E'],
      ['Vodyanitsa', 'E'],
      ['Anastasya', 'hE Q N3 D N3 D N3 E N3 E N3 D'],
    ])
  })
  it('reads groups, repeats and what is not done every time', () => {
    expect(read('Hu Tao E 3[N2CD] (Q) > Xingqiu Q E x2 > E')).toEqual([
      ['HuTao', 'E N2 C D N2 C D N2 C D Q*0.5'],
      ['Xingqiu', 'Q E E'],
      ['Xingqiu', 'E'],
    ])
    expect(read('Clorinde E 2[N3E (Q)]')).toEqual([
      ['Clorinde', 'E N3 E Q*0.5 N3 E Q*0.5'],
    ])
    expect(read('Kinich shE 2[N2 shE] sQ')).toEqual([
      ['Kinich', 'shE N2 shE N2 shE sQ'],
    ])
    expect(read('varesa ecp hp lp n0c n1w j')).toEqual([
      ['Varesa', 'E C P HP LP C N1'],
    ])
    expect(read('Nahida ee → Ganyu 2A 3E')).toEqual([
      ['Nahida', 'E E'],
      ['Ganyu', 'A A E E E'],
    ])
  })
  it('reads names with a mistake in them', () => {
    expect(read('Zhongil hE > Escofier EQ')).toEqual([
      ['Zhongli', 'hE'],
      ['Escoffier', 'E Q'],
    ])
  })
  it('says what it cannot read', () => {
    expect(read('Bob E > Yelan E foo Q')).toEqual([
      ['?Bob', 'E'],
      ['Yelan', 'E Q', ['foo']],
    ])
    expect(read('Yelan E [N3')).toEqual([['Yelan', 'E', ['[N3']]])
    expect(read(' > ')).toEqual([])
  })
})

describe('characterFinder', () => {
  it.each([
    ['Yae', 'YaeMiko'],
    ['yae miko', 'YaeMiko'],
    ['Vodya', 'Vodyanitsa'],
    ['Tsaritsa', 'Anastasya'],
    ['Zhongil', 'Zhongli'],
    ['Escofier', 'Escoffier'],
    ['Raiden', 'RaidenShogun'],
    ['Childe', 'Tartaglia'],
    ['Xian', undefined],
    ['EE', undefined],
    ['Q', undefined],
  ])('%s is %s', (typed, key) => expect(find(typed, true)).toBe(key))
  it('finds every character by the full name', () => {
    for (const [key, name] of names) expect(find(name), name).toBe(key)
  })
  it('prefers the team', () => {
    expect(characterFinder(names, ['Xiangling'])('Xian')).toBe('Xiangling')
  })
})
