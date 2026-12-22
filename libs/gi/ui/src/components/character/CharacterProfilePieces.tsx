import {
  FavoriteBorderIcon,
  FavoriteIcon,
} from '@genshin-optimizer/common/svgicons'
import {
  ImgIcon,
  SqBadge,
  StarsDisplay,
  shade,
} from '@genshin-optimizer/common/ui'
import { range } from '@genshin-optimizer/common/util'
import { imgAssets } from '@genshin-optimizer/gi/assets'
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
import { ElementIcon } from '@genshin-optimizer/gi/svgicons'
import { uiInput as input } from '@genshin-optimizer/gi/wr'
import {
  Badge,
  Box,
  CardActionArea,
  Grid,
  IconButton,
  Typography,
} from '@mui/material'
import { grey, yellow } from '@mui/material/colors'
import { useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { DataContext } from '../../context'
import { elementBackdrop } from '../item/elementBackdrop'
import { SplashArt } from '../item/SplashArt'
import { CharacterName } from './Trans'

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
              border: `1px solid ${warning ? yellow[200] : grey[200]}`,
              borderRadius: '4px',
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
    <Box
      sx={(theme) => ({
        position: 'relative',
        overflow: 'hidden',
        aspectRatio: '3 / 4',
        background: elementBackdrop(theme, getCharEle(characterKey)),
      })}
    >
      <SplashArt characterKey={characterKey} height="138%" at={[50, 34]} />
      <Box
        sx={{
          position: 'absolute',
          insetInline: 0,
          bottom: 0,
          pt: 6,
          pb: 1.25,
          px: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 0.25,
          color: '#fff',
          // Keeps the name readable over any artwork
          background: `linear-gradient(to top, ${shade(0.92)} 30%, ${shade(0)})`,
        }}
      >
        <CharChip />
        <StarsDisplay stars={getCharStat(characterKey).rarity} colored />
      </Box>
      <FavoriteButton />
      <LevelBadge level={level} ascension={ascension} />
    </Box>
  )
}

function CharChip() {
  const {
    character: { key: characterKey },
  } = useContext(CharacterContext)
  const { gender } = useDBMeta()
  const charEle = getCharEle(characterKey)
  const weaponType = getCharStat(characterKey).weaponType
  return (
    <Typography
      variant="h6"
      component="div"
      sx={{ display: 'flex', gap: 1, alignItems: 'center' }}
    >
      <ElementIcon ele={charEle} iconProps={{ color: charEle }} />
      <Box sx={{ textAlign: 'center' }}>
        <CharacterName characterKey={characterKey} gender={gender} />
      </Box>
      <ImgIcon src={imgAssets.weaponTypes[weaponType]} />
    </Typography>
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
          bgcolor: shade(0.55),
          '&:hover': { bgcolor: shade(0.8) },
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
