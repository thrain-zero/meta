import { useSyncExternalStore } from 'react'

/**
 * Some characters get stronger from their quests for good. A combo can't show
 * whether the player finished them, so Auto assumes it, and the player can say
 * otherwise. This keeps the keys of those sheets (a character or weapon).
 */
const storageKey = 'meta_unfinished_quests'

function read(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}
let unfinished = read()
const listeners = new Set<() => void>()

export const quests = {
  unfinished: () => unfinished,
  set: (key: string, finished: boolean) => {
    const others = unfinished.filter((other) => other !== key)
    unfinished = finished ? others : [...others, key]
    try {
      localStorage.setItem(storageKey, JSON.stringify(unfinished))
    } catch (e) {
      // Then it lasts until the page is closed
      console.error(e)
    }
    for (const listener of [...listeners]) listener()
  },
}

export const useUnfinishedQuests = () =>
  useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  }, quests.unfinished)
