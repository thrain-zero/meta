import { CardThemed } from '@genshin-optimizer/common/ui'
import { Box, LinearProgress, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

export type BuildStatus = {
  type: 'active' | 'inactive'
  tested: number // tested, including `failed`
  failed: number // tested but fail the filter criteria, e.g., not enough EM
  skipped: number
  total: number
  testedPerSecond: number // number of configs tested in the last second (none are skipped)
  skippedPerSecond: number // number of configs skipped in the last second (none are tested)
  startTime?: number
  finishTime?: number
}

/** Progress while the solver runs, and a one line receipt afterwards */
export default function BuildAlert({ status }: { status: BuildStatus }) {
  const { t, i18n } = useTranslation('shell')
  const { type, tested, skipped, total, startTime, finishTime } = status
  const active = type === 'active'
  const checked = tested + skipped
  if (!active && !checked) return null

  const elapsed = (finishTime ?? performance.now()) - (startTime ?? Number.NaN)
  const hasTotal = Number.isFinite(total) && total > 0
  const percent = hasTotal ? Math.min(100, (checked / total) * 100) : 0
  const count = new Intl.NumberFormat(
    i18n.resolvedLanguage?.slice(0, 2) === 'ch' ? 'zh' : i18n.resolvedLanguage,
    {
      notation: 'compact',
      maximumFractionDigits: 1,
    }
  ).format(checked)
  const seconds = elapsed / 1000
  const time =
    seconds < 10
      ? `${seconds.toFixed(1)} s`
      : seconds < 60
        ? `${Math.round(seconds)} s`
        : `${Math.floor(seconds / 60)} min ${Math.floor(seconds % 60)} s`

  if (!active)
    return (
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {t('opt.checked', { count, time } as Record<string, string>)}
      </Typography>
    )
  return (
    <CardThemed sx={{ p: 2 }} role="status">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
        <Typography sx={{ fontWeight: 600 }}>
          {t('opt.checking', { count } as Record<string, string>)}
        </Typography>
        <Typography sx={{ color: 'text.secondary' }}>
          {hasTotal && `${percent.toFixed(0)}% · `}
          {time}
        </Typography>
      </Box>
      <LinearProgress
        variant={hasTotal ? 'determinate' : 'indeterminate'}
        value={percent}
        sx={{ height: 8, borderRadius: 4 }}
      />
    </CardThemed>
  )
}
