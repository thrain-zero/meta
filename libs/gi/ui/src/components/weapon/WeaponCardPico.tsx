import { CardThemed, shade } from '@genshin-optimizer/common/ui'
import { weaponAsset } from '@genshin-optimizer/gi/assets'
import type { ICachedWeapon } from '@genshin-optimizer/gi/db'
import { useWeapon } from '@genshin-optimizer/gi/db-ui'
import { getWeaponSheet } from '@genshin-optimizer/gi/sheets'
import { getWeaponStat, weaponHasRefinement } from '@genshin-optimizer/gi/stats'
import type { CalcResult } from '@genshin-optimizer/gi/uidata'
import { computeUIData } from '@genshin-optimizer/gi/uidata'
import { dataObjForWeapon, uiInput as input } from '@genshin-optimizer/gi/wr'
import { Box, Typography } from '@mui/material'
import { useMemo } from 'react'
import { GetCalcDisplay, resolveInfo } from '../../util'
import { TileLabel, tileArtSx } from '../item/TileLabel'
import { WeaponNameTooltip } from './WeaponNameTooltip'

export function WeaponCardPico({ weaponId }: { weaponId: string }) {
  const weapon = useWeapon(weaponId)
  if (!weapon) return null
  return <WeaponCardPicoObj weapon={weapon} />
}

export function WeaponCardPicoObj({ weapon }: { weapon: ICachedWeapon }) {
  const weaponSheet = weapon?.key && getWeaponSheet(weapon.key)
  const UIData = useMemo(
    () =>
      weaponSheet &&
      weapon &&
      computeUIData([weaponSheet.data, dataObjForWeapon(weapon)]),
    [weaponSheet, weapon]
  )
  if (!weapon || !weaponSheet || !UIData) return null

  const tooltipAddl = (
    <Box>
      <WeaponStatPico node={UIData.get(input.weapon.main)} />
      <WeaponStatPico node={UIData.get(input.weapon.sub)} />
    </Box>
  )

  return (
    <CardThemed
      sx={{
        height: '100%',
        maxWidth: 128,
        borderRadius: 1,
        bgcolor: '#ece5d8',
        boxShadow: 'none',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box
        className={`grad-${getWeaponStat(weapon.key).rarity}star`}
        sx={{
          ...tileArtSx,
          position: 'relative',
          aspectRatio: '1',
        }}
      >
        <WeaponNameTooltip weaponKey={weapon.key} addlText={tooltipAddl}>
          <Box
            component="img"
            src={weaponAsset(weapon.key, weapon.ascension >= 2)}
            sx={{
              display: 'block',
              width: '100%',
              height: '100%',
            }}
          />
        </WeaponNameTooltip>
        {weaponHasRefinement(weapon.key) && (
          <Box
            sx={{
              position: 'absolute',
              top: 1,
              left: 1,
              px: 0.5,
              borderRadius: 1,
              fontSize: '0.75rem',
              fontWeight: 600,
              lineHeight: 1.5,
              color: '#fff',
              bgcolor: shade(0.6),
              pointerEvents: 'none',
            }}
          >
            R{weapon.refinement}
          </Box>
        )}
      </Box>
      <TileLabel>Lv.{weapon.level}</TileLabel>
    </CardThemed>
  )
}
function WeaponStatPico({ node }: { node: CalcResult }) {
  const { icon } = resolveInfo(node.info)
  return (
    <Typography>
      {icon} {GetCalcDisplay(node).valueString}
    </Typography>
  )
}
