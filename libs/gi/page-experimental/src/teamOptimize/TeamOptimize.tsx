import {
  CloseIcon,
  iconInlineProps,
  TrendingUpIcon,
} from '@genshin-optimizer/common/svgicons'
import { CardThemed, tokens } from '@genshin-optimizer/common/ui'
import { getUnitStr, objPathValue } from '@genshin-optimizer/common/util'
import { artifactAsset, imgAssets } from '@genshin-optimizer/gi/assets'
import type {
  ArtifactSlotKey,
  CharacterKey,
} from '@genshin-optimizer/gi/consts'
import {
  allArtifactSlotKeys,
  charKeyToLocCharKey,
} from '@genshin-optimizer/gi/consts'
import type { ArtCharDatabase, CustomTarget } from '@genshin-optimizer/gi/db'
import { useArtifact, useDatabase } from '@genshin-optimizer/gi/db-ui'
import { getCharEle } from '@genshin-optimizer/gi/stats'
import { StatIcon } from '@genshin-optimizer/gi/svgicons'
import type { TeamData } from '@genshin-optimizer/gi/ui'
import {
  ArtifactTooltip,
  CharacterAvatar,
  resolveInfo,
  useNumWorkers,
} from '@genshin-optimizer/gi/ui'
import type { UIData } from '@genshin-optimizer/gi/uidata'
import { getMainStatDisplayStr } from '@genshin-optimizer/gi/util'
import type { NumNode } from '@genshin-optimizer/gi/wr'
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  ClickAwayListener,
  LinearProgress,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  useCharacterFinder,
  useComboMembers,
  useTypedCombos,
} from '../combos/hooks'
import { getConstraints, trialDatabase } from '../combos/trialDatabase'
import { hitTargets, memberGoals, understandCombo } from '../combos/typedCombos'
import { useCharacterName } from '../combos/useCharacterName'
import { foundTeamData, shownStats } from './foundStats'
import { GoalNotice } from './GoalNotice'
import type {
  MemberResult,
  MissedLimit,
  TeamProblem,
  TeamProgress,
  TeamResult,
} from './optimizeTeam'
import { optimizeTeam } from './optimizeTeam'
import { isWorn, takenFrom } from './takenFrom'

const round = (value: number) => Math.round(value).toLocaleString('en-US')
const percent = (gain: number) => Math.abs(gain * 100).toFixed(1)

export type Outcome = {
  result: TeamResult | TeamProblem | 'failed'
  combo: boolean
  /** For whoever has to find out why it failed */
  error?: string
}
/** Results stay while the player looks at other pages */
const outcomes: Record<string, Outcome | undefined> = {}

/** One button that finds the best artifacts for all members together */
export function TeamOptimize({
  teamId,
  teamData,
}: {
  teamId: string
  teamData?: TeamData
}) {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const team = useComboMembers(teamId, teamData)
  const find = useCharacterFinder(team.map(({ key }) => key))
  const { combos } = useTypedCombos(teamId)
  const [workers] = useNumWorkers()
  const comboName = (index: number) =>
    t('experimental.typed.name', { number: index + 1 })

  const options = combos.flatMap((combo, index) => {
    const { members, uptimes } = understandCombo(combo, team, find)
    const hits = Object.fromEntries(
      members.map(({ key, hits }) => [key, hitTargets(hits)])
    ) as Partial<Record<CharacterKey, CustomTarget[]>>
    return members.length
      ? [{ id: combo.id, name: comboName(index), hits, uptimes }]
      : []
  })
  const [chosen, setChosen] = useState<string>()
  const goal =
    chosen === 'own'
      ? undefined
      : (options.find(({ id }) => id === chosen) ?? options[0])

  const outcomeId = `${database.storage.getDBIndex()}.${teamId}`
  const [outcome, setOutcome] = useState(outcomes[outcomeId])
  const [progress, setProgress] = useState<TeamProgress>()
  const running = useRef<AbortController | undefined>(undefined)
  useEffect(() => () => running.current?.abort(), [])

  const start = async () => {
    const controller = new AbortController()
    running.current = controller
    setProgress({ step: 'search', done: 0, gain: 0 })
    const databases: Partial<Record<CharacterKey, ArtCharDatabase>> = {}
    const save = (result: Outcome['result'], error?: string) => {
      const outcome = { result, combo: !!goal, error }
      outcomes[outcomeId] = outcome
      setOutcome(outcome)
    }
    try {
      save(
        await optimizeTeam({
          database,
          teamId,
          combo: goal?.hits,
          uptimes: goal?.uptimes,
          databaseOf: (key, teamCharId) => {
            databases[key] ??= trialDatabase(
              database,
              teamCharId,
              memberGoals(combos, key, team, find, comboName)
            )
            return databases[key]
          },
          maxOf: (teamCharId) => getConstraints(database, teamCharId).max,
          workers,
          onProgress: (progress) =>
            running.current === controller && setProgress(progress),
          signal: controller.signal,
        })
      )
    } catch (e) {
      console.error(e)
      save('failed', e instanceof Error ? e.message : String(e))
    } finally {
      if (running.current === controller) {
        running.current = undefined
        setProgress(undefined)
      }
    }
  }

  return (
    <CardThemed>
      <Box
        component="section"
        sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}
      >
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            columnGap: 3,
            rowGap: 1.5,
          }}
        >
          <Box sx={{ flex: '1 1 340px', minWidth: 0 }}>
            <Typography variant="h5" component="h2">
              {t('experimental.team.title')}
            </Typography>
            <Typography
              variant="body2"
              sx={{ color: 'text.secondary', maxWidth: '80ch' }}
            >
              {t('experimental.team.desc')}
            </Typography>
          </Box>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              flex: '1 1 440px',
              maxWidth: { md: 560 },
              gap: 1.5,
            }}
          >
            <TextField
              select
              label={t('experimental.team.goal')}
              value={goal?.id ?? 'own'}
              disabled={!!progress}
              onChange={(e) => setChosen(e.target.value)}
              sx={{ flex: '1 1 220px', minWidth: 0 }}
            >
              {options.map(({ id, name }) => (
                <MenuItem key={id} value={id}>
                  {t('experimental.team.comboGoal', { name })}
                </MenuItem>
              ))}
              <MenuItem value="own">{t('experimental.team.ownGoals')}</MenuItem>
            </TextField>
            <Button
              size="large"
              color={progress ? 'error' : 'accent'}
              startIcon={progress ? <CloseIcon /> : <TrendingUpIcon />}
              onClick={() => (progress ? running.current?.abort() : start())}
              sx={{ flexGrow: { xs: 1, sm: 0 } }}
            >
              {t(
                progress
                  ? 'experimental.team.stop'
                  : outcome
                    ? 'experimental.team.again'
                    : 'experimental.team.start'
              )}
            </Button>
          </Box>
        </Box>
        {!progress && !!goal && (
          <GoalNotice teamId={teamId} teamData={teamData} />
        )}
        {progress && <Progress progress={progress} />}
        {!progress && outcome && (
          <Result
            // A new result has its own "Equipped"
            key={JSON.stringify(outcome.result)}
            teamId={teamId}
            teamData={teamData}
            outcome={outcome}
          />
        )}
        {(progress || outcome) && (
          <Typography
            variant="body2"
            sx={{ color: 'text.secondary', maxWidth: '80ch' }}
          >
            {t(
              goal ? 'experimental.team.comboHelp' : 'experimental.team.ownHelp'
            )}
          </Typography>
        )}
      </Box>
    </CardThemed>
  )
}

export function Progress({ progress }: { progress: TeamProgress }) {
  const { t } = useTranslation('shell')
  const nameOf = useCharacterName()
  const { step, done, checking, gain } = progress
  const soFar =
    Math.abs(gain) < 0.0005
      ? t('experimental.team.same')
      : t(gain > 0 ? 'experimental.team.gain' : 'experimental.team.loss', {
          percent: percent(gain),
        })
  return (
    <Box data-tour="running">
      <LinearProgress
        variant="determinate"
        value={step === 'search' ? done * 70 : 70 + done * 30}
        sx={{ height: 8, borderRadius: 1, mb: 1 }}
      />
      <Typography variant="body2" aria-live="polite">
        {checking
          ? t('experimental.team.checking', {
              name: nameOf(checking),
              gain: soFar,
            })
          : t('experimental.team.searching', { gain: soFar })}
      </Typography>
    </Box>
  )
}

export function Result({
  teamId,
  teamData,
  outcome: { result, combo, error },
  brief = false,
}: {
  teamId: string
  teamData?: TeamData
  outcome: Outcome
  /** Without how the search works */
  brief?: boolean
}) {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const nameOf = useCharacterName()
  const [equipped, setEquipped] = useState(
    () => typeof result !== 'string' && isWorn(database, teamId, result)
  )
  // As it was before they were equipped
  const [taken] = useState(() =>
    typeof result === 'string' ? [] : takenFrom(database, result)
  )
  if (typeof result === 'string')
    return (
      <Alert
        data-tour="problem"
        severity={result === 'failed' ? 'error' : 'info'}
      >
        {t(
          result === 'failed'
            ? 'experimental.team.failed'
            : `experimental.team.problems.${result}`,
          { error }
        )}
      </Alert>
    )

  const { members, gain, wrongSets, missedLimits, checked } = result
  const names = (keys: CharacterKey[]) => keys.map(nameOf).join(', ')
  if (wrongSets.length)
    return (
      <Alert data-tour="problem" severity="warning">
        {t('experimental.team.wrongSets', { names: names(wrongSets) })}
      </Alert>
    )
  const sumOf = (part: 'before' | 'after') =>
    round(
      members.reduce(
        (sum, member) => (member.goal === 'damage' ? sum + member[part] : sum),
        0
      )
    )
  const changes = members.some(({ artifactIds, beforeIds }) =>
    artifactIds.some((id, i) => id !== beforeIds[i])
  )
  return (
    <>
      <Box
        data-tour="result"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        <Box>
          <Typography
            sx={{ fontSize: '1.6rem', fontWeight: 700, lineHeight: 1.2 }}
          >
            {!changes
              ? t('experimental.team.already')
              : Math.abs(gain) < 0.0005
                ? t('experimental.team.found')
                : t(
                    gain >= 0
                      ? 'experimental.team.better'
                      : 'experimental.team.worse',
                    { percent: percent(gain) }
                  )}
          </Typography>
          {combo && changes && (
            <Typography sx={{ color: 'text.secondary' }}>
              {t('experimental.team.damage', {
                before: sumOf('before'),
                after: sumOf('after'),
              })}
            </Typography>
          )}
        </Box>
        {changes && (
          <Box sx={{ textAlign: { sm: 'right' } }}>
            <Button
              data-tour={equipped ? undefined : 'equip'}
              color="accent"
              disabled={equipped}
              onClick={() => {
                equipTeam(database, teamId, members)
                setEquipped(true)
              }}
            >
              {t(
                equipped
                  ? 'experimental.team.equipped'
                  : 'experimental.team.equip'
              )}
            </Button>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {taken.length
                ? t('experimental.team.taken', {
                    count: taken.reduce((sum, [, count]) => sum + count, 0),
                    names: names(taken.map(([key]) => key)),
                  })
                : t('experimental.team.takenNone')}
            </Typography>
          </Box>
        )}
      </Box>
      {!!missedLimits.length && (
        <Alert severity="warning">
          {t('experimental.team.missed')}
          <Box component="ul" sx={{ my: 0.5, pl: 2.5 }}>
            {missedLimits.map((limit, i) => (
              <Missed key={i} limit={limit} teamData={teamData} />
            ))}
          </Box>
          {t('experimental.team.missedHelp')}
        </Alert>
      )}
      <Members
        teamId={teamId}
        teamData={teamData}
        members={members}
        combo={combo}
        brief={brief}
        // The tour explains what is new
        explained={changes}
      />
      {!brief && (
        <Typography
          variant="body2"
          sx={{ color: 'text.secondary', maxWidth: '80ch' }}
        >
          {t(
            checked
              ? 'experimental.team.checked'
              : 'experimental.team.unchecked'
          )}
        </Typography>
      )}
    </>
  )
}

function Members({
  teamId,
  teamData,
  members,
  combo,
  brief,
  explained,
}: {
  teamId: string
  teamData?: TeamData
  members: MemberResult[]
  combo: boolean
  brief: boolean
  explained: boolean
}) {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const found = useMemo(
    // Again when anything in the team changes
    () => teamData && foundTeamData(database, teamId, members),
    [database, teamId, members, teamData]
  )
  return (
    <>
      <Box
        data-tour={explained ? 'builds' : undefined}
        sx={{
          display: 'grid',
          // Two and two in the small window
          gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${
            brief ? 440 : 320
          }px), 1fr))`,
          gap: 1.5,
        }}
      >
        {members.map((member) => (
          <Member
            key={member.key}
            member={member}
            teamData={teamData}
            data={found?.[member.key]?.target}
            combo={combo}
          />
        ))}
      </Box>
      <Typography
        variant="body2"
        sx={{ color: 'text.secondary', maxWidth: '80ch' }}
      >
        {t('experimental.team.stats')}
      </Typography>
    </>
  )
}

function Missed({
  limit: { key, path, minimum, reached },
  teamData,
}: {
  limit: MissedLimit
  teamData?: TeamData
}) {
  const { t } = useTranslation('shell')
  const name = useCharacterName()(key)
  const { info, show } = goalInfo(key, path, teamData)
  return (
    <li>
      {name}, {info?.name}{' '}
      {t('experimental.team.missedLimit', {
        reached: show(reached),
        minimum: show(minimum),
      })}
    </li>
  )
}

/** The name and the format of a stat or hit */
export function goalInfo(
  key: CharacterKey,
  path: string[] | undefined,
  teamData?: TeamData
) {
  const data = teamData?.[key]?.target
  const node =
    path && (objPathValue(data?.data[0]?.display, path) as NumNode | undefined)
  const info = node && data && resolveInfo(data.get(node).info)
  const show = (value: number) =>
    info?.unit === '%' ? `${(value * 100).toFixed(1)}%` : round(value)
  return { info, show }
}

function Member({
  member: { key, goal, goalPath, before, after, artifactIds, beforeIds },
  teamData,
  data,
  combo,
}: {
  member: MemberResult
  teamData?: TeamData
  /** With the artifacts that were found */
  data?: UIData
  combo: boolean
}) {
  const { t } = useTranslation('shell')
  const name = useCharacterName()(key)
  const { info, show } = goalInfo(key, goalPath, teamData)
  const same = show(before) === show(after)
  return (
    <Box
      component="section"
      aria-label={name}
      sx={{ p: 1.5, borderRadius: 1, bgcolor: tokens.tint, minWidth: 0 }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1 }}>
        <CharacterAvatar characterKey={key} size={44} />
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h3"
            sx={{
              fontWeight: 600,
              lineHeight: 1.25,
              color: `${getCharEle(key)}.main`,
            }}
          >
            {name}
          </Typography>
          <Typography variant="body2" component="div">
            {goal ? (
              <>
                {goalPath && (
                  <>
                    {info?.name ?? t('experimental.typed.combo')}
                    {': '}
                  </>
                )}
                {t(
                  same
                    ? 'experimental.team.unchanged'
                    : 'experimental.team.member',
                  { before: show(before), after: show(after) }
                )}
              </>
            ) : (
              t(
                combo
                  ? 'experimental.team.support'
                  : 'experimental.team.supportOwn'
              )
            )}
          </Typography>
        </Box>
      </Box>
      {!!artifactIds.length && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
            gap: 0.75,
          }}
        >
          {allArtifactSlotKeys.map((slotKey, i) => (
            <FoundArtifact
              key={slotKey}
              id={artifactIds[i]}
              slotKey={slotKey}
              isNew={artifactIds[i] !== beforeIds[i]}
            />
          ))}
        </Box>
      )}
      {data && <Stats characterKey={key} data={data} />}
    </Box>
  )
}

function Stats({
  characterKey,
  data,
}: {
  characterKey: CharacterKey
  data: UIData
}) {
  const { t } = useTranslation('statKey_gen')
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        mt: 1.25,
        pt: 1,
        borderTop: `1px solid ${tokens.line}`,
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, auto))',
        columnGap: { xs: 1.5, sm: 3 },
        rowGap: 0.25,
      }}
    >
      {shownStats(characterKey, data).map(({ stat, value }) => (
        <Typography
          key={stat}
          variant="body2"
          component="div"
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 1,
            fontSize: { xs: '0.8rem', sm: '0.875rem' },
          }}
        >
          <Box
            component="dt"
            sx={{ color: 'text.secondary', display: 'flex', gap: 0.5 }}
          >
            <Box component="span" sx={{ flexShrink: 0 }}>
              <StatIcon statKey={stat} iconProps={iconInlineProps} />
            </Box>
            <span>{t(stat)}</span>
          </Box>
          <Box component="dd" sx={{ m: 0, fontWeight: 600 }}>
            {getUnitStr(stat) ? `${(value * 100).toFixed(1)}%` : round(value)}
          </Box>
        </Typography>
      ))}
    </Box>
  )
}

function FoundArtifact({
  id,
  slotKey,
  isNew,
}: {
  id: string | undefined
  slotKey: ArtifactSlotKey
  isNew: boolean
}) {
  const { t } = useTranslation(['shell', 'artifact'])
  const art = useArtifact(id)
  const [open, setOpen] = useState(false)
  const wasOpen = useRef(false)
  // Browsers imitate a mouse after a touch, which would close it again
  const touched = useRef(false)
  if (!art)
    return (
      <Box sx={{ aspectRatio: '1', display: 'grid', placeItems: 'center' }}>
        <Box
          component="img"
          src={imgAssets.slot[slotKey]}
          alt=""
          className="ink-symbol"
          sx={{ width: '50%', opacity: 0.6 }}
        />
      </Box>
    )
  return (
    <Box sx={{ textAlign: 'center', minWidth: 0 }}>
      <ClickAwayListener onClickAway={() => setOpen(false)}>
        <div>
          <ArtifactTooltip
            art={art}
            open={open}
            onOpen={() => touched.current || setOpen(true)}
            onClose={({ type }) =>
              (touched.current && type !== 'keydown') || setOpen(false)
            }
            disableTouchListener
          >
            <ButtonBase
              aria-label={t(`artifact:slotName.${slotKey}`)}
              onPointerEnter={({ pointerType }) => {
                touched.current = pointerType !== 'mouse'
              }}
              onPointerDown={() => {
                wasOpen.current = open
              }}
              // A touch, or Enter: the mouse has already opened it
              onClick={(e) => {
                const { pointerType } = e.nativeEvent as PointerEvent
                if (pointerType !== 'mouse') setOpen(!wasOpen.current)
              }}
              // Held: also the details, not the menu to save the picture
              onContextMenu={(e) => {
                if (!touched.current) return
                e.preventDefault()
                setOpen(true)
              }}
              sx={{
                display: 'block',
                width: '100%',
                maxWidth: 72,
                mx: 'auto',
                borderRadius: 1,
                WebkitTouchCallout: 'none',
                userSelect: 'none',
              }}
            >
              <Box
                component="img"
                src={artifactAsset(art.setKey, slotKey)}
                alt=""
                draggable={false}
                className={`grad-${art.rarity}star`}
                sx={{
                  display: 'block',
                  width: '100%',
                  aspectRatio: '1',
                  borderRadius: 1,
                  pointerEvents: 'none',
                  outline: isNew ? '2px solid' : undefined,
                  outlineColor: (theme) => theme.palette.accent.main,
                }}
              />
            </ButtonBase>
          </ArtifactTooltip>
        </div>
      </ClickAwayListener>
      <Typography
        variant="body2"
        component="div"
        sx={{
          mt: 0.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 0.25,
          whiteSpace: 'nowrap',
          fontSize: { xs: '0.8rem', sm: '0.875rem' },
        }}
      >
        <StatIcon
          statKey={art.mainStatKey}
          iconProps={{ fontSize: 'inherit' }}
        />
        {getMainStatDisplayStr(art.mainStatKey, art.rarity, art.level)}
      </Typography>
      {isNew && (
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {t('experimental.team.new')}
        </Typography>
      )}
    </Box>
  )
}

/** Puts the artifacts on, or into the saved build that the team uses */
function equipTeam(
  database: ArtCharDatabase,
  teamId: string,
  members: MemberResult[]
) {
  for (const { key, teamCharId, artifactIds } of members) {
    if (!artifactIds.length) continue
    const loadoutDatum = database.teams.getLoadoutDatum(teamId, teamCharId)
    if (!loadoutDatum) continue
    const { buildType, buildId } = loadoutDatum
    if (buildType === 'real') {
      database.builds.set(buildId, (build) => {
        allArtifactSlotKeys.forEach((slot, i) => {
          build.artifactIds[slot] = artifactIds[i]
        })
      })
      continue
    }
    const location = charKeyToLocCharKey(key)
    allArtifactSlotKeys.forEach((slot, i) => {
      const id = artifactIds[i]
      const old = database.chars.get(key)?.equippedArtifacts[slot]
      if (id) database.arts.set(id, { location })
      else if (old) database.arts.set(old, { location: '' })
    })
  }
}
