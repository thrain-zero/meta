import { useDataManagerValues } from '@genshin-optimizer/common/database-ui'
import {
  CloseIcon,
  LockIcon,
  TrendingUpIcon,
} from '@genshin-optimizer/common/svgicons'
import { tokens } from '@genshin-optimizer/common/ui'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import {
  useDatabase,
  useLockedTeams,
  useTeam,
} from '@genshin-optimizer/gi/db-ui'
import { getCharEle } from '@genshin-optimizer/gi/stats'
import {
  CharacterAvatar,
  CharacterSingleSelectionModal,
  useNumWorkers,
  useTeamDataNoContext,
} from '@genshin-optimizer/gi/ui'
import type { Theme } from '@mui/material'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Quests, Warnings } from '../auto/AutoConditions'
import {
  useCharacterFinder,
  useComboMembers,
  useTypedCombos,
} from '../combos/hooks'
import type { TypedMove } from '../combos/notation'
import { readCombo } from '../combos/notation'
import type { TeamCombo } from '../combos/teamCombos'
import { loadTeamCombos, popularCombos } from '../combos/teamCombos'
import { useCharacterName } from '../combos/useCharacterName'
import { GoalNotice } from '../teamOptimize/GoalNotice'
import type { Outcome } from '../teamOptimize/TeamOptimize'
import { Progress, Result } from '../teamOptimize/TeamOptimize'
import { isWorn } from '../teamOptimize/takenFrom'
import { BringInventory } from './BringInventory'
import { EmptyMember, gridSx, MemberTiles } from './MemberTiles'
import { mainOf, pickCombos, simpleCombo } from './pickCombo'
import type { ComboChoice, QuickResult, QuickStep } from './quickTeam'
import { autoOptimize, isOwn, setMember, setupOf } from './quickTeam'
import { groupMoves } from './words'

type Done = Omit<QuickResult, 'result'> & {
  outcome: Outcome
  /** What it is for, to notice changes */
  setup: string
}
/** Results stay while the window is closed */
const results: Record<string, Done | undefined> = {}

/**
 * A team in one small window: four members with their weapon and sets, and one
 * button that does the rest. The whole page stays for everything else.
 */
export function QuickTeam({
  teamId: givenId,
  onClose,
}: {
  /** Without one, it makes a team as soon as there is somebody in it */
  teamId?: string
  onClose: () => void
}) {
  const { t } = useTranslation(['shell', 'charNames_gen'])
  const database = useDatabase()
  const navigate = useNavigate()
  const phone = useMediaQuery<Theme>((theme) => theme.breakpoints.down('md'))
  const [teamId, setTeamId] = useState(givenId)
  const team = useTeam(teamId ?? '')
  const loadoutData = team?.loadoutData ?? [
    undefined,
    undefined,
    undefined,
    undefined,
  ]
  const members = loadoutData.filter((datum) => datum).length

  const change = (place: number, key: CharacterKey | undefined) => {
    const id = teamId ?? database.teams.new()
    setMember(database, id, place, key)
    setTeamId(id)
  }
  const close = () => {
    // Nobody wants a list of empty teams
    if (!givenId && teamId && !members) database.teams.remove(teamId)
    onClose()
  }
  const [choosing, setChoosing] = useState<number>()
  const [running, setRunning] = useState(false)

  return (
    <Dialog
      open
      data-tour="quick"
      onClose={(_, reason) =>
        !(running && reason === 'backdropClick') && close()
      }
      fullScreen={phone}
      fullWidth
      maxWidth="lg"
      aria-labelledby="quick-team"
    >
      <DialogTitle
        component="div"
        sx={{ display: 'flex', alignItems: 'center', gap: 1, pb: 1 }}
      >
        <Typography
          id="quick-team"
          variant="h5"
          component="h2"
          sx={{ flexGrow: 1, minWidth: 0 }}
          noWrap
        >
          {team && members ? team.name : t('experimental.quick.new')}
        </Typography>
        <IconButton
          data-tour="close"
          onClick={close}
          aria-label={t('common.close')}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <Suspense fallback={false}>
        <CharacterSingleSelectionModal
          show={choosing !== undefined}
          onHide={() => setChoosing(undefined)}
          onSelect={(key) => choosing !== undefined && change(choosing, key)}
          selectedIndex={choosing}
          loadoutData={loadoutData}
        />
      </Suspense>
      <Content
        key={teamId}
        teamId={teamId}
        onRunning={setRunning}
        onChoose={setChoosing}
        onRemove={(place) => change(place, undefined)}
        onFullPage={
          teamId && members
            ? () => {
                onClose()
                navigate(`/experimental/${teamId}`)
              }
            : undefined
        }
      />
    </Dialog>
  )
}

function Content({
  teamId = '',
  onRunning,
  onChoose,
  onRemove,
  onFullPage,
}: {
  teamId?: string
  onRunning: (running: boolean) => void
  onChoose: (place: number) => void
  onRemove: (place: number) => void
  onFullPage?: () => void
}) {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const nameOf = useCharacterName()
  const [workers] = useNumWorkers()
  const team = useTeam(teamId)
  const loadoutData = team?.loadoutData ?? [
    undefined,
    undefined,
    undefined,
    undefined,
  ]
  const teamData = useTeamDataNoContext(teamId, '')
  const members = useComboMembers(teamId, teamData)
  const keys = members.map(({ key }) => key)
  const find = useCharacterFinder(keys)
  const findAnyone = useCharacterFinder([])
  const { combos } = useTypedCombos(teamId)
  const hasArtifacts = !!useDataManagerValues(database.arts).length

  // Else the player wonders why their best artifacts are not in the result
  const lockedTeams = useLockedTeams(undefined, teamId).filter(
    (locked) =>
      locked.itemIds.length &&
      loadoutData.some((datum) => {
        const config =
          datum &&
          database.optConfigs.get(
            database.teamChars.get(datum.teamCharId)?.optConfigId
          )
        return (
          config &&
          !config.ignoreTeamLocks &&
          !config.ignoredTeamLocks.includes(locked.teamId)
        )
      })
  )

  const [all, setAll] = useState<TeamCombo[]>()
  useEffect(() => {
    loadTeamCombos().then(setAll, (error) => {
      console.error(error)
      // Then every combo is a simple one
      setAll([])
    })
  }, [])

  // `members` changes when nobody new is in the team, so only look at who it is
  const who = JSON.stringify(
    members.map(({ key, constellation }) => ({ key, constellation }))
  )
  // biome-ignore lint/correctness/useExhaustiveDependencies: `nameOf` is new every time, and changes with `findAnyone`
  const picked = useMemo(
    (): ComboChoice[] =>
      all ? pickCombos(all, JSON.parse(who), findAnyone, nameOf) : [],
    [all, who, findAnyone]
  )
  const own = combos.flatMap((combo): ComboChoice[] => {
    const turns = isOwn(combo) ? readCombo(combo.text, find) : []
    const main = mainOf(turns)
    // It may be from before a change of the team
    const fits = turns.every(
      ({ character }) => character && keys.includes(character)
    )
    return main && fits
      ? [
          {
            text: combo.text.trim(),
            seconds: combo.seconds,
            main,
            own: combo.id,
          },
        ]
      : []
  })
  const choices = [
    ...own,
    ...picked.filter(({ text }) => !own.some((mine) => mine.text === text)),
  ]
  const [chosen, setChosen] = useState<string>()
  const last = combos.find((combo) => !isOwn(combo) && combo.text)?.text
  const choice =
    choices.find(({ text }) => text === chosen) ??
    own[0] ??
    choices.find(({ text }) => text === last) ??
    choices[0]

  const [step, setStep] = useState<QuickStep>()
  const running = useRef<AbortController | undefined>(undefined)
  useEffect(() => () => running.current?.abort(), [])
  const resultId = `${database.storage.getDBIndex()}.${teamId}`
  const [done, setDone] = useState(() => {
    const last = results[resultId]
    const found = last?.outcome.result
    // Nothing is left to do once everyone wears it
    return found && typeof found !== 'string' && isWorn(database, teamId, found)
      ? undefined
      : last
  })
  const setup = `${choice?.text}${setupOf(database, teamId)}`
  const shown = done?.setup === setup ? done : undefined

  const outcomeRef = useRef<HTMLDivElement>(null)
  // What is new is below the members, so go there
  const [news, setNews] = useState(0)
  useEffect(() => {
    if (news)
      outcomeRef.current?.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
      })
  }, [news])

  const start = async () => {
    if (!choice || !all) return
    const controller = new AbortController()
    running.current = controller
    onRunning(true)
    setStep({ step: 'combo' })
    setNews((news) => news + 1)
    const save = (done: Omit<Done, 'setup'>) => {
      // The simple combo may have been too hard to play
      const result = {
        ...done,
        setup: `${choice.text}${setupOf(database, teamId)}`,
      }
      results[resultId] = result
      setDone(result)
    }
    try {
      const reply = await autoOptimize({
        database,
        teamId,
        choice,
        plain:
          choice.popular || choice.own
            ? undefined
            : () => simpleCombo(all, keys, findAnyone, nameOf, true),
        popular: popularCombos(all, keys),
        find,
        workers,
        onStep: (step) => running.current === controller && setStep(step),
        signal: controller.signal,
      })
      if (reply) {
        const { result, ...rest } = reply
        save({ ...rest, outcome: { result, combo: true } })
      }
    } catch (e) {
      console.error(e)
      save({
        choice,
        outcome: {
          result: 'failed',
          combo: true,
          error: e instanceof Error ? e.message : String(e),
        },
      })
    } finally {
      if (running.current === controller) {
        running.current = undefined
        setStep(undefined)
        onRunning(false)
        setNews((news) => news + 1)
      }
    }
  }

  const unarmed = loadoutData.flatMap((datum) => {
    const key = database.teamChars.get(datum?.teamCharId)?.key
    return datum && key && !database.teams.getLoadoutWeapon(datum).id
      ? [key]
      : []
  })
  const label = ({ own, popular }: ComboChoice) =>
    own
      ? t('experimental.quick.combo.own', {
          number: combos.findIndex(({ id }) => id === own) + 1,
        })
      : popular
        ? t('experimental.quick.combo.popular', { name: popular.name })
        : t('experimental.quick.combo.simple')
  // Two popular combos can have the same name
  const labels = choices.map(label)
  const labelAt = (i: number) =>
    labels.indexOf(labels[i]) === labels.lastIndexOf(labels[i])
      ? labels[i]
      : `${labels[i]} (${labels.slice(0, i + 1).filter((l) => l === labels[i]).length})`

  return (
    <>
      <DialogContent sx={{ px: { xs: 1.5, sm: 3 } }}>
        <Typography
          variant="body2"
          sx={{ color: 'text.secondary', mb: 2, maxWidth: '80ch' }}
        >
          {t('experimental.quick.desc')}
        </Typography>
        <Box
          {...(step && { inert: '' })}
          sx={{ ...gridSx, opacity: step ? 0.6 : 1 }}
        >
          {loadoutData.map((loadoutDatum, place) =>
            loadoutDatum ? (
              <MemberTiles
                key={loadoutDatum.teamCharId}
                teamId={teamId}
                loadoutDatum={loadoutDatum}
                teamData={teamData}
                isMain={
                  !!choice &&
                  database.teamChars.get(loadoutDatum.teamCharId)?.key ===
                    choice.main
                }
                onChoose={() => onChoose(place)}
                onRemove={() => onRemove(place)}
              />
            ) : (
              <EmptyMember key={place} onChoose={() => onChoose(place)} />
            )
          )}
        </Box>
        {!step && (
          <Box sx={{ mt: 2, '&:empty': { display: 'none' } }}>
            <GoalNotice
              teamId={teamId}
              teamData={teamData}
              main={choice?.main}
            />
          </Box>
        )}
        <BringInventory />
        {hasArtifacts && !!lockedTeams.length && (
          <Alert severity="info" icon={<LockIcon />} sx={{ mt: 2 }}>
            {t('experimental.quick.lockedTeams', {
              teams: lockedTeams.map(({ name }) => name).join(', '),
            })}
          </Alert>
        )}
        {hasArtifacts && !!unarmed.length && (
          <Alert severity="info" sx={{ mt: 2 }}>
            {t('experimental.quick.noWeapon', {
              count: unarmed.length,
              names: unarmed.map(nameOf).join(', '),
            })}
          </Alert>
        )}
        <Box
          ref={outcomeRef}
          aria-live="polite"
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            scrollMarginTop: 8,
            ...((step || shown) && { mt: 3 }),
          }}
        >
          {step?.step === 'combo' ? (
            <Box
              data-tour="running"
              sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}
            >
              <CircularProgress size={22} color="inherit" />
              <Typography>{t('experimental.quick.playing')}</Typography>
            </Box>
          ) : (
            step && <Progress progress={step} />
          )}
          {!step && shown && (
            <>
              <Result
                key={JSON.stringify(shown.outcome.result)}
                teamId={teamId}
                teamData={teamData}
                outcome={shown.outcome}
                brief
              />
              <PlayedCombo done={shown} onQuests={start} />
            </>
          )}
        </Box>
      </DialogContent>
      <DialogActions
        sx={{
          px: { xs: 1.5, sm: 3 },
          py: 1.5,
          gap: 1.5,
          flexWrap: 'wrap',
          borderTop: `1px solid ${tokens.line}`,
          '& > :not(style) ~ :not(style)': { ml: 0 },
        }}
      >
        {!!choice && (
          <TextField
            select
            size="small"
            label={t('experimental.quick.combo.label')}
            value={choice.text}
            disabled={!!step}
            onChange={(e) => setChosen(e.target.value)}
            sx={{ flex: { xs: '1 1 100%', md: '0 1 420px' }, minWidth: 0 }}
          >
            {choices.map(({ text }, i) => (
              <MenuItem key={text} value={text}>
                {labelAt(i)}
              </MenuItem>
            ))}
          </TextField>
        )}
        <Box sx={{ flexGrow: 1, display: { xs: 'none', md: 'block' } }} />
        {onFullPage && (
          <Button onClick={onFullPage} sx={{ flexGrow: { xs: 1, md: 0 } }}>
            {t('experimental.quick.fullPage')}
          </Button>
        )}
        <Button
          data-tour={step ? undefined : 'optimize'}
          size="large"
          color={step ? 'error' : 'accent'}
          startIcon={step ? <CloseIcon /> : <TrendingUpIcon />}
          disabled={!step && (!choice || !hasArtifacts)}
          onClick={() => (step ? running.current?.abort() : start())}
          sx={{ flexGrow: { xs: 1, md: 0 } }}
        >
          {t(
            !step
              ? 'experimental.quick.start'
              : step.step === 'combo'
                ? 'common.cancel'
                : 'experimental.team.stop'
          )}
        </Button>
      </DialogActions>
    </>
  )
}

/** The combo in words, with what META ticked for it */
function PlayedCombo({
  done: { choice, auto },
  onQuests,
}: {
  done: Done
  onQuests: () => void
}) {
  const { t } = useTranslation('shell')
  const nameOf = useCharacterName()
  const find = useCharacterFinder([])
  const turns = readCombo(choice.text, find)
  const { popular, own, main } = choice
  return (
    <Box component="section" data-tour="play">
      <Typography variant="h6" component="h3">
        {t('experimental.quick.combo.title')}
      </Typography>
      <Typography
        variant="body2"
        sx={{ color: 'text.secondary', mb: 1.25, maxWidth: '80ch' }}
      >
        {own
          ? t('experimental.quick.combo.ownHelp')
          : popular
            ? t('experimental.quick.combo.popularHelp', {
                source: popular.source,
              })
            : t('experimental.quick.combo.simpleHelp')}{' '}
        {t('experimental.quick.combo.mainHelp', { name: nameOf(main) })}
      </Typography>
      <Box
        component="ol"
        sx={{
          m: 0,
          p: 0,
          listStyle: 'none',
          display: 'grid',
          gridTemplateColumns:
            'repeat(auto-fill, minmax(min(100%, 340px), 1fr))',
          gap: 1,
        }}
      >
        {turns.map(({ character, moves }, i) => (
          <Box
            component="li"
            key={i}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              p: 0.75,
              borderRadius: 1,
              bgcolor: character === main ? tokens.accentSoft : tokens.tint,
            }}
          >
            <Typography
              component="span"
              sx={{ width: '1.4em', textAlign: 'right', fontWeight: 600 }}
            >
              {i + 1}
            </Typography>
            {character && (
              <CharacterAvatar characterKey={character} size={36} />
            )}
            <Typography component="span" sx={{ lineHeight: 1.3 }}>
              {character && (
                <Box
                  component="span"
                  sx={{
                    fontWeight: 600,
                    color: `${getCharEle(character)}.main`,
                  }}
                >
                  {nameOf(character)}
                </Box>
              )}{' '}
              <Moves moves={moves} />
            </Typography>
          </Box>
        ))}
      </Box>
      <Typography sx={{ mt: 1.5, maxWidth: '80ch' }}>
        {auto
          ? t('experimental.quick.effects', { count: auto.changed })
          : t('experimental.quick.noEffects')}
      </Typography>
      {auto && (
        <Box sx={{ mt: 1, display: 'grid', gap: 1 }}>
          <Warnings result={auto} />
          <Quests judged={auto.judged} onChange={onQuests} />
        </Box>
      )}
    </Box>
  )
}

/** "Skill, Burst, 3 Normal Attacks + Charged Attack (5 times)" */
function Moves({ moves }: { moves: TypedMove[] }) {
  const { t } = useTranslation('shell')
  const word = ({ key, hits, spins, weight }: TypedMove) => {
    const text =
      key === 'N'
        ? t('experimental.quick.moves.normal', { count: hits ?? 1 })
        : key === 'C' && spins
          ? t('experimental.quick.moves.spins', { count: spins })
          : t(
              `experimental.quick.moves.${
                (
                  {
                    C: 'charged',
                    A: 'charged',
                    E: 'skill',
                    tE: 'skill',
                    hE: 'hold',
                    shE: 'shortHold',
                    Q: 'burst',
                    P: 'plunge',
                    LP: 'plunge',
                    HP: 'plunge',
                    D: 'dash',
                  } as Record<string, string>
                )[key] ?? (key.endsWith('E') ? 'otherSkill' : 'otherBurst')
              }`
            )
    return weight < 1
      ? t('experimental.quick.moves.sometimes', { what: text })
      : text
  }
  return groupMoves(moves)
    .map(({ moves, times }) => {
      const what = moves.map(word).join(' + ')
      return times > 1
        ? t('experimental.quick.moves.times', { what, times })
        : what
    })
    .join(', ')
}
