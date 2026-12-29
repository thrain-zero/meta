import { ExpandMoreIcon } from '@genshin-optimizer/common/svgicons'
import { tokens } from '@genshin-optimizer/common/ui'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { allArtifactSetKeys } from '@genshin-optimizer/gi/consts'
import type { TeamCharacterContextObj } from '@genshin-optimizer/gi/db-ui'
import {
  TeamCharacterContext,
  useDatabase,
  useTeam,
} from '@genshin-optimizer/gi/db-ui'
import type { TeamData } from '@genshin-optimizer/gi/ui'
import {
  CharacterAvatar,
  ConditionalSelector,
  DataContext,
} from '@genshin-optimizer/gi/ui'
import type { UIData } from '@genshin-optimizer/gi/uidata'
import { input } from '@genshin-optimizer/gi/wr'
import type { Theme } from '@mui/material'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  Typography,
  useMediaQuery,
} from '@mui/material'
import type { ReactElement, ReactNode } from 'react'
import { useMemo, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import type { TypedTurn } from '../combos/notation'
import type { SimMember } from '../combos/simConfig'
import { useCharacterName } from '../combos/useCharacterName'
import type { AutoResult, Before, Judged, Warning } from './auto'
import { applyVerdicts, judgeCombo, restore } from './auto'
import { boxOf } from './caseData'
import { quests, useUnfinishedQuests } from './quests'
import type { Uptimes } from './uptimes'

type State =
  | { is: 'new' | 'working' | 'failed' }
  | {
      is: 'done'
      result: AutoResult
      before: Before & { uptimes?: Uptimes }
      changed: number
      /** What it judged, to notice changes */
      judgedFor: string
    }

/** Weapon and sets, whose effects Auto judges as well */
const gearOf = (data: UIData | undefined) =>
  data && [
    data.get(input.weapon.key).value,
    allArtifactSetKeys.flatMap((set) => {
      const count = data.get(input.artSet[set]).value
      return count >= 2 ? [set, count >= 4] : []
    }),
  ]

/** The name of a weapon says more than the name of its effect */
function useTitle() {
  const { t } = useTranslation('weaponNames_gen')
  return ({ from, path, title }: Judged): ReactNode =>
    from === 'weapon' ? t(`weaponNames_gen:${path[0]}`) : title
}

/** Ticks the effects that are active in a combo, and says why */
export function AutoConditions({
  teamId,
  teamData,
  turns,
  team,
  seconds,
  uptimes,
  outdated,
  onUptimes,
}: {
  teamId: string
  teamData?: TeamData
  turns: TypedTurn[]
  team: SimMember[]
  seconds: number
  /** Kept with the combo, from the last time */
  uptimes?: Uptimes
  /** They are for another combo or team */
  outdated: boolean
  onUptimes: (uptimes?: Uptimes) => void
}) {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const [state, setState] = useState<State>({ is: 'new' })
  const now = useMemo(
    () =>
      JSON.stringify([
        turns.map(({ character, moves }) => [character, moves]),
        team.map(({ key, constellation }) => [key, constellation]),
        seconds,
        team.map(({ key }) => gearOf(teamData?.[key]?.target)),
      ]),
    [turns, team, seconds, teamData]
  )

  const run = async () => {
    setState({ is: 'working' })
    const result = await judgeCombo(
      database,
      teamId,
      turns,
      team.map(({ key, constellation }) => ({ key, constellation })),
      seconds
    ).catch((error) => {
      console.error(error)
      return undefined
    })
    if (!result) return setState({ is: 'failed' })
    const { before, changed } = applyVerdicts(database, teamId, result.judged)
    onUptimes(result.uptimes)
    setState({
      is: 'done',
      result,
      before: { ...before, uptimes },
      changed,
      judgedFor: now,
    })
  }

  return (
    <Box
      component="section"
      aria-label={t('experimental.auto.title')}
      sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}
    >
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: 2,
          rowGap: 1,
        }}
      >
        <Button
          color="accent"
          onClick={run}
          disabled={state.is === 'working'}
          startIcon={
            state.is === 'working' && (
              <CircularProgress size={18} color="inherit" />
            )
          }
        >
          {t('experimental.auto.button')}
        </Button>
        <Typography
          variant="body2"
          sx={{ color: 'text.secondary', flex: '1 1 260px', maxWidth: '80ch' }}
        >
          {t('experimental.auto.desc')}
        </Typography>
      </Box>
      {state.is !== 'done' && outdated && (
        <Alert severity="info">{t('experimental.auto.stale')}</Alert>
      )}
      {state.is === 'failed' && (
        <Alert severity="warning">{t('experimental.auto.failed')}</Alert>
      )}
      {state.is === 'done' && (
        <>
          <Box
            role="status"
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: 2,
              rowGap: 0.5,
            }}
          >
            <Typography sx={{ fontWeight: 600 }}>
              {t('experimental.auto.changed', { count: state.changed })}
            </Typography>
            <Button
              size="small"
              onClick={() => {
                restore(database, teamId, state.before)
                onUptimes(state.before.uptimes)
                setState({ is: 'new' })
              }}
            >
              {t('experimental.auto.undo')}
            </Button>
          </Box>
          {state.judgedFor !== now && (
            <Alert severity="info">{t('experimental.auto.stale')}</Alert>
          )}
          {state.result.withoutPlunges && (
            <Alert severity="info">
              {t('experimental.auto.withoutPlunges')}
            </Alert>
          )}
          <Warnings result={state.result} />
          <Quests judged={state.result.judged} onChange={run} />
          <Verdicts teamId={teamId} teamData={teamData} result={state.result} />
        </>
      )}
    </Box>
  )
}

/** For a gap in a sentence. `Trans` would drop children. */
const Show = ({ what }: { what: ReactNode }) => <>{what}</>

export function Warnings({ result }: { result: AutoResult }) {
  const { t } = useTranslation('shell')
  const nameOf = useCharacterName()
  const titleOf = useTitle()
  const { warnings, main } = result
  const owner = ({ owner }: Judged) => (owner ? nameOf(owner) : '')
  const parts = (
    warning: Warning
  ): {
    values: Record<string, string | number>
    name: ReactElement
    condition: ReactElement
  } => {
    const [first, ...more] = Array.isArray(warning.judged)
      ? warning.judged
      : [warning.judged]
    const { verdict } = first
    return {
      name: <Show what={titleOf(first)} />,
      condition: <Show what={first.name} />,
      values: {
        owner: owner(first),
        others: more.map(owner).join(', '),
        main: nameOf(main),
        to: warning.kind === 'receiver' && warning.to ? nameOf(warning.to) : '',
        element:
          warning.kind === 'swirl'
            ? t(`experimental.auto.elements.${warning.element}`)
            : '',
        percent: 'share' in verdict ? percent(verdict.share) : 0,
      },
    }
  }
  if (!warnings.length) return null
  return (
    <Box
      component="ul"
      aria-label={t('experimental.auto.warnings')}
      sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gap: 1 }}
    >
      {warnings.map((warning, i) => {
        const { name, condition, values } = parts(warning)
        return (
          <Alert key={i} component="li" severity="warning">
            <Trans
              t={t}
              i18nKey={`experimental.auto.warning.${warning.kind}`}
              values={values}
              components={{ name, condition, strong: <strong /> }}
            />
          </Alert>
        )
      })}
    </Box>
  )
}

/** Who is stronger because of finished quests, and a way to say otherwise */
export function Quests({
  judged,
  onChange,
}: {
  judged: Judged[]
  onChange: () => void
}) {
  const { t } = useTranslation('shell')
  const nameOf = useCharacterName()
  const titleOf = useTitle()
  const unfinished = useUnfinishedQuests()
  // The Traveler has one box for each quest
  const rewards = judged.filter(
    ({ verdict, path }, i) =>
      verdict.why === 'quest' &&
      judged.findIndex((other) => other.path[0] === path[0]) === i
  )
  if (!rewards.length) return null
  return (
    <Box role="group" aria-label={t('experimental.auto.quests.title')}>
      <Typography sx={{ maxWidth: '80ch' }}>
        {t('experimental.auto.quests.desc')}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2 }}>
        {rewards.map((one) => (
          <FormControlLabel
            key={one.id}
            control={
              <Checkbox
                checked={!unfinished.includes(one.path[0])}
                onChange={(_, finished) => {
                  quests.set(one.path[0], finished)
                  onChange()
                }}
              />
            }
            label={
              one.from === 'weapon'
                ? titleOf(one)
                : one.owner && nameOf(one.owner)
            }
          />
        ))}
      </Box>
    </Box>
  )
}

const percent = (share: number) => Math.round(share * 100)

function Verdicts({
  teamId,
  teamData,
  result: { judged, uptimes },
}: {
  teamId: string
  teamData?: TeamData
  result: AutoResult
}) {
  const { t } = useTranslation('shell')
  // One card below the other makes a very long list
  const phone = useMediaQuery<Theme>((theme) => theme.breakpoints.down('sm'))
  const here = judged.filter(
    (one) =>
      one.verdict.why !== 'quest' && (one.from !== 'set' || one.set?.worn)
  )
  const inPart = new Map(
    uptimes?.conditions.map(({ owner, path, box }) => [
      [owner ?? 'team', ...path].join('.'),
      box,
    ])
  )
  const isOn = ({ verdict }: Judged) => 'state' in verdict && !!verdict.state
  const groups = {
    ask: here.filter(({ verdict }) => verdict.why === 'ask'),
    part: here.filter(({ id }) => inPart.has(id)),
    on: here.filter((one) => !inPart.has(one.id) && isOn(one)),
    off: here.filter(
      (one) => !inPart.has(one.id) && one.verdict.why !== 'ask' && !isOn(one)
    ),
    // Optimize may still put these on somebody
    sets: judged.filter(({ from, set }) => from === 'set' && !set?.worn),
  }
  return (
    <Box>
      {Object.entries(groups).map(
        ([group, list]) =>
          !!list.length && (
            <Accordion
              key={group}
              disableGutters
              elevation={0}
              defaultExpanded={
                group === 'ask' ||
                ((group === 'on' || group === 'part') && !phone)
              }
              slotProps={{ transition: { unmountOnExit: true } }}
              sx={{
                bgcolor: tokens.tint,
                borderRadius: 1,
                mb: 1,
                '&::before': { display: 'none' },
              }}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography component="span" sx={{ fontWeight: 600 }}>
                  {t(`experimental.auto.groups.${group}`, {
                    count: list.length,
                    on: list.filter(isOn).length,
                  })}
                </Typography>
              </AccordionSummary>
              <AccordionDetails>
                {(group === 'ask' || group === 'part' || group === 'sets') && (
                  <Typography
                    variant="body2"
                    sx={{ color: 'text.secondary', mb: 1.5, maxWidth: '80ch' }}
                  >
                    {t(`experimental.auto.groupsDesc.${group}`)}
                  </Typography>
                )}
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns:
                      'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
                    gap: 1.5,
                    alignItems: 'start',
                  }}
                >
                  {list.map((one) => (
                    <VerdictCard
                      key={one.id}
                      one={one}
                      box={inPart.get(one.id)}
                      teamId={teamId}
                      teamData={teamData}
                    />
                  ))}
                </Box>
              </AccordionDetails>
            </Accordion>
          )
      )}
    </Box>
  )
}

/** One effect: whose, what Auto thinks of it, and the box to change it */
function VerdictCard({
  one,
  box,
  teamId,
  teamData,
}: {
  one: Judged
  /** How Auto left it, when it counts for just some of the hits */
  box?: string
  teamId: string
  teamData?: TeamData
}) {
  const { t } = useTranslation('shell')
  const nameOf = useCharacterName()
  const titleOf = useTitle()
  const database = useDatabase()
  const team = useTeam(teamId)
  const { owner, conditional, states, verdict, goesTo } = one
  const shownFor =
    owner ?? (Object.keys(teamData ?? {})[0] as CharacterKey | undefined)
  const data = shownFor && teamData?.[shownFor]?.target
  const dataContext = useMemo(
    () => data && teamData && { data, teamData, compareData: undefined },
    [data, teamData]
  )
  const teamContext = useMemo(() => {
    const teamCharId = team?.loadoutData.find(
      (datum) => database.teamChars.get(datum?.teamCharId)?.key === owner
    )?.teamCharId
    return {
      teamId,
      team,
      teamCharId: teamCharId ?? '',
      teamChar: database.teamChars.get(teamCharId) ?? {},
    } as TeamCharacterContextObj
  }, [database, owner, team, teamId])
  if (!dataContext) return null

  const reason = () => {
    const now = boxOf(database, teamId, one)
    if (box !== undefined && now !== box)
      return t(
        `experimental.auto.mine_${!now ? 'off' : states.length > 1 ? 'state' : 'on'}`
      )
    if (verdict.why === 'quest') return ''
    if (verdict.why === 'ask') return t(`experimental.auto.ask.${verdict.ask}`)
    if (goesTo && verdict.why !== 'active')
      return t('experimental.auto.why.elsewhere', { name: nameOf(goesTo) })
    const average =
      verdict.why === 'active' && states.length > 1 && !Number.isNaN(+states[0])
        ? ` ${t('experimental.auto.why.average')}`
        : ''
    return (
      t(
        `experimental.auto.why.${
          verdict.why === 'active' && percent(verdict.share) === 100
            ? 'always'
            : verdict.why
        }`,
        { percent: percent(verdict.share) || '<1' }
      ) + average
    )
  }
  return (
    <Box
      sx={{
        borderRadius: 1,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        overflow: 'hidden',
        minWidth: 0,
      }}
    >
      <Box
        sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1, pb: 0.75 }}
      >
        {owner && <CharacterAvatar characterKey={owner} size={36} />}
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h4"
            sx={{ fontWeight: 600, lineHeight: 1.25, overflowWrap: 'anywhere' }}
          >
            {titleOf(one)}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {owner ? nameOf(owner) : t('experimental.auto.wholeTeam')}
          </Typography>
        </Box>
      </Box>
      <TeamCharacterContext.Provider value={teamContext}>
        <DataContext.Provider value={dataContext}>
          <ConditionalSelector conditional={conditional} />
        </DataContext.Provider>
      </TeamCharacterContext.Provider>
      <Typography variant="body2" sx={{ px: 1, py: 0.75 }}>
        {reason()}
      </Typography>
    </Box>
  )
}
