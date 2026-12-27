import { constant } from '@genshin-optimizer/gi/wr'
import type { WorkerCommand } from '../type'
import { GOSolver } from './GOSolver'

/** A solver without workers. Reports are handed to it directly. */
function setup(topN: number) {
  const thresholds: number[] = []
  const solver = new GOSolver(
    {
      topN,
      optimizationTarget: constant(1),
      constraints: [],
      exclusion: {},
      arts: {
        base: {},
        values: { flower: [], plume: [], sands: [], goblet: [], circlet: [] },
      },
    },
    {
      tested: 0,
      failed: 0,
      skipped: 0,
      total: 0,
      testedPerSecond: 0,
      skippedPerSecond: 0,
    },
    0
  )
  solver.broadcast = (command: WorkerCommand) => {
    if (command.command === 'threshold') thresholds.push(command.threshold)
  }
  const report = (worker: Worker, buildValues: number[]) =>
    solver.onMessage(
      { resultType: 'interim', buildValues, tested: 0, failed: 0, skipped: 0 },
      worker
    )
  return { report, thresholds }
}

describe('GOSolver threshold', () => {
  it('counts the builds of a worker once, however often it reports', () => {
    const { report, thresholds } = setup(3)
    const worker = {} as Worker
    report(worker, [100, 50, 10])
    report(worker, [100, 50, 20])
    report(worker, [100, 50, 30])
    // Counting 100 again each time would raise the threshold to 100
    expect(thresholds).toEqual([10, 20, 30])
  })

  it('combines the builds of several workers', () => {
    const { report, thresholds } = setup(3)
    const [a, b] = [{} as Worker, {} as Worker]
    report(a, [100, 40])
    report(b, [90, 60])
    report(a, [100, 70, 40])
    expect(thresholds).toEqual([60, 70])
  })
})
