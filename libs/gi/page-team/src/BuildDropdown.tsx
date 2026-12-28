import { CheckroomIcon, LockIcon } from '@genshin-optimizer/common/svgicons'
import type { DropdownButtonProps } from '@genshin-optimizer/common/ui'
import { DropdownButton, SqBadge } from '@genshin-optimizer/common/ui'
import type { LoadoutDatum } from '@genshin-optimizer/gi/db'
import { useDatabase, useTeamLocks } from '@genshin-optimizer/gi/db-ui'
import { Box, MenuItem } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { BuildNameWithSource } from './BuildNameWithSource'

export default function BuildDropdown({
  teamId,
  loadoutDatum,
  dropdownBtnProps = {},
}: {
  teamId: string
  loadoutDatum: LoadoutDatum
  dropdownBtnProps?: Omit<DropdownButtonProps, 'children' | 'title'>
}) {
  const { t } = useTranslation('build')
  const database = useDatabase()
  const { teamCharId, buildType, buildId, buildTcId } = loadoutDatum
  const teamChar = database.teamChars.get(teamCharId)!
  const characterBuilds = database.builds.entriesForCharacter(
    teamChar.key,
    teamCharId
  )
  const characterTcBuilds = database.buildTcs.entriesForCharacter(
    teamChar.key,
    teamCharId
  )
  const { lockedBy } = useTeamLocks(teamChar.key, teamId, teamChar.optConfigId)
  const onChangeLoadoutDatum = (l: Partial<LoadoutDatum>) =>
    database.teams.setLoadoutDatum(teamId, teamCharId, l)

  return (
    <DropdownButton
      startIcon={<CheckroomIcon />}
      title={
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <span>{database.teams.getActiveBuildName(loadoutDatum)}</span>
          {buildType === 'tc' && (
            <SqBadge color="success">{t('buildDropdown.tcBadge')}</SqBadge>
          )}
        </Box>
      }
      {...dropdownBtnProps}
    >
      <MenuItem
        disabled={buildType === 'equipped'}
        onClick={() => onChangeLoadoutDatum({ buildType: 'equipped' })}
        sx={{ display: 'flex', gap: 1 }}
      >
        {t('buildDropdown.equipped')}
      </MenuItem>
      {characterBuilds.map(([bId, build]) => {
        const { name, srcTeamCharId, weaponId, artifactIds } = build
        const isLocked = [weaponId, ...Object.values(artifactIds)].some(
          (id) => id && lockedBy[id]
        )
        return (
          <MenuItem
            key={bId}
            disabled={isLocked || (buildType === 'real' && bId === buildId)}
            onClick={() =>
              onChangeLoadoutDatum({ buildType: 'real', buildId: bId })
            }
            sx={{ display: 'flex', gap: 1 }}
          >
            {isLocked && <LockIcon fontSize="small" />}
            <BuildNameWithSource name={name} srcTeamCharId={srcTeamCharId} />
          </MenuItem>
        )
      })}

      {characterTcBuilds.map(([btcId, { name, srcTeamCharId }]) => {
        return (
          <MenuItem
            key={btcId}
            disabled={buildType === 'tc' && btcId === buildTcId}
            onClick={() =>
              onChangeLoadoutDatum({ buildType: 'tc', buildTcId: btcId })
            }
            sx={{ display: 'flex', gap: 1 }}
          >
            <BuildNameWithSource
              name={name}
              srcTeamCharId={srcTeamCharId}
              suffix={
                <SqBadge color="success">{t('buildDropdown.tcBadge')}</SqBadge>
              }
            />
          </MenuItem>
        )
      })}
    </DropdownButton>
  )
}
