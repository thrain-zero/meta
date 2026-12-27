import type { CardBackgroundColor } from '@genshin-optimizer/common/ui'
import {
  CardThemed,
  SqBadge,
  SqBadgeButton,
} from '@genshin-optimizer/common/ui'
import { weaponAsset } from '@genshin-optimizer/gi/assets'
import { getLevelString as getWeaponLevelString } from '@genshin-optimizer/gi/consts'
import type { ICachedWeapon } from '@genshin-optimizer/gi/db'
import { useWeapon } from '@genshin-optimizer/gi/db-ui'
import type { IWeapon } from '@genshin-optimizer/gi/good'
import { getWeaponSheet } from '@genshin-optimizer/gi/sheets'
import { getWeaponStat, weaponHasRefinement } from '@genshin-optimizer/gi/stats'
import type { CalcResult } from '@genshin-optimizer/gi/uidata'
import { computeUIData } from '@genshin-optimizer/gi/uidata'
import { dataObjForWeapon, uiInput as input } from '@genshin-optimizer/gi/wr'
import { Box, CardActionArea, Typography } from '@mui/material'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { GetCalcDisplay, resolveInfo } from '../../util'
import { WeaponName } from './WeaponTrans'
export function WeaponFullCard({ weaponId }: { weaponId: string }) {
  const weapon = useWeapon(weaponId)
  if (!weapon) return null
  return <WeaponFullCardObj weapon={weapon} />
}
export type WeaponCardPart = 'weapon' | 'weaponLevel' | 'refinement'

export function WeaponFullCardObj({
  weapon,
  bgt = 'normal',
  onEdit,
}: {
  weapon: IWeapon
  bgt?: CardBackgroundColor
  /** Makes the card a button to swap the weapon, and its level and refinement buttons */
  onEdit?: (part: WeaponCardPart, anchor: HTMLElement) => void
}) {
  const { t } = useTranslation('page_team')
  const weaponSheet = weapon?.key && getWeaponSheet(weapon.key)
  const UIData = useMemo(
    () =>
      weaponSheet &&
      weapon &&
      computeUIData([
        weaponSheet.data,
        dataObjForWeapon(weapon as ICachedWeapon),
      ]),
    [weaponSheet, weapon]
  )
  if (!weapon || !weaponSheet || !UIData) return null
  const level = getWeaponLevelString(weapon.level, weapon.ascension)
  const badge = (
    part: WeaponCardPart,
    color: 'primary' | 'info',
    label: string,
    text: string
  ) =>
    onEdit ? (
      <SqBadgeButton
        color={color}
        aria-haspopup="dialog"
        aria-label={t('cardEdit.change', {
          what: t(`cardEdit.${part}`),
          label,
        })}
        onClick={(e) => onEdit(part, e.currentTarget)}
        sx={{ pointerEvents: 'auto' }}
      >
        {text}
      </SqBadgeButton>
    ) : (
      <SqBadge color={color}>{text}</SqBadge>
    )
  return (
    <CardThemed bgt={bgt} sx={{ position: 'relative' }}>
      {onEdit && (
        <CardActionArea
          aria-haspopup="dialog"
          aria-label={t('cardEdit.weapon')}
          onClick={(e) => onEdit('weapon', e.currentTarget)}
          sx={{ position: 'absolute', inset: 0 }}
        />
      )}
      {/* Clicks between the badges go to the button behind */}
      <Box
        sx={{
          display: 'flex',
          ...(onEdit && { position: 'relative', pointerEvents: 'none' }),
        }}
      >
        <Box
          className={`grad-${getWeaponStat(weapon.key).rarity}star`}
          sx={{
            flexShrink: 1,
            maxWidth: '35%',
            display: 'flex',
            flexDirection: 'column',
            alignContent: 'flex-end',
          }}
        >
          <Box
            component="img"
            src={weaponAsset(weapon.key, weapon.ascension >= 2)}
            sx={{
              width: '100%',
              height: 'auto',
              mt: 'auto',
            }}
          />
        </Box>
        <Box
          sx={{
            flexGrow: 1,
            p: 1,
          }}
        >
          <Typography variant="body2" gutterBottom>
            <strong>
              <WeaponName weaponKey={weapon.key} />
            </strong>
          </Typography>
          <Typography
            variant="subtitle1"
            sx={{ display: 'flex', gap: 1 }}
            gutterBottom
          >
            {badge('weaponLevel', 'primary', level, `Lv. ${level}`)}
            {weaponHasRefinement(weapon.key) &&
              badge(
                'refinement',
                'info',
                `R${weapon.refinement}`,
                `R${weapon.refinement}`
              )}
          </Typography>
          <Typography variant="subtitle1" sx={{ display: 'flex', gap: 1 }}>
            <WeaponStat node={UIData.get(input.weapon.main)} />
            <WeaponStat node={UIData.get(input.weapon.sub)} />
          </Typography>
        </Box>
      </Box>
    </CardThemed>
  )
}
function WeaponStat({ node }: { node: CalcResult }) {
  const { icon } = resolveInfo(node.info)
  return Number.isNaN(node.value) ? null : (
    <SqBadge color="secondary">
      {icon} {GetCalcDisplay(node).valueString}
    </SqBadge>
  )
}
