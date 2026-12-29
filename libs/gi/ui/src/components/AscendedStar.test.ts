import { isAscendedAtCap, milestoneLevels } from '@genshin-optimizer/gi/consts'

describe('isAscendedAtCap', () => {
  it('marks only the later one of the two states of a level', () => {
    const marked = milestoneLevels.filter(([lv, asc]) =>
      isAscendedAtCap(lv, asc)
    )
    expect(marked.map(([lv]) => lv)).toEqual([80, 70, 60, 50, 40, 20])
  })
  it('leaves levels alone that exist only once', () => {
    expect(isAscendedAtCap(85, 6)).toBe(false)
    expect(isAscendedAtCap(90, 6)).toBe(false)
    expect(isAscendedAtCap(100, 6)).toBe(false)
  })
})
