import { AscensionStarIcon } from '@genshin-optimizer/common/svgicons'
import { BootstrapTooltip } from '@genshin-optimizer/common/ui'
import {
  type AscensionKey,
  isAscendedAtCap,
} from '@genshin-optimizer/gi/consts'
import { Box, Typography } from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

type LevelAsc = { level: number; ascension: AscensionKey }

const starSx = {
  position: 'relative',
  display: 'inline-flex',
  ml: '0.2em',
  fontSize: '0.8em',
  verticalAlign: '0.02em',
} as const

/**
 * Marks a level at which a character or weapon is already ascended, such as 80
 * of 90. Nothing for any other level. Point at it or tap it to read what it is.
 */
export function AscendedStar({
  level,
  ascension,
  plain = false,
}: LevelAsc & {
  /** For choices, where a click on the star has to choose as well */
  plain?: boolean
}) {
  if (!isAscendedAtCap(level, ascension)) return null
  return plain ? <PlainStar /> : <StarWithTooltip />
}

function PlainStar() {
  const { t } = useTranslation('ui')
  return (
    <Box
      component="span"
      role="img"
      aria-label={t('ascended')}
      title={t('ascended')}
      sx={starSx}
    >
      <AscensionStarIcon fontSize="inherit" />
    </Box>
  )
}

function StarWithTooltip() {
  const { t } = useTranslation('ui')
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  const tapped = useRef(false)

  // After a tap, only the next tap elsewhere closes it. Browsers also report a
  // mouse that leaves the star, for example when the page moves a little.
  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close, true)
    return () => document.removeEventListener('pointerdown', close, true)
  }, [open])

  return (
    <BootstrapTooltip
      title={t('ascended')}
      placement="top"
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => {
        if (!tapped.current) setOpen(false)
      }}
      disableTouchListener
    >
      <Box
        component="span"
        ref={ref}
        role="img"
        aria-label={t('ascended')}
        onPointerEnter={(e) => {
          tapped.current = e.pointerType !== 'mouse'
        }}
        // The star is often on a card or button that does something else
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation()
          e.preventDefault()
          setOpen(true)
        }}
        sx={{
          ...starSx,
          cursor: 'help',
          pointerEvents: 'auto',
          // Easier to hit than the small star itself
          '&::after': { content: '""', position: 'absolute', inset: '-0.5em' },
        }}
      >
        <AscensionStarIcon fontSize="inherit" />
      </Box>
    </BootstrapTooltip>
  )
}

/** The level, with a star where it could also be the one before ascending */
export function LevelText(props: LevelAsc & { plain?: boolean }) {
  return (
    <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
      {props.level}
      <AscendedStar {...props} />
    </Box>
  )
}

/** The same in words, for labels that are read out */
export function useLevelLabel() {
  const { t } = useTranslation('ui')
  return ({ level, ascension }: LevelAsc) =>
    isAscendedAtCap(level, ascension)
      ? `${level} (${t('ascended')})`
      : `${level}`
}

/** Explains the star next to choices, where a tap can't */
export function AscendedLegend() {
  const { t } = useTranslation('ui')
  return (
    <Typography
      variant="caption"
      component="div"
      sx={{ mt: 1, color: 'text.secondary' }}
    >
      <AscensionStarIcon
        sx={{ fontSize: '0.8em', mr: 0.5, verticalAlign: '-0.05em' }}
      />
      {t('ascended')}
    </Typography>
  )
}
