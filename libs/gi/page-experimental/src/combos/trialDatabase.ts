import type { DataManagerCallback } from '@genshin-optimizer/common/database'
import type {
  ArtCharDatabase,
  GeneratedBuildList,
  OptConfig,
  TeamCharacter,
} from '@genshin-optimizer/gi/db'
import type { ReadyCombo } from './readyCombos'

/**
 * The player's database with ready-made combos added to one loadout, without
 * saving them to it. What depends on the combos (the goal, the limits, the
 * graph and the builds found) is kept apart, so that the Teams and Optimize
 * pages never see it. Everything else is the player's own data, both ways.
 */
export function trialDatabase(
  database: ArtCharDatabase,
  teamCharId: string,
  combos: ReadyCombo[],
  storage: TrialStorage = localStorage
): ArtCharDatabase {
  const base = database.teamChars.get(teamCharId)
  if (!base) return database
  const { optConfigId, key: characterKey } = base

  const storageKey = `experimental_${database.storage.getDBIndex()}`
  const readAll = (): Record<string, TrialState> => {
    try {
      return JSON.parse(storage.getItem(storageKey) ?? '{}') ?? {}
    } catch {
      return {}
    }
  }
  const stored = readAll()[teamCharId]
  let state: TrialState =
    stored?.characterKey === characterKey ? stored : { characterKey }
  let builds =
    state.builds && database.generatedBuildList.validate(state.builds)

  const listeners = new Set<() => void>()
  const setState = (change: Partial<TrialState>) => {
    state = { ...state, ...change }
    if ('builds' in change) builds = change.builds
    storage.setItem(
      storageKey,
      JSON.stringify({ ...readAll(), [teamCharId]: state })
    )
    for (const listener of [...listeners]) listener()
  }
  /** Hear about changes in the player's own data and in what is kept apart */
  const follow = (
    unfollow: () => void,
    key: string,
    callback: DataManagerCallback<string>
  ) => {
    const listener = () => callback(key, 'update', undefined)
    listeners.add(listener)
    return () => {
      unfollow()
      listeners.delete(listener)
    }
  }

  // Combos are addressed by their place in the list, after the player's own.
  // The player can change that list, so the id is what gets stored.
  const ownCount = () =>
    database.teamChars.get(teamCharId)?.customMultiTargets.length ?? 0
  const toStored = (path: string[] | undefined) => {
    const combo =
      path?.[0] === 'custom' ? combos[Number(path[1]) - ownCount()] : undefined
    return combo ? [readySection, combo.id] : path
  }
  const fromStored = (path: string[] | undefined) => {
    if (path?.[0] !== readySection) return path
    const index = combos.findIndex(({ id }) => id === path[1])
    return index < 0 ? undefined : ['custom', `${ownCount() + index}`]
  }

  const getTeamChar = memoLast((teamChar: TeamCharacter) => ({
    ...teamChar,
    customMultiTargets: [
      ...teamChar.customMultiTargets,
      ...combos.map(({ target }) => target),
    ],
  }))
  const getOptConfig = memoLast(
    (config: OptConfig, { settings }: TrialState, _count: number) => {
      const own = Object.fromEntries(
        Object.entries(settings ?? {}).map(([key, value]) => [
          key,
          pathKeys.has(key)
            ? fromStored((value ?? undefined) as string[] | undefined)
            : (value ?? undefined),
        ])
      )
      return { ...config, ...own, generatedBuildListId: buildListId }
    }
  )

  const { teamChars, optConfigs, generatedBuildList } = database
  const getConfig = (id: string | '' | undefined) => {
    const config = optConfigs.get(id)
    return id === optConfigId && config
      ? getOptConfig(config, state, ownCount())
      : config
  }
  const setBuilds = (list: GeneratedBuildList) => {
    setState({ builds: generatedBuildList.validate(list) })
    return true
  }

  return overlay(database, {
    teamChars: overlay(teamChars, {
      get: (id) => {
        const teamChar = teamChars.get(id)
        return id === teamCharId && teamChar ? getTeamChar(teamChar) : teamChar
      },
    }),
    optConfigs: overlay(optConfigs, {
      get: getConfig,
      follow: (id, callback) => {
        const unfollow = optConfigs.follow(id, callback)
        return id === optConfigId ? follow(unfollow, id, callback) : unfollow
      },
      set: (id, valueOrFunc, notify) => {
        const current = id === optConfigId && getConfig(id)
        if (!current) return optConfigs.set(id, valueOrFunc, notify)

        let change = valueOrFunc as Partial<OptConfig>
        if (typeof valueOrFunc === 'function') {
          const draft = structuredClone(current)
          const result = valueOrFunc(draft)
          if (result === false) return false
          change = result ?? draft
        }
        const own: Record<string, unknown> = {}
        const shared: Record<string, unknown> = {}
        for (const [key, value] of Object.entries(change)) {
          if (key === 'generatedBuildListId') continue
          if (!trialKeys.has(key)) shared[key] = value
          else if (
            JSON.stringify(value) !==
            JSON.stringify(current[key as keyof OptConfig])
          )
            own[key] =
              (pathKeys.has(key) ? toStored(value as string[]) : value) ?? null
        }
        if (Object.keys(own).length)
          setState({ settings: { ...state.settings, ...own } })
        return Object.keys(shared).length
          ? optConfigs.set(id, shared, notify)
          : true
      },
      newOrSetGeneratedBuildList: (id, list) =>
        id === optConfigId
          ? setBuilds(list)
          : optConfigs.newOrSetGeneratedBuildList(id, list),
    }),
    generatedBuildList: overlay(generatedBuildList, {
      get: (id) => (id === buildListId ? builds : generatedBuildList.get(id)),
      follow: (id, callback) =>
        id === buildListId
          ? follow(() => {}, id, callback)
          : generatedBuildList.follow(id, callback),
    }),
  })
}

const readySection = 'ready'
const buildListId = 'experimentalBuilds'
const pathKeys = new Set(['optimizationTarget', 'statTarget', 'plotBase'])
/** The settings that are this page's own once they are changed here */
const trialKeys = new Set([...pathKeys, 'statFilters'])

type TrialStorage = Pick<Storage, 'getItem' | 'setItem'>
type TrialState = {
  characterKey: string
  /** null: turned off here, while the player's own settings may have it */
  settings?: Record<string, unknown>
  builds?: GeneratedBuildList
}

/** `base` with some members replaced. The rest works on `base` itself. */
function overlay<T extends object>(base: T, replace: Partial<T>): T {
  const own = new Map<string | symbol, unknown>(Object.entries(replace))
  return new Proxy(base, {
    get(target, key) {
      if (own.has(key)) return own.get(key)
      const value = Reflect.get(target, key, target)
      return typeof value === 'function' ? value.bind(target) : value
    },
    set: (target, key, value) => Reflect.set(target, key, value, target),
  })
}

/** Keeps the last result, because React compares what it reads by reference */
function memoLast<Args extends unknown[], R>(fn: (...args: Args) => R) {
  let last: { args: Args; result: R } | undefined
  return (...args: Args): R => {
    if (!last || last.args.some((arg, i) => arg !== args[i]))
      last = { args, result: fn(...args) }
    return last.result
  }
}
