import { SandboxStorage } from '@genshin-optimizer/common/database'
import {
  CloseIcon,
  ContentPasteIcon,
  UploadFileIcon,
} from '@genshin-optimizer/common/svgicons'
import { CardThemed, tokens } from '@genshin-optimizer/common/ui'
import {
  ArtCharDatabase,
  type ImportResult,
  type ImportResultCounter,
  type MergeResultCounter,
} from '@genshin-optimizer/gi/db'
import { DatabaseContext } from '@genshin-optimizer/gi/db-ui'
import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  IconButton,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import type { ChangeEvent, DragEvent } from 'react'
import { useContext, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

type Parsed =
  | { state: 'empty' }
  | { state: 'error'; error: string }
  | {
      state: 'ready'
      importResult: ImportResult
      importedDatabase: ArtCharDatabase
    }

/**
 * Import a GOOD (.json) export from another optimizer, or `given` items that
 * were just scanned.
 */
export function UploadCard({
  index,
  onReplace,
  onClose,
  given,
  startPasting = false,
}: {
  index: number
  onReplace: () => void
  given?: { title: string; desc: string; good: string }
  onClose?: () => void
  /** Open with the box for text instead of a file */
  startPasting?: boolean
}) {
  const { databases, setDatabase } = useContext(DatabaseContext)
  const database = databases[index]
  const { t } = useTranslation(['shell', 'settings'])
  const [data, setData] = useState(given?.good ?? '')
  const [filename, setFilename] = useState('')
  const [pasting, setPasting] = useState(startPasting)
  const [dragging, setDragging] = useState(false)
  // Most files only hold part of an inventory, so nothing is removed unless asked
  const [keepItems, setKeepItems] = useState(true)
  const [keepChars, setKeepChars] = useState(true)
  const [ignoreDups, setIgnoreDups] = useState(false)
  const [saveError, setSaveError] = useState(false)

  const hadItems = !!(database.arts.keys.length || database.weapons.keys.length)

  const parsed = useMemo<Parsed>(() => {
    if (!data.trim()) return { state: 'empty' }
    let good: any
    try {
      good = JSON.parse(data)
    } catch {
      return { state: 'error', error: t('shell:import.notGood') }
    }
    if (!good || typeof good !== 'object' || good.format !== 'GOOD')
      return { state: 'error', error: t('shell:import.notGood') }
    // Dry run against a copy, so nothing changes until the player confirms.
    const copyStorage = new SandboxStorage()
    copyStorage.copyFrom(database.storage)
    const importedDatabase = new ArtCharDatabase(
      (index + 1) as 1 | 2 | 3 | 4,
      copyStorage
    )
    try {
      const importResult = importedDatabase.importGOOD(
        good,
        keepItems,
        keepChars,
        ignoreDups
      )
      if (!importResult)
        return {
          state: 'error',
          error: t('settings:uploadCard.error.goInvalid'),
        }
      return { state: 'ready', importResult, importedDatabase }
    } catch (e) {
      console.error(e)
      return {
        state: 'error',
        error: t('settings:uploadCard.error.goInvalid'),
      }
    }
  }, [data, database, keepItems, keepChars, ignoreDups, index, t])

  const readFile = async (file?: File | null) => {
    if (!file) return
    setFilename(file.name)
    setPasting(false)
    setData(await file.text())
  }
  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    readFile(file)
    e.target.value = '' // allow picking the same file again
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    readFile(e.dataTransfer.files[0])
  }
  const confirm = () => {
    if (parsed.state !== 'ready') return
    const { importedDatabase } = parsed
    try {
      importedDatabase.swapStorage(database)
    } catch (e) {
      // Browser storage is full. Swapping back restores the old inventory.
      console.error(e)
      importedDatabase.swapStorage(database)
      setSaveError(true)
      return
    }
    setDatabase(index, importedDatabase)
    importedDatabase.toExtraLocalDB()
    if (!given) setData('')
    setFilename('')
    onReplace()
  }

  return (
    <CardThemed sx={{ p: { xs: 2, sm: 3 } }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mb: 2 }}>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h5" component="h2">
            {given?.title ?? t('shell:import.title')}
          </Typography>
          <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>
            {given?.desc ?? t('shell:import.desc')}
          </Typography>
        </Box>
        {onClose && (
          <IconButton onClick={onClose} aria-label={t('shell:common.close')}>
            <CloseIcon />
          </IconButton>
        )}
      </Box>

      {given ? null : pasting ? (
        <TextField
          autoFocus
          fullWidth
          multiline
          rows={6}
          label={t('shell:import.pasteLabel')}
          value={data}
          onChange={(e) => {
            setFilename('')
            setData(e.target.value)
          }}
          slotProps={{
            htmlInput: {
              spellCheck: false,
              style: { fontFamily: 'monospace' },
            },
          }}
        />
      ) : (
        <Box
          component="label"
          onDragOver={(e: DragEvent) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 0.5,
            p: { xs: 3, sm: 4 },
            position: 'relative',
            borderRadius: 1.5,
            border: '2px dashed',
            borderColor: dragging ? 'accent.main' : tokens.lineStrong,
            bgcolor: dragging ? tokens.accentSoft : 'transparent',
            cursor: 'pointer',
            textAlign: 'center',
            '&:hover': { borderColor: 'text.secondary' },
            '&:focus-within': { borderColor: 'accent.main' },
          }}
        >
          <Box
            component="input"
            type="file"
            accept=".json,application/json"
            onChange={onPick}
            sx={{
              position: 'absolute',
              opacity: 0,
              width: '1px',
              height: '1px',
              pointerEvents: 'none',
            }}
          />
          <UploadFileIcon sx={{ fontSize: 32, color: 'text.secondary' }} />
          <Typography sx={{ fontWeight: 600, wordBreak: 'break-word' }}>
            {filename || t('shell:import.drop')}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {filename ? t('shell:import.dropAgain') : t('shell:import.browse')}
          </Typography>
        </Box>
      )}
      {!given && (
        <Button
          variant="text"
          size="small"
          startIcon={pasting ? <UploadFileIcon /> : <ContentPasteIcon />}
          onClick={() => {
            setPasting((p) => !p)
            setData('')
            setFilename('')
          }}
          sx={{ mt: 1 }}
        >
          {pasting ? t('shell:import.useFile') : t('shell:import.usePaste')}
        </Button>
      )}

      {parsed.state === 'error' && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {parsed.error}
        </Alert>
      )}
      {saveError && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {t('shell:import.storageFull')}
        </Alert>
      )}
      {parsed.state === 'ready' && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
          <ImportSummary {...parsed} />
          {hadItems && (
            <Box sx={{ display: 'flex', flexDirection: 'column' }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={!keepItems}
                    onChange={(_, checked) => setKeepItems(!checked)}
                  />
                }
                label={t('shell:import.optFullItems')}
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={!keepChars}
                    onChange={(_, checked) => setKeepChars(!checked)}
                  />
                }
                label={t('shell:import.optFullChars')}
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={!ignoreDups}
                    onChange={(_, checked) => setIgnoreDups(!checked)}
                  />
                }
                label={t('shell:import.optMerge')}
              />
            </Box>
          )}
        </Box>
      )}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 3 }}>
        {onClose && (
          <Button onClick={onClose}>{t('shell:common.cancel')}</Button>
        )}
        <Button
          color="accent"
          disabled={parsed.state !== 'ready'}
          data-tour={parsed.state === 'ready' ? 'import' : undefined}
          onClick={confirm}
        >
          {t('shell:import.confirm')}
        </Button>
      </Box>
    </CardThemed>
  )
}

type AnyCounter = MergeResultCounter<any> | ImportResultCounter

function ImportSummary({
  importResult,
  importedDatabase,
}: {
  importResult: ImportResult
  importedDatabase: ArtCharDatabase
}) {
  const { t } = useTranslation(['shell', 'ui', 'settings'])
  const { source, artifacts, weapons, characters } = importResult
  const rows: Array<{ label: string; result: AnyCounter; total: number }> = [
    {
      label: t('ui:tabs.characters'),
      result: characters,
      total: importedDatabase.chars.keys.length,
    },
    {
      label: t('ui:tabs.artifacts'),
      result: artifacts,
      total: importedDatabase.arts.keys.length,
    },
    {
      label: t('ui:tabs.weapons'),
      result: weapons,
      total: importedDatabase.weapons.keys.length,
    },
    {
      label: t('ui:tabs.teams'),
      result: importResult.teams,
      total: importedDatabase.teams.keys.length,
    },
    {
      label: t('ui:tabs.loadouts'),
      result: importResult.teamChars,
      total: importedDatabase.teamChars.keys.length,
    },
    {
      label: t('ui:tabs.builds'),
      result: importResult.builds,
      total: importedDatabase.builds.keys.length,
    },
  ].filter(({ result, total }) => result.import || total)
  const size = (r: AnyCounter, key: 'new' | 'upgraded' | 'remove') =>
    key in r ? ((r as MergeResultCounter<any>)[key]?.length ?? 0) : undefined
  const removed = rows.reduce((a, r) => a + (size(r.result, 'remove') ?? 0), 0)
  const invalid = rows.reduce(
    (a, { result }) =>
      a + ('invalid' in result ? (result.invalid?.length ?? 0) : 0),
    0
  )

  return (
    <>
      <Box sx={{ overflowX: 'auto' }}>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('shell:import.from', { source })}
        </Typography>
        <Table
          size="small"
          sx={{
            '& .MuiTableCell-root': {
              px: { xs: 0.5, sm: 2 },
              fontSize: { xs: 13, sm: 15 },
            },
          }}
        >
          <TableHead>
            <TableRow>
              <TableCell />
              <TableCell align="right">{t('shell:import.inFile')}</TableCell>
              <TableCell align="right">{t('shell:import.new')}</TableCell>
              <TableCell align="right">{t('shell:import.updated')}</TableCell>
              <TableCell align="right">{t('shell:import.removed')}</TableCell>
              <TableCell align="right">{t('shell:import.after')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map(({ label, result, total }) => (
              <TableRow key={label}>
                <TableCell component="th" scope="row">
                  {label}
                </TableCell>
                <TableCell align="right">{result.import}</TableCell>
                <TableCell align="right">{size(result, 'new') ?? ''}</TableCell>
                <TableCell align="right">
                  {size(result, 'upgraded') ?? ''}
                </TableCell>
                <TableCell
                  align="right"
                  sx={
                    size(result, 'remove')
                      ? { color: 'warning.main', fontWeight: 700 }
                      : undefined
                  }
                >
                  {size(result, 'remove') ?? ''}
                </TableCell>
                <TableCell align="right">
                  <strong>{total}</strong>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
      {!!removed && (
        <Alert severity="warning">
          {t('shell:import.willRemove', { count: removed })}
        </Alert>
      )}
      {!!invalid && (
        <Alert severity="info">
          {t('shell:import.skipped', { count: invalid })}
        </Alert>
      )}
    </>
  )
}
