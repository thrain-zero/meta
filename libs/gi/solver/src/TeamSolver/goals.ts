import type { precompute } from '@genshin-optimizer/gi/wr'

/**
 * - `damage`: added up with the damage of the others
 * - `share`: weighed by percent. 1% more of it is worth as much as 1% more
 *   team damage, so that a stat and damage can be compared.
 */
export type Goal = 'damage' | 'share'

const tiny = 1e-9
/** Falling short of a limit costs more than any damage can bring */
const limitPenalty = 0.5

/** One number for the whole team, on a scale where 0.01 more is 1% better */
export function teamScore(
  values: number[],
  goals: Goal[],
  minimums: number[]
): number {
  let score = 0
  let damage = 0
  for (let i = 0; i < goals.length; i++)
    if (goals[i] === 'damage') damage += values[i]
    else score += Math.log(Math.max(values[i], tiny))
  if (goals.includes('damage')) score += Math.log(Math.max(damage, tiny))
  for (let i = 0; i < minimums.length; i++) {
    const missing = minimums[i] - values[goals.length + i]
    if (missing > tiny)
      score -=
        limitPenalty + (3 * missing) / Math.max(Math.abs(minimums[i]), tiny)
  }
  return score
}

export function makeEvaluate(
  compute: ReturnType<typeof precompute<1>>,
  goals: Goal[],
  minimums: number[]
) {
  return (stats: number[]) =>
    teamScore(
      // An array is quicker to read than an object, and works the same
      compute([{ values: stats as unknown as Record<string, number> }]),
      goals,
      minimums
    )
}
