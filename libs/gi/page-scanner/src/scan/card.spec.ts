import { balance, balanceOf, findCard, fitCard } from './card'
import type { Pixels, Rect, Rgb } from './pixels'

const card: Rect = { x: 660, y: 60, w: 200, h: 404 }

/** A screen with nothing but a plain card on it */
function screen(title: Rgb, paper: Rgb): Pixels {
  const width = 960
  const height = 540
  const data = new Uint8ClampedArray(width * height * 4).fill(60)
  const fill = ({ x, y, w, h }: Rect, color: Rgb) => {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) data.set(color, (j * width + i) * 4)
  }
  fill({ ...card, h: 24 }, title)
  fill({ ...card, y: card.y + 116, h: 288 }, paper)
  return { data, width, height }
}

describe('finding the card', () => {
  it.each<[string, Rgb, Rgb, number]>([
    ['a phone', [187, 105, 51], [236, 229, 215], 5],
    ['a computer with strong colors', [212, 104, 38], [253, 244, 231], 5],
    ['a 4-star title', [176, 94, 245], [253, 244, 231], 4],
    ['a 3-star title', [65, 126, 224], [253, 244, 231], 3],
  ])('works for %s', (_, title, paper, rarity) => {
    const found = findCard(screen(title, paper))
    expect(found?.rarity).toBe(rarity)
    expect(Math.abs((found?.rect.x ?? 0) - card.x)).toBeLessThan(5)
    expect(Math.abs((found?.rect.w ?? 0) - card.w)).toBeLessThan(8)
  })
  it('pulls a frame onto the card, also when the colors are off', () => {
    const p = screen([212, 83, 19], [253, 195, 116])
    expect(findCard(p)).toBeUndefined()
    const rough = { ...card, x: card.x + 9, y: card.y - 8, w: 190 }
    const by = balanceOf(p, rough)
    expect(by).toBeDefined()
    if (by) balance(p, by)
    const fit = fitCard(p, rough)
    expect(Math.abs(fit.x - card.x)).toBeLessThan(2)
    expect(Math.abs(fit.w - card.w)).toBeLessThan(2)
    expect(Math.abs(fit.y - card.y)).toBeLessThan(4)
  })
})
