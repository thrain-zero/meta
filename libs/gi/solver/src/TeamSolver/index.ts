import type { TeamSearchCommand, TeamSearchReply } from './teamSearchWorker.js'

export * from './goals.js'
export * from './teamSearch.js'

/** The same search in several workers, each with its own luck */
export function searchTogether(
  command: TeamSearchCommand,
  count: number,
  signal: AbortSignal,
  onProgress: (done: number, best: TeamSearchReply) => void
): Promise<TeamSearchReply[]> {
  const start = performance.now()
  const workers = Array.from(
    { length: Math.max(1, count) },
    () =>
      new Worker(new URL('./teamSearchWorker.ts', import.meta.url), {
        type: 'module',
      })
  )
  const latest: (TeamSearchReply | undefined)[] = workers.map(() => undefined)
  return new Promise<TeamSearchReply[]>((resolve, reject) => {
    const finish = () => {
      const replies = latest.filter((reply) => !!reply)
      if (replies.length) resolve(replies)
    }
    // Stopping keeps the best one so far
    signal.addEventListener('abort', finish)
    workers.forEach((worker, i) => {
      worker.onerror = (e) => reject(new Error(e.message))
      worker.onmessage = ({ data }: MessageEvent<TeamSearchReply>) => {
        latest[i] = data
        const replies = latest.filter((reply) => !!reply)
        if (
          signal.aborted ||
          (replies.length === workers.length &&
            replies.every(({ done }) => done))
        )
          return finish()
        onProgress(
          Math.min(1, (performance.now() - start) / command.milliseconds),
          replies.reduce((a, b) => (b.value > a.value ? b : a))
        )
      }
      worker.postMessage(command)
    })
  }).finally(() => workers.forEach((worker) => worker.terminate()))
}
