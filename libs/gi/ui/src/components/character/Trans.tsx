import {
  type CharacterKey,
  charKeyToLocGenderedCharKey,
  type GenderKey,
  type LocationGenderedCharacterKey,
} from '@genshin-optimizer/gi/consts'
import { Translate } from '@genshin-optimizer/gi/i18n'

export function CharacterName({
  characterKey,
  gender = 'F',
}: {
  characterKey: CharacterKey
  gender: GenderKey
}) {
  const cKey = charKeyToLocGenderedCharKey(characterKey, gender)
  return <Translate ns="charNames_gen" key18={cKey} />
}
export function CharacterConstellationName({
  characterKey,
  gender = 'F',
}: {
  characterKey: CharacterKey
  gender: GenderKey
}) {
  let cKey = characterKey as LocationGenderedCharacterKey
  if (characterKey.startsWith('Traveler')) cKey = `Traveler${gender}`
  // Somnia is not in the game data, so her text is written by hand.
  const ns = cKey === 'Somnia' ? 'char_Somnia' : `char_${cKey}_gen`
  return <Translate ns={ns} key18="constellationName" />
}

export function CharacterTitle({
  characterKey,
}: {
  characterKey: CharacterKey
}) {
  if (characterKey.startsWith('Traveler')) return null
  return <Translate ns={`char_${characterKey}_gen`} key18="title" />
}
