import { CheckIcon, VideoCameraIcon } from '@genshin-optimizer/common/svgicons'
import { CardThemed, tokens } from '@genshin-optimizer/common/ui'
import { Alert, Box, Typography } from '@mui/material'
import type { ChangeEvent, DragEvent } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Kind } from './scan/scan'

export type ErrorKey = 'none' | 'notVideo' | 'unplayable' | 'failed'

export function VideoDrop({
  onFile,
  error,
  kind,
}: {
  onFile: (file?: File | null) => void
  error?: ErrorKey | undefined
  kind: Kind
}) {
  const { t } = useTranslation('page_scanner')
  const [dragging, setDragging] = useState(false)
  return (
    <CardThemed
      sx={{ p: { xs: 2, sm: 3 }, display: 'flex', flexDirection: 'column' }}
    >
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {t(`error.${error}`, { context: kind })}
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
        {t(`${kind}.scope`)}
      </Typography>
    </CardThemed>
  )
}

export function HowTo({ kind }: { kind: Kind }) {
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
        {(['language', 'open', 'click', 'finish'] as const).map((key, i) => (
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
                {t(`how.${key}.title`, { context: kind })}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {t(`how.${key}.text`, { context: kind })}
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>
      <Typography sx={{ fontWeight: 650, mt: 2.5 }}>
        {t('how.otherClips.title')}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {t('how.otherClips.text')}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 2 }}>
        {t('tools')}
      </Typography>
    </CardThemed>
  )
}
