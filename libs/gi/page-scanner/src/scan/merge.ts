import type { ScannedItem, ScanResult, Step } from './collect'
import { isUnique, keyOf, sameButUnsure } from './collect'

const general = new Set(['low', 'material', 'unread'])

type Run = { key: string; start: number; end: number }
/** Copies next to each other, `end` is the one after the last */
function runsOf(steps: Step[]) {
  const runs: Run[] = []
  steps.forEach(({ key }, i) => {
    const last = runs.at(-1)
    if (last?.key === key) last.end = i + 1
    else runs.push({ key, start: i, end: i + 1 })
  })
  return runs
}

/**
 * Looks in a recording of just that part for what is missing before step `at`.
 * The items around the gap may have copies in it, too.
 */
function findMissing(base: Step[], at: number, steps: Step[], most: number) {
  const { key: before } = base[at - 1]
  const { key: after } = base[at]
  let left = 0
  while (base[at - 1 - left]?.key === before) left++
  let right = 0
  while (base[at + right]?.key === after) right++
  let best: Step[] = []
  const runs = runsOf(steps)
  runs.forEach((run, i) => {
    if (run.key !== before) return
    // All of them are copies of one item
    if (before === after) return
    const end = runs.find(({ key }, j) => j > i && key === after)
    if (!end) return
    const found = steps.slice(
      Math.min(run.end, run.start + left),
      Math.max(end.start, end.end - right)
    )
    if (found.length <= most && found.length > best.length) best = found
  })
  return best
}

/**
 * Adds a second recording to a first one. What both of them show counts once.
 * Artifacts can have copies that look alike, so those next to a gap are told by
 * their place, and others by how many of them each recording shows.
 */
export function merge(base: ScanResult, extra: ScanResult): ScanResult {
  const shift =
    Math.ceil(
      Math.max(
        0,
        ...base.items.map(({ id }) => id),
        ...base.unread.map(({ id }) => id)
      )
    ) + 1
  const steps = extra.trail.map((step) => ({
    ...step,
    ...(step.id !== undefined && { id: step.id + shift }),
  }))
  const cards = extra.items.map((item) => ({ ...item, id: item.id + shift }))
  const cardOf = (step: Step) =>
    cards.find(({ id }) => step.id !== undefined && Math.floor(id) === step.id)

  // Items the first recording was not sure about may be clear in this one
  const settled = new Set<string>()
  let items = base.items.map((item): ScannedItem => {
    const clear = cards.find((card) => sameButUnsure(item, card))
    if (!clear) return item
    settled.add(keyOf(clear))
    return { ...clear, id: item.id }
  })
  const seen = new Map<string, number>()
  for (const item of items)
    seen.set(keyOf(item), (seen.get(keyOf(item)) ?? 0) + 1)

  const fresh = new Set<Step>()
  const trail: Step[] = []
  // The counter in the bag knows best how many there can be
  const missing =
    base.bag === undefined
      ? undefined
      : base.bag - base.items.length - base.unread.length - base.low
  base.trail.forEach((step, i) => {
    const found =
      step.skipped && i
        ? findMissing(
            base.trail,
            i,
            steps.filter((s) => !fresh.has(s)),
            missing === undefined ? step.skipped : missing - fresh.size
          )
        : []
    for (const s of found) {
      fresh.add(s)
      trail.push({ ...s, skipped: 0 })
    }
    // With whole rows missing, there were more than it looked like
    const skipped = Math.max(0, step.skipped - found.length)
    trail.push({ ...step, skipped })
  })

  // What is left to tell by itself
  const shown = new Map<string, number>()
  const later: Step[] = []
  for (const step of steps) {
    if (general.has(step.key)) continue
    const n = (shown.get(step.key) ?? 0) + 1
    shown.set(step.key, n)
    if (fresh.has(step)) continue
    const card = cardOf(step)
    if (!card || settled.has(step.key)) continue
    if (items.some((item) => sameButUnsure(card, item))) continue
    const inGaps = [...fresh].filter(({ key }) => key === step.key).length
    const before = (seen.get(step.key) ?? 0) + inGaps
    if (isUnique(card) ? before : n <= before) continue
    fresh.add(step)
    later.push(step)
  }
  // Cards without a name are new when everything next to them is
  steps.forEach((step, i) => {
    if (!general.has(step.key) || fresh.has(step)) return
    const named = ({ key }: Step) => !general.has(key)
    const near = [
      steps.slice(0, i).reverse().find(named),
      steps.slice(i).find(named),
    ].filter((s) => s !== undefined)
    if (near.length && near.every((s) => fresh.has(s))) {
      fresh.add(step)
      later.push(step)
    }
  })

  const wanted = new Map<number, number>()
  let low = base.low
  for (const { key, id } of fresh)
    if (key === 'low') low++
    else if (id !== undefined) wanted.set(id, (wanted.get(id) ?? 0) + 1)
  items = items.concat(
    cards.filter(({ id }) => {
      const card = Math.floor(id)
      const n = wanted.get(card) ?? 0
      if (n) wanted.set(card, n - 1)
      return n > 0
    })
  )
  return {
    ...base,
    items,
    unread: base.unread.concat(
      extra.unread
        .map((card) => ({ ...card, id: card.id + shift }))
        .filter(({ id }) => wanted.has(id))
    ),
    low,
    endsLow: base.endsLow || extra.endsLow,
    trail: trail.concat(later.map((step) => ({ ...step, skipped: 0 }))),
    ...(base.bag === undefined &&
      extra.bag !== undefined && { bag: extra.bag }),
  }
}
