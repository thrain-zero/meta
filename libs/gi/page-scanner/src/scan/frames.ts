import { ALL_FORMATS, BlobSource, Input, VideoSampleSink } from 'mediabunny'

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
}
export type VideoFrames = {
  duration: number
  frames: AsyncGenerator<Frame>
}

/** This browser has no way to play the file */
export class UnplayableError extends Error {}

/** More pictures per second than this hold nothing new */
const maxRate = 31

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
  for await (const sample of sink.samples()) {
    try {
      if (signal.aborted) return
      if (sample.timestamp - last < 1 / maxRate - 0.002) continue
      last = sample.timestamp
      yield {
        time: sample.timestamp,
        width: sample.displayWidth,
        height: sample.displayHeight,
        draw: (ctx, ...box) => sample.draw(ctx, ...box),
      }
    } finally {
      sample.close()
    }
  }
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
  const grab = () => {
    const canvas = spare.pop() ?? document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)
    queue.push({ canvas, time: video.currentTime })
    if (queue.length > 6) video.pause()
    wake?.()
  }
  const next = () => {
    if (done) return
    grab()
    request()
  }
  const request = () => {
    if ('requestVideoFrameCallback' in video)
      video.requestVideoFrameCallback(next)
    else window.setTimeout(next, 1000 / maxRate)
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
