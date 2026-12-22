import { objPathValue } from '@genshin-optimizer/common/util'
import type { CalcResult, UIData } from '@genshin-optimizer/gi/uidata'
import { Box, Tooltip, Typography } from '@mui/material'
import { useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { DataContext, OptTargetContext } from '../../context'
import { GetCalcDisplay, resolveInfo } from '../../util'

const nodeAt = (data: UIData | undefined, path: string[]) =>
  data && (objPathValue(data.getDisplay(), path) as CalcResult | undefined)

const signed = (value: number, digits = 1) =>
  `${value > 0 ? '+' : ''}${value.toFixed(digits)}`

/** The number the player asked for, and how it compares to what they have */
export function GoalResult({ reference }: { reference?: UIData }) {
  const { t } = useTranslation('shell')
  const { target } = useContext(OptTargetContext)
  const { data } = useContext(DataContext)
  if (!target) return null
  const node = nodeAt(data, target)
  if (!node?.info) return null
  const before = nodeAt(reference, target)
  const change =
    before?.value && node.value
      ? (node.value / before.value - 1) * 100
      : undefined
  const { name, textSuffix } = resolveInfo(node.info)
  return (
    <Box sx={{ minWidth: 0 }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
        <Typography
          component="span"
          sx={{ fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.2 }}
        >
          {Math.abs(node.value) >= 1000
            ? Math.round(node.value).toLocaleString()
            : GetCalcDisplay(node).valueString}
        </Typography>
        {change !== undefined && (
          <Typography
            component="span"
            sx={{
              fontWeight: 650,
              color:
                Math.abs(change) < 0.05
                  ? 'text.secondary'
                  : change > 0
                    ? 'success.light'
                    : 'error.light',
            }}
          >
            {Math.abs(change) < 0.05
              ? t('opt.sameAsCurrent')
              : t('opt.vsCurrent', { change: signed(change) })}
          </Typography>
        )}
      </Box>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {name}
        {textSuffix && <> {textSuffix}</>}
      </Typography>
    </Box>
  )
}

/** Main character stats in one glance, with the change from the current build */
export function KeyStats({ reference }: { reference?: UIData }) {
  const { data } = useContext(DataContext)
  const basic = data.getDisplay()['basic'] ?? {}
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(116px, 1fr))',
        gap: 1,
      }}
    >
      {Object.entries(basic).map(([key, node]) => {
        if (!node?.info || node.isEmpty) return null
        const { name, icon, unit } = resolveInfo(node.info)
        const before = nodeAt(reference, ['basic', key])
        const scale = unit === '%' ? 100 : 1
        const diff = before ? (node.value - before.value) * scale : 0
        const small = Math.abs(diff) < (unit === '%' ? 0.05 : 0.5)
        return (
          <Tooltip key={key} title={name}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 0.75,
                whiteSpace: 'nowrap',
              }}
            >
              <Box component="span" sx={{ alignSelf: 'center', lineHeight: 0 }}>
                {icon}
              </Box>
              <Typography component="span" sx={{ fontWeight: 600 }}>
                {unit === '%'
                  ? `${(node.value * 100).toFixed(1)}%`
                  : Math.round(node.value).toLocaleString()}
              </Typography>
              {!small && (
                <Typography
                  component="span"
                  variant="caption"
                  sx={{ color: diff > 0 ? 'success.light' : 'error.light' }}
                >
                  {signed(diff, unit === '%' ? 1 : 0)}
                </Typography>
              )}
            </Box>
          </Tooltip>
        )
      })}
    </Box>
  )
}
