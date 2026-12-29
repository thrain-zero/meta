import {
  ExpandMoreIcon,
  SportsEsportsIcon,
} from '@genshin-optimizer/common/svgicons'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import { tour, useTour } from '@genshin-optimizer/gi/ui'
import { Button, IconButton, Snackbar } from '@mui/material'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { mobileNavHeight } from '../shell/MobileNav'
import { Hand } from './Hand'
import type { Layout } from './place'
import { corner, layout } from './place'
import type { Step } from './steps'
import { stages, stepFor } from './steps'
import styles from './Tour.module.css'

/** Time to look at the page before it gets dark */
const patience = 1400
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

const isShown = (element: Element) => {
  const { width, height } = element.getBoundingClientRect()
  return width > 0 && height > 0
}
const findPlace = (place: string) =>
  [...document.querySelectorAll<HTMLElement>(`[data-tour="${place}"]`)].find(
    isShown
  )
/** Where the bar at the top of the page ends */
const barEnd = () =>
  [...document.querySelectorAll('header')]
    .find(isShown)
    ?.getBoundingClientRect().bottom ?? 0
const hasModal = () =>
  [
    ...document.querySelectorAll(
      '.MuiModal-root:not(.MuiModal-hidden):not([data-tour="quick"])'
    ),
  ].some(isShown)
const canFocus =
  'a[href], button:not(:disabled), input:not(:disabled), textarea, select, [tabindex="0"]'

/**
 * Leads new players from the home page to their first team: the page gets dark
 * except for one spot, and a hand points at it. It starts by itself only for
 * players who have nothing in META yet and never saw it.
 */
export function Tour() {
  const { is } = useTour()
  const database = useDatabase()
  const { pathname } = useLocation()
  const { t } = useTranslation('shell')
  const [waited, setWaited] = useState(false)
  const [left, setLeft] = useState(false)
  const isNew =
    is === undefined &&
    pathname === '/' &&
    ![database.arts, database.chars, database.weapons].some(
      ({ keys }) => keys.length
    )
  useEffect(() => {
    if (!isNew) return
    const timer = setTimeout(() => setWaited(true), patience)
    return () => clearTimeout(timer)
  }, [isNew])
  return (
    <>
      {(is === 'on' || (isNew && waited)) && (
        <Guide
          onLeave={() => {
            tour.skip()
            setLeft(true)
          }}
        />
      )}
      <Snackbar
        open={left}
        autoHideDuration={7000}
        onClose={() => setLeft(false)}
        message={t('tour.left')}
      />
    </>
  )
}

function Guide({ onLeave }: { onLeave: () => void }) {
  const { t } = useTranslation('shell')
  const { seen } = useTour()
  const database = useDatabase()
  const { pathname } = useLocation()
  const [step, setStep] = useState<Step>()
  const [small, setSmall] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const dark = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const hand = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)

  const look = useCallback(() => {
    const next = stepFor(
      {
        path: pathname.replace(/\/+$/, '') || '/',
        hasArtifacts: !!database.arts.keys.length,
        hasRoster:
          !!database.chars.keys.length && !!database.weapons.keys.length,
        hasTeams: !!findPlace('teams'),
        modal: hasModal(),
        has: (place) => !!findPlace(place),
      },
      seen
    )
    // To find the team again when its window closes
    if (findPlace('quick') && findPlace('member')) tour.see('opened')
    setStep((step) =>
      JSON.stringify(step) === JSON.stringify(next) ? step : next
    )
  }, [database, pathname, seen])
  useEffect(() => {
    look()
    const timer = setInterval(look, 150)
    return () => clearInterval(timer)
  }, [look])

  const { id, target, stage, button } = step ?? {}
  const pointed = !!target && button !== 'next' && button !== 'finish'

  /** Brings the place on the screen */
  const show = useCallback(() => {
    const element = target && findPlace(target)
    if (!element) return
    const { height } = element.getBoundingClientRect()
    element.style.scrollMarginTop = `${barEnd() + 12}px`
    element.scrollIntoView({
      block: height > innerHeight * 0.6 ? 'start' : 'center',
      behavior: calm.matches ? 'auto' : 'smooth',
    })
  }, [target])
  useEffect(() => {
    show()
    // The player may be typing beside the small card
    if (target) card.current?.focus({ preventScroll: true })
  }, [id, target, show])

  // Room to scroll the end of a long page out from under the card
  const roomBelow = !!target
  useEffect(() => {
    if (!roomBelow || innerWidth >= 900) return
    document.body.style.paddingBottom = '180px'
    return () => {
      document.body.style.paddingBottom = ''
    }
  }, [roomBelow])

  // Moves the spot, the hand and the card, and follows a page that scrolls
  useEffect(() => {
    let frame = 0
    let before = performance.now()
    let settled = calm.matches
    const move = (now: number) => {
      frame = requestAnimationFrame(move)
      const part = settled ? 1 : 1 - Math.exp((before - now) / 95)
      before = now
      if (!card.current) return
      const size = {
        w: card.current.offsetWidth,
        h: card.current.offsetHeight,
      }
      const screen = {
        w: document.documentElement.clientWidth,
        h: innerHeight,
      }
      const place = target ? findPlace(target) : undefined
      const rect = place?.getBoundingClientRect()
      const to: Partial<Layout> & Pick<Layout, 'card'> = rect
        ? layout(
            { x: rect.x, y: rect.y, w: rect.width, h: rect.height },
            size,
            screen,
            pointed,
            place?.closest('header, .MuiModal-root') ? 0 : barEnd()
          )
        : {
            card: corner(
              size,
              screen,
              screen.w < 900 ? mobileNavHeight : 0,
              // Leaves the progress bar in view
              id === 'running'
            ),
          }
      const from = shown.current
      const near = (a: number | undefined, b: number) =>
        a === undefined || Math.abs(b - a) < 0.5 ? b : a + (b - a) * part
      const next: typeof from = {
        card: {
          x: near(from.card?.x, to.card.x),
          y: near(from.card?.y, to.card.y),
        },
      }
      if (to.hole && to.hand) {
        // The first spot closes in on its place
        const wide = calm.matches ? 0 : 70
        const start = from.hole ?? {
          x: to.hole.x - wide,
          y: to.hole.y - wide,
          w: to.hole.w + 2 * wide,
          h: to.hole.h + 2 * wide,
        }
        next.hole = {
          x: near(start.x, to.hole.x),
          y: near(start.y, to.hole.y),
          w: near(start.w, to.hole.w),
          h: near(start.h, to.hole.h),
        }
        next.hand = {
          x: near(from.hand?.x, to.hand.x),
          y: near(from.hand?.y, to.hand.y),
          down: to.hand.down,
        }
      }
      shown.current = next
      settled ||=
        next.card?.x === to.card.x &&
        next.card.y === to.card.y &&
        (!to.hole ||
          JSON.stringify([next.hole, next.hand]) ===
            JSON.stringify([to.hole, to.hand]))
      paint(next)
    }
    const paint = ({ hole, hand: finger, card: at }: Partial<Layout>) => {
      if (at && card.current)
        card.current.style.translate = `${at.x}px ${at.y}px`
      if (hole && dark.current && ring.current) {
        const { x, y, w, h } = hole
        const r = Math.min(12, w / 2, h / 2)
        const corner = (dx: number, dy: number) =>
          `a${r} ${r} 0 0 1 ${dx} ${dy}`
        dark.current.style.clipPath = `path(evenodd, "M0 0H9999V9999H0Z M${x + r} ${y}h${w - 2 * r}${corner(r, r)}v${h - 2 * r}${corner(-r, r)}h${2 * r - w}${corner(-r, -r)}v${2 * r - h}${corner(r, -r)}Z")`
        ring.current.style.translate = `${x}px ${y}px`
        ring.current.style.width = `${w}px`
        ring.current.style.height = `${h}px`
      }
      if (finger && hand.current) {
        const width = hand.current.offsetWidth
        hand.current.style.translate = `${finger.x - width * 0.405}px ${finger.y}px`
        hand.current.dataset['down'] = `${finger.down}`
      }
    }
    frame = requestAnimationFrame(move)
    return () => cancelAnimationFrame(frame)
  }, [id, target, pointed, small])
  const shown = useRef<Partial<Layout>>({})

  useEffect(() => {
    const own = root.current
    if (!own) return
    // Windows hide everything outside them from screen readers, and take the
    // keyboard back. The tour lies over them, so it needs both.
    const unhide = new MutationObserver(() => {
      if (own.hasAttribute('aria-hidden')) own.removeAttribute('aria-hidden')
    })
    own.removeAttribute('aria-hidden')
    unhide.observe(own, { attributes: true })
    const keepFocus = (e: FocusEvent) => {
      if (own.contains(e.target as Node)) e.stopImmediatePropagation()
    }
    window.addEventListener('focusin', keepFocus, true)
    return () => {
      unhide.disconnect()
      window.removeEventListener('focusin', keepFocus, true)
    }
  }, [])

  useEffect(() => {
    if (!target) return
    const onKey = (e: KeyboardEvent) => {
      const own = card.current
      const place = findPlace(target)
      if (!own || !place) return
      const now = document.activeElement
      if (e.key === 'Escape' && own.contains(now)) {
        e.preventDefault()
        e.stopImmediatePropagation()
        return onLeave()
      }
      if (e.key !== 'Tab') return
      // Only the bright spot and the card, one after the other
      const stops = [
        ...(place.matches(canFocus) ? [place] : []),
        ...place.querySelectorAll<HTMLElement>(canFocus),
        ...own.querySelectorAll<HTMLElement>(canFocus),
      ].filter(isShown)
      const at = stops.indexOf(now as HTMLElement)
      const last = stops.length - 1
      const next = e.shiftKey
        ? at <= 0
          ? last
          : at - 1
        : at === last
          ? 0
          : at + 1
      e.preventDefault()
      e.stopImmediatePropagation()
      stops[next]?.focus()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [target, onLeave])

  // On a phone it steps aside as soon as the player starts
  useEffect(() => {
    if (target || innerWidth >= 900) return
    setSmall(false)
    const aside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setSmall(true)
    }
    window.addEventListener('pointerdown', aside, true)
    return () => window.removeEventListener('pointerdown', aside, true)
  }, [id, target])

  const noItems = !database.chars.keys.length && !database.weapons.keys.length
  const next = () => {
    if (!id) return
    if (button === 'finish') return tour.finish()
    tour.see(id)
  }
  const isSmall = small && !target
  return createPortal(
    <div
      ref={root}
      className={`${styles['tour']} ${target ? '' : styles['quiet']}`}
    >
      {!!target && (
        <>
          {/* biome-ignore lint/a11y/noStaticElementInteractions: Tab leads to the spot anyway */}
          <div
            role="presentation"
            ref={dark}
            className={styles['dark']}
            onClick={() => {
              show()
              ring.current?.animate(
                [{ scale: 1 }, { scale: 1.06 }, { scale: 1 }],
                { duration: 380, easing: 'ease-in-out' }
              )
            }}
          />
          <div ref={ring} className={styles['ring']} />
          {pointed && (
            <div ref={hand} className={styles['hand']}>
              <div>
                <Hand />
              </div>
            </div>
          )}
        </>
      )}
      {!!id && (
        <div
          ref={card}
          className={styles['card']}
          role="dialog"
          aria-label={t('tour.label')}
          tabIndex={-1}
          style={isSmall ? { width: 'auto', borderRadius: 40 } : undefined}
        >
          {isSmall ? (
            <IconButton
              onClick={() => setSmall(false)}
              aria-label={t('tour.open')}
              sx={{ p: 0.5 }}
            >
              <span className={styles['face']} />
            </IconButton>
          ) : (
            <div className={styles['content']} key={id}>
              <div className={styles['head']}>
                {!!target && <span className={styles['face']} />}
                <h2>{t(`tour.steps.${id}.title`)}</h2>
                {!target && (
                  <IconButton
                    size="small"
                    onClick={() => setSmall(true)}
                    aria-label={t('tour.small')}
                    title={t('tour.small')}
                    sx={{ ml: 'auto', mr: -0.75 }}
                  >
                    <ExpandMoreIcon />
                  </IconButton>
                )}
              </div>
              <div aria-live="polite">
                <p>{t(`tour.steps.${id}.text`)}</p>
                {id === 'artifacts' && target === id && noItems && (
                  <p>{t('tour.sample')}</p>
                )}
              </div>
              <div className={styles['foot']}>
                {stage && (
                  <span
                    className={styles['progress']}
                    role="img"
                    aria-label={t('tour.progress', {
                      step: stages.indexOf(stage) + 1,
                      of: stages.length,
                    })}
                  >
                    {stages.map((one, i) => (
                      <i key={one} data-done={i <= stages.indexOf(stage)} />
                    ))}
                  </span>
                )}
                {button !== 'finish' && (
                  <Button
                    size="small"
                    variant="text"
                    color="inherit"
                    onClick={onLeave}
                    sx={{
                      color: 'text.secondary',
                      whiteSpace: 'nowrap',
                      ml: stage ? 0 : -0.75,
                    }}
                  >
                    {t('tour.leave')}
                  </Button>
                )}
                {button && (
                  <Button
                    size="small"
                    color={button === 'skip' ? undefined : 'accent'}
                    startIcon={
                      button === 'finish' ? <SportsEsportsIcon /> : undefined
                    }
                    onClick={next}
                  >
                    {t(
                      button === 'skip'
                        ? `tour.steps.${id}.skip`
                        : `tour.${button}`
                    )}
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>,
    document.body
  )
}
