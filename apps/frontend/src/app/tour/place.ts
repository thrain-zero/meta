export interface Box {
  x: number
  y: number
  w: number
  h: number
}
export interface Layout {
  /** The bright spot */
  hole: Box
  card: { x: number; y: number }
  /** Where the fingertip is, and whether it points down */
  hand: { x: number; y: number; down: boolean }
}

const edge = 12
const gap = 14
/** Room for the hand between the spot and the card */
const handRoom = 74

const between = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value))

/** Puts the card and the hand where they hide nothing that matters */
export function layout(
  target: Box,
  card: { w: number; h: number },
  screen: { w: number; h: number },
  withHand: boolean,
  /** Where the bar at the top of the page ends */
  bar = 0
): Layout {
  const left = Math.max(4, target.x - 8)
  const top = Math.max(4, bar, target.y - 8)
  const hole = {
    x: left,
    y: top,
    w: Math.max(0, Math.min(screen.w - 4, target.x + target.w + 8) - left),
    h: Math.max(0, Math.min(screen.h - 4, target.y + target.h + 8) - top),
  }
  const bottom = hole.y + hole.h
  const need = card.h + edge + (withHand ? handRoom : gap)
  const below = screen.h - bottom >= need
  const above = !below && hole.y >= need
  const inside = Math.min(18, hole.h / 2)
  const handX = hole.x + Math.min(hole.w / 2, 150)
  const x = between(handX - card.w / 3, edge, screen.w - card.w - edge)

  if (below || above) {
    const away = withHand ? handRoom : gap
    return {
      hole,
      card: { x, y: below ? bottom + away : hole.y - away - card.h },
      hand: {
        x: handX,
        y: below ? bottom - inside : hole.y + inside,
        down: above,
      },
    }
  }
  // Beside it, or over its lower end when it fills the screen
  const right = hole.x + hole.w + gap
  const fitsRight = screen.w - right >= card.w + edge
  const fitsLeft = hole.x - gap >= card.w + edge
  const y = between(hole.y, edge, screen.h - card.h - edge)
  if (!fitsRight && !fitsLeft) {
    // At the end where there is more room, with the spot in the rest. Long
    // parts of a page are read from the top and scroll below the card.
    const isLong = !!bar && target.h > screen.h * 0.55
    const onTop = !isLong && hole.y > screen.h - bottom
    const cardY = onTop ? edge : screen.h - card.h - edge
    const from = onTop ? Math.max(hole.y, edge + card.h + 10) : hole.y
    const to = onTop ? bottom : Math.min(bottom, cardY - 10)
    return {
      hole: { ...hole, y: from, h: Math.max(0, to - from) },
      card: { x: (screen.w - card.w) / 2, y: cardY },
      hand: {
        x: handX,
        y: between((from + to) / 2, edge, screen.h - 90),
        down: false,
      },
    }
  }
  return {
    hole,
    card: fitsRight ? { x: right, y } : { x: hole.x - gap - card.w, y },
    hand: {
      x: handX,
      y: between(hole.y + hole.h / 2, edge, screen.h - 90),
      down: false,
    },
  }
}

/** Out of the way, for when the player needs the whole page */
export const corner = (
  card: { w: number; h: number },
  screen: { w: number; h: number },
  /** Phones have bars at both ends */
  bar: number,
  onTop: boolean
) =>
  bar
    ? {
        x: screen.w - card.w - edge,
        y: onTop ? bar : screen.h - card.h - edge - bar,
      }
    : { x: edge, y: screen.h - card.h - edge }
