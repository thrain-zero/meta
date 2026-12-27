import { AddIcon } from '@genshin-optimizer/common/svgicons'
import { tokens } from '@genshin-optimizer/common/ui'
import { artifactAsset } from '@genshin-optimizer/gi/assets'
import { Alert, Box, Button, Typography } from '@mui/material'
import type { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { clock } from './Running'
import type { Gap, ScannedItem, Step } from './scan/scan'

const mostGaps = 6

/** Says which items the recording does not show, and takes a clip of them */
export function Missing({
  missing,
  counted,
  gaps,
  items,
  onMore,
}: {
  missing: number
  /** Whether the counter in the bag was there to compare with */
  counted: boolean
  gaps: Gap[]
  items: ScannedItem[]
  onMore: (file: File) => void
}) {
  const { t } = useTranslation('page_scanner')
  const known = gaps.reduce((sum, { skipped }) => sum + skipped, 0)
  return (
    <Alert
      severity="warning"
      sx={{ mb: 1.5, '& .MuiAlert-message': { flexGrow: 1, minWidth: 0 } }}
    >
      <Typography sx={{ fontWeight: 650 }}>
        {t(counted ? 'missing.counted' : 'missing.passed', { count: missing })}
      </Typography>
      {!!gaps.length && (
        <Box
          component="ul"
          sx={{ listStyle: 'none', p: 0, my: 1, display: 'grid', gap: 0.75 }}
        >
          {gaps.slice(0, mostGaps).map(({ skipped, before, after }) => (
            <Box
              component="li"
              key={after.time}
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                columnGap: 1,
                rowGap: 0.5,
                p: 1,
                borderRadius: 1.5,
                border: `1px solid ${tokens.line}`,
              }}
            >
              <Box component="span" sx={{ fontWeight: 650 }}>
                {/* Whole rows may be missing on top of what the grid shows */}
                {t(known === missing ? 'missing.some' : 'missing.here', {
                  count: skipped,
                  time: clock(before.time),
                })}
              </Box>
              <Neighbor step={before} items={items} />
              <span>{t('missing.and')}</span>
              <Neighbor step={after} items={items} />
            </Box>
          ))}
        </Box>
      )}
      {gaps.length > mostGaps && (
        <Typography variant="body2" sx={{ mb: 1 }}>
          {t('missing.places', { count: gaps.length - mostGaps })}
        </Typography>
      )}
      <Typography variant="body2" sx={{ mb: 1.25 }}>
        {t(gaps.length ? 'missing.how' : 'missing.unknown')}
      </Typography>
      <Button component="label" size="small" startIcon={<AddIcon />}>
        {t('missing.add')}
        <Box
          component="input"
          type="file"
          accept="video/*,.mkv"
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0]
            e.target.value = '' // allow picking the same file again
            if (file) onMore(file)
          }}
          sx={{
            position: 'absolute',
            opacity: 0,
            width: '1px',
            height: '1px',
            pointerEvents: 'none',
          }}
        />
      </Button>
    </Alert>
  )
}

/** The item right before or after the missing ones */
function Neighbor({ step, items }: { step: Step; items: ScannedItem[] }) {
  const { t } = useTranslation([
    'page_scanner',
    'artifact',
    'artifactNames_gen',
  ])
  const found = items.find(({ id }) => Math.floor(id) === step.id)
  if (!found)
    return (
      <span>{t(step.key === 'low' ? 'missing.low' : 'missing.other')}</span>
    )
  return (
    <Box
      component="span"
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
    >
      <Box
        component="img"
        src={artifactAsset(found.item.setKey, found.item.slotKey)}
        alt=""
        sx={{ width: 28, height: 28, objectFit: 'contain' }}
      />
      {`${t(`artifactNames_gen:${found.item.setKey}`)}, ${t(
        `artifact:slotName.${found.item.slotKey}`
      )} +${found.item.level}`}
    </Box>
  )
}
