import { ocrFiles, ocrLanguage } from '@genshin-optimizer/gi/art-scanner'
import type { Worker } from 'tesseract.js'
import { createWorker, PSM } from 'tesseract.js'
import type { CardLayout } from './card'
import { cardAspect, cardWidth, composeText, readLayout } from './card'
import type { LineText, ReadItem } from './item'
import { readItem } from './item'
import { loadNames } from './names'
import type { Pixels } from './pixels'

function toCanvas({ data, width, height }: Pixels) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas
    .getContext('2d')
    ?.putImageData(
      new ImageData(data as Uint8ClampedArray<ArrayBuffer>, width, height),
      0,
      0
    )
  return canvas
}

function enlarge(from: HTMLCanvasElement, zoom: number) {
  if (zoom === 1) return from
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(from.width * zoom)
  canvas.height = Math.round(from.height * zoom)
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(from, 0, 0, canvas.width, canvas.height)
  }
  return canvas
}

/** Artifacts of 1 and 2 stars are only counted */
export const isLow = ({ kind, rarity }: CardLayout) =>
  kind === 'artifact' && rarity < 3

export type CardResult = {
  layout?: CardLayout
  read?: ReadItem
  texts: LineText[]
}

/** A few text readers that work next to each other, off the page's thread. */
export class Reader {
  private idle: Worker[] = []
  private waiting: ((worker: Worker) => void)[] = []
  private stopped = false
  private names: readonly string[] = []
  private workers: Worker[] = []

  static async start(count: number, custom: readonly string[]) {
    const reader = new Reader()
    reader.names = custom
    const names = loadNames()
    reader.workers = await Promise.all(
      Array.from({ length: count }, async () => {
        const worker = await createWorker(ocrLanguage, undefined, ocrFiles())
        await worker.setParameters({
          tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
          user_defined_dpi: '150',
        })
        return worker
      })
    )
    await names
    reader.idle = [...reader.workers]
    return reader
  }
  get size() {
    return this.workers.length
  }
  stop() {
    // A busy reader fails when it is stopped halfway, so it ends after its job
    this.stopped = true
    this.waiting = []
    for (const worker of this.idle.splice(0)) void worker.terminate()
  }
  async text(image: Pixels, zoom = 1) {
    const worker =
      this.idle.pop() ??
      (await new Promise<Worker>((resolve) => this.waiting.push(resolve)))
    try {
      return (await worker.recognize(enlarge(toCanvas(image), zoom))).data.lines
    } finally {
      const next = this.waiting.shift()
      if (this.stopped) void worker.terminate()
      else if (next) next(worker)
      else this.idle.push(worker)
    }
  }
  /** Reads a card that was scaled to `cardWidth` */
  async card(card: Pixels, kind: ReadItem['kind']): Promise<CardResult> {
    const layout = readLayout(card)
    if (!layout) return { texts: [] }
    if (layout.kind !== kind || isLow(layout)) return { layout, texts: [] }
    const { image, slots } = composeText(card, layout.lines)
    const lines = await this.text(image)
    const texts: LineText[] = slots.map(({ kind, y1, y2 }) => ({
      kind,
      texts: lines
        .filter(({ bbox }) => {
          const mid = (bbox.y0 + bbox.y1) / 2
          return mid >= y1 - 7 && mid < y2 + 7
        })
        .map(({ text }) => text.trim())
        .filter(Boolean),
    }))
    let read = readItem(layout, texts, this.names)
    // The rank is one small digit, so take a closer look when it got lost
    for (const zoom of [1.5, 2, 1.25, 0.8, 1.75]) {
      if (!read?.issues.includes('refinement')) break
      const body = layout.lines.filter(({ kind }) => kind === 'body')
      const again = await this.text(composeText(card, body).image, zoom)
      const closer = [
        ...texts.filter(({ kind }) => kind !== 'body'),
        { kind: 'body' as const, texts: again.map(({ text }) => text.trim()) },
      ]
      read = readItem(layout, closer, this.names) ?? read
    }
    return { layout, texts, ...(read && { read }) }
  }
}
export const cardHeight = Math.round(cardWidth * cardAspect)
