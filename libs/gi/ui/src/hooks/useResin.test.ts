import { resinAt } from './useResin'

const min = 60 * 1000
describe('resinAt', () => {
  it('recharges one point every 8 minutes', () => {
    expect(resinAt(10, 0, 7 * min).resin).toBe(10)
    expect(resinAt(10, 0, 8 * min).resin).toBe(11)
    expect(resinAt(10, 0, 25 * min).resin).toBe(13)
    expect(resinAt(10, 0, 25 * min).nextAt).toBe(32 * min)
  })
  it('stops at the cap', () => {
    const state = resinAt(199, 0, 100 * min)
    expect(state.resin).toBe(200)
    expect(state.nextAt).toBeUndefined()
    expect(state.fullAt).toBe(8 * min)
  })
  it('keeps overflowing resin as entered', () => {
    expect(resinAt(260, 0, 100 * min).resin).toBe(260)
  })
})
