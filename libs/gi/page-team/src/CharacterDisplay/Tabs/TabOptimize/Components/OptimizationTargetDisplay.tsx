import { objPathValue } from '@genshin-optimizer/common/util'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import {
  DataContext,
  getDisplayHeader,
  resolveInfo,
} from '@genshin-optimizer/gi/ui'
import type { CalcResult } from '@genshin-optimizer/gi/uidata'
import { Box } from '@mui/material'
import { useContext, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

export default function OptimizationTargetDisplay({
  optimizationTarget,
  defaultText,
}: {
  optimizationTarget?: string[]
  showEmptyTargets?: boolean
  defaultText?: string
}) {
  const { t } = useTranslation('page_character_optimize')

  const { data } = useContext(DataContext)
  const database = useDatabase()
  const displayHeader = useMemo(
    () =>
      optimizationTarget &&
      getDisplayHeader(data, optimizationTarget[0], database),
    [data, optimizationTarget, database]
  )

  if (!defaultText) defaultText = t('targetSelector.selectOptTarget')

  const { title, icon } = displayHeader ?? {}
  const node: CalcResult | undefined =
    optimizationTarget &&
    (objPathValue(data.getDisplay(), optimizationTarget) as any)

  const invalidTarget = !optimizationTarget || !displayHeader || !node

  const {
    name,
    textSuffix,
    icon: nodeIcon,
    variant,
  } = (node?.info && resolveInfo(node?.info)) ?? {}

  const suffixDisplay = textSuffix && <span> {textSuffix}</span>
  const iconDisplay = icon ? icon : nodeIcon

  if (invalidTarget) return <strong>{defaultText}</strong>
  const colored =
    variant && variant !== 'invalid' ? `${variant}.light` : undefined
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
        width: '100%',
        minWidth: 0,
        textAlign: 'left',
      }}
    >
      {iconDisplay}
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ fontWeight: 700, lineHeight: 1.3, color: colored }}>
          {name}
          {suffixDisplay}
        </Box>
        <Box
          sx={{
            fontSize: '0.8125rem',
            fontWeight: 500,
            lineHeight: 1.3,
            color: 'text.secondary',
          }}
        >
          {title}
        </Box>
      </Box>
    </Box>
  )
}
