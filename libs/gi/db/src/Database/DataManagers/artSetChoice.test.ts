import { getSetChoice, toggleSetChoice } from './artSetChoice'

describe('artifact set choice', () => {
  it('starts with any set', () => {
    expect(getSetChoice({})).toBeUndefined()
    expect(getSetChoice({ GoldenTroupe: [] })).toBeUndefined()
  })
  it('leaves out everything else with the first choice', () => {
    const one = toggleSetChoice({}, 'GoldenTroupe', 4)
    expect(getSetChoice(one)).toEqual([{ setKey: 'GoldenTroupe', nums: [4] }])
    expect(one.rainbow).toEqual([2, 4])

    const two = toggleSetChoice(one, 'EmblemOfSeveredFate', 2)
    expect(getSetChoice(two)).toHaveLength(2)
    expect(two.rainbow).toEqual([4])

    // Back to any set when the last one goes
    const less = toggleSetChoice(two, 'EmblemOfSeveredFate', 2)
    expect(less).toEqual(one)
    expect(toggleSetChoice(less, 'GoldenTroupe', 4)).toEqual({})
  })
  it('only changes one set of a choice made elsewhere', () => {
    const exclusion = { GoldenTroupe: [2, 4] as (2 | 4)[] }
    expect(toggleSetChoice(exclusion, 'GoldenTroupe', 4)).toEqual({
      GoldenTroupe: [2],
    })
    expect(toggleSetChoice(exclusion, 'EmblemOfSeveredFate', 2)).toEqual({
      GoldenTroupe: [2, 4],
      EmblemOfSeveredFate: [2],
    })
  })
})
