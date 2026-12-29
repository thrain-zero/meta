import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type {
  ArtCharDatabase,
  CustomTarget,
  LoadoutDatum,
} from '@genshin-optimizer/gi/db'
import { getTeamDataCalc } from '@genshin-optimizer/gi/ui'
import type { AutoResult } from '../auto/auto'
import { applyVerdicts, judgeCombo } from '../auto/auto'
import { comboMembers, typedCombosOf } from '../combos/hooks'
import type { FindCharacter } from '../combos/notation'
import { readCombo } from '../combos/notation'
import { countReactions, reactionRequest } from '../combos/reactions'
import type { TeamCombo } from '../combos/teamCombos'
import {
  forgetTrial,
  getConstraints,
  trialDatabase,
} from '../combos/trialDatabase'
import type { TypedCombo } from '../combos/typedCombos'
import {
  defaultSeconds,
  hitTargets,
  memberGoals,
  understandCombo,
} from '../combos/typedCombos'
import type {
  TeamProblem,
  TeamProgress,
  TeamResult,
} from '../teamOptimize/optimizeTeam'
import { optimizeTeam } from '../teamOptimize/optimizeTeam'
import { otherGoals } from '../teamOptimize/otherGoals'
import type { PickedCombo } from './pickCombo'

/** What the quick team window does with the player's data */

/** A combo to choose from: the player's own, or one that META found */
export interface ComboChoice extends PickedCombo {
  /** The combo box it is in, when the player typed it */
  own?: string
}

const membersOf = (database: ArtCharDatabase, teamId: string) =>
  database.teams.get(teamId)?.loadoutData ?? []
const keyOf = (database: ArtCharDatabase, datum: LoadoutDatum | undefined) =>
  database.teamChars.get(datum?.teamCharId)?.key

/** A loadout that no other team uses, so that those stay as they are */
function loadoutFor(
  database: ArtCharDatabase,
  teamId: string,
  key: CharacterKey
): LoadoutDatum {
  const taken = new Set(
    database.teams.keys
      .filter((id) => id !== teamId)
      .flatMap((id) =>
        membersOf(database, id).map((datum) => datum?.teamCharId)
      )
  )
  let teamCharId = database.teamChars.keys.find(
    (id) => database.teamChars.get(id)?.key === key && !taken.has(id)
  )
  if (!teamCharId) {
    teamCharId = database.teamChars.new(key)
    // A deleted loadout may have had the same id
    forgetTrial(database, teamCharId)
  }
  return { teamCharId } as LoadoutDatum
}

/** Puts a character in a place. A member from another place swaps with it. */
export function setMember(
  database: ArtCharDatabase,
  teamId: string,
  place: number,
  key: CharacterKey | undefined
) {
  if (key) database.chars.getOrInit(key)
  const now = membersOf(database, teamId)
  const from = key
    ? now.findIndex((datum) => keyOf(database, datum) === key)
    : -1
  const datum = !key
    ? undefined
    : from >= 0
      ? now[from]
      : loadoutFor(database, teamId, key)
  const replaced = now[place]
  database.teams.set(teamId, (team) => {
    if (from >= 0) team.loadoutData[from] = replaced
    team.loadoutData[place] = datum
  })
}

/** Buffs for the character on the field go to the first one */
export function putFirst(
  database: ArtCharDatabase,
  teamId: string,
  key: CharacterKey
) {
  if (keyOf(database, membersOf(database, teamId)[0]) !== key)
    setMember(database, teamId, 0, key)
}

/**
 * Writes META's combo in a combo box, for the player to see and change later.
 * It takes the place of an older one from META, never of the player's own.
 */
export function placePicked(
  combos: TypedCombo[],
  { text, seconds = defaultSeconds }: PickedCombo,
  popular: TeamCombo[]
): TypedCombo[] {
  const same = combos.find((combo) => combo.text.trim() === text)
  if (same) return combos
  const isFree = ({ text, edits, picked }: TypedCombo) =>
    !text.trim() ||
    (!edits &&
      (text === picked || popular.some(({ combo }) => combo === text.trim())))
  const free = combos.find(isFree)
  if (free)
    return combos.map((combo) =>
      combo === free ? { id: combo.id, text, seconds, picked: text } : combo
    )
  const id = `${Math.max(0, ...combos.map(({ id }) => Number(id))) + 1}`
  return [{ id, text, seconds, picked: text }, ...combos]
}

/** Whether META or the player wrote what is in this box */
export const isOwn = ({ text, edits, picked }: TypedCombo) =>
  !!text.trim() && (!!edits || text !== picked)

export interface QuickResult {
  /** The one that was played in the end */
  choice: ComboChoice
  /** undefined: the simulator couldn't play the combo */
  auto?: AutoResult & { changed: number }
  result: TeamResult | TeamProblem
}
export type QuickStep = { step: 'combo' } | TeamProgress

/** Combo, effects and artifacts in one go. Equips nothing. */
export async function autoOptimize({
  database,
  teamId,
  choice,
  plain,
  popular,
  find,
  workers,
  onStep,
  signal,
}: {
  database: ArtCharDatabase
  teamId: string
  choice: ComboChoice
  /** Another combo, for when the simulator can't play a simple one */
  plain?: () => ComboChoice
  popular: TeamCombo[]
  find: FindCharacter
  workers: number
  onStep: (step: QuickStep) => void
  signal: AbortSignal
}): Promise<QuickResult | undefined> {
  onStep({ step: 'combo' })
  const store = typedCombosOf(database)
  const readTeam = () =>
    comboMembers(
      database,
      membersOf(database, teamId),
      getTeamDataCalc(database, teamId, database.gender, '')
    )
  const judge = (text: string, seconds = defaultSeconds) =>
    judgeCombo(
      database,
      teamId,
      readCombo(text, find),
      readTeam().map(({ key, constellation }) => ({ key, constellation })),
      seconds
    ).catch((error) => {
      console.error(error)
      return undefined
    })

  putFirst(database, teamId, choice.main)
  let played = choice
  let judged = await judge(choice.text, choice.seconds)
  if (!judged && plain) {
    const simpler = plain()
    judged = await judge(simpler.text, simpler.seconds)
    if (judged) played = simpler
  }
  if (signal.aborted) return undefined
  const auto = judged && {
    ...judged,
    changed: applyVerdicts(database, teamId, judged.judged).changed,
  }
  if (!played.own)
    store.set(teamId, placePicked(store.get(teamId), played, popular))
  const boxes = () => store.get(teamId)
  const boxOf = () =>
    boxes().find(({ id, text }) =>
      played.own ? id === played.own : text.trim() === played.text
    )

  // The reactions depend on the effects, so they come after them
  const team = readTeam()
  const box = boxOf()
  if (!box) return undefined
  store.setSimulated(teamId, box.id, { uptimes: judged?.uptimes })
  const request = reactionRequest(readCombo(box.text, find), team, box.seconds)
  if (request && request.id !== box.reactions?.id)
    store.setSimulated(teamId, box.id, {
      reactions: await countReactions(request),
    })
  if (signal.aborted) return undefined

  const { members, uptimes } = understandCombo(boxOf()!, team, find)
  const hits = Object.fromEntries(
    members.map(({ key, hits }) => [key, hitTargets(hits)])
  ) as Partial<Record<CharacterKey, CustomTarget[]>>
  const databases: Partial<Record<CharacterKey, ArtCharDatabase>> = {}
  const result = await optimizeTeam({
    database,
    teamId,
    combo: hits,
    uptimes,
    databaseOf: (key, teamCharId) => {
      databases[key] ??= trialDatabase(
        database,
        teamCharId,
        memberGoals(boxes(), key, team, find, String)
      )
      return databases[key]
    },
    maxOf: (teamCharId) => getConstraints(database, teamCharId).max,
    workers,
    onProgress: onStep,
    signal,
  })
  return { choice: played, auto, result }
}

/** What matters for a result. When it changes, the result is out of date. */
export function setupOf(database: ArtCharDatabase, teamId: string): string {
  const goals = otherGoals(database, teamId)
  return JSON.stringify(
    membersOf(database, teamId)
      .flatMap((datum) => {
        const teamChar = database.teamChars.get(datum?.teamCharId)
        if (!datum || !teamChar) return []
        const { level, ascension, constellation, talent } =
          database.chars.get(teamChar.key) ?? {}
        const weapon = database.teams.getLoadoutWeapon(datum)
        const { statFilters } = getConstraints(database, datum.teamCharId)
        return [
          [
            teamChar.key,
            [level, ascension, constellation, talent],
            [weapon.key, weapon.level, weapon.ascension, weapon.refinement],
            database.optConfigs.get(teamChar.optConfigId)?.artSetExclusion,
            [goals.find(({ key }) => key === teamChar.key), statFilters],
          ],
        ]
      })
      // Changing places is part of the search
      .sort(([a], [b]) => (`${a}` < `${b}` ? -1 : 1))
  )
}
