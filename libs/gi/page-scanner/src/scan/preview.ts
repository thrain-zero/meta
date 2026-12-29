import { ALL_FORMATS, BlobSource, Input, VideoSampleSink } from 'mediabunny'
import type { CardLayout } from './card'
import {
  balance,
  balanceOf,
  cardAspect,
  cardWidth,
  findCard,
  fitCard,
  readLayout,
} from './card'
import { loadVideo, UnplayableError } from './frames'
import { cardHeight } from './ocr'
import type { Pixels, Rect } from './pixels'
import type { Place } from './scan'

/** Single pictures of a video, to line up the scanner with the card */
export type Preview = {
  duration: number
  /** Draws the picture at a time, and makes the canvas as large as it is */
  show: (time: number, canvas: HTMLCanvasElement) => Promise<void>
  close: () => void
}

/** A side of the screen is never this tall. The player cut out the card. */
const isCut = (width: number, height: number) => height > width * 0.8
/** Room around a cut out card, for a frame that hangs over its edge */
const cutRoom = 0.05
const maxPicture = 3840

/** A single picture, shown in the same way as a video */
export async function openPicture(file: Blob): Promise<Preview> {
  const picture = await createImageBitmap(file).catch((e) => {
    throw new UnplayableError(String(e))
  })
  const { width, height } = picture
  const scale = Math.min(1, maxPicture / Math.max(width, height))
  const room = isCut(width, height) ? Math.round(width * scale * cutRoom) : 0
  return {
    duration: 0,
    show: async (_, canvas) => {
      canvas.width = Math.round(width * scale) + room * 2
      canvas.height = Math.round(height * scale) + room * 2
      const ctx = contextOf(canvas)
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(picture, room, room, width * scale, height * scale)
    },
    close: () => picture.close(),
  }
}

export async function openPreview(file: File): Promise<Preview> {
  if ('VideoDecoder' in window)
    try {
      const input = new Input({
        source: new BlobSource(file),
        formats: ALL_FORMATS,
      })
      const track = await input.getPrimaryVideoTrack()
      if (track && (await track.canDecode())) {
        const sink = new VideoSampleSink(track)
        const start = await track.getFirstTimestamp()
        return {
          duration: await track.computeDuration(),
          show: async (time, canvas) => {
            const sample = await sink.getSample(Math.max(start, time))
            if (!sample) return
            canvas.width = sample.displayWidth
            canvas.height = sample.displayHeight
            const ctx = contextOf(canvas)
            sample.draw(ctx, 0, 0, canvas.width, canvas.height)
            sample.close()
          },
          close: () => input.dispose(),
        }
      }
      input.dispose()
    } catch (e) {
      console.warn('Playing the video instead', e)
    }
  const { video, duration, close } = await loadVideo(file)
  return {
    duration,
    show: async (time, canvas) => {
      if (Math.abs(video.currentTime - time) > 0.01)
        await new Promise<void>((resolve) => {
          video.onseeked = () => resolve()
          video.currentTime = time
        })
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      contextOf(canvas).drawImage(video, 0, 0)
    },
    close,
  }
}

function contextOf(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('No canvas')
  return ctx
}
/** A part of the picture. What hangs over the edge stays black. */
function crop(from: HTMLCanvasElement, { x, y, w, h }: Rect, width: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = Math.round((width * h) / w)
  const ctx = contextOf(canvas)
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const scale = width / w
  ctx.imageSmoothingQuality = 'high'
  ctx.setTransform(scale, 0, 0, scale, -x * scale, -y * scale)
  ctx.drawImage(from, 0, 0)
  return { canvas, pixels: ctx.getImageData(0, 0, canvas.width, canvas.height) }
}
const lookWidth = 960
const whole = (canvas: HTMLCanvasElement): Pixels =>
  crop(
    canvas,
    { x: 0, y: 0, w: canvas.width, h: canvas.height },
    Math.min(lookWidth, canvas.width)
  ).pixels
const times = (by: number, { x, y, w, h }: Rect): Rect => ({
  x: x * by,
  y: y * by,
  w: w * by,
  h: h * by,
})

/** The card in the frame, the way the text reader wants it */
export function cardAt(
  canvas: HTMLCanvasElement,
  { rect, balance: by }: Place
) {
  const { canvas: card, pixels } = crop(
    canvas,
    {
      ...times(canvas.width, rect),
      h: (rect.w * canvas.width * cardHeight) / cardWidth,
    },
    cardWidth
  )
  return { card, pixels: by ? balance(pixels, by) : pixels }
}

export type Sight = { layout?: CardLayout; card: HTMLCanvasElement }
/** What the scanner would see with the frame in this place */
export function look(canvas: HTMLCanvasElement, place: Place) {
  const { card, pixels } = cardAt(canvas, place)
  const layout = readLayout(pixels)
  return { card, ...(layout && { layout }) } as Sight
}

/** Finds the card in the picture by itself */
export function findPlace(canvas: HTMLCanvasElement): Place | undefined {
  const pixels = whole(canvas)
  const found = findCard(pixels)
  return found && { rect: times(1 / pixels.width, found.rect) }
}
/** How far from the card a frame may be put down, as shares of its width */
const shifts = [0, -0.04, 0.04, -0.08, 0.08, -0.12, 0.12].flatMap((x) =>
  [0, -0.07, 0.07].map((y) => ({ x, y }))
)
/** Pulls a frame the player put down onto the card below it */
export function snapPlace(canvas: HTMLCanvasElement, rect: Rect): Place {
  const pixels = whole(canvas)
  const put = times(pixels.width, rect)
  let first: Place | undefined
  // The edges are only found from a plain part of the card, so it also tries
  // the places around the frame
  for (const { x, y } of shifts) {
    const card = { ...put, x: put.x + x * put.w, y: put.y + y * put.w }
    const by = balanceOf(pixels, card)
    const fit = fitCard(by ? balance(copy(pixels), by) : pixels, card)
    const place = {
      rect: times(1 / pixels.width, fit),
      ...(by && { balance: by }),
    }
    first ??= place
    // Without edges the frame would stay where it was put
    if (fit !== card && look(canvas, place).layout) return place
  }
  return first ?? { rect }
}
const copy = ({ data, ...size }: Pixels): Pixels => ({
  ...size,
  data: data.slice(),
})

/** Looks through the video for a moment with an artifact */
export async function findMoment(
  preview: Preview,
  canvas: HTMLCanvasElement,
  isOver: () => boolean
): Promise<{ time: number; place: Place } | undefined> {
  const shares = [0.01, 0.5, 0.25, 0.75, 0.125, 0.625, 0.375, 0.875]
  shares.push(...shares.slice(1).map((s) => s + 0.0625), 0.0625)
  let other: { time: number; place: Place } | undefined
  for (const share of shares) {
    const time = preview.duration * share
    await preview.show(time, canvas)
    if (isOver()) return undefined
    const place = findPlace(canvas)
    if (!place) continue
    const { layout } = look(canvas, place)
    if (layout?.kind === 'artifact') return { time, place }
    if (layout) other ??= { time, place }
  }
  if (other) await preview.show(other.time, canvas)
  return other
}

/** Where the card is in a picture that shows little else */
export function cutPlace(canvas: HTMLCanvasElement): Place | undefined {
  const { width, height } = canvas
  if (!isCut(width, height)) return undefined
  const x = cutRoom / (1 + 2 * cutRoom)
  const w = 1 - 2 * x
  return snapPlace(canvas, { x, y: x, w, h: w * cardAspect })
}

export const firstRect = (width: number, height: number): Rect => {
  // Where the card is on most screens
  const w = Math.min(0.22, (height / width) * 0.4)
  return { x: 0.95 - w, y: (height / width) * 0.12, w, h: w * cardAspect }
}
