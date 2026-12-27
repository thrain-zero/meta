import type { Light } from './frames'
import type { Pixels } from './pixels'

export type Spot = { x: number; y: number }

/**
 * Finds tiles in the grid with a bright white frame: the picked one, and the
 * one under the mouse. Two copies of an item can have the same card, so only the
 * grid tells that the player moved on. `unit` is the width of the card in the
 * same picture, positions are in units too.
 */
export function findHighlights(p: Pixels, unit: number): Spot[] {
  const { data, width, height } = p
  const tileW = unit * 0.26
  const minRun = Math.floor(unit * 0.17)
  // The picture of the wearer covers the top of the right side
  const minRightRun = Math.floor(unit * 0.08)
  const step = Math.max(3, Math.round(unit * 0.014))
  const low = new Uint8Array(width * height)
  for (let i = 0; i < low.length; i++)
    low[i] = Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2])
  // Thin bright upright strokes
  const runs: (Spot & { n: number })[] = []
  for (let x = step; x < width - step; x++) {
    let start = -1
    let miss = 0
    for (let y = 0; y <= height; y++) {
      const i = y * width + x
      const on =
        y < height &&
        low[i] > 165 &&
        low[i] - low[i - step] > 38 &&
        low[i] - low[i + step] > 38
      if (on) {
        if (start < 0) start = y
        miss = 0
      } else if (start >= 0 && (++miss > 2 || y === height)) {
        const n = y - miss - start
        if (n >= minRightRun && n < unit * 0.45) runs.push({ x, y: start, n })
        start = -1
        miss = 0
      }
    }
  }
  const spots: Spot[] = []
  for (const left of runs)
    for (const right of runs) {
      if (left.n < minRun) continue
      if (Math.abs(right.x - left.x - tileW) > tileW * 0.12) continue
      // Both sides end at about the same height
      if (right.y < left.y - unit * 0.03) continue
      if (right.y > left.y + unit * 0.24) continue
      const spot = { x: left.x / unit, y: left.y / unit }
      if (!spots.some((s) => samePlace(s, spot))) spots.push(spot)
    }
  return spots
}

/**
 * Quick check whether a tile still has its white frame, from the left side of
 * it. `unit` is the width of the card in the video.
 */
export function isLit(
  { data, offset, stride, width, height }: Light,
  spot: Spot,
  unit: number
) {
  const step = Math.max(2, Math.round(unit * 0.014))
  const reach = Math.ceil(unit * 0.03)
  const middle = Math.round(spot.x * unit)
  const top = Math.max(0, Math.round((spot.y - 0.03) * unit))
  const end = Math.min(height, Math.round((spot.y + 0.3) * unit))
  const enough = unit * 0.15
  for (let x = middle - reach; x <= middle + reach; x++) {
    if (x < step || x + step >= width) continue
    let run = 0
    let miss = 0
    for (let y = top; y < end; y++) {
      const i = offset + y * stride + x
      if (
        data[i] > 165 &&
        data[i] - data[i - step] > 30 &&
        data[i] - data[i + step] > 30
      ) {
        miss = 0
        if (++run >= enough) return true
      } else if (++miss > 2) run = 0
    }
  }
  return false
}

export const samePlace = (a: Spot, b: Spot) =>
  Math.abs(a.x - b.x) < 0.12 && Math.abs(a.y - b.y) < 0.12
