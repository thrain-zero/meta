import { CardThemed, tokens } from '@genshin-optimizer/common/ui'
import type {
  ArtifactRarity,
  ArtifactSetKey,
  ArtifactSlotKey,
  LocationKey,
  MainStatKey,
  SubstatKey,
} from '@genshin-optimizer/gi/consts'
import {
  allArtifactSlotKeys,
  allSubstatKeys,
  artMaxLevel,
  artSlotMainKeys,
} from '@genshin-optimizer/gi/consts'
import { validateArtifact } from '@genshin-optimizer/gi/db'
import type { IArtifact } from '@genshin-optimizer/gi/good'
import { KeyMap } from '@genshin-optimizer/gi/keymap'
import {
  ArtifactSetAutocomplete,
  LocationAutocomplete,
} from '@genshin-optimizer/gi/ui'
import { getSubstatRolls } from '@genshin-optimizer/gi/util'
import type { SxProps, Theme } from '@mui/material'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  LinearProgress,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material'
import type { FormEvent, ReactNode } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Issue, SubstatRow } from './scan/item'
import type { ScannedItem, UnreadCard } from './scan/scan'

/** A card the scanner is not sure about, for the player to complete */
export type Question = {
  id: number
  time: number
  image: string | undefined
  issues: Issue[]
  /** What was read. Nothing when the card made no sense at all. */
  read?: ScannedItem
  card?: UnreadCard
}

/** Goes through the cards that could not be read for certain, one by one. */
export function Questions({
  questions,
  total,
  onAnswer,
}: {
  questions: Question[]
  total: number
  /** Without an item the card is left out */
  onAnswer: (id: number, item?: ScannedItem) => void
}) {
  const { t } = useTranslation('page_scanner')
  // Put off for later: goes to the end of the line
  const [later, setLater] = useState<number[]>([])
  const order = [
    ...questions.filter(({ id }) => !later.includes(id)),
    ...later.flatMap((id) => questions.filter((q) => q.id === id)),
  ]
  const question = order[0]
  if (!question) return null
  const done = total - questions.length
  const props = {
    question,
    onAnswer: (item?: ScannedItem) => onAnswer(question.id, item),
    onLater:
      questions.length > 1
        ? () =>
            setLater([...later.filter((id) => id !== question.id), question.id])
        : undefined,
  }
  return (
    <CardThemed sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography variant="h5" component="h2">
        {t('ask.title', { count: questions.length })}
      </Typography>
      <Typography sx={{ color: 'text.secondary' }}>{t('ask.desc')}</Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, my: 1.5 }}>
        <LinearProgress
          variant="determinate"
          value={(100 * done) / total}
          aria-label={t('ask.progress', { n: done + 1, total })}
          sx={{
            flexGrow: 1,
            height: 6,
            borderRadius: 3,
            '& .MuiLinearProgress-bar': { bgcolor: 'accent.main' },
          }}
        />
        <Typography
          variant="body2"
          sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
        >
          {t('ask.progress', { n: done + 1, total })}
        </Typography>
      </Box>
      <ArtifactForm key={question.id} {...props} />
    </CardThemed>
  )
}

type FormProps = {
  question: Question
  /** For a single artifact, which the player always has a look at */
  texts?: { good: string; save: string; skip: string }
  onAnswer: (item?: ScannedItem) => void
  onLater?: (() => void) | undefined
}

/** The picture of the card next to its fields */
function Sheet({
  question: { image, issues, read },
  texts,
  children,
  error,
  ready,
  onSave,
  onAnswer,
  onLater,
}: Omit<FormProps, 'onAnswer'> & {
  children: ReactNode
  error?: string | undefined
  ready: boolean
  onSave: () => void
  onAnswer: () => void
}) {
  const { t } = useTranslation('page_scanner')
  return (
    <Box
      component="form"
      onSubmit={(e: FormEvent) => {
        e.preventDefault()
        if (ready) onSave()
      }}
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          sm: '260px minmax(0, 1fr)',
        },
        gap: { xs: 2, sm: 3 },
        alignItems: 'start',
      }}
    >
      <Box
        component="img"
        src={image}
        alt={t('ask.picture')}
        sx={{
          width: '100%',
          maxWidth: 320,
          mx: 'auto',
          // The set's description is of no use here
          aspectRatio: '500 / 800',
          objectFit: 'cover',
          objectPosition: 'top',
          borderRadius: 1.5,
          border: `1px solid ${tokens.line}`,
        }}
      />
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.75 }}>
        {read && !issues.length && texts ? (
          <Alert severity="success">{texts.good}</Alert>
        ) : (
          <Alert severity="warning">
            {read
              ? t('ask.unsure', {
                  what: issues.map((i) => t(`issue.${i}`)).join(', '),
                })
              : t('ask.unread')}
          </Alert>
        )}
        {children}
        {error && <Alert severity="error">{error}</Alert>}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 0.5 }}>
          <Button type="submit" color="accent" disabled={!ready}>
            {texts?.save ?? t('ask.save')}
          </Button>
          <Button onClick={() => onAnswer()}>
            {texts?.skip ?? t('ask.skip')}
          </Button>
          {onLater && <Button onClick={onLater}>{t('ask.later')}</Button>}
        </Box>
      </Box>
    </Box>
  )
}

/** Marks a field the scanner is not sure about */
const doubt = (on: boolean): SxProps<Theme> =>
  on
    ? {
        '& .MuiOutlinedInput-notchedOutline': {
          borderColor: 'warning.main',
          borderWidth: 2,
        },
      }
    : {}
const fields = {
  display: 'grid',
  gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '1fr 1fr' },
  gap: 1.5,
}
const whole = (text: string) => (/^\d+$/.test(text) ? Number(text) : Number.NaN)

/** Only HP, ATK and DEF come both with and without a percent sign */
const statName = (key: MainStatKey | SubstatKey) =>
  `${KeyMap.getStr(key)}${/^(hp|atk|def)_$/.test(key) ? '%' : ''}`

type Row = { key: SubstatKey | ''; value: string; off: boolean; sure: boolean }
const toRow = ({ key, value, unactivated, sure }: SubstatRow): Row => ({
  key,
  value: key ? String(value) : '',
  off: unactivated,
  sure,
})
const emptyRow: Row = { key: '', value: '', off: false, sure: true }

export function ArtifactForm({
  question,
  texts,
  onAnswer,
  onLater,
}: FormProps) {
  const { t } = useTranslation(['page_scanner', 'artifact'])
  const { read: old, card, issues } = question
  const rarity = (old?.item.rarity ??
    card?.layout.rarity ??
    5) as ArtifactRarity
  const [setKey, setSetKey] = useState<ArtifactSetKey | ''>(
    old?.item.setKey ?? ''
  )
  const [slotKey, setSlotKey] = useState<ArtifactSlotKey | ''>(
    old?.item.slotKey ?? ''
  )
  // A wild guess is easily overlooked, so the player picks this one
  const [mainStatKey, setMainStatKey] = useState<MainStatKey | ''>(
    old && !issues.includes('mainStat') ? old.item.mainStatKey : ''
  )
  const [level, setLevel] = useState(
    old && !issues.includes('level') ? String(old.item.level) : ''
  )
  const [rows, setRows] = useState<Row[]>(() => {
    const known = (old?.rows ?? []).map(toRow).slice(0, 4)
    return [...known, ...Array(4 - known.length).fill(emptyRow)]
  })
  const [location, setLocation] = useState<LocationKey>(
    old?.item.location ?? ''
  )
  const mainKeys: readonly MainStatKey[] = slotKey
    ? artSlotMainKeys[slotKey]
    : []
  // Without one line to blame, all of them may be wrong
  const allUnsure =
    issues.includes('substats') && rows.every(({ sure }) => sure)
  const setRow = (n: number, change: Partial<Row>) =>
    setRows(rows.map((row, i) => (i === n ? { ...row, ...change } : row)))
  const fits = ({ key, value }: Row) =>
    !key || getSubstatRolls(key, Number(value), rarity).length > 0

  const maxLevel = artMaxLevel[rarity]
  const filled = rows.filter(({ key }) => key)
  const complete =
    !!setKey &&
    !!slotKey &&
    !!mainStatKey &&
    whole(level) <= maxLevel &&
    filled.every(({ value }) => Number(value) > 0)
  const toStat = ({ key, value }: Row) => ({ key, value: Number(value) })
  const off = filled.filter((row) => row.off).map(toStat)
  const { layout } = card ?? {}
  const item = complete
    ? ({
        lock: layout?.lock ?? false,
        ...(layout?.marked && { astralMark: true }),
        ...(layout?.elixir && { elixirCrafted: true }),
        ...old?.item,
        setKey,
        slotKey,
        rarity,
        level: whole(level),
        mainStatKey,
        substats: filled.filter((row) => !row.off).map(toStat),
        unactivatedSubstats: off,
        location,
      } as IArtifact)
    : undefined
  const possible = !item || !!validateArtifact(item)

  return (
    <Sheet
      question={question}
      texts={texts}
      onLater={onLater}
      onAnswer={() => onAnswer()}
      ready={!!item && possible}
      error={possible ? undefined : t('ask.impossible')}
      onSave={() => {
        if (!item) return
        const { nickname } = old ?? {}
        onAnswer({
          item,
          rows: [],
          issues: [],
          id: question.id,
          time: question.time,
          ...(nickname && !location && { nickname }),
          ...(question.image && { image: question.image }),
        })
      }}
    >
      <Box sx={fields}>
        <ArtifactSetAutocomplete
          size="small"
          label={t('ask.set')}
          artSetKey={setKey}
          setArtSetKey={setSetKey}
          sx={doubt(!old || issues.includes('name'))}
        />
        <TextField
          select
          size="small"
          label={t('ask.slot')}
          value={slotKey}
          sx={doubt(!old || issues.includes('name'))}
          onChange={(e) => {
            const slot = e.target.value as ArtifactSlotKey
            const keys: readonly MainStatKey[] = artSlotMainKeys[slot]
            setSlotKey(slot)
            if (!mainStatKey || !keys.includes(mainStatKey))
              setMainStatKey(keys.length === 1 ? keys[0] : '')
          }}
        >
          {allArtifactSlotKeys.map((key) => (
            <MenuItem key={key} value={key}>
              {t(`artifact:slotName.${key}`)}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label={t('issue.mainStat')}
          value={mainStatKey}
          disabled={!slotKey}
          sx={doubt(!old || issues.includes('mainStat'))}
          onChange={(e) => setMainStatKey(e.target.value as MainStatKey)}
        >
          {mainKeys.map((key) => (
            <MenuItem key={key} value={key}>
              {statName(key)}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          size="small"
          label={t('ask.level', { max: maxLevel })}
          value={level}
          error={!!level && !(whole(level) <= maxLevel)}
          sx={doubt(!old || issues.includes('level'))}
          onChange={(e) => setLevel(e.target.value.trim())}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
        />
      </Box>
      <Typography sx={{ fontWeight: 650, mt: 0.5 }}>
        {t('issue.substats')}
      </Typography>
      {rows.map((row, n) => (
        <Box
          key={n.toString()}
          sx={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 3fr) minmax(0, 2fr)',
            columnGap: 1,
            alignItems: 'start',
          }}
        >
          <TextField
            select
            size="small"
            label={t('ask.substat', { n: n + 1 })}
            value={row.key}
            sx={doubt(allUnsure || !row.sure)}
            onChange={(e) =>
              setRow(n, { key: e.target.value as SubstatKey | '' })
            }
          >
            <MenuItem value="">{t('ask.empty')}</MenuItem>
            {allSubstatKeys.map((key) => (
              <MenuItem key={key} value={key}>
                {statName(key)}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            size="small"
            label={t('ask.value')}
            value={row.value}
            disabled={!row.key}
            sx={doubt(allUnsure || !row.sure)}
            onChange={(e) =>
              setRow(n, { value: e.target.value.replace(',', '.').trim() })
            }
            helperText={
              row.value && !fits(row) ? t('ask.unusualValue') : undefined
            }
            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
          />
          {!!row.key && whole(level) < 4 && n >= 2 && (
            <FormControlLabel
              sx={{ gridColumn: '1 / -1' }}
              control={
                <Checkbox
                  size="small"
                  checked={row.off}
                  onChange={(_, off) => setRow(n, { off })}
                />
              }
              label={t('ask.unactivated')}
            />
          )}
        </Box>
      ))}
      <Wearer
        location={location}
        onChange={setLocation}
        unsure={issues.includes('location')}
      />
    </Sheet>
  )
}

function Wearer({
  location,
  onChange,
  unsure,
}: {
  location: LocationKey
  onChange: (location: LocationKey) => void
  unsure: boolean
}) {
  const { t } = useTranslation('page_scanner')
  return (
    <Box sx={doubt(unsure)}>
      <Typography sx={{ fontWeight: 650, mb: 0.75 }}>
        {t('issue.location')}
      </Typography>
      <LocationAutocomplete location={location} setLocation={onChange} />
    </Box>
  )
}
