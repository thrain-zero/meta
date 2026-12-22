import { useDataEntryBase } from '@genshin-optimizer/common/database-ui'
import { RESIN_RECH_MS } from '@genshin-optimizer/gi/consts'
import { RESIN_MAX } from '@genshin-optimizer/gi/db'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import { useCallback, useEffect, useState } from 'react'

/** Resin at a moment in time, given the last amount the player entered. */
export function resinAt(resin: number, resinDate: number, now: number) {
  if (resin >= RESIN_MAX) return { resin, nextAt: undefined, fullAt: resinDate }
  const fullAt = resinDate + (RESIN_MAX - resin) * RESIN_RECH_MS
  const gained = Math.max(0, Math.floor((now - resinDate) / RESIN_RECH_MS))
  const current = Math.min(RESIN_MAX, resin + gained)
  return {
    resin: current,
    nextAt:
      current >= RESIN_MAX
        ? undefined
        : resinDate + (gained + 1) * RESIN_RECH_MS,
    fullAt,
  }
}

/** The current time, refreshed on every whole second */
export function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      setNow(Date.now())
      timer = setTimeout(tick, 1000 - (Date.now() % 1000))
    }
    timer = setTimeout(tick, 1000 - (Date.now() % 1000))
    return () => clearTimeout(timer)
  }, [])
  return now
}

export function useResin() {
  const database = useDatabase()
  const stored = useDataEntryBase(database.displayTool)
  const now = useNow()
  const state = resinAt(stored.resin, stored.resinDate, now)
  const setResin = useCallback(
    (value: number) => {
      const { resin, resinDate } = database.displayTool.get()
      const now = Date.now()
      const current = resinAt(resin, resinDate, now)
      // Spending resin should not throw away progress to the next point.
      const progress =
        current.nextAt === undefined
          ? 0
          : RESIN_RECH_MS - (current.nextAt - now)
      database.displayTool.set({
        resin: Math.max(0, value),
        resinDate: value >= RESIN_MAX ? now : now - progress,
      })
    },
    [database]
  )
  return { ...state, now, setResin }
}
