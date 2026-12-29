import { useBoolState } from '@genshin-optimizer/common/react-util'
import {
  CloseIcon,
  LockIcon,
  LockOpenIcon,
} from '@genshin-optimizer/common/svgicons'
import {
  CardThemed,
  ModalWrapper,
  OptionButton,
  OptionRow,
  SwitchRow,
  tokens,
} from '@genshin-optimizer/common/ui'
import { toggleArr } from '@genshin-optimizer/common/util'
import type { TeamLocks } from '@genshin-optimizer/gi/db-ui'
import { useDatabase, useTeam } from '@genshin-optimizer/gi/db-ui'
import {
  Alert,
  Box,
  Button,
  CardContent,
  CardHeader,
  Divider,
  IconButton,
  Tooltip,
  Typography,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { CharacterAvatar } from '../character/CharacterAvatar'

/** Locks a team, so that nobody else can use its weapons and artifacts. */
export function TeamLockButton({
  teamId,
  iconOnly = false,
  fullWidth,
}: {
  teamId: string
  iconOnly?: boolean
  fullWidth?: boolean
}) {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const { locked } = useTeam(teamId)!
  const label = locked ? t('team.unlock') : t('team.lock')
  const Icon = locked ? LockIcon : LockOpenIcon
  const onClick = () => database.teams.setLocked(teamId, !locked)
  return (
    <Tooltip
      title={locked ? t('team.lockedHelp') : t('team.lockHelp')}
      describeChild
    >
      {iconOnly ? (
        <IconButton
          onClick={onClick}
          aria-label={label}
          sx={{ color: locked ? tokens.accent : 'text.secondary' }}
        >
          <Icon />
        </IconButton>
      ) : (
        <Button
          size="small"
          fullWidth={fullWidth}
          data-tour={locked ? 'locked' : 'lock'}
          onClick={onClick}
          aria-label={label}
          color={locked ? 'accent' : 'primary'}
          startIcon={<Icon />}
          sx={{ flexShrink: 0 }}
        >
          {locked ? t('team.locked') : t('team.lock')}
        </Button>
      )}
    </Tooltip>
  )
}

/** Shows how many team locks count, and opens the choice to ignore them. */
export function TeamLocksRow({
  locks,
  disabled,
  asButton,
}: {
  locks: TeamLocks
  disabled?: boolean
  asButton?: boolean
}) {
  const Opener = asButton ? OptionButton : OptionRow
  const { t } = useTranslation('shell')
  const [open, onOpen, onClose] = useBoolState()
  const { lockedTeams, ignoreTeamLocks, ignoredTeamLocks, setIgnored } = locks
  const count = lockedTeams.length
  const ignored = ignoreTeamLocks
    ? count
    : lockedTeams.filter(({ teamId }) => ignoredTeamLocks.includes(teamId))
        .length
  return (
    <>
      <Opener
        title={t('locks.title')}
        value={
          !count
            ? t('locks.none')
            : !ignored
              ? t('locks.kept', { count })
              : ignored === count
                ? t('locks.allIgnored')
                : t('locks.someIgnored', { ignored, count })
        }
        onClick={onOpen}
        disabled={disabled}
      />
      <ModalWrapper
        open={open}
        onClose={onClose}
        containerProps={{ maxWidth: 'sm' }}
      >
        <CardThemed>
          <CardHeader
            title={t('locks.title')}
            action={
              <IconButton onClick={onClose} aria-label={t('common.close')}>
                <CloseIcon />
              </IconButton>
            }
            slotProps={{ title: { variant: 'h6' } }}
          />
          <Divider />
          <CardContent
            sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}
          >
            <Typography sx={{ color: 'text.secondary' }}>
              {count ? t('locks.desc') : t('locks.noneDesc')}
            </Typography>
            <Box sx={{ borderRadius: 1, bgcolor: tokens.tint }}>
              <SwitchRow
                title={<strong>{t('locks.ignoreAll')}</strong>}
                checked={ignoreTeamLocks}
                onChange={(ignoreTeamLocks) => setIgnored({ ignoreTeamLocks })}
              />
            </Box>
            {!!count && (
              <Typography sx={{ fontWeight: 600, mt: 1 }}>
                {t('locks.ignoreSome')}
              </Typography>
            )}
            {lockedTeams.map(({ teamId, name, members, itemIds }) => (
              <Box key={teamId} sx={{ borderRadius: 1, bgcolor: tokens.tint }}>
                <SwitchRow
                  title={
                    <Box
                      component="span"
                      sx={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        columnGap: 1,
                      }}
                    >
                      <Box component="span" sx={{ display: 'flex', gap: 0.5 }}>
                        {members.map((key) => (
                          <CharacterAvatar
                            key={key}
                            characterKey={key}
                            size={32}
                          />
                        ))}
                      </Box>
                      <span>{name}</span>
                    </Box>
                  }
                  value={t('locks.items', { count: itemIds.length })}
                  checked={ignoreTeamLocks || ignoredTeamLocks.includes(teamId)}
                  disabled={ignoreTeamLocks}
                  onChange={() =>
                    setIgnored({
                      ignoredTeamLocks: toggleArr(ignoredTeamLocks, teamId),
                    })
                  }
                />
              </Box>
            ))}
          </CardContent>
        </CardThemed>
      </ModalWrapper>
    </>
  )
}

/** For gear about to be used: which locked teams keep it, and the way to ignore them. */
export function LockedGearAlert({
  itemIds,
  locks,
}: {
  itemIds: string[]
  locks: TeamLocks
}) {
  const { t } = useTranslation('shell')
  const holders = locks.lockedTeams.filter((team) =>
    itemIds.some((id) => team.itemIds.includes(id))
  )
  if (!holders.length) return null
  const names = new Set(itemIds.map((id) => locks.lockedBy[id]?.name))
  names.delete(undefined)
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {!!names.size && (
        <Alert severity="warning" icon={<LockIcon />}>
          {t('locks.blocked', { teams: [...names].join(', ') })}
        </Alert>
      )}
      <TeamLocksRow locks={locks} />
    </Box>
  )
}

/** For lists to pick from: tells that some items are left out. */
export function HiddenByLocks({
  hidden,
  locks,
}: {
  hidden: number
  locks: TeamLocks
}) {
  const { t } = useTranslation('shell')
  if (!locks.lockedTeams.length) return null
  return (
    <Box>
      <TeamLocksRow locks={locks} />
      {!!hidden && (
        <Typography
          variant="body2"
          sx={{ color: 'text.secondary', px: 1.5, pt: 0.5 }}
        >
          {t('locks.hidden', { count: hidden })}
        </Typography>
      )}
    </Box>
  )
}
