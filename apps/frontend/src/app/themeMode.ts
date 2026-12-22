import type { ThemeMode } from '@genshin-optimizer/common/ui'
import { useLayoutEffect, useSyncExternalStore } from 'react'

export const themeChoices = ['system', 'light', 'dark'] as const
export type ThemeChoice = (typeof themeChoices)[number]

const storageKey = 'meta_theme'
const systemDark = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

function read(): ThemeChoice {
  try {
    const saved = localStorage.getItem(storageKey) as ThemeChoice
    return themeChoices.includes(saved) ? saved : 'system'
  } catch {
    return 'system'
  }
}
let choice = read()

function subscribe(listener: () => void) {
  listeners.add(listener)
  systemDark.addEventListener('change', listener)
  return () => {
    listeners.delete(listener)
    systemDark.removeEventListener('change', listener)
  }
}

export function setThemeChoice(next: ThemeChoice) {
  choice = next
  try {
    localStorage.setItem(storageKey, next)
  } catch {
    // Without storage the choice lasts until the page is closed
  }
  listeners.forEach((listener) => {
    listener()
  })
}

export const useThemeChoice = () =>
  useSyncExternalStore(subscribe, () => choice)

const currentMode = (): ThemeMode =>
  choice === 'system' ? (systemDark.matches ? 'dark' : 'light') : choice

/** The look on screen now. index.html applies it before the first paint. */
export function useThemeMode(): ThemeMode {
  const mode = useSyncExternalStore(subscribe, currentMode)
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = mode
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', mode === 'dark' ? '#0f172a' : '#ffffff')
  }, [mode])
  return mode
}
