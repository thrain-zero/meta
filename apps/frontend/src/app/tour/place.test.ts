import { corner, layout } from './place'

const card = { w: 360, h: 180 }
const phone = { w: 390, h: 844 }
const desktop = { w: 1521, h: 860 }
const overlap = (
  { hole, card: at }: ReturnType<typeof layout>,
  { w, h } = card
) =>
  at.x < hole.x + hole.w &&
  hole.x < at.x + w &&
  at.y < hole.y + hole.h &&
  hole.y < at.y + h

describe('layout', () => {
  it('puts the card and hand below, or above when there is no room', () => {
    const below = layout({ x: 200, y: 100, w: 150, h: 40 }, card, desktop, true)
    expect(below.hand.down).toBe(false)
    expect(below.card.y).toBeGreaterThan(140)
    const above = layout({ x: 200, y: 780, w: 150, h: 40 }, card, desktop, true)
    expect(above.hand.down).toBe(true)
    expect(above.card.y + card.h).toBeLessThan(780)
  })
  it('never covers the spot or leaves the screen', () => {
    for (const screen of [phone, desktop, { w: 320, h: 568 }])
      for (const h of [30, 200, 500, 1500])
        for (let y = -300; y < screen.h - 20; y += 45)
          for (const bar of [0, 70]) {
            if (y + h < 100) continue
            const size = { w: Math.min(card.w, screen.w - 24), h: card.h }
            const target = { x: 20, y, w: screen.w - 40, h }
            const at = layout(target, size, screen, true, bar)
            expect(overlap(at, size)).toBe(false)
            expect(at.card.x).toBeGreaterThanOrEqual(0)
            expect(at.card.y).toBeGreaterThanOrEqual(0)
            expect(at.card.x + size.w).toBeLessThanOrEqual(screen.w)
            expect(at.card.y + size.h).toBeLessThanOrEqual(screen.h)
          }
  })
  it('keeps the card at the bottom while a long text scrolls', () => {
    for (const y of [80, -60, -150])
      expect(
        layout({ x: 10, y, w: 370, h: 800 }, card, phone, false, 70).card.y
      ).toBe(844 - 180 - 12)
  })
})
it('stays clear of the bars of a phone', () => {
  expect(corner(card, phone, 60, false).y).toBe(844 - 180 - 12 - 60)
  expect(corner(card, phone, 60, true).y).toBe(60)
})
