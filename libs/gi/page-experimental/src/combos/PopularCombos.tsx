import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { Box, ButtonBase, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TeamCombo } from './teamCombos'
import { loadTeamCombos, popularCombos } from './teamCombos'
import type { TypedCombo } from './typedCombos'

/** Combos that many players use with this team. A click fills the combo box. */
export function PopularCombos({
  team,
  combos,
  onUse,
}: {
  team: CharacterKey[]
  combos: TypedCombo[]
  onUse: (combo: TeamCombo, popular: TeamCombo[]) => void
}) {
  const { t } = useTranslation('shell')
  const [all, setAll] = useState<TeamCombo[]>([])
  useEffect(() => {
    // Without the list the page works as before
    loadTeamCombos().then(setAll, console.error)
  }, [])
  const popular = popularCombos(all, team)
  if (!popular.length) return null
  return (
    <Box sx={{ mb: 2 }}>
      <Typography component="h3" sx={{ fontWeight: 600 }}>
        {t('experimental.popular.title')}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
        {t('experimental.popular.desc')}
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns:
            'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
          gap: 1.5,
        }}
      >
        {popular.map((entry) => {
          const { name, combo, source, own, note } = entry
          const used = combos.some(({ text }) => text.trim() === combo)
          return (
            <ButtonBase
              key={combo}
              aria-pressed={used}
              onClick={() => !used && onUse(entry, popular)}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                justifyContent: 'flex-start',
                gap: 0.5,
                p: 1.5,
                textAlign: 'left',
                borderRadius: 1,
                border: '1px solid',
                borderColor: used ? 'accent.main' : 'divider',
                bgcolor: 'background.paper',
                transition: 'border-color 150ms',
                '&:hover, &.Mui-focusVisible': { borderColor: 'accent.main' },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: 1,
                  width: '100%',
                }}
              >
                <Typography component="span" sx={{ fontWeight: 600 }}>
                  {name}
                </Typography>
                <Typography
                  component="span"
                  variant="body2"
                  sx={{ fontWeight: 600, color: 'accent.main', flexShrink: 0 }}
                >
                  {t(
                    used
                      ? 'experimental.popular.used'
                      : 'experimental.popular.use'
                  )}
                </Typography>
              </Box>
              <Typography component="span" sx={{ overflowWrap: 'anywhere' }}>
                {combo}
              </Typography>
              <Typography
                component="span"
                variant="body2"
                sx={{ color: 'text.secondary' }}
              >
                {t(
                  own
                    ? 'experimental.popular.own'
                    : 'experimental.popular.source',
                  { source }
                )}
                {note && ` ${note}`}
              </Typography>
            </ButtonBase>
          )
        })}
      </Box>
    </Box>
  )
}
