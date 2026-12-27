import type { Pixels, Rect, Rgb } from './pixels'
import { at, lumAt, median, near, share } from './pixels'

export type CardRarity = 1 | 2 | 3 | 4 | 5
const rarities = [5, 4, 3, 2, 1] as const
/**
 * Title bar colors as ranges of hue, saturation and brightness. Recorders and
 * screens change how strong colors are, but hardly their hue.
 */
const titleHues: Record<
  CardRarity,
  { hue: [number, number]; sat: [number, number]; min: number }
> = {
  5: { hue: [13, 34], sat: [0.5, 0.95], min: 125 },
  4: { hue: [260, 286], sat: [0.38, 0.85], min: 140 },
  3: { hue: [206, 228], sat: [0.42, 0.9], min: 130 },
  2: { hue: [140, 176], sat: [0.35, 0.95], min: 90 },
  1: { hue: [212, 242], sat: [0.12, 0.38], min: 95 },
}
function isTitle({ data }: Pixels, i: number, rarity: CardRarity) {
  const r = data[i]
  const g = data[i + 1]
  const b = data[i + 2]
  const max = Math.max(r, g, b)
  const { hue, sat, min } = titleHues[rarity]
  if (max < min) return false
  const range = max - Math.min(r, g, b)
  if (range < sat[0] * max || range > sat[1] * max) return false
  const sixth =
    max === r
      ? (g - b) / range
      : max === g
        ? 2 + (b - r) / range
        : 4 + (r - g) / range
  const degrees = (sixth * 60 + 360) % 360
  return degrees >= hue[0] && degrees <= hue[1]
}

/** Pale and a little warm, which is what the card is made of */
const isPaperLike = ([r, g, b]: Rgb) =>
  r > 205 &&
  r >= g - 2 &&
  g >= b &&
  b / r > 0.84 &&
  b / r < 0.97 &&
  g / r > 0.92

const elixirBand: Rgb = [228, 201, 255]
/** The band with the wearer is yellower than the paper */
const isEquipBand = ({ data }: Pixels, i: number) => {
  const r = data[i]
  return (
    r > 225 &&
    data[i + 1] > r * 0.86 &&
    data[i + 2] > r * 0.6 &&
    data[i + 2] < r * 0.83
  )
}
const lockRed: Rgb = [255, 138, 117]
const markYellow: Rgb = [255, 204, 50]
const isGreen = ({ data }: Pixels, i: number) =>
  data[i + 1] > data[i] + 28 && data[i + 1] > data[i + 2] + 28

/** Cards are read at this width, so every size below is a fixed number. */
export const cardWidth = 500
/** Tallest a card gets, as a multiple of its width */
export const cardAspect = 2.02

/**
 * Finds the item card by its title bar: a wide strip in one of the rarity
 * colors with the pale paper of the card below it. Works on any screen shape.
 */
export function findCard(
  p: Pixels
): { rect: Rect; rarity: CardRarity } | undefined {
  const maxGap = Math.max(3, p.width * 0.02)
  const minWidth = p.width * 0.13
  let best: { rect: Rect; rarity: CardRarity } | undefined
  // Lower ones look too much like the rest of the screen to search for
  for (const rarity of [5, 4, 3] as const) {
    /** Strips seen in the rows above that may still be growing */
    let open: { x1: number; x2: number; y1: number; y2: number; n: number }[] =
      []
    const close = (s: (typeof open)[number]) => {
      const w = s.x2 - s.x1
      const h = s.y2 - s.y1 + 1
      if (h < w * 0.05 || h > w * 0.16) return
      // The bar has a darker rim, which the color test leaves out
      const rim = w * 0.012
      const rect = {
        x: s.x1 - rim,
        y: s.y1 - rim,
        w: w + rim * 2,
        h: w * cardAspect,
      }
      if (!best || rect.w > best.rect.w)
        if (hasPaper(p, rect)) best = { rect, rarity }
    }
    for (let y = 0; y < p.height; y++) {
      let start = -1
      let last = -1
      let hits = 0
      const row: { x1: number; x2: number }[] = []
      const end = () => {
        const w = last - start + 1
        if (start >= 0 && w >= minWidth && hits > w * 0.3)
          row.push({ x1: start, x2: last + 1 })
        start = -1
        hits = 0
      }
      for (let x = 0; x < p.width; x++) {
        if (!isTitle(p, (y * p.width + x) * 4, rarity)) continue
        if (start >= 0 && x - last > maxGap) end()
        if (start < 0) start = x
        last = x
        hits++
      }
      end()
      const still: typeof open = []
      for (const s of open) {
        const match = row.find(
          (r) => Math.min(r.x2, s.x2) - Math.max(r.x1, s.x1) > (s.x2 - s.x1) / 2
        )
        if (match) {
          row.splice(row.indexOf(match), 1)
          s.x1 = Math.min(s.x1, match.x1)
          s.x2 = Math.max(s.x2, match.x2)
          s.y2 = y
          s.n++
          still.push(s)
        } else if (y - s.y2 <= (s.x2 - s.x1) * 0.05) still.push(s)
        else close(s)
      }
      open = [...still, ...row.map((r) => ({ ...r, y1: y, y2: y, n: 1 }))]
    }
    open.forEach(close)
  }
  return best
}

/** The left margin of the card is plain paper from the badge down. */
function hasPaper(p: Pixels, { x, y, w }: Rect) {
  if (y + w * 1.02 >= p.height) return false
  return !!paperOf(p, { x, y, w, h: w })
}

/** The color of the paper of a card, when there is one in this place */
export function paperOf(p: Pixels, card: Rect): Rgb | undefined {
  const margin = marginOf(card)
  const color = median(p, margin)
  return isPaperLike(color) &&
    share(p, margin, (i) => near(p, i, color, 14)) > 0.8
    ? color
    : undefined
}

/** What the paper looks like in the game */
const truePaper: Rgb = [253, 244, 231]
const marginOf = ({ x, y, w }: Rect): Rect => ({
  x: x + w * 0.015,
  y: y + w * 0.72,
  w: w * 0.03,
  h: w * 0.3,
})

/**
 * How much stronger each color has to be for the paper to look right. Only for
 * a card the player pointed out, in a video with odd colors.
 */
export function balanceOf(p: Pixels, card: Rect): Rgb | undefined {
  const margin = marginOf(card)
  const color = median(p, margin)
  if (isPaperLike(color) || Math.min(...color) < 60) return undefined
  if (share(p, margin, (i) => near(p, i, color, 16)) < 0.8) return undefined
  const [r, g, b] = truePaper.map((value, i) => value / color[i])
  return [r, g, b]
}
export function balance(p: Pixels, [r, g, b]: Rgb) {
  const { data } = p
  for (let i = 0; i < data.length; i += 4) {
    data[i] *= r
    data[i + 1] *= g
    data[i + 2] *= b
  }
  return p
}

/** Moves a frame that was put about right onto the edges of the card. */
export function fitCard(p: Pixels, card: Rect): Rect {
  const { x, y, w } = card
  const color = median(p, marginOf(card))
  const plain = (column: number) =>
    share(p, { x: column, y: y + w * 0.74, w: 1, h: w * 0.26 }, (i) =>
      near(p, i, color, 16)
    ) > 0.8
  const reach = w * 0.12
  let left = Math.floor(x + w * 0.03)
  if (!plain(left)) return card
  while (left > Math.max(1, x - reach) && plain(left - 1)) left--
  let right = Math.floor(x + w + reach)
  while (right > x + w - reach && !(right < p.width && plain(right))) right--
  const width = right - left + 1
  if (right <= x + w - reach || Math.abs(width - w) > w * 0.2) return card
  const bar = (row: number) =>
    rarities.some(
      (rarity) =>
        share(
          p,
          { x: left + width * 0.06, y: row, w: width * 0.88, h: 1 },
          (i) => isTitle(p, i, rarity)
        ) > 0.7
    )
  let top = Math.floor(y - reach)
  while (top < y + reach && !(top >= 0 && bar(top))) top++
  return {
    x: left,
    y: top < y + reach ? top - width * 0.012 : y,
    w: width,
    h: width * cardAspect,
  }
}

export type LineKind = 'title' | 'head' | 'level' | 'body' | 'set' | 'equip'
export type Line = Rect & { kind: LineKind }
export type CardLayout = {
  kind: 'artifact' | 'weapon'
  rarity: CardRarity
  lock: boolean
  marked: boolean
  elixir: boolean
  /** Lines of text from top to bottom */
  lines: Line[]
}

/** The band of an artifact that was made with a Sanctifying Elixir */
const hasElixir = (p: Pixels, y: number) =>
  share(p, { x: p.width * 0.8, y, w: p.width * 0.1, h: p.width * 0.03 }, (i) =>
    near(p, i, elixirBand, 28)
  ) > 0.6

/** Where the lock and the star are, on a picture of just the card */
export function iconsOf(p: Pixels): Rect {
  const W = p.width
  const y = W * (hasElixir(p, W * 0.61) ? 0.69 : 0.6)
  return { x: W * 0.5, y, w: W * 0.5, h: W * 0.12 }
}

/** Rows below the card, where the moving world shows, on such a picture */
export function rowsBelow(p: Pixels) {
  const W = p.width
  const paper = paperOf(p, { x: 0, y: 0, w: W, h: p.height })
  const rows: number[] = []
  if (!paper) return rows
  for (let y = Math.ceil(W * 1.05); y < p.height; y++) {
    const isCard =
      share(p, { x: W * 0.015, y, w: W * 0.03, h: 1 }, (i) =>
        near(p, i, paper, 20)
      ) > 0.5 ||
      share(p, { x: W * 0.93, y, w: W * 0.05, h: 1 }, (i) =>
        isEquipBand(p, i)
      ) > 0.5
    if (!isCard) rows.push(y)
  }
  return rows
}

const inkOf = (p: Pixels, x: number, y: number, paperLum: number) =>
  paperLum - lumAt(p, at(p, x, y)) > 34

/** Groups the rows that hold ink into lines of text. */
function textRows(
  test: (y: number) => boolean,
  y1: number,
  y2: number,
  minHeight: number
) {
  const rows: { y: number; h: number }[] = []
  let start = -1
  for (let y = y1; y <= y2; y++) {
    const on = y < y2 && test(y)
    if (on && start < 0) start = y
    if (!on && start >= 0) {
      if (y - start >= minHeight) rows.push({ y: start, h: y - start })
      start = -1
    }
  }
  return rows
}

/** Reads the layout of a card that was scaled to `cardWidth`. */
export function readLayout(p: Pixels): CardLayout | undefined {
  const W = p.width
  const paper = paperOf(p, { x: 0, y: 0, w: W, h: p.height })
  if (!paper) return undefined
  const isPaper = (i: number) => near(p, i, paper, 16)
  // Rarity, from the plain strip at the top of the title bar
  const titleBox = { x: W * 0.06, y: W * 0.02, w: W * 0.88, h: W * 0.08 }
  const scores = rarities.map((rarity) => ({
    rarity,
    score: share(p, titleBox, (i) => isTitle(p, i, rarity)),
  }))
  const { rarity, score } = scores.reduce((a, b) => (a.score > b.score ? a : b))
  if (score < 0.3) return undefined

  // Where the paper starts
  const marginAt = (y: number, test: (i: number) => boolean) =>
    share(p, { x: W * 0.012, y, w: W * 0.034, h: 1 }, test) > 0.6
  let bodyTop = Math.floor(W * 0.42)
  while (bodyTop < W * 0.8 && !marginAt(bodyTop, isPaper)) bodyTop++
  if (bodyTop >= W * 0.8) return undefined
  const elixir = hasElixir(p, bodyTop - W * 0.05)
  // Where the paper or the band with the wearer ends
  let equipTop = -1
  let equipEnd = -1
  const isBand = (y: number) =>
    share(p, { x: W * 0.93, y, w: W * 0.05, h: 1 }, (i) => isEquipBand(p, i)) >
    0.7
  for (const { y, h } of textRows(isBand, bodyTop, p.height, W * 0.05)) {
    equipTop = y
    equipEnd = y + h
  }
  let bodyEnd = bodyTop
  let miss = 0
  for (
    let y = bodyTop;
    y < (equipTop < 0 ? p.height : equipTop) && miss < 8;
    y++
  )
    if (marginAt(y, isPaper)) {
      bodyEnd = y + 1
      miss = 0
    } else miss++

  const lines: Line[] = [
    // One or two lines, told apart by the text reader
    { kind: 'title', x: W * 0.05, y: 4, w: W * 0.9, h: W * 0.105 },
  ]
  const headEnd = bodyTop - (elixir ? W * 0.088 : 0)
  // Stars, always the last thing on the header
  const starRow = (y: number) =>
    share(p, { x: W * 0.05, y, w: W * 0.36, h: 1 }, (i) =>
      near(p, i, markYellow, 30)
    ) > 0.04
  let starTop = Math.floor(headEnd)
  for (let y = Math.floor(headEnd) - 1; y > headEnd - W * 0.13; y--)
    if (starRow(y)) starTop = y
  // Type, stat names and stat values, each on a line of its own
  const headX = Math.floor(W * 0.05)
  const headW = Math.floor(W * 0.52)
  const headRow = (y: number) => {
    const lum: number[] = []
    for (let x = headX; x < headX + W * 0.3; x++)
      lum.push(lumAt(p, at(p, x, y)))
    const back = [...lum].sort((a, b) => a - b)[Math.floor(lum.length * 0.3)]
    return lum.filter((l) => l - back > 26).length >= 3
  }
  for (const { y, h } of textRows(
    headRow,
    Math.floor(W * 0.13),
    starTop - 2,
    W * 0.024
  ))
    lines.push({ kind: 'head', x: headX, y: y - 3, w: headW, h: h + 6 })

  // The level badge is a dark box with light text
  const paperLum = 0.299 * paper[0] + 0.587 * paper[1] + 0.114 * paper[2]
  const darkRow = (y: number) =>
    share(
      p,
      { x: W * 0.07, y, w: W * 0.035, h: 1 },
      (i) => paperLum - lumAt(p, i) > 60
    ) > 0.55
  let badgeTop = bodyTop + 4
  while (badgeTop < bodyTop + W * 0.14 && !darkRow(badgeTop)) badgeTop++
  if (!darkRow(badgeTop)) return undefined
  const badgeEnd = Math.floor(badgeTop + W * 0.058)
  // Its width tells "+20" from "Lv. 90/90". The rim above the text is plain.
  let badgeRight = Math.floor(W * 0.08)
  while (
    badgeRight < W * 0.6 &&
    share(
      p,
      { x: badgeRight, y: badgeTop, w: 5, h: 5 },
      (i) => paperLum - lumAt(p, i) > 45
    ) > 0.5
  )
    badgeRight++
  const kind = badgeRight > W * 0.24 ? 'weapon' : 'artifact'
  lines.push({
    kind: 'level',
    x: W * 0.058,
    y: badgeTop,
    w: badgeRight - W * 0.058 + 4,
    h: badgeEnd - badgeTop,
  })

  const icons = {
    x: W * 0.55,
    y: badgeTop - W * 0.03,
    w: W * 0.42,
    h: W * 0.12,
  }
  const lock = share(p, icons, (i) => near(p, i, lockRed, 34)) > 0.012
  const marked = share(p, icons, (i) => near(p, i, markYellow, 34)) > 0.012

  // Lines below the badge
  const x1 = Math.floor(W * 0.052)
  const x2 = Math.floor(W * 0.6)
  const inkRow = (y: number) => {
    let n = 0
    for (let x = x1; x < x2; x++) if (inkOf(p, x, y, paperLum)) n++
    return n >= 2
  }
  const rows = textRows(inkRow, badgeEnd + 4, bodyEnd, W * 0.024)
  let sawSet = false
  let count = 0
  for (const { y, h } of rows) {
    const box = { x: x1, y: y - 3, w: W * 0.94 - x1, h: h + 6 }
    if (kind === 'weapon') {
      // "Refinement Rank 5", without the box in front of it
      const x = Math.floor(W * 0.135)
      lines.push({ kind: 'body', ...box, x, w: W * 0.72 - x })
      break
    }
    const green = share(p, box, (i) => isGreen(p, i)) > 0.03
    if (green) {
      sawSet = true
      lines.push({ kind: 'set', ...box })
    } else if (sawSet || ++count > 5) break
    else lines.push({ kind: 'body', ...box })
  }
  if (equipTop >= 0)
    lines.push({
      kind: 'equip',
      x: W * 0.15,
      y: equipTop,
      w: W * 0.8,
      h: equipEnd - equipTop,
    })
  return { kind, rarity, lock, marked, elixir, lines }
}

const gap = 14
/** Taller lines are made smaller, so all text has about the same size. */
const maxLine = 32

/**
 * Puts the lines of a card under each other as black text on white, which is
 * what the text reader is best at. `slots` says which line ended up where.
 */
export function composeText(p: Pixels, lines: Line[]) {
  const slots: { kind: LineKind; y1: number; y2: number; scale: number }[] = []
  let height = gap
  for (const { kind, h } of lines) {
    // A title may be two lines and is small enough as it is
    const scale = kind === 'title' ? 1 : Math.min(1, maxLine / h)
    const y2 = height + Math.round(h * scale)
    slots.push({ kind, y1: height, y2, scale })
    height = y2 + gap
  }
  const width = p.width
  const data = new Uint8ClampedArray(width * height * 4).fill(255)
  lines.forEach((line, n) => {
    const { y1, y2, scale } = slots[n]
    const w = Math.floor(line.w)
    const h = Math.floor(line.h)
    const light = ['title', 'head', 'level'].includes(line.kind)
    // Ink on every pixel of the line, 0 for the background
    const ink = new Float32Array(w * h)
    const lum = new Float32Array(w)
    for (let y = 0; y < h; y++) {
      const py = Math.round(line.y) + y
      if (py < 0 || py >= p.height) continue
      for (let x = 0; x < w; x++)
        lum[x] = lumAt(p, at(p, Math.min(width - 1, line.x + x), py))
      const sorted = Float32Array.from(lum).sort()
      const back =
        sorted[
          Math.floor(w * (line.kind === 'head' ? 0.3 : light ? 0.2 : 0.92))
        ]
      for (let x = 0; x < w; x++)
        ink[y * w + x] = Math.max(
          0,
          (light ? lum[x] - back : back - lum[x]) - 12
        )
    }
    // Faint text (stat names, unactivated lines) becomes as dark as the rest
    const strong = Float32Array.from(ink).sort()[Math.floor(w * h * 0.985)]
    const gain = 255 / Math.max(28, strong * 0.85)
    const step = 1 / scale
    for (let y = y1; y < y2; y++)
      for (let x = 0; x < w * scale && x + 20 < width; x++) {
        // The average of the pixels that end up here
        let sum = 0
        let count = 0
        const sy = (y - y1) * step
        const sx = x * step
        for (
          let j = Math.floor(sy);
          j < Math.max(sy + step, sy + 1) && j < h;
          j++
        )
          for (
            let i = Math.floor(sx);
            i < Math.max(sx + step, sx + 1) && i < w;
            i++
          ) {
            sum += ink[j * w + i]
            count++
          }
        const i = (y * width + x + 20) * 4
        data[i] = data[i + 1] = data[i + 2] = 255 - (sum / (count || 1)) * gain
      }
  })
  return { image: { data, width, height } as Pixels, slots }
}
