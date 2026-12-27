import {
  useDataManagerKeys,
  useDataManagerValues,
} from '@genshin-optimizer/common/database-ui'
import { PersonAddIcon } from '@genshin-optimizer/common/svgicons'
import { addEverything, missingFromInventory } from '@genshin-optimizer/gi/db'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import type { ButtonProps } from '@mui/material'
import { Button } from '@mui/material'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

export type Added = ReturnType<typeof addEverything>

/** Adds every character and weapon of the game. Gone once they are all there. */
export function AddEverythingButton({
  onAdded,
  ...props
}: Omit<ButtonProps, 'onClick' | 'children'> & {
  onAdded?: (added: Added) => void
}) {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const characters = useDataManagerKeys(database.chars)
  const weapons = useDataManagerValues(database.weapons)
  const missing = useMemo(() => {
    const missing = characters && weapons && missingFromInventory(database)
    return missing.characters.length + missing.weapons.length
  }, [database, characters, weapons])
  if (!missing) return null
  return (
    <Button
      startIcon={<PersonAddIcon />}
      {...props}
      onClick={() => {
        const added = addEverything(database)
        onAdded?.(added)
      }}
    >
      {t('everything.add')}
    </Button>
  )
}
