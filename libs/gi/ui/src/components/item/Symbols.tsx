import { tokens } from '@genshin-optimizer/common/ui'
import { imgAssets } from '@genshin-optimizer/gi/assets'
import type { ElementKey, WeaponTypeKey } from '@genshin-optimizer/gi/consts'
import { Box } from '@mui/material'

/** A symbol from the game's menus, in the color and size of the text */
export function MenuSymbol({ name }: { name: keyof typeof imgAssets.menu }) {
  const mask = `url("${imgAssets.menu[name]}") center / contain no-repeat`
  return (
    <Box
      component="span"
      aria-hidden
      className="menu-symbol"
      sx={{
        display: 'inline-block',
        flexShrink: 0,
        width: '1em',
        height: '1em',
        bgcolor: 'currentColor',
        mask,
        WebkitMask: mask,
      }}
    />
  )
}

export function ElementSymbol({
  element,
  size = 32,
}: {
  element: ElementKey
  size?: number | string
}) {
  return (
    <Box
      component="img"
      src={imgAssets.elements[element]}
      alt=""
      sx={{ width: size, height: size, flexShrink: 0, display: 'block' }}
    />
  )
}

export function WeaponTypeSymbol({
  type,
  size = 32,
  onTile,
}: {
  type: WeaponTypeKey
  size?: number | string
  /** white instead of slate */
  onTile?: boolean
}) {
  return (
    <Box
      component="img"
      src={imgAssets[onTile ? 'weaponTypes' : 'weaponTypesInk'][type]}
      className={onTile ? undefined : 'ink-symbol'}
      alt=""
      sx={{ width: size, height: size, flexShrink: 0, display: 'block' }}
    />
  )
}

/** Navy tile that the game's white symbols sit on */
export const symbolTileSx = {
  bgcolor: tokens.tile,
  color: tokens.tileInk,
  border: `1px solid ${tokens.tileLine}`,
  borderRadius: 1.25,
} as const

/** Talent and constellation pictures are white, so they get a navy tile too */
export const talentIconSx = {
  bgcolor: tokens.tile,
  borderRadius: '18%',
  p: '3px',
  boxSizing: 'border-box',
} as const
