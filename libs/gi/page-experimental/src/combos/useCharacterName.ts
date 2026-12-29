import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { charKeyToLocGenderedCharKey } from '@genshin-optimizer/gi/consts'
import { useDBMeta } from '@genshin-optimizer/gi/db-ui'
import { useTranslation } from 'react-i18next'

export function useCharacterName() {
  const { t } = useTranslation('charNames_gen')
  const { gender } = useDBMeta()
  return (key: CharacterKey): string =>
    t(`charNames_gen:${charKeyToLocGenderedCharKey(key, gender)}`)
}
