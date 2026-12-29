import { useDataManagerValues } from '@genshin-optimizer/common/database-ui'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { useDatabase, useTeam } from '@genshin-optimizer/gi/db-ui'
import type { TeamData } from '@genshin-optimizer/gi/ui'
import { Alert, Box, Button, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { useSyncExternalStore } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import {
  followTrials,
  getConstraints,
  setConstraints,
  trialSnapshot,
} from '../combos/trialDatabase'
import { useCharacterName } from '../combos/useCharacterName'
import { otherGoals } from './otherGoals'
import { goalInfo } from './TeamOptimize'

/** For a gap in a sentence. `Trans` would drop children. */
const Show = ({ what }: { what: ReactNode }) => <>{what}</>

/** Says so before the search, since it changes the result a lot */
export function GoalNotice({
  teamId,
  teamData,
  main,
}: {
  teamId: string
  teamData?: TeamData
  /** Who does the most damage */
  main?: CharacterKey
}) {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const nameOf = useCharacterName()
  useTeam(teamId)
  useDataManagerValues(database.charMeta)
  useSyncExternalStore(followTrials, () => trialSnapshot(database))
  const goals = otherGoals(database, teamId)
  if (!goals.length) return null
  return (
    <Alert
      severity={goals.some(({ key }) => key === main) ? 'warning' : 'info'}
      sx={{ '& .MuiAlert-message': { flexGrow: 1, minWidth: 0 } }}
    >
      <Box
        component="ul"
        sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gap: 1 }}
      >
        {goals.map(({ key, teamCharId, path }) => {
          const stat = goalInfo(key, path, teamData).info?.name
          const name = nameOf(key)
          return (
            <Box
              component="li"
              key={teamCharId}
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                columnGap: 2,
                rowGap: 0.5,
              }}
            >
              <Typography sx={{ flex: '1 1 260px', minWidth: 0 }}>
                {stat ? (
                  <Trans
                    t={t}
                    i18nKey="experimental.team.otherGoal.stat"
                    values={{ name }}
                    components={{
                      strong: <strong />,
                      stat: <Show what={stat} />,
                    }}
                  />
                ) : (
                  t('experimental.team.otherGoal.none', { name })
                )}
                {key === main &&
                  ` ${t('experimental.team.otherGoal.main', { name })}`}
              </Typography>
              <Button
                size="small"
                color="accent"
                onClick={() => {
                  database.charMeta.set(key, { statsOnly: false })
                  const { statFilters } = getConstraints(database, teamCharId)
                  setConstraints(database, teamCharId, { statFilters })
                }}
              >
                {t('experimental.team.otherGoal.damage')}
              </Button>
            </Box>
          )
        })}
      </Box>
    </Alert>
  )
}
