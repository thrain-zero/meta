import {
  ConditionalWrapper,
  SqBadge,
  SqBadgeButton,
  StarsDisplay,
  tokens,
} from '@genshin-optimizer/common/ui'
import type {
  AscensionKey,
  CharacterKey,
  ElementKey,
} from '@genshin-optimizer/gi/consts'
import { getCharMaxLevel } from '@genshin-optimizer/gi/consts'
import { useDBMeta } from '@genshin-optimizer/gi/db-ui'
import { getCharEle, getCharStat } from '@genshin-optimizer/gi/stats'
import { input } from '@genshin-optimizer/gi/wr'
import type { Theme } from '@mui/material'
import { Box, CardActionArea, Typography } from '@mui/material'
import type { SystemStyleObject } from '@mui/system'
import type { ReactNode } from 'react'
import { useCallback, useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { DataContext } from '../../../context'
import { iconAsset } from '../../../util'
import { ElementSymbol, WeaponTypeSymbol } from '../../item/Symbols'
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
        sx={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 0.75,
          px: 1,
          pt: 1.5,
          pb: 1,
        }}
      >
        <Box
          component="img"
          src={iconAsset(characterKey, gender)}
          alt=""
          loading="lazy"
          sx={{ width: 108, height: 108 }}
        />
        {children}
      </Box>
    </ConditionalWrapper>
  )
}

export type CharacterCardPart =
  | 'level'
  | 'constellation'
  | 'auto'
  | 'skill'
  | 'burst'

export function CharacterCardHeaderContent({
  characterKey,
  tcOverride = false,
  onEdit,
}: {
  characterKey: CharacterKey
  tcOverride?: boolean
  /** Makes the level, constellation and talents buttons */
  onEdit?: (part: CharacterCardPart, anchor: HTMLElement) => void
}) {
  const { t } = useTranslation('page_team')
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

  const valueColor = tcOverride ? 'warning.main' : undefined
  const talents = [
    { key: 'auto', value: tAuto, boosted: !!autoBoost },
    { key: 'skill', value: tSkill, boosted: !!skillBoost },
    { key: 'burst', value: tBurst, boosted: !!burstBoost },
  ] as const
  const maxLevel = getCharMaxLevel(characterLevel, ascension)
  const level = (
    <>
      Lv. <strong>{characterLevel}</strong>
      <Box component="span" sx={{ opacity: 0.75 }}>
        /{maxLevel}
      </Box>
    </>
  )
  const badge = (
    part: CharacterCardPart,
    label: string,
    sx: SystemStyleObject<Theme>,
    children: ReactNode
  ) =>
    onEdit ? (
      <SqBadgeButton
        key={part}
        sx={sx}
        aria-haspopup="dialog"
        aria-label={t('cardEdit.change', {
          what: t(`cardEdit.${part}`),
          label,
        })}
        onClick={(e) => onEdit(part, e.currentTarget)}
      >
        {children}
      </SqBadgeButton>
    ) : (
      <SqBadge key={part} sx={sx}>
        {children}
      </SqBadge>
    )
  return (
    <>
      <CharacterNameLine characterKey={characterKey} element={characterEle} />
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
        {onEdit ? (
          badge(
            'level',
            `${characterLevel}/${maxLevel}`,
            { color: valueColor ?? 'text.primary', fontWeight: 400 },
            <span>{level}</span>
          )
        ) : (
          <Typography component="span" noWrap sx={{ color: valueColor }}>
            {level}
          </Typography>
        )}
        {badge(
          'constellation',
          `C${constellation}`,
          {
            bgcolor: constellation === 6 ? 'accent.main' : tokens.tintStrong,
            color:
              valueColor ??
              (constellation === 6 ? 'accent.contrastText' : 'text.primary'),
          },
          `C${constellation}`
        )}
      </Box>
      <Box sx={{ display: 'flex', gap: 0.5 }}>
        {talents.map(({ key, value, boosted }) =>
          badge(
            key,
            `${value}`,
            {
              minWidth: '2.2em',
              bgcolor: boosted ? tokens.good : tokens.tintStrong,
              color: valueColor ?? 'text.primary',
            },
            value
          )
        )}
      </Box>
      <Box sx={{ fontSize: '1rem', lineHeight: 1 }}>
        <StarsDisplay stars={charStat.rarity} colored inline />
      </Box>
    </>
  )
}

/** Name in the element's color, over the element and weapon symbols */
export function CharacterNameLine({
  characterKey,
  element,
}: {
  characterKey: CharacterKey
  element: ElementKey
}) {
  const { gender } = useDBMeta()
  return (
    <>
      <Typography
        variant="h6"
        component="span"
        noWrap
        sx={{ color: `${element}.main`, fontWeight: 700, maxWidth: '100%' }}
      >
        <CharacterName characterKey={characterKey} gender={gender} />
      </Typography>
      <Box sx={{ display: 'flex', gap: 0.5 }}>
        <ElementSymbol element={element} />
        <WeaponTypeSymbol type={getCharStat(characterKey).weaponType} />
      </Box>
    </>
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
      <CharacterNameLine
        characterKey={characterKey}
        element={getCharEle(characterKey)}
      />
      <StarsDisplay stars={charStat.rarity} colored />
    </>
  )
}
