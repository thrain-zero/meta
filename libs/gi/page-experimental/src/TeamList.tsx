import {
  useDataEntryBase,
  useDataManagerValues,
} from '@genshin-optimizer/common/database-ui'
import {
  AddIcon,
  ExpandMoreIcon,
  GroupsIcon,
  UploadIcon,
} from '@genshin-optimizer/common/svgicons'
import { tokens, useTitle } from '@genshin-optimizer/common/ui'
import { filterFunction, sortFunction } from '@genshin-optimizer/common/util'
import {
  teamSortKeys,
  validateCustomMultiTarget,
} from '@genshin-optimizer/gi/db'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import {
  CharacterAvatar,
  CharacterMultiAutocomplete,
  EmptyState,
  InfiniteGrid,
  PageHeader,
  SearchField,
  SortControl,
  TeamCard,
} from '@genshin-optimizer/gi/ui'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material'
import { Suspense, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  addToTeam,
  typedCombosOf,
  useCharacterFinder,
  useForgetOldCombos,
} from './combos/hooks'
import { readCombo } from './combos/notation'
import { exampleCombo } from './combos/typedCombos'
import { QuickTeam } from './quick/QuickTeam'
import { teamFilterConfigs, teamSortConfigs, teamSortMap } from './TeamSort'

export function TeamList() {
  const { t } = useTranslation([
    'shell',
    'ui',
    'page_team',
    'page_teams',
    // Loaded up front so that searching and sorting by name works
    'charNames_gen',
  ])
  const database = useDatabase()
  const location = useLocation()
  useTitle()

  // Other pages can hand over a team to import
  const handedOver = location.state?.openImportModal
    ? String(location.state.teamData ?? '')
    : undefined
  const [importing, setImporting] = useState(handedOver !== undefined)

  const display = useDataEntryBase(database.displayTeam)
  const { sortType, ascending, charKeys } = display
  const [searchTerm, setSearchTerm] = useState(display.searchTerm)
  const name = useDeferredValue(searchTerm)
  useEffect(() => {
    database.displayTeam.set({ searchTerm: name })
  }, [database, name])

  const teams = useDataManagerValues(database.teams)
  const teamIds = useMemo(
    () =>
      teams &&
      database.teams.keys
        .filter(filterFunction({ charKeys, name }, teamFilterConfigs(database)))
        .sort((a, b) =>
          sortFunction(
            teamSortMap[sortType],
            ascending,
            teamSortConfigs()
          )(database.teams.get(a)!, database.teams.get(b)!)
        ),
    [teams, database, charKeys, name, sortType, ascending]
  )
  const reset = () => {
    setSearchTerm('')
    database.displayTeam.set({ charKeys: [] })
  }
  const importButton = (
    <Button startIcon={<UploadIcon />} onClick={() => setImporting(true)}>
      {t('shell:teams.import')}
    </Button>
  )
  // A small window for a new team (without `teamId`) or an existing one
  const [quick, setQuick] = useState<{ teamId?: string }>()
  const addTeam = () => setQuick({})
  useForgetOldCombos()

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <ImportTeamDialog
        open={importing}
        onClose={() => setImporting(false)}
        initialData={handedOver}
      />
      <PageHeader
        title={t('shell:nav.experimental')}
        description={t('shell:experimental.desc')}
        actions={
          <>
            {importButton}
            <Button color="accent" startIcon={<AddIcon />} onClick={addTeam}>
              {t('shell:teams.add')}
            </Button>
          </>
        }
      />
      {quick && (
        <Suspense fallback={null}>
          <QuickTeam
            teamId={quick.teamId}
            onClose={() => setQuick(undefined)}
          />
        </Suspense>
      )}
      <TeamFromCombo />
      {teams.length ? (
        <>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 1.5,
            }}
          >
            <SearchField
              value={searchTerm}
              onChange={setSearchTerm}
              label={t('shell:teams.search')}
              sx={{ width: { xs: '100%', sm: 240 } }}
            />
            <CharacterMultiAutocomplete
              teamIds={teamIds}
              charKeys={charKeys}
              setCharKey={(charKeys) => database.displayTeam.set({ charKeys })}
              acProps={{
                size: 'small',
                sx: { flex: '1 1 260px', maxWidth: { sm: 420 } },
              }}
            />
            <Typography
              variant="body2"
              aria-live="polite"
              sx={{ color: 'text.secondary', flexGrow: 1 }}
            >
              {t('shell:list.teams', { count: teamIds.length })}
            </Typography>
            <SortControl
              sortKeys={teamSortKeys}
              value={sortType}
              onChange={(sortType) => database.displayTeam.set({ sortType })}
              ascending={ascending}
              onChangeAsc={(ascending) =>
                database.displayTeam.set({ ascending })
              }
            />
          </Box>
          {teamIds.length ? (
            <InfiniteGrid
              ids={teamIds}
              minWidth={270}
              itemHeight={210}
              renderItem={(teamId) => (
                <TeamCard
                  teamId={teamId}
                  onClick={() => setQuick({ teamId })}
                />
              )}
            />
          ) : (
            <EmptyState
              title={t('shell:list.none')}
              actions={
                <Button onClick={reset}>{t('shell:filters.reset')}</Button>
              }
            >
              {t('shell:list.noneBody')}
            </EmptyState>
          )}
        </>
      ) : (
        <EmptyState
          icon={<GroupsIcon />}
          title={t('shell:teams.empty')}
          actions={
            <Button color="accent" startIcon={<AddIcon />} onClick={addTeam}>
              {t('shell:teams.add')}
            </Button>
          }
        >
          {t('shell:teams.emptyBody')}
        </EmptyState>
      )}
    </Box>
  )
}

/** Makes a team of the characters in a typed combo */
function TeamFromCombo() {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const navigate = useNavigate()
  const find = useCharacterFinder([])
  const [text, setText] = useState('')
  const characters = [
    ...new Set(
      readCombo(text, find).flatMap(({ character }) => character ?? [])
    ),
  ]
  const makeTeam = () => {
    const teamId = database.teams.new()
    addToTeam(database, teamId, characters)
    typedCombosOf(database).set(teamId, [])
    typedCombosOf(database).add(teamId, text)
    navigate(`/experimental/${teamId}`)
  }
  return (
    <Accordion
      disableGutters
      elevation={0}
      sx={{
        bgcolor: 'background.paper',
        borderRadius: 1.5,
        border: `1px solid ${tokens.line}`,
        '&::before': { display: 'none' },
      }}
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography variant="h6" component="h2">
          {t('experimental.typed.title')}
        </Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Typography
          variant="body2"
          sx={{ color: 'text.secondary', mb: 1.5, maxWidth: '80ch' }}
        >
          {t('experimental.typed.listDesc')}
        </Typography>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
            gap: 1.5,
          }}
        >
          <TextField
            multiline
            label={t('experimental.typed.combo')}
            placeholder={exampleCombo}
            value={text}
            onChange={(e) => setText(e.target.value)}
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: { spellCheck: false, autoCapitalize: 'off' },
            }}
            sx={{ flex: '1 1 320px', minWidth: 0 }}
          />
          <Button
            color="accent"
            disabled={!characters.length}
            onClick={makeTeam}
          >
            {t('experimental.typed.makeTeam')}
          </Button>
        </Box>
        {!!text.trim() && (
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 1,
              mt: 1.5,
            }}
          >
            {characters.map((key) => (
              <CharacterAvatar key={key} characterKey={key} size={40} />
            ))}
            {!characters.length && (
              <Typography variant="body2" sx={{ color: 'warning.main' }}>
                {t('experimental.typed.nobody')}
              </Typography>
            )}
          </Box>
        )}
      </AccordionDetails>
    </Accordion>
  )
}

function ImportTeamDialog({
  open,
  onClose,
  initialData = '',
}: {
  open: boolean
  onClose: () => void
  initialData?: string
}) {
  const { t } = useTranslation(['shell', 'page_team', 'page_teams'])
  const database = useDatabase()
  const navigate = useNavigate()
  const [data, setData] = useState(initialData)
  const [error, setError] = useState('')

  const importTeam = () => {
    try {
      const team = JSON.parse(data)
      if (validateCustomMultiTarget(team))
        return setError(t('page_team:importForm.error.multiOpt'))
      const teamId =
        Array.isArray(team?.loadoutData) && database.teams.import(team)
      if (!teamId) return setError(t('shell:teams.importFailed'))
      setData('')
      setError('')
      onClose()
      navigate(`/experimental/${teamId}`)
    } catch (e) {
      console.error(e)
      setError(t('shell:teams.importFailed'))
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{t('shell:teams.import')}</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography sx={{ color: 'text.secondary' }}>
          {t('page_team:importForm.desc')}
        </Typography>
        <TextField
          autoFocus
          fullWidth
          multiline
          rows={5}
          label={t('shell:import.pasteLabel')}
          value={data}
          onChange={(e) => {
            setData(e.target.value)
            setError('')
          }}
        />
        {error && <Alert severity="error">{error}</Alert>}
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose}>{t('shell:common.cancel')}</Button>
        <Button color="accent" disabled={!data.trim()} onClick={importTeam}>
          {t('shell:teams.import')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
