import { CardThemed, shade, tokens } from '@genshin-optimizer/common/ui'
import { imgAssets, weaponAsset } from '@genshin-optimizer/gi/assets'
import type { WeaponTypeKey } from '@genshin-optimizer/gi/consts'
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
import { TileLabel, TileLevel } from '../item/TileLabel'
import { WeaponNameTooltip } from './WeaponNameTooltip'

export function WeaponCardPico({
  weaponId,
  weaponTypeKey,
}: {
  weaponId: string
  weaponTypeKey: WeaponTypeKey
}) {
  const weapon = useWeapon(weaponId)
  if (!weapon)
    return (
      <CardThemed
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          height: '100%',
          borderRadius: 1,
          boxShadow: 'none',
          border: `1px dashed ${tokens.lineStrong}`,
          bgcolor: tokens.surfaceSunken,
        }}
      >
        <Box sx={{ width: '100%', pb: '100%', position: 'relative' }}>
          <Box
            component="img"
            src={imgAssets.weaponTypesInk[weaponTypeKey]}
            alt=""
            className="ink-symbol"
            sx={{
              position: 'absolute',
              inset: 0,
              m: 'auto',
              width: '52%',
              height: '52%',
              opacity: 0.6,
            }}
          />
        </Box>
      </CardThemed>
    )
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
        bgcolor: 'background.paper',
        boxShadow: 'none',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box
        className={`grad-${getWeaponStat(weapon.key).rarity}star`}
        sx={{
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
      <TileLabel>
        <TileLevel level={weapon.level} ascension={weapon.ascension} />
      </TileLabel>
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
