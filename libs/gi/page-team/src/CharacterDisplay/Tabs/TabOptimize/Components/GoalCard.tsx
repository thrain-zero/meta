import { tokens } from '@genshin-optimizer/common/ui'
import {
  TeamCharacterContext,
  useDatabase,
  useOptConfig,
} from '@genshin-optimizer/gi/db-ui'
import {
  DataContext,
  getDisplayHeader,
  getDisplaySections,
  HitModeToggle,
  ReactionToggle,
  resolveInfo,
} from '@genshin-optimizer/gi/ui'
import type { CalcResult } from '@genshin-optimizer/gi/uidata'
import { Alert, Box, ButtonBase, Typography } from '@mui/material'
import { memo, useContext, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { CustomMultiTargetButton } from '../../../CustomMultiTarget/CustomMultiTargetButton'
import OptimizationTargetSelector from './OptimizationTargetSelector'
import { StepCard } from './StepCard'

const talentSections = ['burst', 'skill', 'charged', 'normal', 'plunging']
const maxSuggestions = 5

/** The strongest number of each talent, plus any combos the player built. */
function useSuggestedGoals() {
  const { data } = useContext(DataContext)
  const database = useDatabase()
  return useMemo(() => {
    const sections = Object.fromEntries(getDisplaySections(data))
    const suggestions: Array<{ path: string[]; node: CalcResult }> = []
    const combos = Object.entries(sections['custom'] ?? {}).filter(
      ([, node]) => node && !node.isEmpty
    )
    for (const [key, node] of combos.slice(0, 2))
      suggestions.push({ path: ['custom', key], node })
    for (const section of talentSections) {
      const best = Object.entries(sections[section] ?? {})
        .filter(
          ([, node]) =>
            node && !node.isEmpty && resolveInfo(node.info).unit !== '%'
        )
        .sort(([, a], [, b]) => b.value - a.value)[0]
      if (best) suggestions.push({ path: [section, best[0]], node: best[1] })
    }
    return suggestions.slice(0, maxSuggestions).map(({ path, node }) => {
      const { name, textSuffix, variant } = resolveInfo(node.info)
      const header = getDisplayHeader(data, path[0], database)
      return { path, name, textSuffix, variant, header }
    })
  }, [data, database])
}

export const GoalCard = memo(function GoalCard({
  disabled,
  isEmpty,
}: {
  disabled: boolean
  /** the chosen goal currently evaluates to nothing */
  isEmpty: boolean
}) {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const {
    teamChar: { optConfigId },
  } = useContext(TeamCharacterContext)
  const { optimizationTarget } = useOptConfig(optConfigId)!
  const suggestions = useSuggestedGoals()
  const setTarget = (optimizationTarget: string[]) =>
    database.optConfigs.set(optConfigId, { optimizationTarget })

  return (
    <StepCard title={t('opt.goal')} description={t('opt.goalDesc')}>
      <OptimizationTargetSelector
        optimizationTarget={optimizationTarget}
        setTarget={setTarget}
        disabled={disabled}
        defaultText={t('opt.goalPick')}
        targetSelectorModalProps={{
          excludeSections: ['character', 'bonusStats', 'teamBuff'],
        }}
        buttonProps={{
          fullWidth: true,
          size: 'large',
          color: optimizationTarget ? 'primary' : 'accent',
        }}
      />
      {!optimizationTarget && !!suggestions.length && (
        <Box>
          <Typography
            variant="body2"
            sx={{ color: 'text.secondary', mb: 0.75 }}
          >
            {t('opt.goalSuggested')}
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            {suggestions.map(({ path, name, textSuffix, variant, header }) => (
              <ButtonBase
                key={path.join()}
                onClick={() => setTarget(path)}
                sx={{
                  display: 'flex',
                  justifyContent: 'flex-start',
                  gap: 1.5,
                  px: 1.25,
                  py: 0.75,
                  borderRadius: 1,
                  textAlign: 'left',
                  bgcolor: tokens.tint,
                  '&:hover': { bgcolor: tokens.accentSoft },
                }}
              >
                {header?.icon}
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    sx={{
                      fontWeight: 600,
                      color: variant ? `${variant}.main` : undefined,
                    }}
                  >
                    {name}
                    {textSuffix && <> {textSuffix}</>}
                  </Typography>
                  <Typography
                    variant="caption"
                    component="div"
                    noWrap
                    sx={{ color: 'text.secondary' }}
                  >
                    {header?.title}
                  </Typography>
                </Box>
              </ButtonBase>
            ))}
          </Box>
        </Box>
      )}
      {isEmpty && <Alert severity="warning">{t('opt.goalEmpty')}</Alert>}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        <HitModeToggle size="small" />
        <ReactionToggle size="small" />
      </Box>
      <CustomMultiTargetButton
        buttonProps={{ variant: 'text', size: 'small' }}
      />
    </StepCard>
  )
})
