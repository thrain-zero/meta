import {
  balance,
  cardWidth,
  findCard,
  iconsOf,
  paperOf,
  rowsBelow,
} from './card'
import type { Kind, ScanResult, Shot, Visit } from './collect'
import { collect, mostCommon } from './collect'
import type { Frame } from './frames'
import { openVideo } from './frames'
import { findHighlights, isLit, samePlace } from './highlight'
import { cardHeight, isLow, Reader } from './ocr'
import type { Pixels, Rect, Rgb } from './pixels'

export type {
  Gap,
  Kind,
  ScannedItem,
  ScanResult,
  Step,
  UnreadCard,
} from './collect'

/** Where the player put the frame, as shares of the picture's width */
export type Place = { rect: Rect; balance?: Rgb }
export type ScanProgress = {
  time: number
  duration: number
  /** Cards seen, and how many of them were read */
  seen: number
  read: number
  found: number
  /** The latest card */
  card?: HTMLCanvasElement
}
/** Cards are compared at this width */
const thumbW = 200
const thumbH = 404
/** Width of a card in the small and the sharp picture of the grid */
const gridUnit = 60
const spotUnit = 400
const block = 8
/** Change of the average brightness of a block that counts as a new picture */
const changed = 9
const maxWaiting = 24

type Segment = {
  index: number
  time: number
  /** When it was last seen */
  until: number
  frames: number
  canvas: HTMLCanvasElement
  thumb: Uint8Array
  /** The tiles that were picked while this card was there */
  places: Visit[]
}

function newCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('No canvas')
  ctx.imageSmoothingQuality = 'high'
  return { canvas, ctx }
}
const pixelsOf = (ctx: CanvasRenderingContext2D): Pixels =>
  ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height)

function toGray({ data }: Pixels) {
  const gray = new Uint8Array(data.length / 4)
  for (let i = 0; i < gray.length; i++)
    gray[i] =
      (data[i * 4] * 77 + data[i * 4 + 1] * 151 + data[i * 4 + 2] * 28) >> 8
  return gray
}
function blank(gray: Uint8Array, width: number, { x, y, w, h }: Rect) {
  for (let j = Math.floor(y); j < y + h; j++)
    gray.fill(0, j * width + Math.floor(x), j * width + Math.floor(x + w))
}
/** Largest change of any block, so one different digit is enough */
export function difference(
  a: Uint8Array,
  b: Uint8Array,
  width: number,
  size = block
) {
  const height = a.length / width
  let most = 0
  for (let y = 0; y + size <= height; y += size)
    for (let x = 0; x + size <= width; x += size) {
      let sum = 0
      for (let j = y; j < y + size; j++)
        for (let i = j * width + x; i < j * width + x + size; i++)
          sum += Math.abs(a[i] - b[i])
      if (sum > most) most = sum
    }
  return most / (size * size)
}

/** Follows the item card through a recording and reads every card once. */
export async function scanVideo(
  file: File,
  kind: Kind,
  place: Place | undefined,
  /** What the player calls the Traveler and the Wanderer */
  names: readonly string[],
  signal: AbortSignal,
  onProgress: (progress: ScanProgress) => void
): Promise<ScanResult> {
  const threads = Math.max(
    1,
    Math.min(4, (navigator.hardwareConcurrency || 2) - 1)
  )
  const readers = Reader.start(threads, names)
  try {
    const [video, reader] = await Promise.all([
      openVideo(file, signal),
      readers,
    ])
    return await new Scan(reader, kind, place, video.duration, onProgress).run(
      video.frames,
      signal
    )
  } finally {
    void readers.then(
      (reader) => reader.stop(),
      () => {}
    )
  }
}

class Scan {
  private rect: Rect | undefined
  private look = newCanvas(1, 1)
  private thumb = newCanvas(thumbW, thumbH)
  private grid = newCanvas(1, 1)
  private spots = newCanvas(1, 1)
  private spare: HTMLCanvasElement[] = []
  private missing = 0
  private gridBefore: Uint8Array | undefined
  private current: Segment | undefined
  private count = 0
  private looked = Number.NEGATIVE_INFINITY
  private reading = new Set<Promise<void>>()
  private results: Shot[] = []
  private bagReads: number[] = []

  constructor(
    private reader: Reader,
    private kind: Kind,
    private place: Place | undefined,
    private duration: number,
    private onProgress: (progress: ScanProgress) => void
  ) {}

  async run(frames: AsyncGenerator<Frame>, signal: AbortSignal) {
    let shown = 0
    let time = 0
    for await (const frame of frames) {
      time = frame.time
      if (await this.still(frame)) continue
      this.frame(frame)
      // Let the page draw, and never run far ahead of the text readers
      if (performance.now() - shown > 120) {
        shown = performance.now()
        this.report(time)
        await new Promise((resolve) => setTimeout(resolve))
      }
      while (this.reading.size >= maxWaiting) await Promise.race(this.reading)
    }
    signal.throwIfAborted()
    this.endSegment()
    while (this.reading.size) {
      await Promise.race(this.reading)
      this.report(this.duration || time)
      signal.throwIfAborted()
    }
    return collect(this.results, this.kind, mostCommon(this.bagReads))
  }

  /** Most pictures show just what the one before did, and need no work */
  private async still(frame: Frame) {
    const { rect, current } = this
    if (!rect || !current) {
      // Nothing to miss while there is no card
      if (frame.time - this.looked < 1 / 31) return true
      this.looked = frame.time
      return false
    }
    // The picture gets sharper after a change, so look again now and then
    if ([2, 7, 31].includes(current.frames)) return false
    const card = { ...rect, h: rect.w * 2.05 }
    const { same, light } = (await frame.compare?.(card)) ?? {}
    if (!same || !light) return false
    // The picked tile glows, so the grid never stands still. It is enough
    // that the same tile is still the picked one. Otherwise every other
    // picture will do, as the scan can tell how many tiles were passed.
    const picked = current.places.at(-1)
    const lit = picked && isLit(light, picked, rect.w)
    if (!lit && current.frames % 2 === 0 && this.gridBox(frame, rect))
      return false
    current.frames++
    current.until = frame.time
    return true
  }

  private report(time: number) {
    this.onProgress({
      time,
      duration: Math.max(this.duration, time),
      seen: this.count,
      read: this.results.length,
      found: this.results.filter(({ read }) => read).length,
      ...(this.current && { card: this.current.canvas }),
    })
  }

  private locate(frame: Frame) {
    const scale = Math.min(1, 960 / frame.width)
    const { canvas, ctx } = this.look
    canvas.width = Math.round(frame.width * scale)
    canvas.height = Math.round(frame.height * scale)
    frame.draw(
      ctx,
      0,
      0,
      frame.width,
      frame.height,
      0,
      0,
      canvas.width,
      canvas.height
    )
    const found = findCard(pixelsOf(ctx))
    if (!found) return
    const { x, y, w, h } = found.rect
    const rect = { x: x / scale, y: y / scale, w: w / scale, h: h / scale }
    const old = this.rect
    // Keep the place while it is about right, so cards stay comparable
    if (
      old &&
      Math.abs(old.x - rect.x) < old.w * 0.02 &&
      Math.abs(old.y - rect.y) < old.w * 0.02 &&
      Math.abs(old.w - rect.w) < old.w * 0.02
    )
      return
    this.rect = rect
    this.gridBefore = undefined
  }

  /** Draws a part of the frame, also where it hangs over the edge. */
  private crop(
    frame: Frame,
    ctx: CanvasRenderingContext2D,
    { x, y, w, h }: Rect
  ) {
    const { width, height } = ctx.canvas
    const x1 = Math.max(0, x)
    const y1 = Math.max(0, y)
    const x2 = Math.min(frame.width, x + w)
    const y2 = Math.min(frame.height, y + h)
    const sx = width / w
    const sy = height / h
    if (x1 > x || y1 > y || x2 < x + w || y2 < y + h) {
      ctx.fillStyle = '#334'
      ctx.fillRect(0, 0, width, height)
    }
    frame.draw(
      ctx,
      x1,
      y1,
      x2 - x1,
      y2 - y1,
      (x1 - x) * sx,
      (y1 - y) * sy,
      (x2 - x1) * sx,
      (y2 - y1) * sy
    )
  }

  private cardPixels(ctx: CanvasRenderingContext2D) {
    const pixels = pixelsOf(ctx)
    return this.place?.balance ? balance(pixels, this.place.balance) : pixels
  }

  private frame(frame: Frame) {
    if (this.place) {
      const { x, y, w, h } = this.place.rect
      const { width } = frame
      this.rect = { x: x * width, y: y * width, w: w * width, h: h * width }
    }
    // Look for the card now and then, until and while there is none
    else if (!this.rect || this.missing > 0)
      if (this.missing++ % 6 === 0 || !this.rect) this.locate(frame)
    const { rect } = this
    if (!rect) return
    this.crop(frame, this.thumb.ctx, {
      ...rect,
      h: (rect.w * thumbH) / thumbW,
    })
    const pixels = this.cardPixels(this.thumb.ctx)
    if (!looksLikeCard(pixels)) {
      this.missing ||= 1
      return this.endSegment()
    }
    this.missing = 0
    const gray = toGray(pixels)
    // Lock and star fade in and out, long after the text is there
    blank(gray, thumbW, iconsOf(pixels))
    for (const y of rowsBelow(pixels))
      gray.fill(0, y * thumbW, (y + 1) * thumbW)
    const { current } = this
    if (current) {
      if (difference(current.thumb, gray, thumbW) <= changed) {
        current.frames++
        current.until = frame.time
        // The picture gets sharper after a change, and the lock and the star
        // take a moment to fade in, so take a later one
        if (current.frames <= 10 || [16, 32].includes(current.frames))
          this.drawCard(frame, current.canvas, rect)
        if (this.gridMoved(frame, rect)) this.follow(frame, rect, current)
        return
      }
      this.endSegment()
    }
    // On a fast pass a card may be there for a single picture, so each one
    // counts. What turns out to be half drawn is sorted out at the end.
    this.gridMoved(frame, rect)
    const segment: Segment = {
      index: this.count++,
      time: frame.time,
      until: frame.time,
      frames: 1,
      canvas: this.spare.pop() ?? newCanvas(cardWidth, cardHeight).canvas,
      thumb: gray,
      places: [],
    }
    this.drawCard(frame, segment.canvas, rect)
    this.current = segment
    this.follow(frame, rect, segment)
    this.readBag(frame, rect)
  }

  private drawCard(frame: Frame, canvas: HTMLCanvasElement, rect: Rect) {
    const ctx = canvas.getContext('2d')
    if (ctx)
      this.crop(frame, ctx, { ...rect, h: (rect.w * cardHeight) / cardWidth })
  }

  private gridBox(frame: Frame, rect: Rect): Rect | undefined {
    const w = rect.x - rect.w * 0.02
    // The card fills the picture, so there is no grid to follow
    return w < rect.w * 0.5
      ? undefined
      : { x: 0, y: 0, w, h: Math.min(frame.height, rect.y + rect.w * 2.05) }
  }
  private gridMoved(frame: Frame, rect: Rect) {
    const box = this.gridBox(frame, rect)
    if (!box) return false
    const { canvas, ctx } = this.grid
    const width = Math.round((box.w / rect.w) * gridUnit)
    const height = Math.round((box.h / rect.w) * gridUnit)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      this.gridBefore = undefined
    }
    this.crop(frame, ctx, box)
    const gray = toGray(pixelsOf(ctx))
    const old = this.gridBefore
    this.gridBefore = gray
    return !!old && difference(old, gray, width, 4) > 6
  }

  /**
   * Notes which tile is picked. When that changes and the card does not, the
   * player went to another copy of the same item.
   */
  private follow(frame: Frame, rect: Rect, { places }: Segment) {
    const box = this.gridBox(frame, rect)
    if (!box) return
    const { canvas, ctx } = this.spots
    canvas.width = Math.round((box.w / rect.w) * spotUnit)
    canvas.height = Math.round((box.h / rect.w) * spotUnit)
    this.crop(frame, ctx, box)
    const spots = findHighlights(pixelsOf(ctx), spotUnit)
    const last = places.at(-1)
    // The mouse lights up tiles as well. The picked one stays lit.
    if (last && spots.some((s) => samePlace(s, last))) return
    if (spots.length === 1) places.push({ ...spots[0], time: frame.time })
  }

  private readBag(frame: Frame, rect: Rect) {
    if (rect.y < rect.w * 0.05) return
    // Several times for each tab of the bag, then only now and then
    const kind = this.results.at(-1)?.layout?.kind
    if (kind && kind !== this.kind) return
    const enough = this.bagReads.length >= 5
    if (this.count % (enough ? 40 : 3) !== 1) return
    const box = {
      x: rect.x - rect.w * 0.2,
      y: 0,
      w: Math.min(frame.width - rect.x, rect.w * 1.35) + rect.w * 0.2,
      h: rect.y * 0.92,
    }
    const scale = 620 / rect.w
    const { ctx } = newCanvas(
      Math.round(box.w * scale),
      Math.round(box.h * scale)
    )
    this.crop(frame, ctx, box)
    const image = pixelsOf(ctx)
    // Light text on a dark bar
    const gray = toGray(image)
    gray.forEach((l, i) => {
      image.data[i * 4] =
        image.data[i * 4 + 1] =
        image.data[i * 4 + 2] =
          255 - Math.max(0, Math.min(255, (l - 95) * 2.2))
    })
    this.track(
      this.reader.text(image).then((lines) => {
        for (const { text } of lines) {
          const match =
            /(artifact|weapon)s?\W{0,3}(\d{1,4})\s*\/\s*(\d{3,4})/i.exec(text)
          if (
            match?.[1].toLowerCase() === this.kind &&
            Number(match[2]) <= Number(match[3])
          )
            this.bagReads.push(Number(match[2]))
        }
      })
    )
  }

  private track(work: Promise<void>) {
    const job = work
      .catch((e) => console.error(e))
      .finally(() => this.reading.delete(job))
    this.reading.add(job)
  }

  private endSegment() {
    const { current } = this
    this.current = undefined
    if (!current) return
    const { canvas, thumb: _, ...segment } = current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    this.track(
      this.reader
        .card(this.cardPixels(ctx), this.kind)
        .then(({ layout, read }) => {
          const look =
            layout?.kind === this.kind &&
            !isLow(layout) &&
            (!read || read.issues.length || read.nickname)
          this.results.push({
            segment,
            ...(layout && { layout }),
            ...(read && { read }),
            ...(look && { image: canvas.toDataURL('image/webp', 0.8) }),
          })
          this.spare.push(canvas)
        })
    )
  }
}

/** Quick check for the pale paper at the left edge of the card */
const looksLikeCard = (p: Pixels) =>
  !!paperOf(p, { x: 0, y: 0, w: p.width, h: p.height })
