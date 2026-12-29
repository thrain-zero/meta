import { CheckIcon } from '@genshin-optimizer/common/svgicons'
import { CardThemed, tokens } from '@genshin-optimizer/common/ui'
import { clamp } from '@genshin-optimizer/common/util'
import { Alert, Box, Button, Slider, Typography } from '@mui/material'
import type { KeyboardEvent, PointerEvent } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ErrorKey } from './Choose'
import { clock } from './Running'
import { UnplayableError } from './scan/frames'
import { isLow } from './scan/ocr'
import type { Rect } from './scan/pixels'
import type { Preview, Sight } from './scan/preview'
import {
  cutPlace,
  findMoment,
  findPlace,
  firstRect,
  look,
  openPicture,
  openPreview,
  snapPlace,
} from './scan/preview'
import type { Place } from './scan/scan'

/** The frame covers the top of a card, which every item has */
const frameAspect = 1.1
const corners = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: 1, y: 1 },
] as const
type Corner = (typeof corners)[number]
type Drag = { from: Rect; x: number; y: number; corner?: Corner }

/**
 * Shows a picture of the video with a frame on the item card. The frame is put
 * there automatically, and the player can move it when that went wrong. Does
 * the same for a screenshot, without the times.
 */
export function LineUp({
  file,
  still,
  busy,
  onStart,
  onBack,
}: {
  file: File
  /** The file is a screenshot */
  still?: boolean
  busy?: boolean
  /** Without a place the scanner keeps looking for the card by itself */
  onStart: (place: Place | undefined, canvas: HTMLCanvasElement) => void
  onBack: (error?: ErrorKey) => void
}) {
  const { t } = useTranslation('page_scanner')
  const texts = still ? 'shot.line' : 'line'
  const Shell = still ? Box : CardThemed
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [preview, setPreview] = useState<Preview>()
  const [searching, setSearching] = useState(true)
  const [time, setTime] = useState(0)
  const [size, setSize] = useState({ width: 16, height: 9 })
  const [place, setPlace] = useState<Place>()
  const [sight, setSight] = useState<Sight>()
  const [moved, setMoved] = useState(false)
  const drag = useRef<Drag>()
  const seek = useRef<{ busy: boolean; next?: number }>({ busy: false })
  const back = useRef(onBack)
  back.current = onBack

  const see = useCallback((next: Place) => {
    setPlace(next)
    if (canvas.current) setSight(look(canvas.current, next))
  }, [])

  useEffect(() => {
    let over = false
    let opened: Preview | undefined
    const open = async () => {
      opened = await (still ? openPicture : openPreview)(file)
      if (over || !canvas.current) return opened.close()
      let moment: Awaited<ReturnType<typeof findMoment>>
      if (still) {
        await opened.show(0, canvas.current)
        const place = findPlace(canvas.current) ?? cutPlace(canvas.current)
        if (place) moment = { time: 0, place }
      } else moment = await findMoment(opened, canvas.current, () => over)
      if (over || !canvas.current) return
      const { width, height } = canvas.current
      setSize({ width, height })
      setTime(moment?.time ?? 0)
      if (!moment && !still) await opened.show(0, canvas.current)
      if (over) return
      see(moment?.place ?? { rect: firstRect(width, height) })
      setPreview(opened)
      setSearching(false)
    }
    open().catch((e) => {
      if (over) return
      console.error(e)
      back.current(e instanceof UnplayableError ? 'unplayable' : 'failed')
    })
    return () => {
      over = true
      opened?.close()
    }
  }, [file, still, see])

  /** Goes to another moment. Only the latest one counts while it is busy. */
  const goTo = async (next: number) => {
    setTime(next)
    if (!preview || !canvas.current) return
    const { current } = seek
    current.next = next
    if (current.busy) return
    current.busy = true
    try {
      while (current.next !== undefined) {
        const to = current.next
        current.next = undefined
        await preview.show(to, canvas.current)
      }
      const found = moved ? undefined : findPlace(canvas.current)
      if (found) see(found)
      else
        setPlace((now) => {
          if (now && canvas.current) setSight(look(canvas.current, now))
          return now
        })
    } finally {
      current.busy = false
    }
  }

  const ratio = size.height / size.width
  const keepInside = ({ x, y, w }: Rect): Rect => {
    const width = clamp(w, 0.06, Math.min(1, ratio / frameAspect))
    return {
      x: clamp(x, 0, 1 - width),
      y: clamp(y, 0, ratio - width * frameAspect),
      w: width,
      h: width * frameAspect,
    }
  }
  const move = (rect: Rect) => {
    setMoved(true)
    setPlace({ rect: keepInside(rect) })
  }
  const settle = (rect: Rect) => {
    if (canvas.current) see(snapPlace(canvas.current, rect))
  }
  const onDown = (e: PointerEvent, corner?: Corner) => {
    if (!place) return
    e.preventDefault()
    e.stopPropagation()
    stage.current?.setPointerCapture(e.pointerId)
    drag.current = {
      from: place.rect,
      x: e.clientX,
      y: e.clientY,
      ...(corner && { corner }),
    }
  }
  const onMove = (e: PointerEvent) => {
    const width = stage.current?.clientWidth
    if (!drag.current || !width) return
    const { from, corner } = drag.current
    const dx = (e.clientX - drag.current.x) / width
    const dy = (e.clientY - drag.current.y) / width
    if (!corner) return move({ ...from, x: from.x + dx, y: from.y + dy })
    // The opposite corner stays where it is
    const grow = corner.x ? dx : -dx
    const w = Math.max(0.06, from.w + grow)
    move({
      x: corner.x ? from.x : from.x + from.w - w,
      y: corner.y ? from.y : from.y + (from.w - w) * frameAspect,
      w,
      h: w * frameAspect,
    })
  }
  const onUp = () => {
    if (!drag.current) return
    drag.current = undefined
    if (place && moved) settle(place.rect)
  }
  const onKey = (e: KeyboardEvent) => {
    if (!place) return
    const step = e.shiftKey ? 0.01 : 0.002
    const { x, y, w, h } = place.rect
    const to = {
      ArrowLeft: { x: x - step, y, w, h },
      ArrowRight: { x: x + step, y, w, h },
      ArrowUp: { x, y: y - step, w, h },
      ArrowDown: { x, y: y + step, w, h },
      '+': { x, y, w: w + step, h },
      '-': { x, y, w: w - step, h },
    }[e.key]
    if (!to) return
    e.preventDefault()
    setMoved(true)
    // Exactly where the player wants it, so without pulling it to the card
    const rect = keepInside(to)
    see({ ...place, rect })
  }

  const layout = sight?.layout
  const status = searching
    ? 'searching'
    : !layout
      ? 'none'
      : layout.kind !== 'artifact'
        ? 'other'
        : still && isLow(layout)
          ? 'low'
          : 'ready'
  const px = (share: number) => `${share * 100}%`

  return (
    <Shell sx={still ? undefined : { p: { xs: 2, sm: 3 } }}>
      <Typography variant={still ? 'h6' : 'h5'} component="h2">
        {t('line.title')}
      </Typography>
      <Typography sx={{ color: 'text.secondary', mb: 2 }}>
        {t(`${texts}.desc`)}
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'minmax(0, 1fr) 230px',
          },
          gap: { xs: 2, md: 3 },
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Box
            ref={stage}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            sx={{
              position: 'relative',
              overflow: 'hidden',
              borderRadius: 1.5,
              bgcolor: tokens.surfaceSunken,
              aspectRatio: `${size.width} / ${size.height}`,
              maxHeight: '70vh',
              maxWidth: `calc(70vh * ${size.width / size.height})`,
              mx: 'auto',
            }}
          >
            <Box
              component="canvas"
              ref={canvas}
              aria-hidden
              sx={{ display: 'block', width: '100%', height: '100%' }}
            />
            {!searching && place && (
              <Box
                role="group"
                tabIndex={0}
                aria-label={t('line.frame')}
                onPointerDown={(e: PointerEvent) => onDown(e)}
                onKeyDown={onKey}
                sx={{
                  position: 'absolute',
                  left: px(place.rect.x),
                  top: px(place.rect.y / ratio),
                  width: px(place.rect.w),
                  aspectRatio: `1 / ${frameAspect}`,
                  cursor: 'move',
                  touchAction: 'none',
                  border: '3px solid',
                  borderColor:
                    status === 'ready' ? 'success.main' : 'warning.main',
                  borderRadius: 0.5,
                  // Everything but the card steps back
                  boxShadow: '0 0 0 200vmax #0008',
                  '&:focus-visible': {
                    outline: '3px solid #fff',
                    outlineOffset: 2,
                  },
                }}
              >
                {/* Where the title ends and the stats begin */}
                {[0.118, 0.575].map((y) => (
                  <Box
                    key={y}
                    sx={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: px(y / frameAspect),
                      borderTop: '1px dashed #fffc',
                    }}
                  />
                ))}
                {corners.map((corner) => (
                  <Box
                    key={`${corner.x}${corner.y}`}
                    onPointerDown={(e: PointerEvent) => onDown(e, corner)}
                    sx={{
                      position: 'absolute',
                      left: px(corner.x),
                      top: px(corner.y),
                      width: 36,
                      height: 36,
                      m: '-18px',
                      display: 'grid',
                      placeItems: 'center',
                      touchAction: 'none',
                      cursor:
                        corner.x === corner.y ? 'nwse-resize' : 'nesw-resize',
                      '&::after': {
                        content: '""',
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        bgcolor: '#fff',
                        boxShadow: '0 0 0 2px #0009',
                      },
                    }}
                  />
                ))}
              </Box>
            )}
          </Box>
          {!still && (
            <Box
              sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 1.5 }}
            >
              <Typography
                variant="body2"
                sx={{
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                }}
              >
                {clock(time)} / {clock(preview?.duration ?? 0)}
              </Typography>
              <Slider
                value={time}
                min={0}
                max={Math.max(0.1, (preview?.duration ?? 0) - 0.05)}
                step={0.05}
                disabled={searching}
                aria-label={t('line.time')}
                getAriaValueText={clock}
                onChange={(_, value) => void goTo(value as number)}
              />
            </Box>
          )}
        </Box>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
            minWidth: 0,
          }}
        >
          <Typography sx={{ fontWeight: 650 }}>{t('line.sees')}</Typography>
          <Seen sight={sight} />
          <Alert
            severity={status === 'ready' ? 'success' : 'info'}
            icon={status === 'ready' ? <CheckIcon /> : undefined}
            aria-live="polite"
            sx={{ flexWrap: 'nowrap' }}
          >
            {t(
              status === 'searching' || status === 'ready'
                ? `line.${status}`
                : `${texts}.${status}`
            )}
          </Alert>
          <Button
            color="accent"
            disabled={searching || busy || (still && status !== 'ready')}
            onClick={() =>
              canvas.current &&
              onStart(
                still || (moved && layout) ? place : undefined,
                canvas.current
              )
            }
          >
            {t(busy ? 'shot.line.busy' : `${texts}.start`)}
          </Button>
          {moved && (
            <Button
              onClick={() => {
                setMoved(false)
                if (!canvas.current) return
                const found =
                  findPlace(canvas.current) ??
                  (still ? cutPlace(canvas.current) : undefined)
                if (found) see(found)
              }}
            >
              {t('line.auto')}
            </Button>
          )}
          <Button onClick={() => onBack()}>{t(`${texts}.back`)}</Button>
        </Box>
      </Box>
    </Shell>
  )
}

/** The card in the frame, with a mark on every line of text that was found */
function Seen({ sight }: { sight: Sight | undefined }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx || !sight) return
    const { card, layout } = sight
    ctx.drawImage(card, 0, 0)
    ctx.strokeStyle = '#1f9d63'
    ctx.lineWidth = 4
    for (const { x, y, w, h } of layout?.lines ?? []) ctx.strokeRect(x, y, w, h)
  }, [sight])
  return (
    <Box
      component="canvas"
      ref={ref}
      width={500}
      height={760}
      aria-hidden
      sx={{
        width: { xs: 180, md: '100%' },
        borderRadius: 1,
        border: `1px solid ${tokens.line}`,
        bgcolor: tokens.surfaceSunken,
      }}
    />
  )
}
