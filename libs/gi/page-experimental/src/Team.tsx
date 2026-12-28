import { useTitle } from '@genshin-optimizer/common/ui'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { charKeyToLocGenderedCharKey } from '@genshin-optimizer/gi/consts'
import type { GeneratedBuild } from '@genshin-optimizer/gi/db'
import type { CharacterContextObj } from '@genshin-optimizer/gi/db-ui'
import {
  CharacterContext,
  DatabaseContext,
  TeamCharacterContext,
  type TeamCharacterContextObj,
  useBuildTc,
  useCharacter,
  useDatabase,
  useDBMeta,
  useTeam,
  useTeamChar,
} from '@genshin-optimizer/gi/db-ui'
import type {
  BuildTcContexObj,
  SetBuildTcAction,
} from '@genshin-optimizer/gi/page-team'
import {
  BuildTcContext,
  CharacterContent,
} from '@genshin-optimizer/gi/page-team'
import {
  type ChartData,
  DataContext,
  type dataContextObj,
  FormulaDataWrapper,
  GraphContext,
  type GraphContextObj,
  OptTargetWrapper,
  useTeamDataNoContext,
} from '@genshin-optimizer/gi/ui'
import { Box, Skeleton } from '@mui/material'
import {
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import {
  Navigate,
  Route,
  Routes,
  useMatch,
  useNavigate,
  useParams,
} from 'react-router-dom'
import { ReadyCombos } from './combos/ComboCards'
import {
  useCharacterFinder,
  useComboMembers,
  useCountReactions,
  useForgetOldCombos,
  useTypedCombos,
} from './combos/hooks'
import type { ReadyCombo } from './combos/readyCombos'
import { getReadyCombos } from './combos/readyCombos'
import { hasTrial, trialDatabase } from './combos/trialDatabase'
import { typedGoals } from './combos/typedCombos'
import TeamCharacterSelector from './TeamCharacterSelector'
import TeamSetting from './TeamSetting'

export function Team() {
  const database = useDatabase()
  const { teamId } = useParams<{ teamId?: string }>()
  useForgetOldCombos()
  const invalidKey = !teamId || !database.teams.keys.includes(teamId)

  // An edit is triggered whenever a team gets opened even if no edits are done
  useEffect(() => {
    if (invalidKey) return
    database.teams.set(teamId, { lastEdit: Date.now() })
  }, [teamId, database.teams, invalidKey])

  if (invalidKey) return <Navigate to="/experimental" />

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
      }}
    >
      <Suspense
        fallback={<Skeleton variant="rectangular" width="100%" height={1000} />}
      >
        {teamId && <Page teamId={teamId} />}
      </Suspense>
    </Box>
  )
}

const fallback = <Skeleton variant="rectangular" width="100%" height={1000} />
// Stored per teamCharId
const chartDataAll: Record<string, ChartData> = {}
const graphBuildAll: Record<string, GeneratedBuild[]> = {}

function Page({ teamId }: { teamId: string }) {
  const database = useDatabase()
  const navigate = useNavigate()
  const { gender } = useDBMeta()

  const team = useTeam(teamId)!
  const { loadoutData } = team
  // use the current URL as the "source of truth" for characterKey and tab.
  const {
    params: { characterKey: characterKeyRaw },
  } = useMatch({ path: '/experimental/:teamId/:characterKey', end: false }) ?? {
    params: {},
  }
  const {
    params: { tab },
  } = useMatch({ path: '/experimental/:teamId/:characterKey/:tab' }) ?? {
    params: {},
  }

  // validate characterKey
  const loadoutDatum = useMemo(() => {
    const loadoutDatum = loadoutData.find(
      (loadoutDatum) =>
        loadoutDatum?.teamCharId &&
        database.teamChars.get(loadoutDatum.teamCharId)?.key === characterKeyRaw
    )

    return loadoutDatum
  }, [loadoutData, database.teamChars, characterKeyRaw])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [])
  useEffect(() => {
    if (!loadoutDatum) navigate('', { replace: true })
  }, [loadoutDatum, navigate])

  const teamCharId = loadoutDatum?.teamCharId
  const characterKey = database.teamChars.get(teamCharId)?.key

  const teamChar = useTeamChar(teamCharId ?? '')

  const { t } = useTranslation([
    'charNames_gen',
    'page_character',
    'page_team',
    'tooltips_gen',
    'sheet_gen',
    'shell',
  ])

  useTitle(
    useMemo(() => {
      const charName = characterKey
        ? t(
            `charNames_gen:${charKeyToLocGenderedCharKey(characterKey, gender)}`
          )
        : t('page_team:teamSettings.tab.team')
      const tabName = tab
        ? t(`page_character:tabs.${tab}`)
        : characterKey
          ? t('page_character:tabs.setting')
          : tab
      return tabName
        ? `${team.name} - ${charName} - ${tabName}`
        : `${team.name} - ${charName}`
    }, [t, team.name, characterKey, gender, tab])
  )

  const teamCharacterContextValue: TeamCharacterContextObj | undefined =
    useMemo(() => {
      if (!teamCharId || !teamChar || !loadoutDatum) return undefined
      return {
        teamId,
        team,
        teamCharId,
        teamChar,
        loadoutDatum,
      }
    }, [teamId, team, teamCharId, teamChar, loadoutDatum])

  // The combos exist on this page only, see `trialDatabase`
  const databaseContext = useContext(DatabaseContext)
  const { combos: typedCombos } = useTypedCombos(teamId)
  const membersData = useTeamDataNoContext(
    characterKey && typedCombos.length ? teamId : '',
    ''
  )
  const members = useComboMembers(teamId, membersData)
  const find = useCharacterFinder(members.map(({ key }) => key))
  useCountReactions(teamId, characterKey ? typedCombos : [], members, find)
  const typed = useMemo(
    () =>
      characterKey
        ? typedGoals(typedCombos, characterKey, members, find, (index) =>
            t('shell:experimental.typed.name', { number: index + 1 })
          )
        : [],
    [typedCombos, characterKey, members, find, t]
  )
  const trialContext = useMemo(() => {
    const combos = characterKey
      ? [...typed, ...getReadyCombos(characterKey)]
      : []
    const { database } = databaseContext
    if (!teamCharId || !(combos.length || hasTrial(database, teamCharId)))
      return databaseContext
    return {
      ...databaseContext,
      database: trialDatabase(database, teamCharId, combos),
    }
  }, [databaseContext, teamCharId, characterKey, typed])

  return (
    <Box sx={{ display: 'flex', gap: 2, flexDirection: 'column' }}>
      <TeamCharacterSelector
        teamId={teamId}
        characterKey={characterKey}
        tab={tab}
      />
      <Box>
        <DatabaseContext.Provider value={trialContext}>
          <TeamDataContent
            teamId={teamId}
            teamCharacterContextValue={teamCharacterContextValue}
            tab={tab}
            typed={typed}
          />
        </DatabaseContext.Provider>
      </Box>
    </Box>
  )
}
function TeamDataContent({
  teamId,
  teamCharacterContextValue,
  tab,
  typed,
}: {
  teamId: string
  teamCharacterContextValue: TeamCharacterContextObj | undefined
  tab?: string
  typed: ReadyCombo[]
}) {
  const { teamCharId, teamChar } = teamCharacterContextValue ?? {}
  const teamData = useTeamDataNoContext(teamId, teamCharId ?? '')
  const { target: charUIData } = (teamChar && teamData?.[teamChar.key]) ?? {}

  const dataContextValue: dataContextObj | undefined = useMemo(() => {
    if (!teamData || !charUIData) return undefined
    return {
      data: charUIData,
      teamData,
      compareData: undefined,
    }
  }, [charUIData, teamData])

  if (!teamCharacterContextValue)
    return <TeamSetting teamId={teamId} teamData={teamData} />
  if (!dataContextValue) return fallback
  return (
    <TeamCharacterContext.Provider value={teamCharacterContextValue}>
      <DataContext.Provider value={dataContextValue}>
        <InnerContent tab={tab} typed={typed} />
      </DataContext.Provider>
    </TeamCharacterContext.Provider>
  )
}
function InnerContent({ tab, typed }: { tab?: string; typed: ReadyCombo[] }) {
  const database = useDatabase()
  const {
    teamCharId,
    teamChar: { key: characterKey },
    loadoutDatum,
  } = useContext(TeamCharacterContext)
  const character = useCharacter(characterKey as CharacterKey)
  const CharacterContextValue: CharacterContextObj | undefined = useMemo(
    () =>
      character && {
        character,
      },
    [character]
  )

  const [chartData, setChartDataState] = useState<ChartData | undefined>(
    chartDataAll[teamCharId]
  )
  const [graphBuilds, setGraphBuildState] = useState<
    GeneratedBuild[] | undefined
  >(graphBuildAll[teamCharId])
  useEffect(() => {
    setChartDataState(chartDataAll[teamCharId])
    setGraphBuildState(graphBuildAll[teamCharId])
  }, [teamCharId, setChartDataState, setGraphBuildState])

  const graphContextValue: GraphContextObj | undefined = useMemo(() => {
    return {
      chartData,
      setChartData: (data) => {
        if (data) chartDataAll[teamCharId] = data
        else delete chartDataAll[teamCharId]
        setChartDataState(data)
      },
      graphBuilds,
      setGraphBuilds: (data) => {
        if (data) graphBuildAll[teamCharId] = data
        else delete graphBuildAll[teamCharId]
        setGraphBuildState(data)
      },
    }
  }, [
    teamCharId,
    chartData,
    graphBuilds,
    setChartDataState,
    setGraphBuildState,
  ])
  const buildTc = useBuildTc(loadoutDatum.buildTcId)!
  const setBuildTc = useCallback(
    (data: SetBuildTcAction) => {
      database.buildTcs.set(loadoutDatum.buildTcId, data)
    },
    [loadoutDatum.buildTcId, database]
  )
  const buildTCContextObj = useMemo(
    () =>
      ({
        buildTc: loadoutDatum.buildType === 'tc' ? buildTc : undefined,
        setBuildTc,
      }) as BuildTcContexObj,
    [buildTc, loadoutDatum.buildType, setBuildTc]
  )
  if (!CharacterContextValue) return fallback
  return (
    <CharacterContext.Provider value={CharacterContextValue}>
      <BuildTcContext.Provider value={buildTCContextObj}>
        <GraphContext.Provider value={graphContextValue}>
          <FormulaDataWrapper>
            <OptTargetWrapper>
              <Routes>
                <Route path=":characterKey">
                  <Route
                    path="*"
                    index
                    element={
                      <CharacterContent
                        key={`${characterKey}${loadoutDatum.teamCharId}${loadoutDatum.buildType === 'tc' ? loadoutDatum.buildTcId : loadoutDatum.buildId}`}
                        tab={tab}
                        aboveOptimize={<ReadyCombos typed={typed} />}
                      />
                    }
                  />
                </Route>
              </Routes>
            </OptTargetWrapper>
          </FormulaDataWrapper>
        </GraphContext.Provider>
      </BuildTcContext.Provider>
    </CharacterContext.Provider>
  )
}
