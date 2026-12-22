import {
  CardThemed,
  ModalWrapper,
  TextFieldLazy,
} from '@genshin-optimizer/common/ui'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { useDatabase, useDBMeta, useTeam } from '@genshin-optimizer/gi/db-ui'
import { getCharEle } from '@genshin-optimizer/gi/stats'
import { CharacterAvatar, CharacterName } from '@genshin-optimizer/gi/ui'
import AddIcon from '@mui/icons-material/Add'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import CloseIcon from '@mui/icons-material/Close'
import EditIcon from '@mui/icons-material/Edit'
import GroupsIcon from '@mui/icons-material/Groups'
import {
  Box,
  Button,
  CardContent,
  CardHeader,
  IconButton,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'

/** Team name plus one tab per member */
export default function TeamCharacterSelector({
  teamId,
  characterKey,
  tab = '',
}: {
  teamId: string
  characterKey?: CharacterKey
  tab?: string
}) {
  const { t } = useTranslation(['shell', 'page_team'])
  const database = useDatabase()
  const { gender } = useDBMeta()
  const team = useTeam(teamId)!
  const [editing, setEditing] = useState(false)
  const members = team.loadoutData.flatMap((loadoutDatum) => {
    const key =
      loadoutDatum && database.teamChars.get(loadoutDatum.teamCharId)?.key
    return key ? [key] : []
  })

  return (
    <Box>
      <TeamEditorModal
        teamId={teamId}
        show={editing}
        onClose={() => setEditing(false)}
      />
      <Button
        variant="text"
        size="small"
        component={RouterLink}
        to="/teams"
        startIcon={<ArrowBackIcon />}
        sx={{ color: 'text.secondary', ml: -0.5 }}
      >
        {t('shell:team.back')}
      </Button>
      <Box
        sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0 }}
      >
        <Typography variant="h4" component="h1" noWrap>
          {team.name}
        </Typography>
        <Tooltip title={t('shell:team.editName')}>
          <IconButton
            onClick={() => setEditing(true)}
            aria-label={t('shell:team.editName')}
          >
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
      {team.description && (
        <Typography
          sx={{
            color: 'text.secondary',
            maxWidth: '70ch',
            whiteSpace: 'pre-line',
          }}
        >
          {team.description}
        </Typography>
      )}
      <Tabs
        value={characterKey ?? 'team'}
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        sx={{
          mt: 1,
          borderBottom: '1px solid',
          borderColor: 'divider',
          '& .MuiTab-root': { minHeight: 56, px: 2, gap: 0.5 },
        }}
      >
        {members.map((key) => (
          <Tab
            key={key}
            value={key}
            component={RouterLink}
            nativeButton={false}
            // Stay on the same tab when moving between teammates
            to={`/teams/${teamId}/${key}/${tab}`}
            iconPosition="start"
            icon={<CharacterAvatar characterKey={key} size={36} />}
            label={<CharacterName characterKey={key} gender={gender} />}
            sx={{
              '&.Mui-selected': {
                color: (theme) => theme.palette[getCharEle(key)].light,
              },
            }}
          />
        ))}
        <Tab
          value="team"
          component={RouterLink}
          nativeButton={false}
          to={`/teams/${teamId}`}
          iconPosition="start"
          icon={members.length < 4 ? <AddIcon /> : <GroupsIcon />}
          label={
            members.length < 4
              ? t('shell:team.addTeammates')
              : t('shell:team.settings')
          }
        />
      </Tabs>
    </Box>
  )
}

function TeamEditorModal({
  teamId,
  show,
  onClose,
}: {
  teamId: string
  show: boolean
  onClose: () => void
}) {
  const { t } = useTranslation(['page_team', 'shell'])
  const database = useDatabase()
  const team = useTeam(teamId)!
  return (
    <ModalWrapper
      open={show}
      onClose={onClose}
      containerProps={{ maxWidth: 'sm' }}
    >
      <CardThemed>
        <CardHeader
          title={t('team.editNameDesc')}
          action={
            <IconButton onClick={onClose} aria-label={t('shell:common.close')}>
              <CloseIcon />
            </IconButton>
          }
          slotProps={{ title: { variant: 'h6' } }}
        />
        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextFieldLazy
            label={t('team.name')}
            value={team.name}
            onChange={(name) => database.teams.set(teamId, { name })}
            autoFocus
          />
          <TextFieldLazy
            label={t('team.desc')}
            value={team.description}
            onChange={(description) =>
              database.teams.set(teamId, { description })
            }
            multiline
            minRows={4}
          />
          <Button color="accent" onClick={onClose} sx={{ alignSelf: 'end' }}>
            {t('shell:common.done')}
          </Button>
        </CardContent>
      </CardThemed>
    </ModalWrapper>
  )
}
