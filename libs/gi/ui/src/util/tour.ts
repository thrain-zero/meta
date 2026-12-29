import { useSyncExternalStore } from 'react'

/**
 * How far the player is in the guided tour. The tour itself is part of the
 * frontend app, this is what the pages need to start it. It outlives the page,
 * because some steps happen in the game.
 */
export interface TourState {
  /** undefined: never seen it */
  is?: 'on' | 'skipped' | 'done'
  /** Steps that the player read. The others follow from the inventory. */
  seen: string[]
}

const storageKey = 'meta_tour'
const fresh: TourState = { seen: [] }

function read(): TourState {
  try {
    const { is, seen } = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    return { is, seen: Array.isArray(seen) ? seen : [] }
  } catch {
    return fresh
  }
}
let state = read()
const listeners = new Set<() => void>()

function setTour(next: TourState) {
  state = next
  try {
    localStorage.setItem(storageKey, JSON.stringify(next))
  } catch (e) {
    // Then it lasts until the page is closed
    console.error(e)
  }
  for (const listener of [...listeners]) listener()
}

export const tour = {
  get: () => state,
  /** From the beginning, but it leaves out what the inventory has already */
  start: () => setTour({ is: 'on', seen: [] }),
  skip: () => setTour({ ...state, is: 'skipped' }),
  finish: () => setTour({ is: 'done', seen: [] }),
  see: (step: string) =>
    state.seen.includes(step) ||
    setTour({ ...state, seen: [...state.seen, step] }),
  back: () => setTour({ ...state, seen: state.seen.slice(0, -1) }),
}

export const useTour = () =>
  useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  }, tour.get)
