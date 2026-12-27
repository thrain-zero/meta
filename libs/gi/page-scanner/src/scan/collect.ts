import type { IArtifact } from '@genshin-optimizer/gi/good'
import type { CardLayout, Line } from './card'
import { cardWidth } from './card'
import type { Spot } from './highlight'
import { samePlace } from './highlight'
import type { ReadItem } from './item'

export type ScannedItem = ReadItem & {
  id: number
  /** When it was on screen, in seconds */
  time: number
  /** The card, kept for items the player should look at */
  image?: string
}
/** A card with text that made no sense, for the player to fill in */
export type UnreadCard = {
  id: number
  time: number
  image: string
  layout: CardLayout
}
export type Kind = ReadItem['kind']
export type ScanResult = {
  items: ScannedItem[]
  /** Cards that could not be read at all */
  unread: UnreadCard[]
  /** The counter at the top of the bag, when it was readable */
  bag?: number
  /** Artifacts of 1 and 2 stars, which are left out */
  low: number
  /** Weapons in a scan for artifacts and the other way around */
  others: number
  /** Everything in the order it was shown */
  trail: Step[]
  /**
   * The bag is sorted by rarity, and the recording goes on into the artifacts
   * of 1 and 2 stars. Nothing better comes after them.
   */
  endsLow: boolean
}
/** One tile of the grid that the player went to */
export type Step = {
  /** The same for the same item */
  key: string
  /** The item or the unread card */
  id?: number
  time: number
  /** How many tiles were passed before this one without showing their card */
  skipped: number
}

/** A picked tile, and when it was first seen */
export type Visit = Spot & { time: number }
/** A card, for as long as it was in the picture */
export type Shot = {
  segment: {
    index: number
    time: number
    /** When it was last seen */
    until: number
    frames: number
    places: Visit[]
  }
  layout?: CardLayout
  read?: ReadItem
  image?: string
  /** The grid says that it had a tile of its own */
  own?: true
}

/** From one tile of the grid to the next, as a share of the card's width */
const tileStep = 0.285
const rowStep = 0.34
/** Cards shown for less than this may still be changing, in seconds */
const short = 0.13
/** The grid and the card can be this far apart, in seconds */
const lag = 0.2

const apart = (a: Spot | undefined, b: Spot | undefined) =>
  !!a && !!b && !samePlace(a, b)
const first = ({ segment }: Shot) => segment.places[0]
const final = ({ segment }: Shot) => segment.places.at(-1)
/** For how long a card was there, in seconds */
const lasted = ({ segment }: Shot) => segment.until - segment.time

/** Only up or down is what scrolling looks like */
const scrolled = (a: Spot, b: Spot) => Math.abs(a.x - b.x) <= 0.12

/** Leaves out tiles that belong to the card before or after */
function ownPlaces(shots: Shot[]): Shot[] {
  const own = shots.map((shot) => ({
    ...shot,
    segment: { ...shot.segment, places: [...shot.segment.places] },
  }))
  own.forEach((shot, n) => {
    const { places, until } = shot.segment
    const before = own[n - 1] && final(own[n - 1])
    // The grid may lag behind the card, or be ahead of it
    if (places.length > 1 && before && samePlace(before, places[0]))
      places.shift()
    const after = own[n + 1] && first(own[n + 1])
    const last = places.at(-1)
    if (
      places.length > 1 &&
      last &&
      after &&
      samePlace(last, after) &&
      until - last.time < lag
    )
      places.pop()
  })
  return own
}

/** Counts tiles from one place in the grid to another, row by row */
function counter(shots: Shot[]) {
  const xs = shots.flatMap(({ segment }) => segment.places.map(({ x }) => x))
  const tiles = (width: number) => Math.round(width / tileStep)
  const columns = xs.length ? tiles(Math.max(...xs) - Math.min(...xs)) + 1 : 1
  /**
   * Going back or far away is something the player chose to do, so that is no
   * number of tiles.
   */
  return (from: Spot, to: Spot): number | undefined => {
    const rows = Math.max(0, Math.round((to.y - from.y) / rowStep))
    const across = tiles(to.x - from.x)
    // At the bottom the grid moves up, and the next row has the same height
    const ahead = across + (rows || (across < 0 ? 1 : 0)) * columns
    const most = rows || across > 0 ? 2 * columns : columns / 2
    return ahead > 0 && ahead <= most ? ahead : undefined
  }
}

/** The same card on several tiles in a row is several copies of an item */
function countCopies(
  { segment: { places } }: Shot,
  count: ReturnType<typeof counter>
) {
  let copies = 1
  places.forEach((to, i) => {
    const from = places[i - 1]
    if (!from || scrolled(from, to)) return
    const ahead = count(from, to) ?? 1
    copies += ahead <= 3 ? ahead : 1
  })
  return copies
}

/**
 * A card that was only there for a moment may be the change from one item to
 * the next. When it had a tile of its own, it was a real one.
 */
function isDoubtful(
  shot: Shot,
  before: Shot | undefined,
  after: Shot | undefined
) {
  const { read, segment, layout } = shot
  if (segment.frames > 2 || lasted(shot) >= short) return false
  if (
    first(shot) &&
    (!before || apart(final(before), first(shot))) &&
    (!after || apart(final(shot), first(after)))
  )
    return false
  if (!read) return !layout?.lines.some(isItem) || !isLowRarity(layout)
  return !!read.issues.length || isMix(read, before?.read, after?.read)
}

/** Drops half drawn cards, unless the grid has room for them */
function withoutHalf(shots: Shot[], count: ReturnType<typeof counter>) {
  const kept: Shot[] = []
  let doubtful: Shot[] = []
  // The latest shot with a known tile, and the shots since then
  let anchor: Spot | undefined
  let since = 0
  const settle = (next: Shot | undefined) => {
    const to = next && first(next)
    const ahead = anchor && to ? count(anchor, to) : undefined
    let room = ahead === undefined ? 0 : ahead - 1 - since
    const best = [...doubtful].sort(
      (a, b) =>
        (a.read ? a.read.issues.length : 9) -
        (b.read ? b.read.issues.length : 9)
    )
    const real = new Set(best.filter(() => room-- > 0))
    // Their tile is that of a neighbour, so it says nothing
    for (const shot of doubtful)
      if (real.has(shot)) {
        kept.push({
          ...shot,
          segment: { ...shot.segment, places: [] },
          own: true,
        })
        since++
      }
    doubtful = []
  }
  shots.forEach((shot, n) => {
    if (isDoubtful(shot, kept.at(-1), shots[n + 1])) {
      doubtful.push(shot)
      return
    }
    if (first(shot)) {
      settle(shot)
      anchor = final(shot)
      since = 0
    } else since += 1
    kept.push(shot)
  })
  return kept.sort((a, b) => a.segment.index - b.segment.index)
}

const middle = (values: number[]) =>
  values.sort((a, b) => a - b)[values.length >> 1] ?? 0

/** No two of these are the same. The first few of a kind are often just alike. */
export const isUnique = (read: ReadItem | undefined) =>
  read?.kind === 'artifact' && rolls(read.item) >= 3

/**
 * Counts the copies on every card, and the tiles passed before it whose card
 * is not in the recording. On a fast pass the picked tile is not
 * always found, so some copies only show as a card that stayed for longer.
 */
function copiesOf(shots: Shot[], count: ReturnType<typeof counter>) {
  const copies = shots.map((shot) =>
    isUnique(shot.read) || (!shot.read && !shot.layout?.lines.some(isItem))
      ? 1
      : countCopies(shot, count)
  )
  // Until the next card, unless there was something else in between
  const times = shots.map((shot, n) => {
    const next = shots[n + 1]?.segment.time
    const { time, until } = shot.segment
    return (next !== undefined && next - until < short ? next : until) - time
  })
  const skipped = shots.map(() => 0)
  let at = -1
  shots.forEach((shot, n) => {
    const from = at >= 0 ? final(shots[at]) : undefined
    const to = first(shot)
    if (!to) return
    const between = [at, n].filter((i) => i >= 0)
    for (let i = at + 1; i < n; i++) between.push(i)
    const ahead = from && count(from, to)
    let room =
      (ahead ?? 1) - 1 - copies.slice(at + 1, n).reduce((a, b) => a + b, 0)
    if (room > 0) {
      const near = [...Array(31).keys()].flatMap((i) =>
        shots[n - 15 + i] ? times[n - 15 + i] / copies[n - 15 + i] : []
      )
      const pace = middle(near)
      const extra = (i: number) => times[i] / pace - copies[i]
      for (const i of between.sort((a, b) => extra(b) - extra(a))) {
        if (isUnique(shots[i].read) || room <= 0) continue
        // Far longer than the pace is someone who took a break here
        // Leans up, because the tiles between the two spots say some are missing
        const more = Math.min(room, Math.round(extra(i) + 0.35))
        if (more <= 0 || extra(i) > room * 2 + 2) continue
        copies[i] += more
        room -= more
      }
    }
    skipped[n] = Math.max(0, room)
    at = n
  })
  return { copies, skipped }
}

/** Turns the cards of a recording into items, each of them once */
export function collect(
  shots: readonly Shot[],
  kind: Kind,
  bag: number | undefined
): ScanResult {
  const sorted = ownPlaces(
    shots
      .filter(({ layout }) => layout)
      .sort((a, b) => a.segment.index - b.segment.index)
  )
  const count = counter(sorted)
  const results = withoutHalf(sorted, count)
  const { copies: allCopies, skipped } = copiesOf(results, count)
  const items: ScannedItem[] = []
  const unread: ScanResult['unread'] = []
  const trail: Step[] = []
  const known = new Set<string>()
  let low = 0
  let others = 0
  let last: Shot | undefined
  results.forEach((shot, n) => {
    const { read, layout, segment, image } = shot
    const copies = allCopies[n]
    const step = (key: string, id?: number) => {
      for (let i = 0; i < copies; i++)
        trail.push({
          key,
          time: segment.time,
          skipped: i ? 0 : skipped[n],
          ...(id !== undefined && { id }),
        })
    }
    if (!read) {
      // Things to enhance items with belong to no set
      if (!layout?.lines.some(isItem)) {
        if (layout?.kind === kind) step('material')
      } else if (layout.kind !== kind) {
        others += copies
      } else if (isLowRarity(layout)) {
        low += copies
        step('low')
      } else if (image) {
        unread.push({ id: segment.index, time: segment.time, image, layout })
        step('unread', segment.index)
      }
      return
    }
    const key = keyOf(read)
    const next = results[n + 1]
    // A half drawn card, right before the finished one of the same tile
    if (
      lasted(shot) < short &&
      read.issues.length &&
      next?.read &&
      alike(read, next.read) &&
      !apart(final(shot), first(next)) &&
      first(shot)
    )
      return
    const previous = last
    last = shot
    const moved = shot.own || apart(previous && final(previous), first(shot))
    if (previous?.read) {
      // Something passed in front of the card, like the mouse
      if (keyOf(previous.read) === key && !moved) return
      if (
        alike(previous.read, read) &&
        final(previous) &&
        first(shot) &&
        !moved &&
        (previous.read.issues.length || read.issues.length)
      ) {
        if (read.issues.length < previous.read.issues.length) {
          items.pop()
          items.push(toItem(shot, read, image))
          trail.splice(-1, 1, {
            ...trail[trail.length - 1],
            key,
            id: segment.index,
          })
        } else last = previous
        return
      }
    }
    step(key, segment.index)
    if (isUnique(read)) {
      if (known.has(key)) return
      known.add(key)
    }
    for (let i = 0; i < copies; i++)
      items.push({ ...toItem(shot, read, image), id: segment.index + i / 100 })
  })
  const firstLow = trail.findIndex(isLowStep)
  return {
    items: items.filter((item) => !items.some((o) => partOf(item, o))),
    unread,
    low,
    others,
    trail,
    endsLow: low > 0 && trail.slice(firstLow).every(isLowStep),
    ...(bag !== undefined && { bag }),
  }
}

/** Things to enhance items with come after the artifacts of 1 and 2 stars */
const isLowStep = ({ key }: Step) => key === 'low' || key === 'material'

/** Tiles passed without showing their card, and the ones around them */
export type Gap = { skipped: number; before: Step; after: Step }
/**
 * What the player should still record. Artifacts of 1 and 2 stars are not
 * wanted, and many look just alike, so their number can be off by a few.
 */
export function missingOf({
  items,
  unread,
  low,
  bag,
  trail,
  endsLow,
}: ScanResult): {
  /** Below zero when there are more items than the bag holds */
  missing: number
  /** Not shown either, but of 1 or 2 stars */
  lowMissing: number
  gaps: Gap[]
} {
  let lowPassed = 0
  const gaps = trail.flatMap((after, i): Gap[] => {
    const before = trail[i - 1]
    const { skipped } = after
    if (!skipped || !before) return []
    if (!isLowStep(before) || !isLowStep(after))
      return [{ skipped, before, after }]
    lowPassed += skipped
    return []
  })
  const passed = gaps.reduce((sum, { skipped }) => sum + skipped, 0)
  if (bag === undefined) return { missing: passed, lowMissing: 0, gaps }
  const left = bag - items.length - unread.length - low
  const rest = Math.max(0, left - passed)
  const lowMissing = endsLow ? rest : Math.min(rest, lowPassed)
  return { missing: left - lowMissing, lowMissing, gaps }
}

export const keyOf = ({ kind, item }: Pick<ReadItem, 'kind' | 'item'>) =>
  JSON.stringify([kind, item])
/** Artifacts of 1 and 2 stars are only counted */
const isLowRarity = ({ kind, rarity }: CardLayout) =>
  kind === 'artifact' && rarity < 3

/** Whether everything on a card is also on the one before or after it */
export function isMix(
  read: ReadItem,
  before: ReadItem | undefined,
  after: ReadItem | undefined
) {
  const near = [before, after].filter((r) => r?.kind === read.kind)
  if (read.kind === 'weapon')
    return near.some(
      (r) => r?.kind === 'weapon' && r.item.key === read.item.key
    )
  const arts = near.flatMap((r) => (r?.kind === 'artifact' ? [r.item] : []))
  const { item } = read
  return (
    arts.some((a) => a.setKey === item.setKey && a.slotKey === item.slotKey) &&
    item.substats.every(({ key, value }) =>
      arts.some((a) =>
        [...a.substats, ...(a.unactivatedSubstats ?? [])].some(
          (s) => s.key === key && s.value === value
        )
      )
    )
  )
}

/** The value that was read most often, when it was read more than once */
export function mostCommon(values: number[]) {
  const counts = new Map<number, number>()
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1)
  const [best, second] = [...counts].sort((a, b) => b[1] - a[1])
  return best && best[1] > 1 && best[1] !== second?.[1] ? best[0] : undefined
}

/** Every weapon has a wide level badge, every artifact the name of its set */
const isItem = ({ kind, w }: Line) =>
  kind === 'set' || (kind === 'level' && w > cardWidth * 0.16)
const toItem = (
  { segment }: Shot,
  read: ReadItem,
  image: string | undefined
): ScannedItem => ({
  ...read,
  id: segment.index,
  time: segment.time,
  ...(image && { image }),
})
const rolls = ({ substats, unactivatedSubstats }: IArtifact) =>
  substats.length + (unactivatedSubstats?.length ?? 0)
const alike = (a: ReadItem, b: ReadItem) =>
  a.kind === 'artifact'
    ? b.kind === 'artifact' &&
      a.item.setKey === b.item.setKey &&
      a.item.slotKey === b.item.slotKey &&
      a.item.mainStatKey === b.item.mainStatKey &&
      a.item.level === b.item.level
    : b.kind === 'weapon' && a.item.key === b.item.key

/** Whether `clear` is what a card that was hard to read shows */
export const sameButUnsure = (unsure: ReadItem, clear: ReadItem) =>
  !!unsure.issues.length &&
  !clear.issues.length &&
  alike(unsure, clear) &&
  unsure.item.location === clear.item.location &&
  (unsure.kind === 'weapon' ||
    (clear.kind === 'artifact' &&
      unsure.item.substats.filter((a) =>
        clear.item.substats.some((b) => b.key === a.key && b.value === a.value)
      ).length >= 2))

/** A bad reading of an artifact that was read in full another time */
const partOf = (a: ReadItem, b: ReadItem) =>
  a.kind === 'artifact' &&
  b.kind === 'artifact' &&
  a.issues.includes('substats') &&
  a.item.substats.length >= 2 &&
  rolls(a.item) < rolls(b.item) &&
  a.item.location === b.item.location &&
  alike(a, b) &&
  a.item.substats.every(({ key, value }) =>
    b.item.substats.some((s) => s.key === key && s.value === value)
  )
