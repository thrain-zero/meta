import {
  CheckIcon,
  CloseIcon,
  DownloadIcon,
  VideoCameraIcon,
} from '@genshin-optimizer/common/svgicons'
import { CardThemed, ModalWrapper, tokens } from '@genshin-optimizer/common/ui'
import { DatabaseContext } from '@genshin-optimizer/gi/db-ui'
import { PageHeader, UploadCard } from '@genshin-optimizer/gi/ui'
import {
  Alert,
  Box,
  Button,
  LinearProgress,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import type { ChangeEvent, DragEvent } from 'react'
import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import { ItemList } from './ItemList'
import { UnplayableError } from './scan/frames'
import { wornBy } from './scan/item'
import type { ScannedItem, ScanProgress, ScanResult } from './scan/scan'
import { scanVideo } from './scan/scan'

type ErrorKey = 'none' | 'notVideo' | 'unplayable' | 'failed'
type State =
  | { step: 'choose'; error?: ErrorKey }
  | { step: 'scan'; progress?: ScanProgress }
  | { step: 'done'; result: ScanResult }

const videoName = /\.(mp4|m4v|mov|webm|mkv)$/i

export default function PageScanner() {
  const { t } = useTranslation('page_scanner')
  const [state, setState] = useState<State>({ step: 'choose' })
  const running = useRef<AbortController | null>(null)
  useEffect(() => () => running.current?.abort(), [])

  const scan = async (file?: File | null) => {
    if (!file) return
    if (!file.type.startsWith('video/') && !videoName.test(file.name))
      return setState({ step: 'choose', error: 'notVideo' })
    running.current?.abort()
    const controller = new AbortController()
    running.current = controller
    const { signal } = controller
    const show = (next: State) => {
      if (!signal.aborted) setState(next)
    }
    show({ step: 'scan' })
    try {
      const result = await scanVideo(file, signal, (progress) =>
        show({ step: 'scan', progress })
      )
      show(
        result.items.length || result.unread.length
          ? { step: 'done', result }
          : { step: 'choose', error: 'none' }
      )
    } catch (e) {
      if (signal.aborted) return
      console.error(e)
      show({
        step: 'choose',
        error: e instanceof UnplayableError ? 'unplayable' : 'failed',
      })
    }
  }
  const reset = () => {
    running.current?.abort()
    setState({ step: 'choose' })
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <PageHeader title={t('title')} description={t('desc')} />
      {state.step === 'choose' && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              md: 'minmax(0, 6fr) minmax(0, 5fr)',
            },
            gap: 2.5,
            alignItems: 'start',
          }}
        >
          <VideoDrop onFile={scan} error={state.error} />
          <HowTo />
        </Box>
      )}
      {state.step === 'scan' && (
        <Running progress={state.progress} onCancel={reset} />
      )}
      {state.step === 'done' && (
        <Results result={state.result} onAgain={reset} />
      )}
    </Box>
  )
}

function VideoDrop({
  onFile,
  error,
}: {
  onFile: (file?: File | null) => void
  error?: ErrorKey | undefined
}) {
  const { t } = useTranslation('page_scanner')
  const [dragging, setDragging] = useState(false)
  return (
    <CardThemed
      sx={{ p: { xs: 2, sm: 3 }, display: 'flex', flexDirection: 'column' }}
    >
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {t(`error.${error}`)}
        </Alert>
      )}
      <Box
        component="label"
        onDragOver={(e: DragEvent) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e: DragEvent) => {
          e.preventDefault()
          setDragging(false)
          onFile(e.dataTransfer.files[0])
        }}
        sx={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 0.75,
          minHeight: { xs: 200, md: 270 },
          p: 3,
          textAlign: 'center',
          cursor: 'pointer',
          borderRadius: 1.5,
          border: '2px dashed',
          borderColor: dragging ? 'accent.main' : tokens.lineStrong,
          bgcolor: dragging ? tokens.accentSoft : 'transparent',
          '&:hover': { borderColor: 'text.secondary' },
          '&:focus-within': { borderColor: 'accent.main' },
        }}
      >
        <Box
          component="input"
          type="file"
          accept="video/*,.mkv"
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            onFile(e.target.files?.[0])
            e.target.value = '' // allow picking the same file again
          }}
          sx={{
            position: 'absolute',
            opacity: 0,
            width: '1px',
            height: '1px',
            pointerEvents: 'none',
          }}
        />
        <VideoCameraIcon sx={{ fontSize: 48, color: 'accent.main' }} />
        <Typography variant="h6" component="span">
          {t('drop')}
        </Typography>
        <Typography sx={{ color: 'text.secondary' }}>{t('browse')}</Typography>
      </Box>
      <Typography
        variant="body2"
        sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 2 }}
      >
        <CheckIcon color="success" sx={{ fontSize: 20 }} />
        {t('private')}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
        {t('scope')}
      </Typography>
    </CardThemed>
  )
}

function HowTo() {
  const { t } = useTranslation('page_scanner')
  return (
    <CardThemed sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography variant="h5" component="h2" sx={{ mb: 2 }}>
        {t('how.title')}
      </Typography>
      <Box
        component="ol"
        sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 2 }}
      >
        {(['language', 'open', 'click', 'weapons'] as const).map((key, i) => (
          <Box component="li" key={key} sx={{ display: 'flex', gap: 1.5 }}>
            <Box
              aria-hidden
              sx={{
                flexShrink: 0,
                width: 30,
                height: 30,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 700,
                bgcolor: tokens.tile,
                color: tokens.tileInk,
              }}
            >
              {i + 1}
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 650 }}>
                {t(`how.${key}.title`)}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {t(`how.${key}.text`)}
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 2 }}>
        {t('tools')}
      </Typography>
    </CardThemed>
  )
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

function Running({
  progress,
  onCancel,
}: {
  progress: ScanProgress | undefined
  onCancel: () => void
}) {
  const { t } = useTranslation('page_scanner')
  const watched = !!progress && progress.time >= progress.duration
  // Watching the video is most of the work, the last cards are the rest
  const value = !progress
    ? 0
    : 95 * Math.min(1, progress.time / (progress.duration || 1)) +
      (watched ? (5 * progress.read) / Math.max(1, progress.seen) : 0)
  return (
    <CardThemed
      sx={{
        p: { xs: 2, sm: 3 },
        width: '100%',
        maxWidth: 860,
        mx: 'auto',
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'center', sm: 'stretch' },
        gap: 3,
      }}
    >
      <CardPreview card={progress?.card} />
      <Box
        sx={{
          flexGrow: 1,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
        }}
      >
        <Typography variant="h5" component="h2" aria-live="polite">
          {t(!progress ? 'run.start' : watched ? 'run.finish' : 'run.watch')}
        </Typography>
        <LinearProgress
          variant={progress ? 'determinate' : 'indeterminate'}
          value={value}
          aria-label={t('run.watch')}
          sx={{
            height: 8,
            borderRadius: 4,
            '& .MuiLinearProgress-bar': { bgcolor: 'accent.main' },
          }}
        />
        <Typography
          variant="body2"
          sx={{ color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}
        >
          {clock(progress?.time ?? 0)} / {clock(progress?.duration ?? 0)}
        </Typography>
        <Box sx={{ display: 'flex', gap: 4, my: 1 }}>
          <Count kind="artifacts" count={progress?.artifacts ?? 0} />
          <Count kind="weapons" count={progress?.weapons ?? 0} />
        </Box>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('run.keepOpen')}
        </Typography>
        <Box sx={{ mt: 'auto' }}>
          <Button startIcon={<CloseIcon />} onClick={onCancel}>
            {t('run.cancel')}
          </Button>
        </Box>
      </Box>
    </CardThemed>
  )
}

function Count({
  kind,
  count,
}: {
  kind: 'artifacts' | 'weapons'
  count: number
}) {
  const { t } = useTranslation('page_scanner')
  return (
    <Typography
      variant="h5"
      component="p"
      sx={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {t(kind, { count })}
    </Typography>
  )
}

/** The card that is being looked at right now */
function CardPreview({ card }: { card: HTMLCanvasElement | undefined }) {
  const { t } = useTranslation('page_scanner')
  const ref = useRef<HTMLCanvasElement>(null)
  // The scanner draws on its canvas all the time, so copy on every render
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (card && ctx) ctx.drawImage(card, 0, 0, 250, 445)
  })
  return (
    <Box
      sx={{
        position: 'relative',
        flexShrink: 0,
        width: 180,
        height: 320,
        overflow: 'hidden',
        borderRadius: 1.5,
        bgcolor: tokens.surfaceSunken,
        border: `1px solid ${tokens.line}`,
      }}
    >
      <Box
        component="canvas"
        ref={ref}
        width={250}
        height={445}
        aria-hidden
        sx={{
          width: '100%',
          height: '100%',
          display: card ? 'block' : 'none',
        }}
      />
      {!card && (
        <Typography
          variant="body2"
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            p: 2,
            textAlign: 'center',
            color: 'text.secondary',
          }}
        >
          {t('run.waiting')}
        </Typography>
      )}
    </Box>
  )
}

type Wearer = 'Traveler' | 'Wanderer' | ''
/** Only the Wanderer holds a catalyst, and most players renamed the Traveler */
const likelyWearer = (items: ScannedItem[], name: string): Wearer =>
  items.some(
    (item) =>
      item.nickname === name &&
      item.kind === 'weapon' &&
      wornBy(item, 'Wanderer').item.location
  )
    ? 'Wanderer'
    : 'Traveler'

function toGood(items: ScannedItem[]) {
  const artifacts = items.flatMap((i) => (i.kind === 'artifact' ? i.item : []))
  const weapons = items.flatMap((i) => (i.kind === 'weapon' ? i.item : []))
  return JSON.stringify({
    format: 'GOOD',
    version: 3,
    source: 'META video scanner',
    ...(artifacts.length && { artifacts }),
    ...(weapons.length && { weapons }),
  })
}

function saveFile(text: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: 'application/json' })
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'META_scan.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Results({
  result: { items: found, unread, bag },
  onAgain,
}: {
  result: ScanResult
  onAgain: () => void
}) {
  const { t } = useTranslation('page_scanner')
  const { databases, database } = useContext(DatabaseContext)
  const nicknames = useMemo(
    () => [...new Set(found.flatMap(({ nickname }) => nickname ?? []))],
    [found]
  )
  const [wearers, setWearers] = useState<Record<string, Wearer>>(() =>
    Object.fromEntries(
      nicknames.map((name) => [name, likelyWearer(found, name)])
    )
  )
  const items = useMemo(
    () =>
      found.map((item) =>
        item.nickname === undefined
          ? item
          : { ...item, ...wornBy(item, wearers[item.nickname]) }
      ),
    [found, wearers]
  )
  const [left, setLeft] = useState<ReadonlySet<number>>(
    // Leave out items that may be something else altogether
    () =>
      new Set(items.filter((i) => i.issues.includes('name')).map((i) => i.id))
  )
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(false)
  const chosen = useMemo(
    () => items.filter(({ id }) => !left.has(id)),
    [items, left]
  )
  const toggle = (id: number) => {
    const next = new Set(left)
    if (!next.delete(id)) next.add(id)
    setLeft(next)
    setAdded(false)
  }
  const count = (kind: ScannedItem['kind']) =>
    items.filter((i) => i.kind === kind).length
  const kinds = (['artifact', 'weapon'] as const).filter(count)
  const gaps = kinds.map((kind) => count(kind) - (bag[kind] ?? Number.NaN))
  const check = gaps.some((gap) => gap > 0)
    ? 'more'
    : gaps.some((gap) => gap < 0)
      ? 'fewer'
      : gaps.length && gaps.every((gap) => gap === 0)
        ? 'complete'
        : undefined
  const unsure = items.filter(({ issues }) => issues.length)
  const sure = items.filter(({ issues }) => !issues.length)

  return (
    <>
      <ModalWrapper open={adding} onClose={() => setAdding(false)}>
        <UploadCard
          index={Math.max(0, databases.indexOf(database))}
          given={{
            title: t('importTitle'),
            desc: t('importDesc'),
            good: toGood(chosen),
          }}
          onClose={() => setAdding(false)}
          onReplace={() => {
            setAdding(false)
            setAdded(true)
          }}
        />
      </ModalWrapper>
      <CardThemed sx={{ p: { xs: 2, sm: 3 } }}>
        <Typography variant="h5" component="h2">
          {t('done.title')}
        </Typography>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            columnGap: 4,
            rowGap: 0.5,
            my: 1.5,
          }}
        >
          {kinds.map((kind) => (
            <Box key={kind}>
              <Typography
                variant="h4"
                component="p"
                sx={{ color: tokens.accentText }}
              >
                {t(`${kind}s`, { count: count(kind) })}
              </Typography>
              {bag[kind] !== undefined && (
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {t('done.inBag', { bag: bag[kind] })}
                </Typography>
              )}
            </Box>
          ))}
        </Box>
        {check && (
          <Alert
            severity={check === 'complete' ? 'success' : 'info'}
            sx={{ mb: 1.5 }}
          >
            {t(`done.${check}`)}
          </Alert>
        )}
        {added && (
          <Alert severity="success" sx={{ mb: 1.5 }}>
            {t('added')}
          </Alert>
        )}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
          {added ? (
            <>
              <Button color="accent" component={RouterLink} to="/optimize">
                {t('toOptimize')}
              </Button>
              <Button component={RouterLink} to="/artifacts">
                {t('toArtifacts')}
              </Button>
            </>
          ) : (
            <Button
              color="accent"
              disabled={!chosen.length}
              onClick={() => setAdding(true)}
            >
              {t('done.add', { count: chosen.length })}
            </Button>
          )}
          <Button
            startIcon={<DownloadIcon />}
            disabled={!chosen.length}
            onClick={() => saveFile(toGood(chosen))}
          >
            {t('done.save')}
          </Button>
          <Button startIcon={<VideoCameraIcon />} onClick={onAgain}>
            {t('done.again')}
          </Button>
        </Box>
      </CardThemed>
      {nicknames.map((name) => (
        <CardThemed key={name} sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h5" component="h2" id={`wearer-${name}`}>
            {t('wearer.title', { name })}
          </Typography>
          <Typography sx={{ color: 'text.secondary', mb: 1.5 }}>
            {t('wearer.desc')}
          </Typography>
          <ToggleButtonGroup
            exclusive
            value={wearers[name]}
            aria-labelledby={`wearer-${name}`}
            onChange={(_, wearer: Wearer | null) => {
              if (wearer === null) return
              setWearers({ ...wearers, [name]: wearer })
              setAdded(false)
            }}
          >
            {(['Traveler', 'Wanderer', ''] as const).map((wearer) => (
              <ToggleButton key={wearer} value={wearer}>
                {t(`wearer.${wearer || 'other'}`)}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </CardThemed>
      ))}
      {!!unsure.length && (
        <ItemList
          title={`${t('done.check')} (${unsure.length})`}
          description={t('done.checkDesc')}
          items={unsure}
          left={left}
          onToggle={toggle}
        />
      )}
      {!!unread.length && (
        <CardThemed sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h5" component="h2">
            {t('done.unread', { count: unread.length })}
          </Typography>
          <Typography sx={{ color: 'text.secondary', mb: 1.5 }}>
            {t('done.unreadDesc')}
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
              gap: 1.5,
            }}
          >
            {unread.map(({ id, image }) => (
              <Box
                key={id}
                component="img"
                src={image}
                alt=""
                loading="lazy"
                sx={{ width: '100%', borderRadius: 1 }}
              />
            ))}
          </Box>
        </CardThemed>
      )}
      {!!sure.length && (
        <ItemList
          title={t(unsure.length ? 'done.all' : 'done.list')}
          items={sure}
          left={left}
          onToggle={toggle}
        />
      )}
    </>
  )
}
