import {
  AddIcon,
  CloseIcon,
  PersonAddIcon,
} from '@genshin-optimizer/common/svgicons'
import { ImgIcon, SqBadgeButton, tokens } from '@genshin-optimizer/common/ui'
import { artifactDefIcon, weaponAsset } from '@genshin-optimizer/gi/assets'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type { LoadoutDatum } from '@genshin-optimizer/gi/db'
import type { TeamCharacterContextObj } from '@genshin-optimizer/gi/db-ui'
import {
  CharacterContext,
  TeamCharacterContext,
  useBuildTc,
  useCharacter,
  useTeam,
  useTeamChar,
} from '@genshin-optimizer/gi/db-ui'
import { ArtifactSetPicker } from '@genshin-optimizer/gi/page-team'
import {
  getCharEle,
  getWeaponStat,
  weaponHasRefinement,
} from '@genshin-optimizer/gi/stats'
import type {
  CharacterCardPart,
  TeamData,
  WeaponCardPart,
} from '@genshin-optimizer/gi/ui'
import {
  ArtifactSetName,
  AscendedStar,
  CharacterAvatar,
  DataContext,
  useLevelLabel,
  WeaponName,
} from '@genshin-optimizer/gi/ui'
import { input } from '@genshin-optimizer/gi/wr'
import type { SxProps, Theme } from '@mui/material'
import { Box, ButtonBase, IconButton, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { Suspense, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useCharacterName } from '../combos/useCharacterName'
import { MemberHeader, MemberWeapon } from '../TeamSetting/MemberEditors'

/** Members side by side on a computer, and below each other on a phone */
export const gridSx: SxProps<Theme> = {
  display: 'grid',
  gap: 1.5,
  gridTemplateColumns: {
    xs: 'minmax(0, 1fr)',
    md: 'repeat(4, minmax(0, 1fr))',
  },
  // Every row of tiles is as high as its highest tile
  gridTemplateRows: { md: 'auto auto auto' },
}
const memberSx = {
  position: 'relative',
  display: 'grid',
  gap: 0.75,
  p: 0.75,
  minWidth: 0,
  borderRadius: 2,
  border: '1px solid',
  gridTemplateColumns: {
    xs: 'minmax(0, 1.15fr) repeat(2, minmax(0, 1fr))',
    md: 'minmax(0, 1fr)',
  },
  gridRow: { md: 'span 3' },
  gridTemplateRows: { md: 'subgrid' },
} as const

const tileSx = {
  position: 'relative',
  display: 'flex',
  flexDirection: { xs: 'column', md: 'row' },
  alignItems: 'center',
  justifyContent: { xs: 'flex-start', md: 'flex-start' },
  gap: { xs: 0.5, md: 1.25 },
  p: { xs: 0.75, md: 1 },
  minWidth: 0,
  borderRadius: 1.5,
  bgcolor: tokens.surface,
  border: `1px solid ${tokens.line}`,
  textAlign: { xs: 'center', md: 'left' },
} as const
const textSx = {
  fontWeight: 600,
  lineHeight: 1.2,
  overflowWrap: 'anywhere',
  hyphens: 'auto',
  fontSize: { xs: '0.875rem', md: '1rem' },
} as const
const badgesSx = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 0.5,
  justifyContent: { xs: 'center', md: 'flex-start' },
} as const
/** The whole tile is a button, below the small ones on it */
const behindSx = {
  position: 'absolute',
  inset: 0,
  borderRadius: 'inherit',
  '&:hover, &.Mui-focusVisible': {
    boxShadow: (theme: Theme) => `inset 0 0 0 2px ${theme.palette.accent.main}`,
  },
} as const
const inFrontSx = {
  position: 'relative',
  pointerEvents: 'none',
  '& button': { pointerEvents: 'auto' },
  display: 'flex',
  flexDirection: 'column',
  alignItems: { xs: 'center', md: 'flex-start' },
  gap: 0.75,
  minWidth: 0,
  width: '100%',
} as const

/** An empty place, with room for the same three choices */
export function EmptyMember({ onChoose }: { onChoose: () => void }) {
  const { t } = useTranslation('shell')
  const empty = {
    ...tileSx,
    bgcolor: 'transparent',
    border: `1px dashed ${tokens.lineStrong}`,
    color: 'text.secondary',
    justifyContent: 'center',
    textAlign: 'center',
    minHeight: { xs: 88, md: 72 },
  } as const
  return (
    <Box
      sx={{
        ...memberSx,
        borderColor: 'transparent',
        bgcolor: tokens.surfaceSunken,
      }}
    >
      <ButtonBase
        onClick={onChoose}
        data-tour="empty-member"
        sx={{
          ...empty,
          color: 'text.primary',
          minHeight: { xs: 88, md: 104 },
          '&:hover, &.Mui-focusVisible': {
            borderColor: 'accent.main',
            color: 'accent.main',
          },
        }}
      >
        <PersonAddIcon />
        <Typography component="span" sx={textSx}>
          {t('experimental.quick.addCharacter')}
        </Typography>
      </ButtonBase>
      <Box sx={empty}>
        <Typography variant="body2">
          {t('experimental.quick.weapon')}
        </Typography>
      </Box>
      <Box sx={empty}>
        <Typography variant="body2">{t('experimental.quick.sets')}</Typography>
      </Box>
    </Box>
  )
}

/** Three tiles: the character, the weapon and the artifact sets to use */
export function MemberTiles({
  teamId,
  loadoutDatum,
  teamData,
  isMain,
  onChoose,
  onRemove,
}: {
  teamId: string
  loadoutDatum: LoadoutDatum
  teamData: TeamData | undefined
  /** On the field most of the time */
  isMain: boolean
  onChoose: () => void
  onRemove: () => void
}) {
  const { t } = useTranslation('shell')
  const team = useTeam(teamId)
  const { teamCharId } = loadoutDatum
  const teamChar = useTeamChar(teamCharId)
  const character = useCharacter(teamChar?.key as CharacterKey)
  const data = teamChar && teamData?.[teamChar.key]?.target
  const teamContext = useMemo(
    () =>
      ({
        teamId,
        team,
        teamCharId,
        teamChar,
        loadoutDatum,
      }) as TeamCharacterContextObj,
    [teamId, team, teamCharId, teamChar, loadoutDatum]
  )
  const characterContext = useMemo(
    () => character && { character },
    [character]
  )
  const dataContext = useMemo(
    () => data && teamData && { data, teamData, compareData: undefined },
    [data, teamData]
  )
  if (!teamChar || !characterContext || !dataContext)
    return <Box sx={{ ...memberSx, borderColor: 'transparent' }} />
  return (
    <TeamCharacterContext.Provider value={teamContext}>
      <DataContext.Provider value={dataContext}>
        <CharacterContext.Provider value={characterContext}>
          <Box
            data-tour="member"
            sx={{
              ...memberSx,
              bgcolor: isMain ? tokens.accentSoft : tokens.surfaceSunken,
              borderColor: isMain ? tokens.accentLine : 'transparent',
            }}
          >
            {isMain && (
              <Typography
                component="span"
                variant="body2"
                title={t('experimental.quick.mainHelp')}
                sx={{
                  position: 'absolute',
                  zIndex: 1,
                  top: 0,
                  left: 14,
                  transform: 'translateY(-55%)',
                  px: 0.75,
                  borderRadius: 1,
                  fontWeight: 600,
                  lineHeight: 1.35,
                  color: tokens.accentText,
                  bgcolor: tokens.accentSoft,
                  border: `1px solid ${tokens.accentLine}`,
                }}
              >
                {t('experimental.quick.main')}
              </Typography>
            )}
            <Suspense fallback={<Box sx={tileSx} />}>
              <CharacterTile
                characterKey={teamChar.key}
                loadoutDatum={loadoutDatum}
                onChoose={onChoose}
                onRemove={onRemove}
              />
              <WeaponTile loadoutDatum={loadoutDatum} />
              <SetTile tc={loadoutDatum.buildType === 'tc'} />
            </Suspense>
          </Box>
        </CharacterContext.Provider>
      </DataContext.Provider>
    </TeamCharacterContext.Provider>
  )
}

function CharacterTile({
  characterKey,
  loadoutDatum,
  onChoose,
  onRemove,
}: {
  characterKey: CharacterKey
  loadoutDatum: LoadoutDatum
  onChoose: () => void
  onRemove: () => void
}) {
  const { t } = useTranslation(['shell', 'page_team'])
  const levelLabel = useLevelLabel()
  const name = useCharacterName()(characterKey)
  const character = useCharacter(characterKey)
  const tc = useBuildTc(loadoutDatum.buildTcId)
  const { level, ascension, constellation, talent } =
    (loadoutDatum.buildType === 'tc' && tc?.character) || character!
  return (
    <Box data-tour="character" sx={tileSx}>
      <ButtonBase
        onClick={onChoose}
        aria-label={t('shell:experimental.quick.changeCharacter', { name })}
        sx={behindSx}
      />
      <CharacterAvatar
        characterKey={characterKey}
        size={64}
        sx={{ position: 'relative', pointerEvents: 'none' }}
      />
      <Box sx={inFrontSx}>
        <Typography
          component="span"
          sx={{
            ...textSx,
            color: `${getCharEle(characterKey)}.main`,
            pr: { md: 2.5 },
          }}
        >
          {name}
        </Typography>
        <MemberHeader loadoutDatum={loadoutDatum}>
          {(edit) => (
            <>
              <Box sx={badgesSx}>
                <Part
                  part="level"
                  onEdit={edit}
                  value={`${level}`}
                  label={levelLabel({ level, ascension })}
                >
                  {t('shell:experimental.quick.level', { level })}
                  <AscendedStar level={level} ascension={ascension} />
                </Part>
                <Part
                  part="constellation"
                  onEdit={edit}
                  value={`C${constellation}`}
                >
                  C{constellation}
                </Part>
              </Box>
              <Talents talent={talent} onEdit={edit} />
            </>
          )}
        </MemberHeader>
      </Box>
      <IconButton
        size="small"
        onClick={onRemove}
        aria-label={t('shell:experimental.quick.remove', { name })}
        title={t('shell:experimental.quick.remove', { name })}
        sx={{
          position: 'absolute',
          top: 2,
          right: 2,
          color: 'text.secondary',
        }}
      >
        <CloseIcon fontSize="small" />
      </IconButton>
    </Box>
  )
}

function Talents({
  talent,
  onEdit,
}: {
  talent: { auto: number; skill: number; burst: number }
  onEdit: (part: CharacterCardPart, anchor: HTMLElement) => void
}) {
  const { t } = useTranslation('shell')
  return (
    <Box
      role="group"
      aria-label={t('experimental.quick.talents')}
      sx={{ ...badgesSx, flexWrap: 'nowrap', alignItems: 'center' }}
    >
      <Typography
        component="span"
        variant="body2"
        aria-hidden
        sx={{
          color: 'text.secondary',
          mr: 0.25,
          display: { xs: 'none', md: 'block' },
        }}
      >
        {t('experimental.quick.talentsShort')}
      </Typography>
      <DataContext.Consumer>
        {({ data }) =>
          (['auto', 'skill', 'burst'] as const).map((part) => {
            // As in the game, with what constellations add
            const value =
              talent[part] + data.get(input.total[`${part}Boost`]).value
            return (
              <Part key={part} part={part} onEdit={onEdit} value={`${value}`}>
                {value}
              </Part>
            )
          })
        }
      </DataContext.Consumer>
    </Box>
  )
}

/** A small button for one number */
function Part<P extends CharacterCardPart | WeaponCardPart>({
  part,
  value,
  label = value,
  onEdit,
  children,
}: {
  part: P
  value: string
  label?: string
  onEdit: (part: P, anchor: HTMLElement) => void
  children: ReactNode
}) {
  const { t } = useTranslation('page_team')
  const what = t(`cardEdit.${part}`)
  return (
    <SqBadgeButton
      aria-haspopup="dialog"
      aria-label={t('cardEdit.change', { what, label })}
      title={what}
      onClick={(e) => onEdit(part, e.currentTarget)}
      sx={{
        minWidth: 30,
        minHeight: 28,
        fontSize: '0.875rem',
        '@media (pointer: coarse)': { px: 0.75, py: 0.5, minHeight: 32 },
      }}
    >
      {children}
    </SqBadgeButton>
  )
}

function WeaponTile({ loadoutDatum }: { loadoutDatum: LoadoutDatum }) {
  const { t } = useTranslation(['shell', 'page_team'])
  const levelLabel = useLevelLabel()
  return (
    <MemberWeapon loadoutDatum={loadoutDatum}>
      {(weapon, edit) => (
        <Box
          data-tour={weapon ? 'weapon' : 'no-weapon'}
          sx={{ ...tileSx, justifyContent: weapon ? 'flex-start' : 'center' }}
        >
          <ButtonBase
            aria-haspopup="dialog"
            aria-label={t(
              weapon
                ? 'page_team:cardEdit.weapon'
                : 'shell:experimental.quick.addWeapon'
            )}
            onClick={(e) => edit('weapon', e.currentTarget)}
            sx={behindSx}
          />
          {weapon ? (
            <>
              <Box
                component="img"
                src={weaponAsset(weapon.key, weapon.ascension >= 2)}
                alt=""
                className={`grad-${getWeaponStat(weapon.key).rarity}star`}
                sx={{
                  position: 'relative',
                  pointerEvents: 'none',
                  width: 52,
                  height: 52,
                  flexShrink: 0,
                  borderRadius: 1,
                }}
              />
              <Box sx={inFrontSx}>
                <Typography component="span" sx={textSx}>
                  <WeaponName weaponKey={weapon.key} />
                </Typography>
                <Box sx={badgesSx}>
                  <Part
                    part="weaponLevel"
                    onEdit={edit}
                    value={levelLabel(weapon)}
                  >
                    {t('shell:experimental.quick.level', {
                      level: weapon.level,
                    })}
                    <AscendedStar
                      level={weapon.level}
                      ascension={weapon.ascension}
                    />
                  </Part>
                  {weaponHasRefinement(weapon.key) && (
                    <Part
                      part="refinement"
                      onEdit={edit}
                      value={`R${weapon.refinement}`}
                    >
                      R{weapon.refinement}
                    </Part>
                  )}
                </Box>
              </Box>
            </>
          ) : (
            <AddLabel>{t('shell:experimental.quick.addWeapon')}</AddLabel>
          )}
        </Box>
      )}
    </MemberWeapon>
  )
}

function AddLabel({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        alignItems: 'center',
        gap: 0.5,
        pointerEvents: 'none',
        position: 'relative',
      }}
    >
      <AddIcon />
      <Typography component="span" sx={textSx}>
        {children}
      </Typography>
    </Box>
  )
}

/** More sets than this have no room for their names */
const maxShown = 2

function SetTile({ tc }: { tc: boolean }) {
  const { t } = useTranslation('shell')
  if (tc)
    // A theorycraft build has its own artifacts, so there is nothing to find
    return (
      <Box sx={{ ...tileSx, justifyContent: 'center' }}>
        <Typography variant="body2">
          {t('experimental.quick.theory')}
        </Typography>
      </Box>
    )
  return (
    <ArtifactSetPicker>
      {(choice, open) => (
        <Box data-tour="sets" sx={tileSx}>
          <ButtonBase
            aria-haspopup="dialog"
            aria-label={t('experimental.quick.chooseSets')}
            onClick={open}
            sx={behindSx}
          />
          <Box
            sx={{
              ...inFrontSx,
              minHeight: { md: 52 },
              justifyContent: 'center',
              height: '100%',
            }}
          >
            {choice?.length && choice.length <= maxShown ? (
              choice.map(({ setKey, nums }) => (
                <Box
                  key={setKey}
                  sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', md: 'row' },
                    alignItems: 'center',
                    gap: { xs: 0.25, md: 1 },
                    maxWidth: '100%',
                  }}
                >
                  <ImgIcon
                    src={artifactDefIcon(setKey)}
                    size={choice.length > 1 ? 2 : 3}
                    sx={{ m: 0 }}
                  />
                  <Typography component="span" sx={textSx}>
                    <ArtifactSetName setKey={setKey} />{' '}
                    <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
                      ({nums.join('/')})
                    </Box>
                  </Typography>
                </Box>
              ))
            ) : (
              <>
                <Typography component="span" sx={textSx}>
                  {!choice
                    ? t('setPicker.any')
                    : choice.length
                      ? t('setPicker.some', { count: choice.length })
                      : t('setPicker.none')}
                </Typography>
                {!choice && (
                  <Typography
                    component="span"
                    variant="body2"
                    sx={{ color: 'text.secondary', lineHeight: 1.25 }}
                  >
                    {t('experimental.quick.anySet')}
                  </Typography>
                )}
              </>
            )}
          </Box>
        </Box>
      )}
    </ArtifactSetPicker>
  )
}
