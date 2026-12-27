import {
  DownloadIcon,
  VideoCameraIcon,
} from '@genshin-optimizer/common/svgicons'
import { CardThemed, ModalWrapper, tokens } from '@genshin-optimizer/common/ui'
import type { LocationKey } from '@genshin-optimizer/gi/consts'
import { DatabaseContext } from '@genshin-optimizer/gi/db-ui'
import { UploadCard } from '@genshin-optimizer/gi/ui'
import {
  Alert,
  Box,
  Button,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import type { SyntheticEvent } from 'react'
import { useContext, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import type { ErrorKey } from './Choose'
import { ItemList } from './ItemList'
import { Missing } from './Missing'
import type { Question } from './Questions'
import { Questions } from './Questions'
import { readLayout } from './scan/card'
import { missingOf } from './scan/collect'
import type { CustomNames, Renamed } from './scan/custom'
import { allRenamed, guessRenamed } from './scan/custom'
import { wornBy } from './scan/item'
import type { Kind, ScannedItem, ScanResult } from './scan/scan'

/** Counts the names that belong to no character of the game */
function countNames(items: ScannedItem[]) {
  const seen = new Map<string, { count: number; catalyst: boolean }>()
  for (const item of items) {
    const { nickname } = item
    if (!nickname) continue
    const { count = 0, catalyst = false } = seen.get(nickname) ?? {}
    seen.set(nickname, {
      count: count + 1,
      catalyst:
        catalyst ||
        (item.kind === 'weapon' && !!wornBy(item, 'Wanderer').item.location),
    })
  }
  return seen
}

/** The count of artifacts that look just alike can be off by this many */
const slips = 8

/** Copies of an item have the number of its card and a fraction */
const copiesOf = (items: ScannedItem[], card: number) =>
  Math.max(1, items.filter(({ id }) => Math.floor(id) === card).length)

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

function saveFile(text: string, kind: Kind) {
  const url = URL.createObjectURL(
    new Blob([text], { type: 'application/json' })
  )
  const a = document.createElement('a')
  a.href = url
  a.download = `META_${kind}s.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function Results({
  result,
  kind,
  hidden,
  error,
  onMore,
  names,
  onNames,
  onAgain,
  onOther,
}: {
  result: ScanResult
  kind: Kind
  hidden: boolean
  /** What went wrong with an extra recording */
  error: ErrorKey | undefined
  /** Adds another recording to this one */
  onMore: (file: File) => void
  names: CustomNames
  onNames: (names: CustomNames) => void
  onAgain: () => void
  /** Takes the recording along to the other scanner */
  onOther: () => void
}) {
  const { t } = useTranslation('page_scanner')
  const { items: found, unread, bag, low, others } = result
  const { databases, database } = useContext(DatabaseContext)
  const [given] = useState(names)
  const guess = useMemo(
    () => guessRenamed(countNames(found), given),
    [found, given]
  )
  // Who the player says they are
  const [told, setTold] = useState<Record<string, Renamed | ''>>({})
  const wearers = useMemo(() => ({ ...guess.who, ...told }), [guess, told])
  const ask = new Set([...guess.ask].filter((name) => !(name in told)))
  // The ones to look at come first
  const nicknames = Object.keys(guess.who).sort(
    (a, b) => Number(ask.has(b)) - Number(ask.has(a))
  )
  const rename = (name: string, who: Renamed | '') => {
    const next = { ...told, [name]: who }
    // Only one of the names can be the Traveler
    if (who)
      for (const [other, was] of Object.entries(wearers))
        if (other !== name && was === who) next[other] = ''
    setTold(next)
    setAdded(false)
    // Next time it is known from the start
    if (who)
      onNames({
        ...names,
        [who]: name,
        ...(who === 'Wanderer' && { noWanderer: false }),
      })
  }

  const questions = useMemo<Question[]>(
    () =>
      [
        ...found
          // Copies of a weapon share one card, so one answer is enough
          .filter(({ issues, id }) => issues.length && Number.isInteger(id))
          .map((read) => ({ ...read, image: read.image, read })),
        ...unread.map((card) => ({ ...card, issues: [], card })),
      ].sort((a, b) => a.id - b.id),
    [found, unread]
  )
  // What the player filled in. Undefined for a card to leave out.
  const [answers, setAnswers] = useState<
    ReadonlyMap<number, ScannedItem | undefined>
  >(new Map())
  const open = questions.filter(({ id }) => !answers.has(id))
  // Wearers the player changed in the list
  const [moved, setMoved] = useState<ReadonlyMap<number, LocationKey>>(
    new Map()
  )
  const items = useMemo(
    () =>
      found
        .filter(({ issues }) => !issues.length)
        .concat(
          [...answers.values()].flatMap((item) =>
            item
              ? Array.from({ length: copiesOf(found, item.id) }, (_, i) => ({
                  ...item,
                  id: item.id + i / 100,
                }))
              : []
          )
        )
        .sort((a, b) => a.id - b.id)
        .map((item) =>
          item.nickname === undefined
            ? item
            : { ...item, ...wornBy(item, wearers[item.nickname]) }
        )
        .map((item) => {
          const location = moved.get(item.id)
          return location === undefined
            ? item
            : ({ ...item, item: { ...item.item, location } } as ScannedItem)
        }),
    [found, answers, wearers, moved]
  )
  const [left, setLeft] = useState<ReadonlySet<number>>(new Set())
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
  const setWearer = (id: number, location: LocationKey) => {
    const next = new Map(moved).set(id, location)
    const item = items.find((i) => i.id === id)
    // Nobody wears two flowers or holds two weapons
    if (location && item)
      for (const other of items)
        if (
          other.id !== id &&
          other.item.location === location &&
          (other.kind === 'weapon' ||
            (item.kind === 'artifact' &&
              other.item.slotKey === item.item.slotKey))
        )
          next.set(other.id, '')
    setMoved(next)
    setAdded(false)
  }
  const seen = found.length + unread.length
  const { missing, lowMissing, gaps } = missingOf(result)
  const other = kind === 'artifact' ? 'weapon' : 'artifact'

  return (
    <Box
      sx={{
        display: hidden ? 'none' : 'flex',
        flexDirection: 'column',
        gap: 2.5,
      }}
    >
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
        <Typography
          variant="h4"
          component="p"
          sx={{ color: tokens.accentText, mt: 1.5 }}
        >
          {t(`${kind}s`, { count: seen })}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
          {[
            bag !== undefined && t('done.inBag', { bag }),
            low > 0 && t('done.low', { count: low }),
          ]
            .filter(Boolean)
            .join(' ')}
        </Typography>
        {missing > 0 && (
          <Missing
            missing={missing}
            counted={bag !== undefined}
            gaps={gaps}
            items={found}
            kind={kind}
            onMore={onMore}
          />
        )}
        {error && (
          <Alert severity="error" sx={{ mb: 1.5 }}>
            {t(`error.${error}`, { context: kind })}
          </Alert>
        )}
        {bag !== undefined && missing <= 0 && (
          <Alert
            severity={missing || lowMissing > slips ? 'info' : 'success'}
            sx={{ mb: 1.5 }}
          >
            {missing
              ? t('done.more', { count: -missing })
              : lowMissing > slips
                ? t('done.restLow', { count: lowMissing })
                : t(lowMissing ? 'done.allHigh' : 'done.complete')}
          </Alert>
        )}
        {!!open.length && !added && (
          <Alert severity="warning" sx={{ mb: 1.5 }}>
            {t('done.open', { count: open.length })}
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
              <Button component={RouterLink} to={`/${kind}s`}>
                {t(`${kind}.see`)}
              </Button>
            </>
          ) : (
            <Button
              color="accent"
              disabled={!chosen.length}
              onClick={() => setAdding(true)}
            >
              {t(`${kind}.add`, { count: chosen.length })}
            </Button>
          )}
          <Button
            startIcon={<DownloadIcon />}
            disabled={!chosen.length}
            onClick={() => saveFile(toGood(chosen), kind)}
          >
            {t('done.save')}
          </Button>
          <Button startIcon={<VideoCameraIcon />} onClick={onAgain}>
            {t('done.again')}
          </Button>
        </Box>
        {others > 0 && (
          <Alert
            severity="info"
            sx={{ mt: 2 }}
            action={
              <Button
                size="small"
                component={RouterLink}
                to={`/scanner/${other}s`}
                onClick={onOther}
              >
                {t(`${other}.next`)}
              </Button>
            }
          >
            {t(`${other}.also`)}
          </Alert>
        )}
      </CardThemed>
      {!!nicknames.length && (
        <CardThemed sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h5" component="h2">
            {t('wearer.title')}
          </Typography>
          <Typography sx={{ color: 'text.secondary' }}>
            {t(ask.size ? 'wearer.ask' : 'wearer.known')} {t('names.manekin')}
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fill, minmax(min(340px, 100%), 1fr))',
              gap: 2.5,
              mt: 2,
            }}
          >
            {nicknames.map((name) => (
              <Box key={name}>
                <Typography
                  id={`wearer-${name}`}
                  sx={{ fontWeight: 650, mb: 0.75, overflowWrap: 'anywhere' }}
                >
                  {t(ask.has(name) ? 'wearer.who' : 'wearer.name', { name })}
                </Typography>
                <WornCard
                  image={found.find((i) => i.nickname === name)?.image}
                />
                <ToggleButtonGroup
                  exclusive
                  value={wearers[name]}
                  aria-labelledby={`wearer-${name}`}
                  onChange={(_, who: Renamed | '' | null) => {
                    if (who !== null) rename(name, who)
                  }}
                >
                  {([...allRenamed, ''] as const)
                    .filter((who) => who !== 'Wanderer' || !names.noWanderer)
                    .map((who) => (
                      <ToggleButton key={who} value={who}>
                        {t(`wearer.${who || 'other'}`)}
                      </ToggleButton>
                    ))}
                </ToggleButtonGroup>
              </Box>
            ))}
          </Box>
        </CardThemed>
      )}
      <Questions
        questions={open}
        total={questions.length}
        kind={kind}
        onAnswer={(id, item) => {
          setAnswers(new Map(answers).set(id, item))
          setAdded(false)
        }}
      />
      {!!items.length && (
        <ItemList
          title={t('done.list')}
          items={items}
          left={left}
          onToggle={toggle}
          onWearer={setWearer}
        />
      )}
    </Box>
  )
}

/** The bottom of a card, with the face and the name of who wears it */
function WornCard({ image }: { image: string | undefined }) {
  const [band, setBand] = useState<string>()
  if (!image) return null
  return (
    <>
      {!band && (
        <Box
          component="img"
          src={image}
          alt=""
          onLoad={(e: SyntheticEvent<HTMLImageElement>) =>
            setBand(cutBand(e.currentTarget))
          }
          sx={{ display: 'none' }}
        />
      )}
      {band && (
        <Box
          component="img"
          src={band}
          alt=""
          sx={{ display: 'block', maxWidth: '100%', width: 340, mb: 1.5 }}
        />
      )}
    </>
  )
}
/** Finds the yellow band on the picture of a card and cuts it out */
function cutBand(img: HTMLImageElement) {
  const canvas = document.createElement('canvas')
  const { naturalWidth: w, naturalHeight: h } = img
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return undefined
  ctx.drawImage(img, 0, 0)
  const lines = readLayout(ctx.getImageData(0, 0, w, h))?.lines
  const band = lines?.find(({ kind }) => kind === 'equip')
  if (!band) return undefined
  const cut = document.createElement('canvas')
  cut.width = w
  cut.height = band.h
  cut.getContext('2d')?.drawImage(canvas, 0, -band.y)
  return cut.toDataURL()
}
