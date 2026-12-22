import {
  FavoriteBorderIcon,
  FavoriteIcon,
} from '@genshin-optimizer/common/svgicons'
import {
  SqBadge,
  StarsDisplay,
  shade,
  tokens,
} from '@genshin-optimizer/common/ui'
import { range } from '@genshin-optimizer/common/util'
import type { AscensionKey } from '@genshin-optimizer/gi/consts'
import { getCharLevelString } from '@genshin-optimizer/gi/consts'
import {
  CharacterContext,
  useCharMeta,
  useDatabase,
  useDBMeta,
} from '@genshin-optimizer/gi/db-ui'
import {
  getCharSheet,
  type TalentSheetElementKey,
} from '@genshin-optimizer/gi/sheets'
import { getCharEle, getCharStat } from '@genshin-optimizer/gi/stats'
import { uiInput as input } from '@genshin-optimizer/gi/wr'
import {
  Badge,
  Box,
  CardActionArea,
  Grid,
  IconButton,
  Typography,
} from '@mui/material'
import { useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { DataContext } from '../../context'
import { elementBackdrop } from '../item/elementBackdrop'
import { SplashArt } from '../item/SplashArt'
import { talentIconSx } from '../item/Symbols'
import { CharacterNameLine } from './card/CharacterCardHeader'

export function CharacterCompactTalent() {
  const {
    character: { key: characterKey },
  } = useContext(CharacterContext)
  const { gender } = useDBMeta()
  const characterSheet = getCharSheet(characterKey, gender)
  const { data } = useContext(DataContext)
  const tlvl = {
    auto: data.get(input.total.auto).value,
    skill: data.get(input.total.skill).value,
    burst: data.get(input.total.burst).value,
  }
  const tBoost = {
    auto: data.get(input.total.autoBoost).value,
    skill: data.get(input.total.skillBoost).value,
    burst: data.get(input.total.burstBoost).value,
  }
  return (
    <Box>
      <Grid container spacing={1}>
        {(['auto', 'skill', 'burst'] as const).map((tKey) => {
          const badgeContent = tlvl[tKey].toString()
          return (
            <Grid key={tKey} size={4}>
              <Badge
                badgeContent={badgeContent}
                color={tBoost[tKey] ? 'info' : 'secondary'}
                overlap="circular"
                anchorOrigin={{
                  vertical: 'bottom',
                  horizontal: 'right',
                }}
                sx={{
                  width: '100%',
                  height: '100%',
                  '& > .MuiBadge-badge': {
                    fontSize: '1em',
                    padding: badgeContent.length > 1 ? '.25em' : '.25em .4em',
                    borderRadius: '.5em',
                    lineHeight: 1,
                    height: '1.25em',
                    right: '25%',
                  },
                }}
              >
                <Box
                  component="img"
                  src={characterSheet.getTalentOfKey(tKey)?.img}
                  sx={{
                    ...talentIconSx,
                    width: '100%',
                    height: 'auto',
                  }}
                />
              </Badge>
            </Grid>
          )
        })}
      </Grid>
    </Box>
  )
}
export function CharacterCompactConstSelector({
  setConstellation,
  warning = false,
}: {
  setConstellation: (constellation: number) => void
  warning?: boolean
}) {
  const {
    character: { key: characterKey },
  } = useContext(CharacterContext)
  const { data } = useContext(DataContext)
  const constellation = data.get(input.constellation).value
  const { gender } = useDBMeta()
  const characterSheet = getCharSheet(characterKey, gender)
  return (
    <Grid container spacing={1}>
      {range(1, 6).map((i) => (
        <Grid key={i} size={4}>
          <CardActionArea
            onClick={() => setConstellation(i === constellation ? i - 1 : i)}
            style={{
              border: `2px solid ${warning ? tokens.star : 'transparent'}`,
              borderRadius: '10px',
              overflow: 'hidden',
            }}
          >
            <Box
              component="img"
              src={
                characterSheet.getTalentOfKey(
                  `constellation${i}` as TalentSheetElementKey
                )?.img
              }
              sx={{
                ...talentIconSx,
                display: 'block',
                width: '100%',
                height: 'auto',
                ...(constellation >= i ? {} : { filter: 'brightness(50%)' }),
              }}
            />
          </CardActionArea>
        </Grid>
      ))}
    </Grid>
  )
}

export function CharacterCoverArea() {
  const { data } = useContext(DataContext)
  const level = data.get(input.lvl).value
  const ascension = data.get(input.asc).value as AscensionKey

  return <CoverArea level={level} ascension={ascension} />
}
function CoverArea({
  level,
  ascension,
}: {
  level: number
  ascension: AscensionKey
}) {
  const {
    character: { key: characterKey },
  } = useContext(CharacterContext)

  return (
    <Box sx={{ position: 'relative' }}>
      <Box
        sx={(theme) => ({
          position: 'relative',
          overflow: 'hidden',
          aspectRatio: '1',
          background: elementBackdrop(theme, getCharEle(characterKey)),
        })}
      >
        <SplashArt characterKey={characterKey} height="138%" at={[50, 38]} />
      </Box>
      <Box
        sx={{
          pt: 1.5,
          px: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 0.5,
        }}
      >
        <CharacterNameLine
          characterKey={characterKey}
          element={getCharEle(characterKey)}
        />
        <StarsDisplay stars={getCharStat(characterKey).rarity} colored />
      </Box>
      <FavoriteButton />
      <LevelBadge level={level} ascension={ascension} />
    </Box>
  )
}

function LevelBadge({
  level,
  ascension,
}: {
  level: number
  ascension: AscensionKey
}) {
  return (
    <Typography
      component="div"
      sx={{ p: 1, position: 'absolute', right: 0, top: 0 }}
    >
      <SqBadge sx={{ bgcolor: shade(0.78), color: '#fff' }}>
        {getCharLevelString(level, ascension)}
      </SqBadge>
    </Typography>
  )
}
function FavoriteButton() {
  const { t } = useTranslation('shell')
  const {
    character: { key: characterKey },
  } = useContext(CharacterContext)
  const database = useDatabase()
  const { favorite } = useCharMeta(characterKey)
  return (
    <Box sx={{ position: 'absolute', left: 0, top: 0 }}>
      <IconButton
        sx={{
          m: 0.5,
          p: 0.75,
          bgcolor: tokens.bar,
          '&:hover': { bgcolor: tokens.surface },
        }}
        color="error"
        aria-label={t('favorite')}
        aria-pressed={favorite}
        onClick={() =>
          database.charMeta.set(characterKey, { favorite: !favorite })
        }
      >
        {favorite ? <FavoriteIcon /> : <FavoriteBorderIcon />}
      </IconButton>
    </Box>
  )
}
