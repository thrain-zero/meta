import {
  useDataManagerEntries,
  useDataManagerValues,
} from '@genshin-optimizer/common/database-ui'
import {
  useBoolState,
  useMediaQueryUp,
} from '@genshin-optimizer/common/react-util'
import {
  CheckroomIcon,
  CloseIcon as Close,
  CloseIcon,
  DeleteForeverIcon as DeleteForever,
  ExpandMoreIcon,
  ScienceIcon as Science,
  TrendingUpIcon as TrendingUp,
} from '@genshin-optimizer/common/svgicons'
import {
  CardThemed,
  ModalWrapper,
  SwitchRow,
  tokens,
  useConstObj,
  usePrev,
} from '@genshin-optimizer/common/ui'
import {
  bulkCatTotal,
  notEmpty,
  objKeyMap,
  objPathValue,
  range,
} from '@genshin-optimizer/common/util'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import {
  allArtifactSlotKeys,
  charKeyToLocCharKey,
} from '@genshin-optimizer/gi/consts'
import type { GeneratedBuild, OptConfig } from '@genshin-optimizer/gi/db'
import { isStatPath, maxBuildsToShowList } from '@genshin-optimizer/gi/db'
import {
  TeamCharacterContext,
  useArtifacts,
  useDatabase,
  useDBMeta,
  useGeneratedBuildList,
  useOptGoal,
  useTeamLocks,
  useTeammateArtifactIds,
  useWeapon,
} from '@genshin-optimizer/gi/db-ui'
import type { OptProblemInput } from '@genshin-optimizer/gi/solver'
import { GOSolver, mergeBuilds, mergePlot } from '@genshin-optimizer/gi/solver'
import { compactArtifacts } from '@genshin-optimizer/gi/solver-tc'
import {
  ArtifactLevelSlider,
  BuildDisplayItem,
  DataContext,
  GraphContext,
  getTeamData,
  NoArtWarning,
  resolveInfo,
  statFilterToNumNode,
  TeamLocksRow,
  useGlobalError,
  useNumWorkers,
  useTeamData,
} from '@genshin-optimizer/gi/ui'
import type { CalcResult, UIData } from '@genshin-optimizer/gi/uidata'
import { uiDataForTeam } from '@genshin-optimizer/gi/uidata'
import type { NumNode } from '@genshin-optimizer/gi/wr'
import { dynamicData, mergeData, optimize } from '@genshin-optimizer/gi/wr'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  CardContent,
  CardHeader,
  Divider,
  IconButton,
  MenuItem,
  Skeleton,
  TextField,
  Typography,
} from '@mui/material'
import type React from 'react'
import type { FormEventHandler, ReactNode } from 'react'
import {
  memo,
  Suspense,
  useCallback,
  useContext,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { MemberWeapon } from '../../../TeamSetting/MemberEditors'
import useCompareData from '../../../useCompareData'
import CompareBtn from '../../CompareBtn'
import ArtifactSetConfig from './Components/ArtifactSetConfig'
import BonusStatsCard from './Components/BonusStatsCard'
import type { BuildStatus } from './Components/BuildAlert'
import BuildAlert from './Components/BuildAlert'
import ChartCard from './Components/ChartCard'
import { CurrentBuild } from './Components/CurrentBuild'
import ExcludeArt from './Components/ExcludeArt'
import { GoalCard } from './Components/GoalCard'
import MainStatSelectionCard from './Components/MainStatSelectionCard'
import StatFilterCard from './Components/StatFilterCard'
import { StepCard } from './Components/StepCard'
import UseEquipped from './Components/UseEquipped'
import { UseTeammateArt } from './Components/UseTeammateArt'
import ScalesWith from './ScalesWith'

const assumptionLevels = [0, 4, 8, 12, 16, 20] as const

/** Without a weapon the results mean little, so it comes before the goal */
function WeaponStep() {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const { loadoutDatum } = useContext(TeamCharacterContext)
  useContext(DataContext) // renewed when the weapon changes
  if (database.teams.getLoadoutWeapon(loadoutDatum).id) return null
  return (
    <StepCard title={t('opt.weapon')} description={t('opt.weaponDesc')}>
      <MemberWeapon loadoutDatum={loadoutDatum} />
    </StepCard>
  )
}

function initBuildStatus(): BuildStatus {
  return {
    type: 'inactive',
    tested: 0,
    failed: 0,
    skipped: 0,
    total: 0,
    testedPerSecond: 0,
    skippedPerSecond: 0,
  }
}
const audio = new Audio('assets/notification.mp3')
export default function TabBuild() {
  const { t } = useTranslation('page_character_optimize')
  const { t: ts } = useTranslation('shell')
  // Everything the results need is loaded up front. Loading it later would
  // suspend the whole tab and lose the scroll position.
  const { t: ta } = useTranslation([
    'artifact',
    'build',
    'artifactNames_gen',
    'weaponNames_gen',
    'page_weapon',
    'statKey_gen',
  ])
  const {
    loadoutDatum,
    teamCharId,
    teamChar: { optConfigId, key: characterKey },
    teamId,
  } = useContext(TeamCharacterContext)
  const database = useDatabase()
  const { setChartData, graphBuilds, setGraphBuilds } = useContext(GraphContext)
  const { gender } = useDBMeta()

  const activeCharKey = database.teams.getActiveTeamChar(teamId)!.key

  const [notification, setnotification] = useState(false)
  const notificationRef = useRef(notification)
  notificationRef.current = notification

  const [buildStatus, setBuildStatus] = useState(() => initBuildStatus())
  const generatingBuilds = buildStatus.type !== 'inactive'

  const [maxWorkers, nativeThreads, setMaxWorkers] = useNumWorkers()

  // Clear state when changing characters
  if (usePrev(characterKey) !== characterKey) setBuildStatus(initBuildStatus())

  const noArtifact = useMemo(() => !database.arts.values.length, [database])

  const { optConfig: buildSetting } = useOptGoal(optConfigId, characterKey)
  const {
    plotBase,
    optimizationTarget: optimizationTargetDb,
    mainStatAssumptionLevel,
    allowPartial,
    maxBuildsToShow,
    levelLow,
    levelHigh,
    generatedBuildListId,
    useTeammateBuild,
  } = buildSetting
  const { builds: buildsDb, buildDate } = useGeneratedBuildList(
    generatedBuildListId ?? ''
  ) ?? { builds: [] as GeneratedBuild[] }

  const builds = useConstObj(buildsDb)
  const optimizationTarget = useConstObj(optimizationTargetDb)
  const { data } = useContext(DataContext)
  const compareData = useCompareData()
  const optimizationTargetNode =
    optimizationTarget &&
    (objPathValue(data?.getDisplay(), optimizationTarget) as CalcResult)
  const isSM = ['xs', 'sm'].includes(useMediaQueryUp())
  const isSMRef = useRef(isSM)
  isSMRef.current = isSM
  const resultsRef = useRef<HTMLDivElement>(null)
  const deferredBuildSetting = useDeferredValue(buildSetting)
  const teammateArtifactIds = useTeammateArtifactIds()
  const locks = useTeamLocks(characterKey, teamId, optConfigId)
  const { lockedBy } = locks
  const allArts = useDataManagerValues(database.arts)
  /**
   * Filter the artifacts down to the pool the optimizer is allowed to use for
   * the given opt config. The opt config is passed in as an argument (instead
   * of being read from `buildSetting`) so that callers can filter with the
   * latest settings, even while the rendered `filteredArts` is still deferred.
   */
  const getFilteredArts = useCallback(
    (optConfig: OptConfig) => {
      const {
        mainStatKeys,
        excludedLocations,
        artExclusion,
        levelLow,
        levelHigh,
        useExcludedArts,
        useTeammateBuild,
      } = optConfig

      return allArts.filter((art) => {
        if (!useExcludedArts && artExclusion.includes(art.id)) return false
        if (!useTeammateBuild && teammateArtifactIds.includes(art.id))
          return false
        if (lockedBy[art.id]) return false
        if (art.level < levelLow) return false
        if (art.level > levelHigh) return false
        const mainStats = mainStatKeys[art.slotKey]
        if (mainStats?.length && !mainStats.includes(art.mainStatKey))
          return false

        const locKey = charKeyToLocCharKey(characterKey)

        if (
          art.location &&
          art.location !== locKey &&
          excludedLocations.includes(art.location)
        )
          return false

        return true
      })
    },
    [allArts, teammateArtifactIds, lockedBy, characterKey]
  )
  const filteredArts = useMemo(
    () => getFilteredArts(deferredBuildSetting),
    [getFilteredArts, deferredBuildSetting]
  )

  const filteredArtIdMap = useMemo(
    () =>
      objKeyMap(
        filteredArts.map(({ id }) => id),
        (_) => true
      ),
    [filteredArts]
  )
  const artEntries = useDataManagerEntries(database.arts)
  const { allowListTotal, excludedTotal, teammateBuildTotal } = useMemo(() => {
    const catKeys = {
      allowListTotal: ['in'],
      excludedTotal: ['in'],
      teammateBuildTotal: ['in'],
    } as const
    return bulkCatTotal(catKeys, (ctMap) =>
      artEntries.forEach(([id, art]) => {
        const { location } = art
        const { excludedLocations, artExclusion } = deferredBuildSetting
        const locKey = charKeyToLocCharKey(characterKey)
        if (
          location &&
          location !== locKey &&
          !excludedLocations.includes(location)
        ) {
          ctMap['allowListTotal']['in'].total++
          if (filteredArtIdMap[id]) ctMap['allowListTotal']['in'].current++
        }
        if (artExclusion.includes(id)) {
          ctMap['excludedTotal']['in'].total++
          if (filteredArtIdMap[id]) ctMap['excludedTotal']['in'].current++
        }
        if (teammateArtifactIds.includes(id)) {
          ctMap['teammateBuildTotal']['in'].total++
          if (filteredArtIdMap[id]) ctMap['teammateBuildTotal']['in'].current++
        }
      })
    )
  }, [
    characterKey,
    artEntries,
    deferredBuildSetting,
    filteredArtIdMap,
    teammateArtifactIds,
  ])

  const tabFocused = useRef(true)
  useEffect(() => {
    const onFocus = () => (tabFocused.current = true)
    const onBlur = () => (tabFocused.current = false)
    window.addEventListener('focus', onFocus)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('blur', onBlur)
    }
  }, [tabFocused])

  // Provides a function to cancel the work
  const cancelToken = useRef(() => {})
  //terminate worker when component unmounts
  useEffect(() => () => cancelToken.current(), [])
  const throwGlobalError = useGlobalError()

  const generateBuilds = useCallback(async () => {
    const {
      artSetExclusion,
      plotBase,
      statFilters,
      optimizationTarget,
      mainStatAssumptionLevel,
      allowPartial,
      maxBuildsToShow,
    } = buildSetting
    if (!characterKey || !optimizationTarget) return

    // Filter with the latest settings rather than the deferred `filteredArts`,
    // so that a build started right after a settings change does not use an
    // outdated artifact pool. (#1120)
    const split = compactArtifacts(
      getFilteredArts(buildSetting),
      mainStatAssumptionLevel,
      allowPartial
    )

    const teamData = getTeamData(
      database,
      teamId,
      teamCharId,
      mainStatAssumptionLevel,
      []
    )
    if (!teamData) return
    const workerData = uiDataForTeam(teamData.teamData, gender, activeCharKey)[
      characterKey
    ]?.target.data[0]
    if (!workerData) return
    Object.assign(workerData, mergeData([workerData, dynamicData])) // Mark art fields as dynamic
    const unoptimizedOptimizationTargetNode = objPathValue(
      workerData.display ?? {},
      optimizationTarget
    ) as NumNode | undefined
    if (!unoptimizedOptimizationTargetNode) return
    const targetNode = unoptimizedOptimizationTargetNode
    const valueFilter = statFilterToNumNode(workerData, statFilters)

    setChartData(undefined)

    const cancelled = new Promise<void>((r) => (cancelToken.current = r))

    const unoptimizedNodes = [
      ...valueFilter.map((x) => x.value),
      unoptimizedOptimizationTargetNode,
    ]
    const minimum = [
      ...valueFilter.map((x) => x.minimum),
      Number.NEGATIVE_INFINITY,
    ]
    const plotBaseNumNode: NumNode =
      plotBase && objPathValue(workerData.display ?? {}, plotBase)
    if (plotBaseNumNode) {
      unoptimizedNodes.push(plotBaseNumNode)
      minimum.push(Number.NEGATIVE_INFINITY)
    }

    const nodes = optimize(
      unoptimizedNodes,
      workerData,
      ({ path: [p] }) => p !== 'dyn'
    )
    const plotBaseNode = plotBaseNumNode ? nodes.pop() : undefined
    const optimizationTargetNode = nodes.pop()!

    const problem: OptProblemInput = {
      arts: split,
      optimizationTarget: optimizationTargetNode,
      exclusion: artSetExclusion,
      constraints: nodes.map((value, i) => ({ value, min: minimum[i] })),

      topN: maxBuildsToShow,
      plotBase: plotBaseNode,
    }
    const status: Omit<BuildStatus, 'type'> = {
      tested: 0,
      failed: 0,
      skipped: 0,
      total: 0,
      testedPerSecond: 0,
      skippedPerSecond: 0,
      startTime: performance.now(),
    }
    const statusUpdateTimer = setInterval(
      () => setBuildStatus({ type: 'active', ...status }),
      100
    )

    const cancellationError = new Error()
    try {
      const solver = new GOSolver(problem, status, maxWorkers)
      cancelled.then(() => solver.cancel(cancellationError))

      const results = await solver.solve()
      solver.cancel() // Done using `solver`

      cancelToken.current = () => {}
      const weaponId = database.teams.getLoadoutWeapon(loadoutDatum).id
      if (plotBaseNumNode) {
        const plotData = mergePlot(results.map((x) => x.plotData!))
        const solverBuilds = Array.from(plotData.values())
        const targetNodeinfo = targetNode.info && resolveInfo(targetNode.info)
        const plotBaseNumNodeInfo =
          plotBaseNumNode.info && resolveInfo(plotBaseNumNode.info)
        if (targetNodeinfo?.unit === '%')
          solverBuilds.forEach(
            (dataEntry) => (dataEntry.value = dataEntry.value * 100)
          )
        if (plotBaseNumNodeInfo?.unit === '%')
          solverBuilds.forEach(
            (dataEntry) => (dataEntry.plot = (dataEntry.plot ?? 0) * 100)
          )
        setChartData({
          valueNode: targetNode,
          plotNode: plotBaseNumNode,
          data: solverBuilds.map(({ value, plot, artifactIds }) => ({
            artifactIds: objKeyMap(allArtifactSlotKeys, (slotKey) =>
              artifactIds.find(
                (aId) => database.arts.get(aId)?.slotKey === slotKey
              )
            ),
            weaponId,
            value,
            plot,
          })),
        })
      }
      const builds = mergeBuilds(
        results.map((x) => x.builds),
        maxBuildsToShow
      )
      if (process.env['NODE_ENV'] === 'development')
        console.log('Build Result', builds)

      database.optConfigs.newOrSetGeneratedBuildList(optConfigId, {
        builds: builds.map((build) => ({
          artifactIds: objKeyMap(allArtifactSlotKeys, (slotKey) =>
            build.artifactIds.find(
              (aId) => database.arts.get(aId)?.slotKey === slotKey
            )
          ),
          weaponId,
        })),
        buildDate: Date.now(),
      })

      setTimeout(async () => {
        // Using a ref because a user can cancel the notification while the build is going.
        if (results && notificationRef.current) {
          audio.play()
          if (!tabFocused.current)
            if (
              'Notification' in window &&
              Notification.permission === 'granted'
            )
              new Notification(document.title, {
                body: t('buildCompleted'),
                icon: './favicon.svg',
              })
        }
      }, 100)
    } catch (e) {
      // Worker error, cancelled, printer catches on fire, etc.
      if (e !== cancellationError) {
        console.log('Failed to load worker')
        console.log(e)
        if (e instanceof Error) throwGlobalError(e)
      }

      cancelToken.current()
      status.tested = 0
      status.failed = 0
      status.skipped = 0
      status.total = 0
    } finally {
      clearInterval(statusUpdateTimer)
      setBuildStatus({
        type: 'inactive',
        ...status,
        finishTime: performance.now(),
      })
      if (isSMRef.current)
        setTimeout(
          () => resultsRef.current?.scrollIntoView({ behavior: 'smooth' }),
          100
        )
    }
  }, [
    buildSetting,
    characterKey,
    getFilteredArts,
    database,
    teamId,
    teamCharId,
    gender,
    activeCharKey,
    setChartData,
    maxWorkers,
    loadoutDatum,
    optConfigId,
    t,
    throwGlobalError,
  ])

  const setOptConfig = (config: Partial<OptConfig>) =>
    database.optConfigs.set(optConfigId, config)

  const setPlotBase = useCallback(
    (plotBase: string[] | undefined) => {
      database.optConfigs.set(optConfigId, { plotBase })
      setChartData(undefined)
    },
    [database, optConfigId, setChartData]
  )

  const getGraphBuildLabel = useCallback(
    (index: number) => (
      <Trans t={t} i18nKey="graphBuildLabel" count={index + 1}>
        Graph #{{ count: index + 1 }}
      </Trans>
    ),
    [t]
  )
  const getNormBuildLabel = useCallback((index: number) => `#${index + 1}`, [])

  const slotCounts = useMemo(() => {
    const counts = objKeyMap(allArtifactSlotKeys, () => 0)
    filteredArts.forEach(({ slotKey }) => counts[slotKey]++)
    return counts
  }, [filteredArts])
  const emptySlot =
    !noArtifact &&
    !allowPartial &&
    allArtifactSlotKeys.find((slotKey) => !slotCounts[slotKey])
  const targetReady =
    !!optimizationTarget &&
    !!optimizationTargetNode &&
    // a stat may be 0 now, the right artifacts will raise it
    (isStatPath(optimizationTarget) || !optimizationTargetNode.isEmpty)
  const hasResults = !!builds.length || !!graphBuilds?.length

  const onGenerate = () => {
    if (generatingBuilds) return cancelToken.current()
    generateBuilds()
    // On small screens the results sit below the setup, so bring them into view
    if (isSM) resultsRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const actionBar = (
    <CardThemed
      bgt="light"
      sx={{
        position: 'sticky',
        bottom: { xs: 68, md: 12 },
        zIndex: 5,
        p: 1.25,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        boxShadow: tokens.shadowStrong,
      }}
    >
      <Typography
        variant="body2"
        sx={{ color: emptySlot ? 'warning.main' : 'text.secondary', px: 0.5 }}
      >
        {!optimizationTarget
          ? ts('opt.goalNone')
          : emptySlot
            ? ts('opt.poolSlotEmpty', {
                slot: ta(`slotName.${emptySlot}`),
              })
            : ts('opt.pool', { count: filteredArts.length })}
      </Typography>
      <Button
        fullWidth
        size="large"
        color={generatingBuilds ? 'error' : 'accent'}
        disabled={!generatingBuilds && (!targetReady || !!emptySlot)}
        onClick={onGenerate}
        startIcon={generatingBuilds ? <Close /> : <TrendingUp />}
      >
        {generatingBuilds
          ? ts('opt.stop')
          : builds.length
            ? ts('opt.again')
            : ts('opt.generate')}
      </Button>
    </CardThemed>
  )

  const moreOptions = (
    <Accordion
      disableGutters
      sx={{
        bgcolor: 'contentNormal.main',
        borderRadius: '12px !important',
        '&::before': { display: 'none' },
      }}
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Box>
          <Typography variant="h6" component="h2">
            {ts('opt.advanced')}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {ts('opt.advancedDesc')}
          </Typography>
        </Box>
      </AccordionSummary>
      <AccordionDetails
        sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}
      >
        <Box>
          <Typography sx={{ fontWeight: 600 }}>{t('levelFilter')}</Typography>
          <ArtifactLevelSlider
            levelLow={levelLow}
            levelHigh={levelHigh}
            setLow={(levelLow) => setOptConfig({ levelLow })}
            setHigh={(levelHigh) => setOptConfig({ levelHigh })}
            setBoth={(levelLow, levelHigh) =>
              setOptConfig({ levelLow, levelHigh })
            }
            disabled={generatingBuilds}
          />
        </Box>
        <TextField
          select
          fullWidth
          size="small"
          label={t('mainStat.levelAssTooltip.title')}
          helperText={t('mainStat.levelAssTooltip.desc')}
          value={mainStatAssumptionLevel}
          disabled={generatingBuilds}
          onChange={(e) =>
            setOptConfig({ mainStatAssumptionLevel: Number(e.target.value) })
          }
          sx={{ mt: 0.5 }}
        >
          {assumptionLevels.map((lvl) => (
            <MenuItem key={lvl} value={lvl}>
              {lvl
                ? t('mainStat.assumptionLvl.lvl', { lvl })
                : t('mainStat.assumptionLvl.no')}
            </MenuItem>
          ))}
        </TextField>
        <ExcludeArt
          disabled={generatingBuilds}
          excludedTotal={excludedTotal['in']}
        />
        <Box>
          <UseTeammateArt
            totalTally={teammateBuildTotal['in']}
            useTeammateBuild={useTeammateBuild}
            disabled={generatingBuilds}
          />
          <SwitchRow
            title={t('allowPartial')}
            checked={allowPartial}
            onChange={(allowPartial) => setOptConfig({ allowPartial })}
            disabled={generatingBuilds}
          />
          <SwitchRow
            title={ts('opt.notify')}
            checked={notification}
            onChange={(on) => {
              if (on && 'Notification' in window)
                Notification.requestPermission()
              setnotification(on)
            }}
          />
        </Box>
        <BonusStatsCard />
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <TextField
            select
            fullWidth
            size="small"
            label={ts('opt.showTop')}
            value={maxBuildsToShow}
            disabled={generatingBuilds}
            onChange={(e) =>
              setOptConfig({
                maxBuildsToShow: Number(
                  e.target.value
                ) as OptConfig['maxBuildsToShow'],
              })
            }
          >
            {maxBuildsToShowList.map((v) => (
              <MenuItem key={v} value={v}>
                {v}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            fullWidth
            size="small"
            label={ts('opt.threads')}
            value={maxWorkers}
            disabled={generatingBuilds}
            onChange={(e) => setMaxWorkers(Number(e.target.value))}
          >
            {range(1, Math.max(nativeThreads, maxWorkers))
              .reverse()
              .map((v) => (
                <MenuItem key={v} value={v}>
                  {v}
                </MenuItem>
              ))}
          </TextField>
        </Box>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {ts('opt.threadsHelp')}
        </Typography>
      </AccordionDetails>
    </Accordion>
  )

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          md: 'minmax(330px, 400px) minmax(0, 1fr)',
        },
        gap: 2,
        alignItems: 'start',
      }}
    >
      {/* Setup */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {noArtifact && <NoArtWarning />}
        <WeaponStep />
        <GoalCard
          disabled={generatingBuilds}
          isEmpty={!!optimizationTarget && !targetReady}
        />
        <StepCard title={ts('opt.artifacts')} description={ts('opt.mainHelp')}>
          <MainStatSelectionCard disabled={generatingBuilds} />
          <ArtifactSetConfig disabled={generatingBuilds} />
          <UseEquipped
            disabled={generatingBuilds}
            allowListTotal={allowListTotal['in']}
          />
          <TeamLocksRow locks={locks} disabled={generatingBuilds} />
        </StepCard>
        <StatFilterCard disabled={generatingBuilds} />
        {moreOptions}
        {actionBar}
      </Box>

      {/* Results */}
      <Box
        ref={resultsRef}
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
          minWidth: 0,
          scrollMarginTop: 12,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1,
            minHeight: 40,
          }}
        >
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h5" component="h2">
              {ts('opt.results')}
            </Typography>
            {!!builds.length && !!buildDate && !generatingBuilds && (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {ts('opt.generatedAt', {
                  date: new Date(buildDate).toLocaleString(),
                })}
              </Typography>
            )}
          </Box>
          {hasResults && (
            <>
              <CompareBtn buttonGroupProps={{ size: 'small' }} />
              <Button
                size="small"
                color="secondary"
                disabled={generatingBuilds}
                onClick={() => {
                  setGraphBuilds(undefined)
                  database.optConfigs.newOrSetGeneratedBuildList(optConfigId, {
                    builds: [],
                    buildDate: 0,
                  })
                }}
              >
                {ts('opt.clear')}
              </Button>
            </>
          )}
        </Box>
        <BuildAlert status={buildStatus} />
        {!hasResults && (
          <>
            {!generatingBuilds && (
              <Typography sx={{ color: 'text.secondary' }}>
                {buildDate && !builds.length
                  ? ts('opt.resultsNone')
                  : targetReady
                    ? ts('opt.resultsReady')
                    : ts('opt.resultsEmpty')}
              </Typography>
            )}
            <StepCard title={ts('opt.current')}>
              <CurrentBuild />
            </StepCard>
          </>
        )}
        {graphBuilds && (
          <BuildList
            builds={graphBuilds}
            compareData={compareData}
            reference={data}
            disabled={!!generatingBuilds}
            getLabel={getGraphBuildLabel}
            setBuilds={setGraphBuilds}
            mainStatAssumptionLevel={mainStatAssumptionLevel}
          />
        )}
        <BuildList
          builds={builds}
          compareData={compareData}
          reference={data}
          disabled={!!generatingBuilds}
          getLabel={getNormBuildLabel}
          mainStatAssumptionLevel={mainStatAssumptionLevel}
        />
        {optimizationTarget && (
          <>
            <ScalesWith />
            <ChartCard
              disabled={generatingBuilds || !optimizationTarget}
              plotBase={plotBase}
              setPlotBase={setPlotBase}
              showTooltip={!optimizationTarget}
            />
          </>
        )}
      </Box>
    </Box>
  )
}

const BuildList = memo(function BuildList({
  builds,
  setBuilds,
  compareData,
  reference,
  disabled,
  getLabel,
  mainStatAssumptionLevel,
}: {
  builds: GeneratedBuild[]
  setBuilds?: (builds: GeneratedBuild[] | undefined) => void
  compareData?: UIData
  reference?: UIData
  disabled: boolean
  getLabel: (index: number) => ReactNode
  mainStatAssumptionLevel: number
}) {
  const deleteBuild = useCallback(
    (index: number) => {
      if (setBuilds) {
        const builds_ = [...builds]
        builds_.splice(index, 1)
        setBuilds(builds_)
      }
    },
    [builds, setBuilds]
  )
  // retrive this value because inner calcs depends on this
  const teamCharacterContextValue = useContext(TeamCharacterContext)
  const {
    teamChar: { key: characterKey },
  } = teamCharacterContextValue
  return (
    <Suspense
      fallback={<Skeleton variant="rectangular" width="100%" height={600} />}
    >
      {builds?.map((build, index) => (
        <DataContextWrapper
          key={index + Object.values(build.artifactIds).join()}
          characterKey={characterKey}
          build={build}
          compareData={compareData}
          mainStatAssumptionLevel={mainStatAssumptionLevel}
        >
          <BuildItemWrapper
            index={index}
            label={getLabel(index)}
            build={build}
            disabled={disabled}
            deleteBuild={setBuilds ? deleteBuild : undefined}
            reference={reference}
            mainStatAssumptionLevel={mainStatAssumptionLevel}
          />
        </DataContextWrapper>
      ))}
    </Suspense>
  )
})
const BuildItemWrapper = memo(function BuildItemWrapper({
  index,
  label,
  build,
  disabled,
  deleteBuild,
  mainStatAssumptionLevel,
  reference,
}: {
  index: number
  label: ReactNode
  build: GeneratedBuild
  disabled: boolean
  deleteBuild?: (index: number) => void
  mainStatAssumptionLevel: number
  reference?: UIData
}) {
  const { t } = useTranslation('page_character_optimize')
  const extraButtonsLeft = useMemo(() => {
    return (
      <>
        <CopyTcButton build={build} />
        <CopyBuildButton build={build} />
        {deleteBuild && (
          <Button
            variant="text"
            size="small"
            startIcon={<DeleteForever />}
            onClick={() => deleteBuild(index)}
          >
            {t('removeBuildButton')}
          </Button>
        )}
      </>
    )
  }, [build, deleteBuild, index, t])
  return (
    <BuildDisplayItem
      label={label}
      disabled={disabled}
      extraButtonsLeft={extraButtonsLeft}
      reference={reference}
      mainStatAssumptionLevel={mainStatAssumptionLevel}
    />
  )
})
function CopyTcButton({ build }: { build: GeneratedBuild }) {
  const { t } = useTranslation(['build', 'shell'])
  const [name, setName] = useState('')
  const [showTcPrompt, onShowTcPrompt, OnHideTcPrompt] = useBoolState()

  const database = useDatabase()
  const {
    loadoutDatum,
    teamCharId,
    teamChar: { key: characterKey },
  } = useContext(TeamCharacterContext)

  const toTc = () => {
    const weapon = database.teams.getLoadoutWeapon(loadoutDatum)
    const buildTcId = database.buildTcs.newFromBuild(
      characterKey,
      weapon,
      Object.values(build.artifactIds).map((id) => database.arts.get(id)),
      teamCharId
    )
    if (buildTcId)
      database.buildTcs.set(buildTcId, {
        name,
      })

    setName('')
    OnHideTcPrompt()
  }
  return (
    <>
      <Button
        variant="text"
        size="small"
        startIcon={<Science />}
        onClick={onShowTcPrompt}
      >
        {t('shell:opt.toTheorycraft')}
      </Button>
      {/* TODO: Dialog Wanted to use a Dialog here, but was having some weird issues with closing out of it */}
      <ModalWrapper open={showTcPrompt} onClose={OnHideTcPrompt}>
        <CardThemed>
          <CardHeader
            title={t('createBuildTc.title')}
            action={
              <IconButton onClick={OnHideTcPrompt}>
                <CloseIcon />
              </IconButton>
            }
          />
          <Divider />
          <CardContent
            sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}
          >
            <Typography>{t('createBuildTc.desc')}</Typography>
            <TextField
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              margin="dense"
              label={t('createBuildTc.label')}
              fullWidth
            />
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
              <Button onClick={OnHideTcPrompt}>
                {t('createBuildTc.cancel')}
              </Button>
              <Button color="success" disabled={!name} onClick={toTc}>
                {t('createBuildTc.create')}
              </Button>
            </Box>
          </CardContent>
        </CardThemed>
      </ModalWrapper>
    </>
  )
}
function CopyBuildButton({
  build: { artifactIds, weaponId },
}: {
  build: GeneratedBuild
}) {
  const { t } = useTranslation(['build', 'shell'])
  const [name, setName] = useState('')
  const [showPrompt, onShowPrompt, OnHidePrompt] = useBoolState()

  const database = useDatabase()
  const {
    teamCharId,
    teamChar: { key: characterKey },
  } = useContext(TeamCharacterContext)

  const toLoadout: FormEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault()
    database.builds.new({
      characterKey,
      name,
      artifactIds,
      weaponId,
      srcTeamCharId: teamCharId,
    })

    setName('')
    OnHidePrompt()
  }
  return (
    <>
      <Button
        variant="text"
        size="small"
        startIcon={<CheckroomIcon />}
        onClick={onShowPrompt}
      >
        {t('shell:opt.saveBuild')}
      </Button>
      {/* TODO: Dialog Wanted to use a Dialog here, but was having some weird issues with closing out of it */}
      <ModalWrapper
        open={showPrompt}
        onClose={OnHidePrompt}
        disableRestoreFocus
      >
        <CardThemed>
          <CardHeader
            title={t('createBuildReal.title')}
            action={
              <IconButton onClick={OnHidePrompt}>
                <CloseIcon />
              </IconButton>
            }
          />
          <Divider />
          <CardContent
            sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}
          >
            <Typography>{t('createBuildReal.desc')}</Typography>
            <form onSubmit={toLoadout}>
              <TextField
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                margin="dense"
                label={t('createBuildReal.label')}
                fullWidth
              />
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                <Button onClick={OnHidePrompt}>
                  {t('createBuildReal.cancel')}
                </Button>
                <Button type="submit" color="success" disabled={!name}>
                  {t('createBuildReal.create')}
                </Button>
              </Box>
            </form>
          </CardContent>
        </CardThemed>
      </ModalWrapper>
    </>
  )
}

type Prop = {
  children: React.ReactNode
  characterKey: CharacterKey
  build: GeneratedBuild
  compareData?: UIData
  mainStatAssumptionLevel: number
}
const DataContextWrapper = memo(function DataContextWrapper({
  children,
  characterKey,
  build,
  compareData,
  mainStatAssumptionLevel,
}: Prop) {
  const { artifactIds, weaponId } = build

  const artifacts = useArtifacts(artifactIds)
  const buildsArts = useMemo(
    () => Object.values(artifacts).filter(notEmpty),
    [artifacts]
  )
  const buildWeapon = useWeapon(weaponId)
  const teamData = useTeamData(mainStatAssumptionLevel, buildsArts, buildWeapon)
  const providerValue = useMemo(() => {
    const tdc = teamData?.[characterKey]
    if (!tdc) return undefined
    return { data: tdc.target, teamData, compareData }
  }, [teamData, compareData, characterKey])
  if (!providerValue) return null
  return (
    <DataContext.Provider value={providerValue}>
      {children}
    </DataContext.Provider>
  )
})
