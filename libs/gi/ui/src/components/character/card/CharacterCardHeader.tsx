import {
  ConditionalWrapper,
  SqBadge,
  StarsDisplay,
} from '@genshin-optimizer/common/ui'
import { characterAsset } from '@genshin-optimizer/gi/assets'
import type {
  AscensionKey,
  CharacterKey,
  ElementKey,
} from '@genshin-optimizer/gi/consts'
import { getCharMaxLevel } from '@genshin-optimizer/gi/consts'
import { useDBMeta } from '@genshin-optimizer/gi/db-ui'
import { getCharEle, getCharStat } from '@genshin-optimizer/gi/stats'
import { ElementIcon } from '@genshin-optimizer/gi/svgicons'
import { input } from '@genshin-optimizer/gi/wr'
import { alpha, Box, CardActionArea, Typography, useTheme } from '@mui/material'
import type { ReactNode } from 'react'
import { useCallback, useContext } from 'react'
import { DataContext, SillyContext } from '../../../context'
import { iconAsset } from '../../../util/iconAsset'
import { CharacterName } from '../Trans'

export function CharacterCardHeader({
  children,
  characterKey,
  onClick,
}: {
  children: React.ReactNode
  characterKey: CharacterKey
  onClick?: () => void
}) {
  const { gender } = useDBMeta()
  const { silly } = useContext(SillyContext)
  const charStat = getCharStat(characterKey)
  const elementColor = useTheme().palette[getCharEle(characterKey)].main

  const actionWrapperFunc = useCallback(
    (children: ReactNode) => (
      <CardActionArea
        onClick={onClick}
        sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}
      >
        {children}
      </CardActionArea>
    ),
    [onClick]
  )
  const banner = characterAsset(characterKey, 'banner', gender)

  return (
    <ConditionalWrapper condition={!!onClick} wrapper={actionWrapperFunc}>
      <Box
        className={!banner ? `grad-${charStat.rarity}star` : undefined}
        sx={{
          display: 'flex',
          position: 'relative',
          width: '100%',

          '&::before': {
            content: '""',
            display: 'block',
            position: 'absolute',
            left: 0,
            top: 0,
            width: '100%',
            height: '100%',
            backgroundImage: [
              `linear-gradient(100deg, ${alpha(elementColor, 0.55)}, rgba(16, 22, 43, 0.86) 58%)`,
              ...(banner ? [`url(${banner})`] : []),
            ].join(', '),
            backgroundPosition: 'center',
            backgroundSize: 'cover',
          },
        }}
      >
        <Box
          component="img"
          src={iconAsset(characterKey, gender, silly)}
          sx={{
            flexShrink: 1,
            alignSelf: 'flex-end',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 1,
            width: 112,
            maxWidth: '36%',
          }}
          alt=""
        />
        <Box
          sx={{
            flexGrow: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            zIndex: 1,
            justifyContent: 'center',
            gap: 0.5,
            py: 1.25,
            pl: 1.25,
            pr: 1.25,
          }}
        >
          {children}
        </Box>
      </Box>
    </ConditionalWrapper>
  )
}

export function CharacterCardHeaderContent({
  characterKey,
  tcOverride = false,
}: {
  characterKey: CharacterKey
  tcOverride?: boolean
}) {
  const { data } = useContext(DataContext)
  const characterEle = data.get(input.charEle).value as ElementKey
  const characterLevel = data.get(input.lvl).value
  const constellation = data.get(input.constellation).value
  const ascension = data.get(input.asc).value as AscensionKey
  const autoBoost = data.get(input.total.autoBoost).value
  const skillBoost = data.get(input.total.skillBoost).value
  const burstBoost = data.get(input.total.burstBoost).value

  const tAuto = data.get(input.total.auto).value
  const tSkill = data.get(input.total.skill).value
  const tBurst = data.get(input.total.burst).value
  const charStat = getCharStat(characterKey)

  const valueColor = tcOverride ? 'yellow' : undefined
  const talents = [
    { key: 'auto', value: tAuto, boosted: !!autoBoost },
    { key: 'skill', value: tSkill, boosted: !!skillBoost },
    { key: 'burst', value: tBurst, boosted: !!burstBoost },
  ]
  return (
    <>
      <NameLine characterKey={characterKey} element={characterEle} />
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
        <Typography component="span" noWrap sx={{ color: valueColor }}>
          Lv. <strong>{characterLevel}</strong>
          <Box component="span" sx={{ color: 'text.secondary' }}>
            /{getCharMaxLevel(characterLevel, ascension)}
          </Box>
        </Typography>
        <SqBadge
          sx={{
            bgcolor:
              constellation === 6 ? 'accent.main' : 'rgba(5, 8, 24, 0.55)',
            color:
              valueColor ??
              (constellation === 6 ? 'accent.contrastText' : 'text.primary'),
          }}
        >
          C{constellation}
        </SqBadge>
      </Box>
      <Box sx={{ display: 'flex', gap: 0.5 }}>
        {talents.map(({ key, value, boosted }) => (
          <SqBadge
            key={key}
            sx={{
              minWidth: '2.2em',
              bgcolor: boosted
                ? 'rgba(102, 211, 164, 0.4)'
                : 'rgba(5, 8, 24, 0.55)',
              color: valueColor ?? 'text.primary',
            }}
          >
            {value}
          </SqBadge>
        ))}
      </Box>
      <Box sx={{ fontSize: '1rem', lineHeight: 1 }}>
        <StarsDisplay stars={charStat.rarity} colored inline />
      </Box>
    </>
  )
}

function NameLine({
  characterKey,
  element,
}: {
  characterKey: CharacterKey
  element: ElementKey
}) {
  const { gender } = useDBMeta()
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
      <ElementIcon
        ele={element}
        iconProps={{ fontSize: 'small', color: element }}
      />
      <Typography variant="h6" component="span" noWrap>
        <CharacterName characterKey={characterKey} gender={gender} />
      </Typography>
    </Box>
  )
}

export function HeaderContentNew({
  characterKey,
}: {
  characterKey: CharacterKey
}) {
  const charStat = getCharStat(characterKey)
  return (
    <>
      <NameLine
        characterKey={characterKey}
        element={getCharEle(characterKey)}
      />
      <Box>
        <SqBadge color="warning">NEW</SqBadge>
      </Box>
      <StarsDisplay stars={charStat.rarity} colored />
    </>
  )
}
