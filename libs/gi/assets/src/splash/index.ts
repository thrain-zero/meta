import type { CharacterKey, GenderKey } from '@genshin-optimizer/gi/consts'
import {
  charKeyToLocGenderedCharKey,
  type WeaponKey,
} from '@genshin-optimizer/gi/consts'
import chars from './chars'
import { splashFocus } from './focus'
import weapons from './weapons'

type SplashKey = keyof typeof chars

/**
 * Full wish artwork of a character, twice as wide as it is tall, and the
 * position of their face in it. Undefined for the few without artwork.
 */
export function characterSplash(
  ck: CharacterKey,
  gender: GenderKey = 'F'
): { src: string; focus: readonly [number, number] } | undefined {
  const key = charKeyToLocGenderedCharKey(ck, gender) as SplashKey
  const src = chars[key]
  return src ? { src, focus: splashFocus[key] ?? [50, 23] } : undefined
}

/** Full wish artwork of a weapon, standing upright */
export function weaponSplash(wk: WeaponKey): string | undefined {
  return weapons[wk as keyof typeof weapons]
}
