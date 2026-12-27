/** The part of ImageData the scanner needs, so it also runs without a page. */
export type Pixels = {
  data: Uint8ClampedArray
  width: number
  height: number
}
export type Rect = { x: number; y: number; w: number; h: number }
export type Rgb = readonly [r: number, g: number, b: number]

export const near = (p: Pixels, i: number, [r, g, b]: Rgb, tolerance: number) =>
  Math.abs(p.data[i] - r) <= tolerance &&
  Math.abs(p.data[i + 1] - g) <= tolerance &&
  Math.abs(p.data[i + 2] - b) <= tolerance

export const at = (p: Pixels, x: number, y: number) =>
  (Math.floor(y) * p.width + Math.floor(x)) * 4

export const lumAt = ({ data }: Pixels, i: number) =>
  0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]

/** Share of the pixels in a box that pass a test */
export function share(
  p: Pixels,
  { x, y, w, h }: Rect,
  test: (index: number) => boolean
) {
  const x2 = Math.min(p.width, x + w)
  const y2 = Math.min(p.height, y + h)
  let hits = 0
  let total = 0
  for (let j = Math.max(0, Math.floor(y)); j < y2; j++)
    for (let i = Math.max(0, Math.floor(x)); i < x2; i++) {
      total++
      if (test((j * p.width + i) * 4)) hits++
    }
  return total ? hits / total : 0
}

/** The middle value of each color in a box, so a few odd pixels don't count */
export function median(p: Pixels, { x, y, w, h }: Rect): Rgb {
  const values: [number[], number[], number[]] = [[], [], []]
  for (let j = Math.max(0, Math.floor(y)); j < Math.min(p.height, y + h); j++)
    for (let i = Math.max(0, Math.floor(x)); i < Math.min(p.width, x + w); i++)
      for (const c of [0, 1, 2])
        values[c].push(p.data[(j * p.width + i) * 4 + c])
  const [r, g, b] = values.map(
    (list) => list.sort((a, b) => a - b)[list.length >> 1] ?? 0
  )
  return [r, g, b]
}
