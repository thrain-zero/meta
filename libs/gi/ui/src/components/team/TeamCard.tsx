import { useBoolState } from '@genshin-optimizer/common/react-util'
import {
  DeleteOutlinedIcon,
  PersonAddIcon,
} from '@genshin-optimizer/common/svgicons'
import {
  CardThemed,
  SqBadge,
  shade,
  tokens,
} from '@genshin-optimizer/common/ui'
import { artifactAsset, weaponAsset } from '@genshin-optimizer/gi/assets'
import type { ArtifactSetKey, CharacterKey } from '@genshin-optimizer/gi/consts'
import { charKeyToLocGenderedCharKey } from '@genshin-optimizer/gi/consts'
import {
  useCharacter,
  useDatabase,
  useDBMeta,
  useTeam,
} from '@genshin-optimizer/gi/db-ui'
import {
  Box,
  ButtonBase,
  CardActionArea,
  IconButton,
  Typography,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { LevelText } from '../AscendedStar'
import { CharacterAvatar } from '../character/CharacterAvatar'
import { TeamDelModal } from './TeamDelModal'
import { TeamLockButton } from './TeamLocks'

/** A team at a glance: four portraits, each with their weapon and sets */
export function TeamCard({
  teamId,
  onClick,
  bgt,
  lockBelow,
}: {
  teamId: string
  bgt?: 'light' | 'dark'
  /** Lock the team with a button in words, instead of the small symbol */
  lockBelow?: boolean
  onClick: (cid?: CharacterKey) => void
}) {
  const team = useTeam(teamId)!
  const { name, description, loadoutData } = team
  const { t } = useTranslation(['ui', 'shell'])
  const database = useDatabase()
  const [showDel, onShowDel, onHideDel] = useBoolState()

  return (
    <CardThemed bgt={bgt} sx={{ height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', pr: 0.5 }}>
        <CardActionArea
          onClick={() => onClick()}
          sx={{ px: 1.5, py: 1, minWidth: 0 }}
        >
          <Typography variant="h6" component="h2" noWrap>
            {name}
          </Typography>
          {description && (
            <Typography
              variant="caption"
              component="div"
              noWrap
              sx={{ color: 'text.secondary' }}
            >
              {description}
            </Typography>
          )}
        </CardActionArea>
        <TeamDelModal
          teamId={teamId}
          show={showDel}
          onHide={onHideDel}
          onDel={(): void => {}}
        />
        {!lockBelow && <TeamLockButton teamId={teamId} iconOnly />}
        <IconButton
          onClick={onShowDel}
          aria-label={t('ui:delete')}
          title={t('ui:delete')}
          sx={{ color: 'text.secondary' }}
        >
          <DeleteOutlinedIcon />
        </IconButton>
      </Box>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: 0.75,
          px: 1.25,
          pb: 1.25,
        }}
      >
        {loadoutData.map((loadoutDatum, i) => {
          const teamCharId = loadoutDatum?.teamCharId
          const characterKey =
            teamCharId && database.teamChars.get(teamCharId)?.key
          return characterKey ? (
            <Member
              key={teamCharId}
              characterKey={characterKey}
              teamId={teamId}
              teamCharId={teamCharId}
              onClick={() => onClick(characterKey)}
            />
          ) : (
            <ButtonBase
              key={`empty${i}`}
              onClick={() => onClick()}
              aria-label={t('shell:teams.emptySlot')}
              sx={{
                minHeight: 96,
                borderRadius: 1.5,
                color: 'text.secondary',
                border: `1px dashed ${tokens.lineStrong}`,
                '&:hover': { color: 'accent.main', borderColor: 'accent.main' },
              }}
            >
              <PersonAddIcon />
            </ButtonBase>
          )
        })}
      </Box>
      {lockBelow && (
        <Box sx={{ px: 1.25, pb: 1.25 }}>
          <TeamLockButton teamId={teamId} fullWidth />
        </Box>
      )}
    </CardThemed>
  )
}

const tile = {
  width: '50%',
  aspectRatio: '1',
  objectFit: 'contain',
  borderRadius: 1,
  bgcolor: tokens.surfaceSunken,
} as const

function Member({
  characterKey,
  teamId,
  teamCharId,
  onClick,
}: {
  characterKey: CharacterKey
  teamId: string
  teamCharId: string
  onClick: () => void
}) {
  const { t } = useTranslation('charNames_gen')
  const database = useDatabase()
  const { gender } = useDBMeta()
  const character = useCharacter(characterKey)
  const loadoutDatum = database.teams.getLoadoutDatum(teamId, teamCharId)
  if (!loadoutDatum) return null
  const weapon = database.teams.getLoadoutWeapon(loadoutDatum)
  const { setNum = {} } = database.teams.getLoadoutArtifactData(loadoutDatum)
  const sets = (Object.entries(setNum) as [ArtifactSetKey, number][])
    .filter(([, num]) => num > 1)
    .sort(([, a], [, b]) => b - a)
  const best = sets[0]
  return (
    <ButtonBase
      onClick={onClick}
      sx={{
        flexDirection: 'column',
        alignItems: 'stretch',
        justifyContent: 'flex-start',
        gap: 0.5,
        borderRadius: 1.5,
        '&:hover': { bgcolor: 'action.hover' },
      }}
    >
      <Box sx={{ position: 'relative' }}>
        <CharacterAvatar
          characterKey={characterKey}
          size="100%"
          sx={{ display: 'block', height: 'auto', aspectRatio: '1' }}
        />
        {character && (
          <SqBadge
            sx={{
              position: 'absolute',
              left: 3,
              bottom: 3,
              fontSize: '0.8125rem',
              bgcolor: shade(0.75),
              color: '#fff',
            }}
          >
            <LevelText
              level={character.level}
              ascension={character.ascension}
            />
          </SqBadge>
        )}
      </Box>
      <Typography
        noWrap
        variant="caption"
        sx={{ fontWeight: 600, lineHeight: 1.2 }}
      >
        {t(charKeyToLocGenderedCharKey(characterKey, gender) as never)}
      </Typography>
      <Box sx={{ display: 'flex', gap: 0.5 }}>
        {weapon.id ? (
          <Box
            component="img"
            src={weaponAsset(weapon.key, weapon.ascension >= 2)}
            alt=""
            loading="lazy"
            sx={tile}
          />
        ) : (
          <Box sx={tile} />
        )}
        {best ? (
          <Box sx={{ position: 'relative', width: '50%' }}>
            <Box
              component="img"
              src={artifactAsset(best[0], 'flower')}
              alt=""
              loading="lazy"
              sx={{ ...tile, width: '100%', display: 'block' }}
            />
            <Box
              component="span"
              sx={{
                position: 'absolute',
                right: 2,
                bottom: 1,
                fontSize: '0.8125rem',
                fontWeight: 700,
                lineHeight: 1,
                textShadow: `0 0 3px ${tokens.surface}, 0 0 3px ${tokens.surface}, 0 0 3px ${tokens.surface}`,
              }}
            >
              {best[1] < 4 ? (sets.length > 1 ? '2+2' : 2) : 4}
            </Box>
          </Box>
        ) : (
          <Box sx={{ ...tile, bgcolor: tokens.surfaceSunken }} />
        )}
      </Box>
    </ButtonBase>
  )
}
