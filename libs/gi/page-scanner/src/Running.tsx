import { CloseIcon } from '@genshin-optimizer/common/svgicons'
import { CardThemed, tokens } from '@genshin-optimizer/common/ui'
import { Box, Button, LinearProgress, Typography } from '@mui/material'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { Kind, ScanProgress } from './scan/scan'

export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

export function Running({
  progress,
  onCancel,
  kind,
}: {
  progress: ScanProgress | undefined
  onCancel: () => void
  kind: Kind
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
        <Typography
          variant="h5"
          component="p"
          sx={{ my: 1, fontVariantNumeric: 'tabular-nums' }}
        >
          {t(`${kind}s`, { count: progress?.found ?? 0 })}
        </Typography>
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

/** The card that is being looked at right now */
function CardPreview({ card }: { card: HTMLCanvasElement | undefined }) {
  const { t } = useTranslation('page_scanner')
  const ref = useRef<HTMLCanvasElement>(null)
  // The scanner draws on its canvas all the time, so copy on every render
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (card && ctx) ctx.drawImage(card, 0, 0, 250, 505)
  })
  return (
    <Box
      sx={{
        position: 'relative',
        flexShrink: 0,
        width: 180,
        height: 364,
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
        height={505}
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
