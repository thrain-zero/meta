import type { VideoSample } from 'mediabunny'
import { ALL_FORMATS, BlobSource, Input, VideoSampleSink } from 'mediabunny'
import type { Rect } from './pixels'

type Context = CanvasRenderingContext2D
export type Frame = {
  /** Seconds from the start */
  time: number
  width: number
  height: number
  draw: (
    ctx: Context,
    ...box: [
      sx: number,
      sy: number,
      sw: number,
      sh: number,
      dx: number,
      dy: number,
      dw: number,
      dh: number,
    ]
  ) => void
  /**
   * Quick check whether this part looks like it did the last time the answer
   * was no. It hands out the brightness of the whole picture as well. Not
   * every video can tell.
   */
  compare?: (part: Rect) => Promise<{ same: boolean; light?: Light }>
}
/** One byte of brightness for each pixel */
export type Light = {
  data: Uint8Array
  offset: number
  stride: number
  width: number
  height: number
}
export type VideoFrames = {
  duration: number
  frames: AsyncGenerator<Frame>
}

/** This browser has no way to play the file */
export class UnplayableError extends Error {}

/** The game draws no more pictures per second than this */
const maxRate = 61

/**
 * Opens a recording. Pictures are decoded one after the other as fast as the
 * device can. A browser that can't do that plays the video instead.
 */
export async function openVideo(
  file: File,
  signal: AbortSignal
): Promise<VideoFrames> {
  if ('VideoDecoder' in window)
    try {
      const input = new Input({
        source: new BlobSource(file),
        formats: ALL_FORMATS,
      })
      const track = await input.getPrimaryVideoTrack()
      if (track && (await track.canDecode()))
        return {
          duration: await track.computeDuration(),
          frames: decoded(new VideoSampleSink(track), signal),
        }
    } catch (e) {
      console.warn('Playing the video instead', e)
    }
  return playVideo(file, signal)
}

async function* decoded(
  sink: VideoSampleSink,
  signal: AbortSignal
): AsyncGenerator<Frame> {
  let last = Number.NEGATIVE_INFINITY
  const compare = compareBrightness()
  // Taking a picture out of the video is slow, so all parts come from one copy
  const canvas = document.createElement('canvas')
  const copy = canvas.getContext('2d', { willReadFrequently: true })
  for await (const sample of sink.samples()) {
    try {
      if (signal.aborted) return
      if (sample.timestamp - last < 1 / maxRate - 0.001) continue
      last = sample.timestamp
      const { displayWidth: width, displayHeight: height } = sample
      let copied = false
      yield {
        time: sample.timestamp,
        width,
        height,
        draw: (ctx, ...box) => {
          if (!copy) return sample.draw(ctx, ...box)
          if (!copied) {
            if (canvas.width !== width || canvas.height !== height) {
              canvas.width = width
              canvas.height = height
            }
            sample.draw(copy, 0, 0, width, height)
            copied = true
          }
          ctx.drawImage(canvas, ...box)
        },
        compare: (part) => compare(sample, part),
      }
    } finally {
      sample.close()
    }
  }
}

/** Largest change in brightness of a small block that is only noise */
const noise = 5

/** Compares raw pictures, which is a lot faster than drawing them */
function compareBrightness() {
  let old: Uint8Array<ArrayBuffer> | undefined
  let now = new Uint8Array(0)
  return async (
    sample: VideoSample,
    part: Rect
  ): Promise<{ same: boolean; light?: Light }> => {
    const { format, visibleRect, rotation, flip } = sample
    const { width, height } = visibleRect
    // Only these start with one byte of brightness for each pixel
    if (format !== 'NV12' && format !== 'I420') return { same: false }
    if (rotation || flip || width !== sample.displayWidth)
      return { same: false }
    const size = sample.allocationSize()
    if (now.length !== size) now = new Uint8Array(size)
    const [{ offset, stride }] = await sample.copyTo(now)
    const light = { data: now, offset, stride, width, height }
    const usable = old?.length === size
    if (
      usable &&
      old &&
      sameBlocks(old, now, offset, stride, {
        x: Math.max(0, Math.floor(part.x)),
        y: Math.max(0, Math.floor(part.y)),
        w: Math.min(width, Math.floor(part.x + part.w)),
        h: Math.min(height, Math.floor(part.y + part.h)),
      })
    )
      return { same: true, light }
    const spare = usable && old ? old : new Uint8Array(size)
    old = now
    now = spare
    return { same: false, light }
  }
}

/** `w` and `h` are where the part ends */
function sameBlocks(
  a: Uint8Array,
  b: Uint8Array,
  offset: number,
  stride: number,
  { x, y, w, h }: Rect
) {
  const size = 8
  for (let top = y; top + size <= h; top += size)
    for (let left = x; left + size <= w; left += size) {
      let sum = 0
      // Every other pixel is plenty
      for (let j = top; j < top + size; j += 2) {
        const row = offset + j * stride
        for (let i = row + left; i < row + left + size; i += 2)
          sum += Math.abs(a[i] - b[i])
      }
      if (sum > noise * 16) return false
    }
  return true
}

/** Opens the file in a hidden player */
export async function loadVideo(file: File) {
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  const url = URL.createObjectURL(file)
  const close = () => {
    video.pause()
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
  await new Promise<void>((resolve, reject) => {
    video.onloadeddata = () => resolve()
    video.onerror = () => {
      close()
      reject(new UnplayableError())
    }
    video.src = url
    video.load()
  })
  const duration = Number.isFinite(video.duration) ? video.duration : 0
  return { video, duration, close }
}

async function playVideo(
  file: File,
  signal: AbortSignal
): Promise<VideoFrames> {
  const { video, duration, close } = await loadVideo(file)
  // At full speed the browser leaves out pictures, and the cards on them
  video.defaultPlaybackRate = video.playbackRate = 0.5
  return { duration, frames: played(video, signal, close) }
}

async function* played(
  video: HTMLVideoElement,
  signal: AbortSignal,
  close: () => void
): AsyncGenerator<Frame> {
  // Pictures wait here, in a small ring, while earlier ones are looked at
  const queue: { canvas: HTMLCanvasElement; time: number }[] = []
  const spare: HTMLCanvasElement[] = []
  let wake: (() => void) | undefined
  let done = false
  const finish = () => {
    done = true
    wake?.()
  }
  const grab = (time: number) => {
    const canvas = spare.pop() ?? document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)
    queue.push({ canvas, time })
    if (queue.length > 6) video.pause()
    wake?.()
  }
  const next = (time: number) => {
    if (done) return
    grab(time)
    request()
  }
  const now = () => video.currentTime
  const request = () => {
    if ('requestVideoFrameCallback' in video)
      video.requestVideoFrameCallback((_, { mediaTime }) => next(mediaTime))
    else window.setTimeout(() => next(now()), 1000 / maxRate)
  }
  const resume = () => {
    if (!done && !document.hidden && queue.length < 3)
      void video.play().catch(finish)
  }
  video.onended = finish
  video.onerror = finish
  signal.addEventListener('abort', finish)
  // Browsers stop drawing a video in a hidden tab, so wait for the player
  const onVisible = () => (document.hidden ? video.pause() : resume())
  document.addEventListener('visibilitychange', onVisible)
  try {
    request()
    resume()
    while (!signal.aborted) {
      const shot = queue.shift()
      if (!shot) {
        if (done) return
        await new Promise<void>((resolve) => {
          wake = resolve
        })
        continue
      }
      const { canvas, time } = shot
      yield {
        time,
        width: canvas.width,
        height: canvas.height,
        draw: (ctx, ...box) => ctx.drawImage(canvas, ...box),
      }
      spare.push(canvas)
      if (video.paused) resume()
    }
  } finally {
    done = true
    signal.removeEventListener('abort', finish)
    document.removeEventListener('visibilitychange', onVisible)
    close()
  }
}
