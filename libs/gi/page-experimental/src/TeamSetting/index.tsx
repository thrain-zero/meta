import { useBoolState } from '@genshin-optimizer/common/react-util'
import {
  AddIcon,
  CloseIcon,
  ContentCopyIcon,
  ContentPasteIcon,
  DeleteForeverIcon,
  GroupAddIcon,
} from '@genshin-optimizer/common/svgicons'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type { LoadoutDatum } from '@genshin-optimizer/gi/db'
import { useDatabase, useDBMeta } from '@genshin-optimizer/gi/db-ui'
import { BuildDropdown, LoadoutDropdown } from '@genshin-optimizer/gi/page-team'
import type { dataContextObj, TeamData } from '@genshin-optimizer/gi/ui'
import {
  ActionMenu,
  CharacterMultiSelectionModal,
  CharacterName,
  CharacterSingleSelectionModal,
  CharIconSide,
  EnemyExpandCard,
  TeamDelModal,
} from '@genshin-optimizer/gi/ui'
import type { ButtonProps } from '@mui/material'
import { Box, Button, Grid, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { Suspense, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { TeamCombos } from '../combos/TeamCombos'
import { QuickTeam } from '../quick/QuickTeam'
import { TeamOptimize } from '../teamOptimize/TeamOptimize'
import { OptimizeLinks } from './OptimizeLinks'
import { ResonanceDisplay } from './ResonanceDisplay'
import { TeammateDisplay } from './TeamComponents'
import TeamExportModal from './TeamExportModal'

export default function TeamSetting({
  teamId,
  teamData,
}: {
  teamId: string
  teamData?: TeamData
  buttonProps?: ButtonProps
}) {
  const { t } = useTranslation('page_team')
  const { t: ts } = useTranslation('shell')
  const navigate = useNavigate()
  const database = useDatabase()
  const [show, onShow, onHide] = useBoolState()
  const team = database.teams.get(teamId)!
  const noChars = team.loadoutData.every((id) => !id)

  const onDelNoChars = () => {
    database.teams.remove(teamId)
    navigate('/experimental')
  }

  const onDup = () => {
    const newTeamId = database.teams.duplicate(teamId)
    navigate(`/experimental/${newTeamId}`)
  }
  const [showDel, onShowDel, onHideDel] = useBoolState()
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <TeamExportModal show={show} teamId={teamId} onHide={onHide} />
      <TeamDelModal
        teamId={teamId}
        show={showDel}
        onHide={onHideDel}
        onDel={() => navigate('/experimental')}
      />
      <TeamEditor
        teamId={teamId}
        teamData={teamData}
        actions={
          <ActionMenu
            label={ts('common.more')}
            actions={[
              {
                key: 'export',
                icon: <ContentPasteIcon />,
                label: t('teamSettings.exportBtn'),
                disabled: noChars,
                onClick: onShow,
              },
              {
                key: 'duplicate',
                icon: <ContentCopyIcon />,
                label: t('teamSettings.dupBtn'),
                disabled: noChars,
                onClick: onDup,
              },
              {
                key: 'delete',
                icon: <DeleteForeverIcon />,
                label: t('teamSettings.deleteBtn'),
                danger: true,
                divider: true,
                onClick: noChars ? onDelNoChars : onShowDel,
              },
            ]}
          />
        }
      />
    </Box>
  )
}
const wide = '@container (min-width: 1360px)'
function TeamEditor({
  teamId,
  teamData,
  actions,
}: {
  teamId: string
  teamData?: TeamData
  actions: ReactNode
}) {
  const { t } = useTranslation('page_team')
  const { t: ts } = useTranslation('shell')
  const { t: tk } = useTranslation('teams_gen')
  const database = useDatabase()
  const team = database.teams.get(teamId)!
  const { loadoutData } = team

  const onSelect = (cKey: CharacterKey, selectedIndex: number) => {
    // Make sure character exists
    database.chars.getOrInit(cKey)

    const existingIndex = loadoutData.findIndex(
      (loadoutDatum) =>
        loadoutDatum &&
        database.teamChars.get(loadoutDatum.teamCharId)?.key === cKey
    )
    if (existingIndex < 0) {
      //find the first available teamchar
      let teamCharId = database.teamChars.keys.find(
        (k) => database.teamChars.get(k)!.key === cKey
      )
      // if there is no teamchar, create one.
      if (!teamCharId) teamCharId = database.teamChars.new(cKey)
      database.teams.set(teamId, (team) => {
        if (!teamCharId) return
        team.loadoutData[selectedIndex] = { teamCharId } as LoadoutDatum
      })
    } else {
      if (selectedIndex === existingIndex) return
      if (loadoutData[selectedIndex]) {
        // Already have a teamChar at destination, move to existingIndex
        const existingLoadoutDatum = loadoutData[existingIndex]
        const destinationLoadoutDatum = loadoutData[selectedIndex]
        database.teams.set(teamId, (team) => {
          team.loadoutData[selectedIndex] = existingLoadoutDatum
          // Technically only relevant during single selection so re-selecting a teammate in a different slot
          // simply flips the slots but does not interfere with multi-selection.
          if (
            team.loadoutData[existingIndex]?.teamCharId ===
            existingLoadoutDatum?.teamCharId
          ) {
            team.loadoutData[existingIndex] = destinationLoadoutDatum
          }
        })
      } else if (
        // Only relevant during multi-selection when the teamChar at loadoutData[existingIndex] is moved to
        // selectedIndex due to inserting a different teamChar at existingIndex, but loadoutData[selectedIndex]
        // is undefined. Comparison needs to be done against the team data currently in the database
        // to account for any changes made by selections that have already been processed. This condition should
        // never be true during single selection.
        database.teams.get(teamId)!.loadoutData[existingIndex]?.teamCharId !==
        loadoutData[existingIndex]!.teamCharId
      ) {
        database.teams.set(teamId, (team) => {
          team.loadoutData[selectedIndex] = loadoutData[existingIndex]
        })
      }
    }
  }

  const [charSelectIndex, setCharSelectIndex] = useState(
    undefined as number | undefined
  )
  const onSingleSelect = (cKey: CharacterKey) => {
    if (charSelectIndex === undefined) return
    onSelect(cKey, charSelectIndex)
  }

  const [showQuick, setShowQuick] = useState(false)
  const [showMultiSelect, setShowMultiSelect] = useState(false)
  const onMultiSelect = (cKeys: (CharacterKey | '')[]) => {
    // Condense character key list so there are no empty team slots between characters
    const filteredKeys = cKeys.filter((key) => key !== '')
    for (let i = 0; i < filteredKeys.length; ++i) {
      const key = filteredKeys[i]
      onSelect(key, i)
    }

    const numSlotsEmpty = team.loadoutData.length - filteredKeys.length
    for (let j = 1; j <= numSlotsEmpty; ++j) {
      // If there are empty slots, clear them. Clear in reverse from the last team slot
      // to avoid potentially missing slots due to characters being automatically moved
      // to the first slot.
      database.teams.set(teamId, (team) => {
        team.loadoutData[team.loadoutData.length - j] = undefined
      })
    }
  }

  const characterKeys = loadoutData.flatMap((loadoutDatum) => {
    const key =
      loadoutDatum && database.teamChars.get(loadoutDatum.teamCharId)?.key
    return key ? [key] : []
  })
  const firstTeamCharId = loadoutData[0]?.teamCharId
  const firstTeamCharKey =
    firstTeamCharId && database.teamChars.get(firstTeamCharId)?.key
  const charData = firstTeamCharKey && teamData?.[firstTeamCharKey]
  const charUIData = charData ? charData.target : undefined

  const dataContextValue: dataContextObj | undefined = useMemo(() => {
    if (!teamData || !charUIData) return undefined
    return {
      data: charUIData,
      teamData,
      compareData: undefined,
    }
  }, [charUIData, teamData])
  return (
    <>
      <Suspense fallback={false}>
        <CharacterSingleSelectionModal
          show={!showMultiSelect && charSelectIndex !== undefined}
          onHide={() => setCharSelectIndex(undefined)}
          onSelect={onSingleSelect}
          selectedIndex={charSelectIndex}
          loadoutData={loadoutData}
        />
      </Suspense>
      <Suspense fallback={false}>
        <CharacterMultiSelectionModal
          show={showMultiSelect}
          onHide={() => {
            setShowMultiSelect(false)
          }}
          onSelect={onMultiSelect}
          loadoutData={loadoutData}
        />
      </Suspense>
      {showQuick && (
        <Suspense fallback={null}>
          <QuickTeam teamId={teamId} onClose={() => setShowQuick(false)} />
        </Suspense>
      )}
      {!!characterKeys.length && (
        <TeamOptimize key={teamId} teamId={teamId} teamData={teamData} />
      )}
      <TeamCombos teamId={teamId} teamData={teamData} />
      <Box component="section">
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1,
            mb: 1.5,
          }}
        >
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h5" component="h2">
              {ts('team.members')}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {ts('team.membersHelp')}
            </Typography>
          </Box>
          <Button color="accent" onClick={() => setShowQuick(true)}>
            {ts('experimental.quick.open')}
          </Button>
          <Button
            startIcon={<GroupAddIcon />}
            onClick={() => setShowMultiSelect(true)}
          >
            {tk('quickSetup')}
          </Button>
          {actions}
        </Box>
        <Box sx={{ containerType: 'inline-size' }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr)',
              gap: 2,
              alignItems: 'start',
              // Enough room for a column next to the members
              [wide]: { gridTemplateColumns: 'minmax(0, 4fr) minmax(0, 1fr)' },
            }}
          >
            {!!characterKeys.length && (
              <OptimizeLinks
                teamId={teamId}
                characterKeys={characterKeys}
                sx={{
                  [wide]: {
                    gridArea: '1 / 2',
                    gridTemplateColumns: 'minmax(0, 1fr)',
                  },
                }}
              />
            )}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fill, minmax(min(100%, 270px), 1fr))',
                gap: 2,
                alignItems: 'start',
                [wide]: {
                  gridArea: '1 / 1',
                  gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                },
              }}
            >
              {loadoutData.map((loadoutDatum, ind) =>
                loadoutDatum ? (
                  <CharSelButton
                    index={ind}
                    key={loadoutDatum.teamCharId}
                    teamId={teamId}
                    loadoutDatum={loadoutDatum}
                    onClickChar={() => setCharSelectIndex(ind)}
                    teamData={teamData}
                  />
                ) : (
                  <Button
                    key={ind}
                    onClick={() => setCharSelectIndex(ind)}
                    fullWidth
                    variant="outlined"
                    disabled={!!ind && !loadoutData.some((id) => id)}
                    startIcon={<AddIcon />}
                    sx={{ minHeight: 132, borderStyle: 'dashed' }}
                  >
                    {t('teamSettings.addCharBtn')}
                  </Button>
                )
              )}
            </Box>
          </Box>
        </Box>
      </Box>

      {dataContextValue && (
        <Box component="section">
          <Typography variant="h5" component="h2">
            {ts('team.effects')}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
            {ts('team.effectsHelp')}
          </Typography>
          <Grid container columns={{ xs: 1, md: 2, lg: 3 }} spacing={2}>
            <ResonanceDisplay
              teamId={teamId}
              team={team}
              dataContextValue={dataContextValue}
            />
          </Grid>
        </Box>
      )}

      <Box component="section">
        <Typography variant="h5" component="h2" sx={{ mb: 1.5 }}>
          {ts('team.enemy')}
        </Typography>
        <EnemyExpandCard teamId={teamId} />
      </Box>
    </>
  )
}
function CharSelButton({
  index,
  teamId,
  loadoutDatum,
  teamData,
  onClickChar,
}: {
  index: number
  teamId: string
  loadoutDatum: LoadoutDatum
  teamData?: TeamData
  onClickChar: () => void
}) {
  const { t } = useTranslation('page_team')
  const { t: ts } = useTranslation('shell')
  const database = useDatabase()
  const { teamCharId } = loadoutDatum
  const { key: characterKey } = database.teamChars.get(teamCharId)!
  const { gender } = useDBMeta()
  const onChangeTeamCharId = (teamCharId: string) => {
    database.teams.set(teamId, (team) => {
      team.loadoutData[index] = { teamCharId } as LoadoutDatum
    })
  }
  const onActive = () => {
    // Swap the active with current loadout
    database.teams.set(teamId, (team) => {
      const oldActive = team.loadoutData[0]
      team.loadoutData[0] = loadoutDatum
      team.loadoutData[index] = oldActive
    })
  }

  const onDel = () =>
    database.teams.set(teamId, (team) => {
      team.loadoutData[index] = undefined
    })

  const charData = characterKey && teamData?.[characterKey]
  const charUIData = charData ? charData.target : undefined

  const dataContextValue: dataContextObj | undefined = useMemo(() => {
    if (!teamData || !charUIData) return undefined
    return {
      data: charUIData,
      teamData,
      compareData: undefined,
    }
  }, [charUIData, teamData])

  return (
    <Box sx={{ display: 'flex', gap: 1, flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button
          onClick={onClickChar}
          sx={{ flexGrow: 1 }}
          startIcon={<CharIconSide characterKey={characterKey} />}
        >
          <CharacterName characterKey={characterKey} gender={gender} />
        </Button>
        <Button
          onClick={onDel}
          color="secondary"
          aria-label={ts('team.removeMember')}
          title={ts('team.removeMember')}
          sx={{ p: 1, minWidth: 0 }}
        >
          <CloseIcon />
        </Button>
      </Box>
      <LoadoutDropdown
        teamCharId={teamCharId}
        onChangeTeamCharId={onChangeTeamCharId}
        dropdownBtnProps={{ fullWidth: true }}
      />
      <BuildDropdown
        teamId={teamId}
        loadoutDatum={loadoutDatum}
        dropdownBtnProps={{ fullWidth: true }}
      />
      {index ? (
        <Button onClick={onActive} color="info">
          {t('teamSettings.toFieldBtn')}
        </Button>
      ) : (
        <Button disabled color="info">
          {t('teamSettings.onFieldBtn')}
        </Button>
      )}
      {dataContextValue && (
        <TeammateDisplay
          dataContextValue={dataContextValue}
          teamCharId={teamCharId}
          teamId={teamId}
        />
      )}
    </Box>
  )
}
