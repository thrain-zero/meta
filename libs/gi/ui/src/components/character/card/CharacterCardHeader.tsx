import {
  ConditionalWrapper,
  SqBadge,
  StarsDisplay,
  shade,
} from '@genshin-optimizer/common/ui'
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
import { Box, CardActionArea, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { useCallback, useContext } from 'react'
import { DataContext } from '../../../context'
import { elementBackdrop } from '../../item/elementBackdrop'
import { SplashArt } from '../../item/SplashArt'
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

  return (
    <ConditionalWrapper condition={!!onClick} wrapper={actionWrapperFunc}>
      <Box
        sx={(theme) => ({
          position: 'relative',
          overflow: 'hidden',
          width: '100%',
          minHeight: 168,
          display: 'flex',
          color: '#fff',
          background: elementBackdrop(theme, getCharEle(characterKey)),
          // Keeps the text readable over any artwork
          '&::after': {
            content: '""',
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(90deg, ${shade(0.78)} 18%, ${shade(0.5)} 42%, ${shade(0)} 66%)`,
          },
        })}
      >
        <SplashArt characterKey={characterKey} height="270%" at={[73, 40]} />
        <Box
          sx={{
            position: 'relative',
            zIndex: 1,
            minWidth: 0,
            width: '64%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            gap: 0.625,
            p: 1.5,
            pr: 0,
            textAlign: 'left',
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
          <Box component="span" sx={{ opacity: 0.75 }}>
            /{getCharMaxLevel(characterLevel, ascension)}
          </Box>
        </Typography>
        <SqBadge
          sx={{
            bgcolor: constellation === 6 ? 'accent.main' : shade(0.62),
            color:
              valueColor ??
              (constellation === 6 ? 'accent.contrastText' : '#fff'),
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
              bgcolor: boosted ? 'rgba(70, 140, 96, 0.8)' : shade(0.62),
              color: valueColor ?? '#fff',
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
