import {
  allArtifactSetKeys,
  allWeaponKeys,
  selectableCharacterKeys,
} from '@genshin-optimizer/gi/consts'
import type { DocumentSection } from '@genshin-optimizer/gi/sheets'
import {
  getArtSheet,
  getCharSheet,
  getWeaponSheet,
  reactionConditionals,
  resonanceSheets,
} from '@genshin-optimizer/gi/sheets'
import type { UIData } from '@genshin-optimizer/gi/uidata'
import { everyRule, readRule, watchedFor } from './rules'

/** Every condition of META with its states */
function everyCondition() {
  const found = new Map<string, Set<string>>()
  const add = (sections: DocumentSection[] = []) => {
    for (const section of sections) {
      if (!('states' in section)) continue
      const states =
        typeof section.states === 'function'
          ? section.states({ get: () => ({ value: 6 }) } as unknown as UIData)
          : section.states
      for (const [state, { path }] of Object.entries(states) as [
        string,
        { path?: readonly string[] },
      ][]) {
        const key = ('path' in section ? section.path : path)!.join('.')
        found.set(key, (found.get(key) ?? new Set()).add(state))
      }
    }
  }
  for (const key of selectableCharacterKeys)
    for (const talent of Object.values(getCharSheet(key, 'F').talent))
      add(talent?.sections)
  for (const key of allWeaponKeys) add(getWeaponSheet(key).document)
  for (const key of allArtifactSetKeys)
    for (const count of [2, 4] as const)
      add(getArtSheet(key)?.setEffectDocument(count))
  for (const { sections } of resonanceSheets) add(sections)
  add(reactionConditionals)
  return found
}

describe('the rules of Auto', () => {
  const conditions = everyCondition()

  it('has one for every condition', () => {
    const missing = [...conditions.keys()].filter((key) => {
      const [owner, name] = key.split('.')
      return !everyRule[owner]?.[name]
    })
    expect(missing).toEqual([])
  })

  it('has none for something that is gone', () => {
    const extra = Object.entries(everyRule).flatMap(([owner, rules]) =>
      Object.keys(rules)
        .map((name) => `${owner}.${name}`)
        .filter((key) => !conditions.has(key))
    )
    expect(extra).toEqual([])
  })

  it('can read them all, and only picks states that exist', () => {
    // Every shard gives two more shots to choose from
    for (const shots of ['7', '9', '11'])
      conditions.get('Navia.shotsHit')?.add(shots)
    const wrong = Object.entries(everyRule).flatMap(([owner, rules]) =>
      Object.entries(rules).flatMap(([name, rule]) => {
        watchedFor(rule)
        return readRule(rule)
          .flatMap(({ state }) => state ?? [])
          .filter((state) => !conditions.get(`${owner}.${name}`)?.has(state))
          .map((state) => `${owner}.${name}=${state}`)
      })
    )
    expect(wrong).toEqual([])
  })
})
