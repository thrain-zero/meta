/** What the tour can see of the page and the inventory */
export interface Facts {
  path: string
  hasArtifacts: boolean
  /** Characters and weapons */
  hasRoster: boolean
  hasTeams: boolean
  /** Something to choose or fill in lies over the page or the team window */
  modal: boolean
  /** Whether a place with this `data-tour` is on the page */
  has: (place: string) => boolean
}

export const stages = [
  'artifacts',
  'roster',
  'team',
  'optimize',
  'equip',
] as const
export type Stage = (typeof stages)[number]

export interface Step {
  /** Its texts, and what `seen` remembers */
  id: string
  /** Where the light falls. Without one, the page stays as it is. */
  target?: string
  stage?: Stage
  /**
   * `next`: the player reads it and goes on. `skip`: the player can also do
   * without what it asks for. `finish`: the same, and the tour is over. Else the step ends when the player did it.
   */
  button?: 'next' | 'skip' | 'finish'
}

/**
 * What to show now. This follows from the page and the inventory, not from
 * counting clicks. So the tour is always right, also after a reload, after a
 * detour, or when the player had done something before.
 */
export function stepFor(facts: Facts, seen: string[]): Step | undefined {
  const { path, hasArtifacts, hasRoster, hasTeams, modal, has } = facts
  /** Explains a place, once, if it is there */
  const explain = (
    id: string,
    target: string,
    stage: Stage,
    button: Step['button'] = 'next'
  ): Step | undefined =>
    !seen.includes(id) && has(target)
      ? { id, target, stage, button }
      : undefined

  if (path === '/') return { id: 'start', target: 'start' }

  if (path === '/scanner') {
    const stage: Stage = 'artifacts'
    if (modal)
      return has('import')
        ? { id: 'import', target: 'import', stage }
        : { id: 'file', stage }
    if (hasArtifacts && !has('scan-scan') && !has('scan-line'))
      return { id: 'back', target: 'nav-lite', stage }
    return (
      explain('scan-how', 'scan-how', stage) ??
      explain('scan-names', 'scan-names', stage) ??
      (has('scan-video')
        ? { id: 'scan-video', target: 'scan-video', stage }
        : ['scan-line', 'scan-scan', 'scan-done']
            .filter(has)
            .map((id) => ({ id, stage }))[0])
    )
  }
  if (path !== '/lite') return { id: 'lost', target: 'nav-lite' }

  const inWindow = has('quick')
  if (!hasArtifacts) {
    const stage: Stage = 'artifacts'
    if (modal)
      return has('import')
        ? { id: 'import', target: 'import', stage }
        : { id: 'file', stage }
    return (
      (inWindow ? undefined : explain('lite', 'nav-lite', stage)) ?? {
        id: 'artifacts',
        target: inWindow ? 'bring' : 'artifacts',
        stage,
      }
    )
  }
  if (!inWindow) {
    if (seen.includes('result') && hasTeams) {
      const stage: Stage = 'equip'
      // The player tries the last thing right away
      if (has('shot')) return { id: 'shot', stage, button: 'finish' }
      return (
        explain('saved', 'teams', stage) ??
        // Pressing the lock turns the first of these into the second
        (seen.includes('lock')
          ? undefined
          : (explain('locked', 'locked', stage) ??
            (seen.includes('locked')
              ? undefined
              : explain('lock', 'lock', stage, 'skip')))) ?? {
          id: 'add-artifact',
          target: 'add-artifact',
          stage,
          button: 'finish',
        }
      )
    }
    const intro = explain('lite', 'nav-lite', 'artifacts')
    if (intro) return intro
  }
  if (!hasRoster)
    return modal
      ? { id: 'choose', stage: 'roster' }
      : {
          id: 'roster',
          target: inWindow ? 'bring' : 'roster',
          stage: 'roster',
        }
  if (!inWindow)
    return seen.includes('opened') && hasTeams
      ? { id: 'reopen', target: 'teams', stage: 'team' }
      : { id: 'new', target: 'new', stage: 'team' }

  // In the team window
  const stage: Stage = 'team'
  if (has('running')) return { id: 'running', stage: 'optimize' }
  const team = ((): Step | undefined => {
    if (!has('member'))
      return { id: 'character', target: 'empty-member', stage }
    return (
      explain('more', 'empty-member', stage, 'skip') ??
      explain('weapon', 'no-weapon', stage, 'skip') ??
      explain('numbers', 'character', stage) ??
      explain('sets', 'sets', stage)
    )
  })()
  if (modal) {
    if (has('confirm') && !has('result'))
      return { id: 'confirm', target: 'confirm', stage }
    // What the last step asked for
    const what = has('result') ? undefined : team?.id
    if (what === 'character' || what === 'more') return { id: 'pick', stage }
    return {
      id: what === 'weapon' ? 'pick-weapon' : 'choose',
      stage: has('result') ? 'equip' : stage,
    }
  }
  const result =
    explain('problem', 'problem', 'optimize') ??
    explain('result', 'result', 'equip') ??
    explain('builds', 'builds', 'equip') ??
    explain('equip', 'equip', 'equip', 'skip') ??
    explain('play', 'play', 'equip')
  if (result) return result
  if (has('result')) return { id: 'close', target: 'close', stage: 'equip' }
  return team ?? { id: 'optimize', target: 'optimize', stage: 'optimize' }
}
